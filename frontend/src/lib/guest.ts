// "Continue as guest" ki yaad: browser band karne tak (session cookie)
const GUEST_COOKIE = 'rc_guest';

export function rememberGuest(): void {
  document.cookie = `${GUEST_COOKIE}=1; path=/; samesite=lax`;
}

export function forgetGuest(): void {
  document.cookie = `${GUEST_COOKIE}=; path=/; max-age=0; samesite=lax`;
}
