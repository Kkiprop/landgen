import { NextRequest, NextResponse } from 'next/server';

import { promises as fs } from 'fs';
import path from 'path';
import { getUserFromRequest, getUserImages } from '../_lib/user-images';
import { getLanderCollection } from '../../../../lib/mongo';

// Store uploads outside public directory for security
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

export async function GET(req: NextRequest, { params }: { params: { imageId: string } }) {
  // Authenticate user from session cookie
  const user = await getUserFromRequest(req);
  if (!user) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const { imageId } = params;
  if (!imageId) {
    return new NextResponse('Image ID required', { status: 400 });
  }

  // Get user's images metadata from user document
  const userImages = await getUserImages(user.id);
  const imageMeta = userImages.find(img => img.id === imageId);
  if (!imageMeta) {
    return new NextResponse('Not found', { status: 404 });
  }

  // Build file path
  const filePath = path.join(UPLOADS_DIR, imageMeta.filename);
  try {
    const fileBuffer = await fs.readFile(filePath);
    // Set appropriate content type (default to octet-stream)
    const contentType = imageMeta.mimetype || 'application/octet-stream';
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${imageMeta.filename}"`,
      },
    });
  } catch (err) {
    return new NextResponse('File not found', { status: 404 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { imageId: string } }) {
  const user = await getUserFromRequest(req);
  if (!user) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const { imageId } = params;
  if (!imageId) {
    return new NextResponse('Image ID required', { status: 400 });
  }

  const userImages = await getUserImages(user.id);
  const imageMeta = userImages.find((img) => img.id === imageId);
  if (!imageMeta) {
    return new NextResponse('Not found', { status: 404 });
  }

  const filePath = path.join(UPLOADS_DIR, imageMeta.filename);
  try {
    await fs.unlink(filePath);
  } catch (err: any) {
    if (err?.code !== 'ENOENT') {
      return new NextResponse('Failed to delete file', { status: 500 });
    }
  }

  const collection = await getLanderCollection();
  await collection.updateOne(
    { id: user.id },
    {
      $set: {
        images: userImages.filter((img) => img.id !== imageId),
        updatedAt: new Date().toISOString(),
      },
    }
  );

  return NextResponse.json({ ok: true });
}
