import { NextRequest, NextResponse } from 'next/server';
import { getAdminCookieName } from '../../../../../../lib/site-admin';

interface RouteContext {
  params: { id: string };
}

export async function POST(_req: NextRequest, { params }: RouteContext) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: getAdminCookieName(params.id),
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 0,
  });
  return response;
}
