import { NextResponse } from 'next/server';
import { createConsultation } from '@ofs/demo-db';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      goal?: string;
      message?: string;
    };
    if (!body.name?.trim() || !body.phone?.trim()) {
      return NextResponse.json(
        { error: 'Name and mobile number are required.' },
        { status: 400 }
      );
    }

    const consultation = await createConsultation({
      name: body.name.trim(),
      phone: body.phone.trim(),
      goal: body.goal?.trim() || 'General Nutrition',
      message: body.message?.trim() || '',
    });

    return NextResponse.json({ consultation }, { status: 201 });
  } catch (err) {
    console.error('[storefront/api/consultations] POST failed:', err);
    return NextResponse.json(
      { error: 'Failed to submit consultation request' },
      { status: 500 }
    );
  }
}
