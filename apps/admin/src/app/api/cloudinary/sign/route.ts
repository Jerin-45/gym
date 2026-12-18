import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function POST() {
  const session = await verifyAdminRequest();
  if (!session.authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({
      configured: false,
      message:
        'Cloudinary keys not configured; using local /images/* static packshots.',
    });
  }

  const timestamp = Math.round(Date.now() / 1000);
  const folder = 'ofs-supplements';
  const paramsToSign = uploadPreset
    ? `folder=${folder}&timestamp=${timestamp}&upload_preset=${uploadPreset}${apiSecret}`
    : `folder=${folder}&timestamp=${timestamp}${apiSecret}`;

  const signature = crypto
    .createHash('sha1')
    .update(paramsToSign)
    .digest('hex');

  return NextResponse.json({
    configured: true,
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    uploadPreset,
  });
}
