import { type NextRequest } from 'next/server';
import { updateSession } from './src/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, manifest.json, sw.js, icon-*.png (PWA files)
     */
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|icon-.*|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
