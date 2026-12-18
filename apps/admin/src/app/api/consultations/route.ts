import { NextResponse } from 'next/server';
import { updateConsultationStatus } from '@ofs/demo-db';
import type { ConsultationRequest } from '@ofs/types';
import { verifyAdminRequest } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request) {
  const session = await verifyAdminRequest();
  if (!session.authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as {
    id?: string;
    status?: ConsultationRequest['status'];
  };
  if (!body.id || !body.status) {
    return NextResponse.json(
      { error: 'Consultation id and status required' },
      { status: 400 }
    );
  }
  const item = await updateConsultationStatus(body.id, body.status);
  if (!item) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  return NextResponse.json({ consultation: item });
}
