import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import {
  getOrCreateCustomerProfile,
  listCustomerOrders,
} from '@ofs/demo-db';
import { verifyCustomerSession } from '../../lib/customer-auth';
import {
  StorefrontHeader,
  StorefrontFooter,
} from '../../components/StorefrontChrome';
import { AccountDashboard } from '../../components/AccountDashboard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Account | Olympia Fitness Solution (OFS) Madurai',
};

export default async function AccountPage() {
  const session = await verifyCustomerSession();
  if (!session) {
    redirect('/login?next=/account');
  }

  let customer = {
    uid: session.uid,
    name: session.name,
    email: session.email,
    phone: '',
    addresses: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  } as Awaited<ReturnType<typeof getOrCreateCustomerProfile>>;
  let orders: Awaited<ReturnType<typeof listCustomerOrders>> = [];

  try {
    const [loadedCustomer, loadedOrders] = await Promise.all([
      getOrCreateCustomerProfile({
        uid: session.uid,
        email: session.email,
        name: session.name,
      }),
      listCustomerOrders(session.uid, session.email),
    ]);
    customer = loadedCustomer;
    orders = loadedOrders;
  } catch (err) {
    console.error('[storefront/account] Failed to load customer profile/orders:', err);
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#101010]">
      <StorefrontHeader />
      <main className="flex-1">
        <AccountDashboard
          initialCustomer={customer}
          initialOrders={orders}
          authMode={session.mode}
        />
      </main>
      <StorefrontFooter />
    </div>
  );
}
