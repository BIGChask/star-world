const APP_ID =
  process.env.NEXT_PUBLIC_WLD_APP_ID || 'app_c6d2427dfc745ce26c0a8b431617bc81';
const RECIPIENT_ADDRESS =
  process.env.WLD_RECIPIENT_ADDRESS || '0xfB40e86e3c9DB8955f28F941e3b636b92fb0F440';
const DEV_PORTAL_API_KEY = process.env.DEV_PORTAL_API_KEY || '';

// 1 WLD = 10^18 wei
const MIN_WLD_AMOUNT_WEI = BigInt('1000000000000000000');

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const transactionId = body.transactionId || body.transaction_id;
    const reference = body.reference;

    if (!transactionId || !reference) {
      return res.status(400).json({
        success: false,
        error: 'Missing transactionId or reference',
      });
    }

    const headers: Record<string, string> = {};
    if (DEV_PORTAL_API_KEY) {
      headers.Authorization = `Bearer ${DEV_PORTAL_API_KEY}`;
    }

    const verifyUrl = `https://developer.worldcoin.org/api/v2/minikit/transaction/${encodeURIComponent(
      transactionId
    )}?app_id=${encodeURIComponent(APP_ID)}&type=payment`;

    const response = await fetch(verifyUrl, { method: 'GET', headers });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(502).json({
        success: false,
        error: `World Developer Portal verification failed (${response.status})`,
        details: errorText,
      });
    }

    const tx = await response.json();

    if (tx.reference !== reference) {
      return res.status(400).json({
        success: false,
        error: 'Payment reference mismatch',
      });
    }

    if (
      tx.to &&
      tx.to.toLowerCase() !== RECIPIENT_ADDRESS.toLowerCase()
    ) {
      return res.status(400).json({
        success: false,
        error: 'Recipient wallet mismatch',
      });
    }

    if (tx.token_amount) {
      try {
        if (BigInt(tx.token_amount) < MIN_WLD_AMOUNT_WEI) {
          return res.status(400).json({
            success: false,
            error: 'Insufficient payment amount',
          });
        }
      } catch {
        // Ignore non-integer formatting if returned differently
      }
    }

    if (tx.transaction_status === 'failed') {
      return res.status(400).json({
        success: false,
        error: 'Transaction failed on-chain',
      });
    }

    return res.status(200).json({
      success: true,
      transactionId: tx.transaction_id || transactionId,
      transactionHash: tx.transaction_hash || null,
      status: tx.transaction_status || 'pending',
      reference: tx.reference,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Internal verification error',
    });
  }
}
