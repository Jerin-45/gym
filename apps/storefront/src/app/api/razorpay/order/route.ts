import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { amount?: number; receipt?: string };
    const amountInPaise = Math.max(100, Math.round((body.amount || 0) * 100));
    const receipt = body.receipt || `ofs_rcpt_${Date.now()}`;

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (keyId && keySecret) {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: 'INR',
          receipt,
        }),
      });
      if (!rzpRes.ok) {
        const text = await rzpRes.text();
        return NextResponse.json(
          { error: `Razorpay order creation failed: ${text}` },
          { status: 502 }
        );
      }
      const order = await rzpRes.json();
      return NextResponse.json({ mode: 'live', keyId, order });
    }

    // Demo fallback when Razorpay keys are not configured
    return NextResponse.json({
      mode: 'demo',
      keyId: null,
      order: {
        id: `order_demo_${Date.now()}`,
        amount: amountInPaise,
        currency: 'INR',
        receipt,
      },
    });
  } catch (err) {
    console.error('[storefront/api/razorpay/order] POST failed:', err);
    return NextResponse.json(
      { error: 'Unable to initialize Razorpay checkout' },
      { status: 500 }
    );
  }
}
