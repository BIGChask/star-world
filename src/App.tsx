/**
 * Star Fox All-Range Mode 3D - Main Application
 * WebGL Three.js aerial dogfight combat with WorldChain Web3 simulation
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { GameMode, GameState, PlayerStats, PvpMatchConfig, ShipParticipant, VerifiedPaymentProof } from './types';
import { GameEngine } from './game/GameEngine';
import { MainMenu } from './components/MainMenu';
import { HUD } from './components/HUD';
import { Web3Modal } from './components/Web3Modal';
import { PvpLobbyModal } from './components/PvpLobbyModal';
import { GameOverModal } from './components/GameOverModal';
import { soundManager } from './game/audio';
import { MiniKit } from '@worldcoin/minikit-js';

const initialStats: PlayerStats = {
  shields: 100,
  maxShields: 100,
  boostEnergy: 100,
  maxBoostEnergy: 100,
  kills: 0,
  rank: 1,
  isBoosting: false,
  isBraking: false,
  alertBoundary: false,
  boundaryDistanceRatio: 0,
  currentManeuver: 'NONE',
  maneuverProgress: 0,
  speed: 55,
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [mode, setMode] = useState<GameMode>('TRAINING');
  const [stats, setStats] = useState<PlayerStats>(initialStats);
  const [participants, setParticipants] = useState<ShipParticipant[]>([]);
  const [gameResult, setGameResult] = useState<{ won: boolean; rank: number; kills: number }>({
    won: false,
    rank: 1,
    kills: 0,
  });
  const [paymentProof, setPaymentProof] = useState<VerifiedPaymentProof | null>(null);

  // WorldChain WLD Wallet (real balance from World Chain via MiniKit)
  const [walletAddress, setWalletAddress] = useState<string | null>(() => {
    return localStorage.getItem('wld_wallet_address') || null;
  });
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [isConnectingWallet, setIsConnectingWallet] = useState<boolean>(false);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // Keyboard input tracking
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  const fetchRealWldBalance = useCallback(async (address: string) => {
    try {
      const res = await fetch(`/api/wld-balance?address=${encodeURIComponent(address)}`);
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.balance === 'number') {
        setWalletBalance(data.balance);
      }
    } catch {
      // Ignore transient RPC errors
    }
  }, []);

  useEffect(() => {
    const miniKitUserAddr = (MiniKit as unknown as { user?: { walletAddress?: string } }).user
      ?.walletAddress;
    const addr = miniKitUserAddr || walletAddress;
    if (addr) {
      setWalletAddress(addr);
      fetchRealWldBalance(addr);
    }
  }, [walletAddress, fetchRealWldBalance]);

  const handleConnectWallet = useCallback(async () => {
    if (!MiniKit.isInstalled()) {
      alert('Abre esta Mini App dentro de World App para ver tu saldo real de WLD.');
      return;
    }
    setIsConnectingWallet(true);
    try {
      const nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
      const res = await MiniKit.walletAuth({
        nonce,
        statement: 'Conectar tu wallet para ver tu saldo real de WLD en STAR WORLD',
      });
      if (res.executedWith === 'minikit' && res.data?.address) {
        setWalletAddress(res.data.address);
        localStorage.setItem('wld_wallet_address', res.data.address);
        await fetchRealWldBalance(res.data.address);
      }
    } catch {
      // User cancelled wallet auth
    } finally {
      setIsConnectingWallet(false);
    }
  }, [fetchRealWldBalance]);

  // Start Mode Trigger
  const handleSelectMode = (selectedMode: GameMode) => {
    soundManager.init();
    setMode(selectedMode);
    if (selectedMode === 'WLD_ARENA') {
      setGameState('WLD_TX_PENDING');
    } else {
      startGame(selectedMode);
    }
  };

  // Web3 Confirm Success -> Enter strict 8-human PvP Lobby
  const handleWeb3TxConfirmed = (proof: VerifiedPaymentProof) => {
    if (walletAddress) {
      fetchRealWldBalance(walletAddress);
    }
    setPaymentProof(proof);
    setGameState('PVP_LOBBY');
  };

  const handlePvpMatchStart = useCallback((pvpConfig: PvpMatchConfig) => {
    startGame('WLD_ARENA', pvpConfig);
  }, []);

  const startGame = useCallback((gameMode: GameMode, pvpConfig?: PvpMatchConfig) => {
    soundManager.init();
    soundManager.startBgm();
    setGameState('PLAYING');
    setStats(initialStats);

    // Destroy existing engine if any
    if (engineRef.current) {
      engineRef.current.destroy();
      engineRef.current = null;
    }

    // Wait for DOM container
    setTimeout(() => {
      if (!canvasContainerRef.current) return;

      const engine = new GameEngine(canvasContainerRef.current, gameMode, pvpConfig);
      engine.setCallbacks(
        (newStats, newParticipants) => {
          setStats(newStats);
          setParticipants(newParticipants);
        },
        (won, rank, kills) => {
          setGameResult({ won, rank, kills });
          if (walletAddress) {
            fetchRealWldBalance(walletAddress);
          }
          setGameState(won ? 'VICTORY' : 'GAME_OVER');
        }
      );
      engineRef.current = engine;
    }, 50);
  }, [walletAddress, fetchRealWldBalance]);

  const handleExitToMenu = useCallback(() => {
    soundManager.startBgm();
    if (engineRef.current) {
      engineRef.current.destroy();
      engineRef.current = null;
    }
    setGameState('MENU');
  }, []);

  const handleRestart = () => {
    if (mode === 'WLD_ARENA') {
      setGameState('WLD_TX_PENDING');
    } else {
      startGame(mode);
    }
  };

  // Touch / On-screen Control handlers
  const handleSteer = useCallback((x: number, y: number) => {
    if (engineRef.current) {
      engineRef.current.setSteering(y, x);
    }
  }, []);

  const handleFireChange = useCallback((firing: boolean) => {
    if (engineRef.current) {
      engineRef.current.setFiring(firing);
    }
  }, []);

  const handleBoostChange = useCallback((boosting: boolean) => {
    if (engineRef.current) {
      engineRef.current.setBoost(boosting);
    }
  }, []);

  const handleBrakeChange = useCallback((braking: boolean) => {
    if (engineRef.current) {
      engineRef.current.setBrake(braking);
    }
  }, []);

  const handleSpecialManeuver = useCallback((type: 'UTURN' | 'SOMERSAULT' | 'BARREL_ROLL') => {
    if (engineRef.current) {
      engineRef.current.triggerSpecialManeuver(type);
    }
  }, []);

  // Desktop Keyboard Input Loop
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = true;

      if (!engineRef.current) return;

      if (e.code === 'KeyE') {
        engineRef.current.triggerSpecialManeuver('UTURN');
      } else if (e.code === 'KeyQ') {
        engineRef.current.triggerSpecialManeuver('SOMERSAULT');
      } else if (e.code === 'KeyR') {
        engineRef.current.triggerSpecialManeuver('BARREL_ROLL');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Keyboard poll interval
    const interval = setInterval(() => {
      if (!engineRef.current || gameState !== 'PLAYING') return;

      const keys = keysPressed.current;
      let pitch = 0;
      let yaw = 0;

      if (keys['KeyW'] || keys['ArrowUp']) pitch += 1;
      if (keys['KeyS'] || keys['ArrowDown']) pitch -= 1;
      if (keys['KeyA'] || keys['ArrowLeft']) yaw -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) yaw += 1;

      // Inverted flight pitch convention (push up = dive, pull down = climb)
      // or standard
      engineRef.current.setSteering(pitch, yaw);

      const isFiring = !!keys['Space'];
      engineRef.current.setFiring(isFiring);

      const isBoosting = !!(keys['ShiftLeft'] || keys['ShiftRight']);
      engineRef.current.setBoost(isBoosting);

      const isBraking = !!(keys['ControlLeft'] || keys['KeyB']);
      engineRef.current.setBrake(isBraking);
    }, 1000 / 60);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      clearInterval(interval);
    };
  }, [gameState]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (engineRef.current) {
        engineRef.current.destroy();
      }
    };
  }, []);

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden select-none font-rajdhani">
      {/* 3D Canvas Mount Point */}
      <div
        ref={canvasContainerRef}
        id="game-canvas"
        className={`absolute inset-0 z-0 ${gameState === 'MENU' ? 'hidden' : 'block'}`}
      />

      {/* CRT Scanline Overlay */}
      <div className="absolute inset-0 crt-overlay pointer-events-none z-10 opacity-40" />

      {/* Main Menu */}
      {gameState === 'MENU' && (
        <div className="absolute inset-0 z-20">
          <MainMenu
            onStartMode={handleSelectMode}
            walletBalance={walletBalance}
            walletAddress={walletAddress}
            isConnectingWallet={isConnectingWallet}
            onConnectWallet={handleConnectWallet}
          />
        </div>
      )}

      {/* Web3 Smart Contract Confirmation Modal */}
      {gameState === 'WLD_TX_PENDING' && (
        <Web3Modal
          onSuccess={handleWeb3TxConfirmed}
          onCancel={() => setGameState('MENU')}
          walletBalance={walletBalance ?? 0}
        />
      )}

      {/* Strict 8-Human PvP Waiting Lobby */}
      {gameState === 'PVP_LOBBY' && paymentProof && (
        <PvpLobbyModal
          paymentProof={paymentProof}
          walletAddress={walletAddress}
          onMatchStart={handlePvpMatchStart}
          onCancel={() => setGameState('MENU')}
        />
      )}

      {/* In-Game Sci-Fi Arcade HUD Overlay */}
      {gameState === 'PLAYING' && (
        <HUD
          mode={mode}
          stats={stats}
          participants={participants}
          onSteer={handleSteer}
          onFireChange={handleFireChange}
          onBoostChange={handleBoostChange}
          onBrakeChange={handleBrakeChange}
          onSpecialManeuver={handleSpecialManeuver}
          onExitToMenu={handleExitToMenu}
        />
      )}

      {/* Victory or Defeat Modal */}
      {(gameState === 'GAME_OVER' || gameState === 'VICTORY') && (
        <GameOverModal
          won={gameState === 'VICTORY'}
          rank={gameResult.rank}
          kills={gameResult.kills}
          mode={mode}
          onRestart={handleRestart}
          onMainMenu={handleExitToMenu}
        />
      )}
    </div>
  );
}
