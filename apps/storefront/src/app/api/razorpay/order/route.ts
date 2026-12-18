import { NextResponse } from 'next/server';
import { InvalidOrderItemError, resolveTrustedOrderItems } from '@ofs/demo-db';
import type { CartItem, FulfillmentType } from '@ofs/types';
import { calculateCartTotals } from '@ofs/utils';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      amount?: number;
      receipt?: string;
      promoCode?: string;
      fulfillment?: FulfillmentType;
      items?: Pick<CartItem, 'productId' | 'sku' | 'quantity'>[];
    };

    let payableAmount = Number(body.amount) || 0;
    if (Array.isArray(body.items) && body.items.length > 0) {
      const trustedItems = await resolveTrustedOrderItems(body.items);
      const fulfillment: FulfillmentType =
        body.fulfillment === 'pickup' ? 'pickup' : 'delivery';
      const totals = calculateCartTotals(
        trustedItems,
        body.promoCode,
        fulfillment
      );
      payableAmount = totals.total;
    }

    const amountInPaise = Math.max(100, Math.round(payableAmount * 100));
    const receipt = body.receipt || `ofs_rcpt_${Date.now()}`;

    const keyId = (process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '').trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();

    if (keyId.startsWith('rzp_live_')) {
      return NextResponse.json(
        {
          error:
            'Razorpay Live keys are disabled. Configure Razorpay Test Mode (rzp_test_*) or leave unset for local demo gateway.',
        },
        { status: 400 }
      );
    }

    if (keyId.startsWith('rzp_test_') && keySecret) {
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
          { error: `Razorpay Test order creation failed: ${text}` },
          { status: 502 }
        );
      }
      const order = await rzpRes.json();
      return NextResponse.json({ mode: 'live', testMode: true, keyId, order });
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
    if (err instanceof InvalidOrderItemError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error('[storefront/api/razorpay/order] POST failed:', err);
    return NextResponse.json(
      { error: 'Unable to initialize Razorpay checkout' },
      { status: 500 }
    );
  }
}
