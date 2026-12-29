import { NextResponse, type NextRequest } from 'next/server';

// Backend ka pata (Vercel par backend project ka URL)
const BACKEND_URL = (
  process.env.BACKEND_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:5000'
).replace(/\/+$/, '');

// Backend ke saath khufiya chabi (sirf server par, browser kabhi nahi dekhta)
const PROXY_SECRET = process.env.PROXY_SECRET ?? '';

const SESSION_COOKIE = 'rc_session'; // GitHub se login
const GUEST_COOKIE = 'rc_guest'; // "Continue as guest" dabaya

// Asli user ki IP: Vercel x-forwarded-for khud likhta hai (user badal nahi sakta)
function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip') || '127.0.0.1';
}

// /api/* : backend tak pohanchao, saath asli IP aur chabi
function proxyToBackend(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const target = new URL(`${BACKEND_URL}${pathname}${search}`);

  const headers = new Headers(request.headers);
  headers.delete('x-repocity-proxy-key'); // user khud yeh header na bhej sake
  headers.delete('x-repocity-client-ip');
  headers.set('x-repocity-client-ip', clientIp(request));
  if (PROXY_SECRET) headers.set('x-repocity-proxy-key', PROXY_SECRET);

  return NextResponse.rewrite(target, { request: { headers } });
}

// Pages: na login hai, na guest chuna, to pehle login page dikhao
function loginGate(request: NextRequest) {
  const hasSession = request.cookies.has(SESSION_COOKIE);
  const isGuest = request.cookies.get(GUEST_COOKIE)?.value === '1';

  if (hasSession || isGuest) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const loginUrl = new URL('/login', request.url);
  const returnTo = `${pathname}${search}`;

  if (returnTo !== '/') loginUrl.searchParams.set('returnTo', returnTo);
  return NextResponse.redirect(loginUrl);
}

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/')) return proxyToBackend(request);
  return loginGate(request);
}

export const config = {
  matcher: [
    '/api/:path*',
    '/city/:path*', // repo ke naam mein "." ho sakta hai (vercel/next.js), is liye alag se
    // Baqi pages: login page, Next.js ki files aur public files (naam mein ".") chhor kar
    '/((?!api|login|city|_next/static|_next/image|.*\\..*).*)',
  ],
};
