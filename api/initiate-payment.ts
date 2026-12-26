import crypto from 'node:crypto';

const RECIPIENT_ADDRESS =
  process.env.WLD_RECIPIENT_ADDRESS || '0xfB40e86e3c9DB8955f28F941e3b636b92fb0F440';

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
