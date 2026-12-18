import { verifyAdminRequest } from '../lib/auth';
import { AdminPortal } from '../components/AdminPortal';

export const dynamic = 'force-dynamic';

export default async function AdminHomePage() {
  const session = await verifyAdminRequest();
  return (
    <AdminPortal
      initialAuthenticated={session.authenticated}
      initialEmail={session.email}
    />
  );
}
