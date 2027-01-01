/**
 * Star World 3D - Authoritative 8-Player PvP Lobby & Real-Time WebSocket Server
 * Enforces strictly 8 human players with verified 1 WLD entry before starting a match.
 */
import http from 'node:http';
import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createWalletClient, defineChain, http as viemHttp, isAddress } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

const PORT = Number(process.env.PORT || process.env.MP_PORT || 3001);
const REQUIRED_PLAYERS = 8;
const POOL_WALLET =
  process.env.WLD_RECIPIENT_ADDRESS || '0x80ced0841852c5f7766a039b12f609b7cf23a7e0';
const DEV_WALLET =
  process.env.DEV_WALLET || '0x80ced0841852c5f7766a039b12f609b7cf23a7e0';
const APP_ID =
  process.env.NEXT_PUBLIC_WLD_APP_ID || 'app__3d06055cf679e6031c3ea9f1074002c4';
const DEV_PORTAL_API_KEY = process.env.DEV_PORTAL_API_KEY || '';
const POOL_PRIVATE_KEY = process.env.POOL_PRIVATE_KEY || '';
const ARENA_ESCROW_ADDRESS = process.env.ARENA_ESCROW_ADDRESS || '';
const ORACLE_PRIVATE_KEY = process.env.ORACLE_PRIVATE_KEY || '';
const WORLD_CHAIN_RPC =
  process.env.WORLD_CHAIN_RPC_URL || 'https://worldchain-mainnet.g.alchemy.com/public';
const WLD_TOKEN_ADDRESS = '0x2cFc85d8E48F8EAB294be644d9E25C3030863003' as const;
const WINNER_PRIZE_WEI = BigInt('6000000000000000000'); // 6.00 WLD
const DEV_FEE_WEI = BigInt('2000000000000000000');      // 2.00 WLD

const worldChain = defineChain({
  id: 480,
  name: 'World Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [WORLD_CHAIN_RPC] } },
});

const ERC20_TRANSFER_ABI = [
  {
    name: 'transfer',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
] as const;

const ESCROW_ABI = [
  {
    name: 'settleMatch',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'matchId', type: 'uint256' },
      { name: 'winner', type: 'address' },
    ],
    outputs: [],
  },
] as const;

async function payoutFromPoolWallet(
  winnerWallet: string
): Promise<{ prizeTx: string | null; devTx: string | null } | null> {
  if (!POOL_PRIVATE_KEY || !isAddress(winnerWallet)) return null;
  try {
    const key = POOL_PRIVATE_KEY.startsWith('0x')
      ? (POOL_PRIVATE_KEY as `0x${string}`)
      : (`0x${POOL_PRIVATE_KEY}` as `0x${string}`);
    const account = privateKeyToAccount(key);
    const walletClient = createWalletClient({
      account,
      chain: worldChain,
      transport: viemHttp(WORLD_CHAIN_RPC),
    });

    const prizeTx = await walletClient.writeContract({
      address: WLD_TOKEN_ADDRESS,
      abi: ERC20_TRANSFER_ABI,
      functionName: 'transfer',
      args: [winnerWallet, WINNER_PRIZE_WEI],
    });

    let devTx: string | null = null;
    if (isAddress(DEV_WALLET)) {
      devTx = await walletClient.writeContract({
        address: WLD_TOKEN_ADDRESS,
        abi: ERC20_TRANSFER_ABI,
        functionName: 'transfer',
        args: [DEV_WALLET, DEV_FEE_WEI],
      });
    }

    console.log(`[Pool] Paid 6 WLD to ${winnerWallet} (${prizeTx}) and 2 WLD fee to ${DEV_WALLET} (${devTx})`);
    return { prizeTx, devTx };
  } catch (err) {
    console.error('[Pool] Failed to distribute WLD payout:', err);
    return null;
  }
}

async function settleMatchOnChain(matchNumericId: bigint, winnerWallet: string): Promise<string | null> {
  if (!ARENA_ESCROW_ADDRESS || !ORACLE_PRIVATE_KEY) return null;
  if (!isAddress(ARENA_ESCROW_ADDRESS) || !isAddress(winnerWallet)) return null;

  try {
    const key = ORACLE_PRIVATE_KEY.startsWith('0x')
      ? (ORACLE_PRIVATE_KEY as `0x${string}`)
      : (`0x${ORACLE_PRIVATE_KEY}` as `0x${string}`);
    const account = privateKeyToAccount(key);
    const walletClient = createWalletClient({
      account,
      chain: worldChain,
      transport: viemHttp(WORLD_CHAIN_RPC),
    });

    const hash = await walletClient.writeContract({
      address: ARENA_ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: 'settleMatch',
      args: [matchNumericId, winnerWallet],
    });
    console.log(`[Escrow] Settled match ${matchNumericId} -> winner ${winnerWallet} (tx: ${hash})`);
    return hash;
  } catch (err) {
    console.error('[Escrow] Failed to settle match on-chain:', err);
    return null;
  }
}

interface PlayerConn {
  id: string;
  slot: number;
  name: string;
  walletAddress: string;
  transactionId: string;
  ws: WebSocket;
  shields: number;
  kills: number;
  isDead: boolean;
}

interface ArenaRoom {
  id: string;
  numericId: bigint;
  status: 'WAITING' | 'PLAYING' | 'FINISHED';
  players: Map<string, PlayerConn>;
  createdAt: number;
}

const rooms = new Map<string, ArenaRoom>();
const usedTransactions = new Set<string>();

function getOrCreateWaitingRoom(): ArenaRoom {
  for (const room of rooms.values()) {
    if (room.status === 'WAITING' && room.players.size < REQUIRED_PLAYERS) {
      return room;
    }
  }
  const id = `arena_${crypto.randomUUID().slice(0, 8)}`;
  const numericId = BigInt(Date.now());
  const room: ArenaRoom = {
    id,
    numericId,
    status: 'WAITING',
    players: new Map(),
    createdAt: Date.now(),
  };
  rooms.set(id, room);
  return room;
}

async function verifyPaymentTx(transactionId: string, reference: string): Promise<boolean> {
  if (!transactionId || !reference) return false;
  if (usedTransactions.has(transactionId)) return false;

  // If DEV_PORTAL_API_KEY is not configured in local dev, allow only explicit dev bypass
  if (!DEV_PORTAL_API_KEY && process.env.ALLOW_UNVERIFIED_DEV_MP === 'true') {
    usedTransactions.add(transactionId);
    return true;
  }

  try {
    const headers: Record<string, string> = {};
    if (DEV_PORTAL_API_KEY) {
      headers.Authorization = `Bearer ${DEV_PORTAL_API_KEY}`;
    }
    const url = `https://developer.worldcoin.org/api/v2/minikit/transaction/${encodeURIComponent(
      transactionId
    )}?app_id=${encodeURIComponent(APP_ID)}&type=payment`;
    const res = await fetch(url, { method: 'GET', headers });
    if (!res.ok) return false;
    const tx = await res.json();
    if (tx.reference !== reference) return false;
    if (tx.to && tx.to.toLowerCase() !== POOL_WALLET.toLowerCase()) return false;
    if (tx.transaction_status === 'failed') return false;

    usedTransactions.add(transactionId);
    return true;
  } catch {
    return false;
  }
}

function broadcast(room: ArenaRoom, payload: unknown, excludeId?: string) {
  const raw = JSON.stringify(payload);
  for (const player of room.players.values()) {
    if (player.id !== excludeId && player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(raw);
    }
  }
}

function broadcastLobby(room: ArenaRoom) {
  const players = Array.from(room.players.values()).map((p) => ({
    id: p.id,
    slot: p.slot,
    name: p.name,
  }));
  broadcast(room, {
    type: 'LOBBY_UPDATE',
    roomId: room.id,
    status: room.status,
    count: room.players.size,
    required: REQUIRED_PLAYERS,
    players,
  });
}

async function checkWinner(room: ArenaRoom) {
  if (room.status !== 'PLAYING') return;
  const alive = Array.from(room.players.values()).filter((p) => !p.isDead);
  if (alive.length <= 1) {
    room.status = 'FINISHED';
    const winner = alive[0] || null;
    let settlementTx: string | null = null;
    let devFeeTx: string | null = null;

    if (winner?.walletAddress) {
      if (POOL_PRIVATE_KEY) {
        const poolRes = await payoutFromPoolWallet(winner.walletAddress);
        settlementTx = poolRes?.prizeTx || null;
        devFeeTx = poolRes?.devTx || null;
      } else {
        settlementTx = await settleMatchOnChain(room.numericId, winner.walletAddress);
      }
    }

    broadcast(room, {
      type: 'MATCH_OVER',
      roomId: room.id,
      winnerId: winner?.id || null,
      winnerName: winner?.name || null,
      winnerWallet: winner?.walletAddress || null,
      prizeWld: 6.0,
      devFeeWld: 2.0,
      devWallet: DEV_WALLET,
      settlementTx,
      devFeeTx,
    });
  }
}

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        requiredPlayers: REQUIRED_PLAYERS,
        activeRooms: rooms.size,
      })
    );
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Star World 3D PvP Multiplayer Server');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  let currentRoom: ArenaRoom | null = null;
  let currentPlayer: PlayerConn | null = null;

  ws.on('message', async (raw) => {
    let msg: any;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'JOIN_ARENA') {
      const { transactionId, reference, playerName, walletAddress } = msg;
      const verified = await verifyPaymentTx(transactionId, reference);
      if (!verified) {
        ws.send(
          JSON.stringify({
            type: 'ERROR',
            error: 'Pago de 1 WLD no verificado o ya utilizado.',
          })
        );
        return;
      }

      const room = getOrCreateWaitingRoom();
      const usedSlots = new Set(Array.from(room.players.values()).map((p) => p.slot));
      let slot = 0;
      while (usedSlots.has(slot) && slot < REQUIRED_PLAYERS) slot++;

      const id = `p_${crypto.randomUUID().slice(0, 8)}`;
      const player: PlayerConn = {
        id,
        slot,
        name: String(playerName || `Piloto_${slot + 1}`).slice(0, 18),
        walletAddress: String(walletAddress || ''),
        transactionId,
        ws,
        shields: 100,
        kills: 0,
        isDead: false,
      };

      room.players.set(id, player);
      currentRoom = room;
      currentPlayer = player;

      ws.send(
        JSON.stringify({
          type: 'JOINED',
          playerId: id,
          slot,
          roomId: room.id,
          required: REQUIRED_PLAYERS,
        })
      );

      broadcastLobby(room);

      // Strictly require 8 verified humans before starting!
      if (room.players.size === REQUIRED_PLAYERS) {
        room.status = 'PLAYING';
        const roster = Array.from(room.players.values()).map((p) => ({
          id: p.id,
          slot: p.slot,
          name: p.name,
        }));
        broadcast(room, {
          type: 'MATCH_START',
          roomId: room.id,
          players: roster,
          prizePoolWld: 8.0,
          winnerPrizeWld: 6.0,
          devFeeWld: 2.0,
        });
      }
      return;
    }

    if (!currentRoom || !currentPlayer) return;

    if (msg.type === 'PLAYER_STATE' && currentRoom.status === 'PLAYING') {
      broadcast(
        currentRoom,
        {
          type: 'REMOTE_STATE',
          playerId: currentPlayer.id,
          pos: msg.pos,
          quat: msg.quat,
          speed: msg.speed,
          shields: msg.shields,
          isDead: Boolean(msg.isDead),
        },
        currentPlayer.id
      );
      return;
    }

    if (msg.type === 'LASER_FIRE' && currentRoom.status === 'PLAYING') {
      broadcast(
        currentRoom,
        {
          type: 'REMOTE_LASER',
          playerId: currentPlayer.id,
          origin: msg.origin,
          velocity: msg.velocity,
          color: msg.color,
        },
        currentPlayer.id
      );
      return;
    }

    if (msg.type === 'PLAYER_ELIMINATED' && currentRoom.status === 'PLAYING') {
      if (!currentPlayer.isDead) {
        currentPlayer.isDead = true;
        const killer = msg.killerId ? currentRoom.players.get(msg.killerId) : null;
        if (killer) {
          killer.kills += 1;
        }
        broadcast(currentRoom, {
          type: 'PLAYER_KILLED',
          victimId: currentPlayer.id,
          killerId: killer?.id || null,
        });
        checkWinner(currentRoom);
      }
    }
  });

  ws.on('close', () => {
    if (!currentRoom || !currentPlayer) return;
    if (currentRoom.status === 'WAITING') {
      currentRoom.players.delete(currentPlayer.id);
      if (currentRoom.players.size === 0) {
        rooms.delete(currentRoom.id);
      } else {
        broadcastLobby(currentRoom);
      }
    } else if (currentRoom.status === 'PLAYING' && !currentPlayer.isDead) {
      currentPlayer.isDead = true;
      broadcast(currentRoom, {
        type: 'PLAYER_KILLED',
        victimId: currentPlayer.id,
        killerId: null,
      });
      checkWinner(currentRoom);
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Star World PvP WebSocket Server listening on ws://0.0.0.0:${PORT}`);
});
