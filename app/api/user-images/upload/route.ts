import { NextRequest, NextResponse } from 'next/server';

import { join } from 'path';
import { promises as fs } from 'fs';
import { randomUUID } from 'crypto';

// POST: Accepts multipart/form-data with image file, returns public URL
export async function POST(req: NextRequest) {
  const contentType = req.headers.get('content-type') || '';
  if (!contentType.startsWith('multipart/form-data')) {
    return NextResponse.json({ error: 'Content-Type must be multipart/form-data' }, { status: 400 });
  }

  // Parse multipart form data
  const formData = await req.formData();
  const file = formData.get('file');
  if (!file || typeof file === 'string' || !('arrayBuffer' in file)) {
    return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = (file.name || '').split('.').pop() || 'jpg';
  const id = randomUUID();
  const filename = `${id}.${ext}`;
  const mimetype = file.type || 'application/octet-stream';
  const uploadPath = join(process.cwd(), 'uploads', filename); // store outside public
  await fs.mkdir(join(process.cwd(), 'uploads'), { recursive: true });
  await fs.writeFile(uploadPath, buffer);

  // Return metadata for secure access
  return NextResponse.json({ ok: true, id, filename, mimetype });
}
