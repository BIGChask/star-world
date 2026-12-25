import crypto from 'node:crypto';

const RECIPIENT_ADDRESS =
  process.env.WLD_RECIPIENT_ADDRESS || '0x80ced0841852c5f7766a039b12f609b7cf23a7e0';

export default function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const id = crypto.randomUUID().replace(/-/g, '');

  return res.status(200).json({
    id,
    to: RECIPIENT_ADDRESS,
    amountWld: 1,
  });
}
