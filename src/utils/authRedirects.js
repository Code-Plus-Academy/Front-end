/**
 * Remove legacy bearer/profile parameters before navigating to another app.
 * Authentication must be established through the HttpOnly session cookie or
 * an app-bound authorization-code exchange, never by copying credentials into
 * the destination URL.
 */
export function stripAuthCredentialsFromRedirect(target) {
  if (typeof target !== 'string' || !target.trim()) return target;
  try {
    const url = new URL(target);
    [
      'token',
      'access_token',
      'accessToken',
      'refresh_token',
      'refreshToken',
      'cpa_access_token',
      'focusgram_token',
      'user',
    ].forEach((key) => url.searchParams.delete(key));
    return url.toString();
  } catch {
    return target;
  }
}
