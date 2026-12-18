import { NextResponse } from 'next/server';
import { createOrder, listOrders } from '@ofs/demo-db';
import type { CartItem, FulfillmentType, PaymentMethod } from '@ofs/types';
import { calculateCartTotals } from '@ofs/utils';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = (searchParams.get('phone') || '').replace(/\D/g, '').slice(-10);
    const email = (searchParams.get('email') || '').trim().toLowerCase();

    if (!phone && !email) {
      return NextResponse.json({ orders: [] });
    }

    const allOrders = await listOrders();
    const matched = allOrders.filter((o) => {
      const orderPhone = (o.phone || '').replace(/\D/g, '').slice(-10);
      const orderEmail = (o.email || '').trim().toLowerCase();
      return (phone && orderPhone === phone) || (email && orderEmail === email);
    });

    return NextResponse.json({ orders: matched });
  } catch (err) {
    console.error('[storefront/api/orders] GET failed:', err);
    return NextResponse.json(
      { error: 'Failed to look up orders' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      customerName?: string;
      phone?: string;
      email?: string;
      fulfillment?: FulfillmentType;
      address?: string;
      city?: string;
      pincode?: string;
      paymentMethod?: PaymentMethod;
      paymentStatus?: 'paid' | 'pending' | 'pay_at_store';
      razorpayOrderId?: string;
      razorpayPaymentId?: string;
      promoCode?: string;
      items?: CartItem[];
    };

    if (!body.customerName?.trim() || !body.phone?.trim() || !body.items?.length) {
      return NextResponse.json(
        { error: 'Customer name, mobile number, and at least one item are required.' },
        { status: 400 }
      );
    }

    const fulfillment: FulfillmentType =
      body.fulfillment === 'pickup' ? 'pickup' : 'delivery';
    const totals = calculateCartTotals(body.items, body.promoCode, fulfillment);

    const order = await createOrder({
      customerName: body.customerName.trim(),
      phone: body.phone.trim(),
      email: body.email?.trim() || undefined,
      fulfillment,
      address: body.address?.trim() || undefined,
      city: body.city?.trim() || undefined,
      pincode: body.pincode?.trim() || undefined,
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
      promoCode: body.promoCode?.trim().toUpperCase() || undefined,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      shippingFee: totals.shippingFee,
      total: totals.total,
      items: body.items,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error('[storefront/api/orders] POST failed:', err);
    return NextResponse.json(
      { error: 'Failed to place order' },
      { status: 500 }
    );
  }
}
