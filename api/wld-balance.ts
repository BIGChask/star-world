import { createPublicClient, formatUnits, http, isAddress } from 'viem';

const WORLD_CHAIN_RPC =
  process.env.WORLD_CHAIN_RPC_URL || 'https://worldchain-mainnet.g.alchemy.com/public';

// Official WLD ERC-20 token contract on World Chain Mainnet (Chain ID 480)
const WLD_TOKEN_ADDRESS = '0x2cFc85d8E48F8EAB294be644d9E25C3030863003' as const;

const ERC20_BALANCE_ABI = [
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
] as const;

const client = createPublicClient({
  transport: http(WORLD_CHAIN_RPC),
});

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const address = String(req.query?.address || '').trim();
  if (!isAddress(address)) {
    return res.status(400).json({ error: 'Invalid wallet address' });
  }

  try {
    const rawBalance = await client.readContract({
      address: WLD_TOKEN_ADDRESS,
      abi: ERC20_BALANCE_ABI,
      functionName: 'balanceOf',
      args: [address],
    });

    const formatted = Number(formatUnits(rawBalance, 18));
    return res.status(200).json({
      address,
      balance: Math.round(formatted * 10000) / 10000,
    });
  } catch (error) {
    return res.status(502).json({
      error: error instanceof Error ? error.message : 'Failed to fetch World Chain balance',
    });
  }
}
