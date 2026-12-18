import { NextResponse } from 'next/server';
import {
  InsufficientStockError,
  InvalidOrderItemError,
  createIdempotentOrder,
  listCustomerOrders,
  resolveTrustedOrderItems,
} from '@ofs/demo-db';
import type { CartItem, FulfillmentType, PaymentMethod } from '@ofs/types';
import {
  calculateCartTotals,
  isValidEmail,
  isValidIndianMobile,
  isValidIndianPincode,
  normalizeIndianMobile,
} from '@ofs/utils';
import { verifyCustomerSession } from '../../../lib/customer-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const session = await verifyCustomerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const orderId = (searchParams.get('orderId') || '').trim().toUpperCase();
    const myOrders = await listCustomerOrders(session.uid, session.email);

    if (orderId) {
      const matched = myOrders.filter((o) => o.id.toUpperCase() === orderId);
      return NextResponse.json({ orders: matched });
    }

    return NextResponse.json({ orders: myOrders });
  } catch (err) {
    console.error('[storefront/api/orders] GET failed:', err);
    return NextResponse.json(
      { error: 'Failed to load orders' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const session = await verifyCustomerSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Authentication is required before placing an order.' },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      idempotencyKey?: string;
      customerName?: string;
      phone?: string;
      email?: string;
      fulfillment?: FulfillmentType;
      houseNumber?: string;
      street?: string;
      landmark?: string;
      address?: string;
      city?: string;
      state?: string;
      pincode?: string;
      paymentMethod?: PaymentMethod;
      paymentStatus?: 'paid' | 'pending' | 'pay_at_store';
      razorpayOrderId?: string;
      razorpayPaymentId?: string;
      promoCode?: string;
      items?: Pick<CartItem, 'productId' | 'sku' | 'quantity'>[];
    };

    const customerName = (body.customerName || '').trim();
    const rawPhone = (body.phone || '').trim();
    const normalizedPhone = normalizeIndianMobile(rawPhone);
    const customerEmail = (body.email || session.email || '').trim().toLowerCase();

    if (!customerName || customerName.length < 2) {
      return NextResponse.json(
        { error: 'Full name is required.' },
        { status: 400 }
      );
    }

    if (!isValidIndianMobile(rawPhone)) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian mobile number starting with 6-9.' },
        { status: 400 }
      );
    }

    if (!isValidEmail(customerEmail)) {
      return NextResponse.json(
        { error: 'Enter a valid email address.' },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: 'At least one item is required to place an order.' },
        { status: 400 }
      );
    }

    const fulfillment: FulfillmentType =
      body.fulfillment === 'pickup' ? 'pickup' : 'delivery';

    const houseNumber = (body.houseNumber || '').trim();
    const street = (body.street || '').trim();
    const landmark = (body.landmark || '').trim();
    const combinedAddress =
      (body.address || '').trim() ||
      [houseNumber, street, landmark ? `Near ${landmark}` : '']
        .filter(Boolean)
        .join(', ');
    const city = (body.city || '').trim();
    const state = (body.state || '').trim();
    const pincode = (body.pincode || '').trim();

    if (fulfillment === 'delivery') {
      if (!combinedAddress || !city || !state) {
        return NextResponse.json(
          {
            error:
              'Complete delivery address (house number, street, city, and state) is required.',
          },
          { status: 400 }
        );
      }
      if (!isValidIndianPincode(pincode)) {
        return NextResponse.json(
          { error: 'Enter a valid 6-digit Indian PIN code.' },
          { status: 400 }
        );
      }
    }

    // Recalculate unit prices, discounts, shipping, and final total strictly from server product data.
    const trustedItems = await resolveTrustedOrderItems(body.items);
    const totals = calculateCartTotals(trustedItems, body.promoCode, fulfillment);
    const cleanPromo = body.promoCode?.trim().toUpperCase() || undefined;

    const { order, duplicate } = await createIdempotentOrder({
      idempotencyKey: body.idempotencyKey,
      customerId: session.uid,
      customerName,
      phone: normalizedPhone,
      email: customerEmail,
      fulfillment,
      houseNumber: fulfillment === 'delivery' ? houseNumber || undefined : undefined,
      street: fulfillment === 'delivery' ? street || undefined : undefined,
      landmark: fulfillment === 'delivery' ? landmark || undefined : undefined,
      address: fulfillment === 'delivery' ? combinedAddress || undefined : undefined,
      city: fulfillment === 'delivery' ? city || undefined : undefined,
      state: fulfillment === 'delivery' ? state || undefined : undefined,
      pincode: fulfillment === 'delivery' ? pincode || undefined : undefined,
      paymentMethod: body.paymentMethod || 'upi',
      paymentStatus:
        body.paymentStatus ||
        (body.paymentMethod === 'cod'
          ? fulfillment === 'pickup'
            ? 'pay_at_store'
            : 'pending'
          : 'paid'),
      razorpayOrderId: body.razorpayOrderId,
      razorpayPaymentId: body.razorpayPaymentId,
      promoCode: totals.discountAmount > 0 ? cleanPromo : undefined,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      shippingFee: totals.shippingFee,
      total: totals.total,
      items: trustedItems,
    });

    return NextResponse.json(
      { order, duplicate },
      { status: duplicate ? 200 : 201 }
    );
  } catch (err) {
    if (err instanceof InsufficientStockError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    if (err instanceof InvalidOrderItemError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error('[storefront/api/orders] POST failed:', err);
    return NextResponse.json(
      { error: 'Failed to place order' },
      { status: 500 }
    );
  }
}
