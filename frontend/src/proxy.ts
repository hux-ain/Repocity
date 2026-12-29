import { NextResponse, type NextRequest } from 'next/server';

// Yeh cookies backend aur login page lagate hain
const SESSION_COOKIE = 'rc_session'; // GitHub se login
const GUEST_COOKIE = 'rc_guest'; // "Continue as guest" dabaya

// Har page se pehle: na login hai, na guest chuna, to pehle login page dikhao
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has(SESSION_COOKIE);
  const isGuest = request.cookies.get(GUEST_COOKIE)?.value === '1';

  if (hasSession || isGuest) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  const loginUrl = new URL('/login', request.url);
  const returnTo = `${pathname}${search}`;

  if (returnTo !== '/') loginUrl.searchParams.set('returnTo', returnTo);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // API, login page, Next.js ki apni files aur public files (jin ke naam mein "." ho) par nahi chalta
  matcher: ['/((?!api|login|_next/static|_next/image|.*\\..*).*)'],
};
