import { NextResponse } from 'next/server';
import {
  getOrCreateCustomerProfile,
  listCustomerOrders,
  updateCustomerProfile,
} from '@ofs/demo-db';
import type { SavedAddress } from '@ofs/types';
import { verifyCustomerSession } from '../../../lib/customer-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await verifyCustomerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [customer, orders] = await Promise.all([
    getOrCreateCustomerProfile({
      uid: session.uid,
      email: session.email,
      name: session.name,
    }),
    listCustomerOrders(session.uid, session.email),
  ]);

  return NextResponse.json({
    mode: session.mode,
    customer,
    orders,
  });
}

export async function PATCH(req: Request) {
  const session = await verifyCustomerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      addresses?: SavedAddress[];
    };

    const updated = await updateCustomerProfile(session.uid, {
      ...(body.name !== undefined ? { name: body.name.trim() } : {}),
      ...(body.phone !== undefined ? { phone: body.phone.trim() } : {}),
      ...(Array.isArray(body.addresses) ? { addresses: body.addresses } : {}),
    });

    if (!updated) {
      return NextResponse.json(
        { error: 'Customer profile not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ customer: updated });
  } catch (err) {
    console.error('[storefront/api/account] PATCH failed:', err);
    return NextResponse.json(
      { error: 'Failed to update customer profile' },
      { status: 500 }
    );
  }
}
