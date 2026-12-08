/**
 * Cloudflare Workers runtime stub for gRPC calls.
 * Workers do not support native HTTP/2 insecure TCP sockets or disk `.proto` loading,
 * so callers catch this error and serve their existing fallback response.
 */
export async function createTicket() {
  throw new Error('gRPC transport is unavailable in Cloudflare Workers runtime');
}

export async function getUserStanding() {
  throw new Error('gRPC transport is unavailable in Cloudflare Workers runtime');
}

export async function reportContent() {
  throw new Error('gRPC transport is unavailable in Cloudflare Workers runtime');
}
