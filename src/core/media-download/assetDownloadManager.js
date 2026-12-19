'use strict';

/**
 * FocusGram Web Resumable Private Asset Download Manager (A6).
 * Supports HTTP Range / If-Range verification against ETag or versionId,
 * SHA-256 integrity validation, and rejects direct raw S3 URLs.
 */

export function assertAuthorizedDeliveryUrl(url) {
  let parsed;
  try {
    parsed = new URL(String(url || '').trim());
  } catch {
    throw new Error('DELIVERY_URL_INVALID');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('DELIVERY_URL_HTTPS_REQUIRED');
  }
  if (/\.s3[.-][a-z0-9-]+\.amazonaws\.com$/i.test(parsed.hostname) || parsed.hostname.endsWith('.s3.amazonaws.com')) {
    throw new Error('RAW_S3_DELIVERY_URL_FORBIDDEN');
  }
  return parsed.href;
}

export async function sha256HexFromBuffer(arrayBuffer) {
  const digest = await crypto.subtle.digest('SHA-256', arrayBuffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function downloadWithRangeResume({
  deliveryUrl,
  expectedSha256 = null,
  ifRange = null,
  startByte = 0,
  fetchImpl = fetch,
}) {
  const safeUrl = assertAuthorizedDeliveryUrl(deliveryUrl);
  const headers = {};
  if (startByte > 0) {
    headers.Range = `bytes=${startByte}-`;
    if (ifRange) headers['If-Range'] = ifRange;
  }

  const res = await fetchImpl(safeUrl, {
    method: 'GET',
    credentials: 'include',
    headers,
  });
  if (!res.ok && res.status !== 206) {
    throw new Error(`ASSET_DOWNLOAD_FAILED_HTTP_${res.status}`);
  }

  const data = await res.arrayBuffer();
  const isPartial = res.status === 206;
  if (!isPartial && expectedSha256) {
    const actualSha256 = await sha256HexFromBuffer(data);
    if (actualSha256.toLowerCase() !== String(expectedSha256).toLowerCase()) {
      throw new Error('ASSET_DOWNLOAD_CHECKSUM_MISMATCH');
    }
  }

  return {
    data,
    status: res.status,
    resumed: isPartial,
    etag: res.headers?.get?.('etag') || null,
    contentRange: res.headers?.get?.('content-range') || null,
  };
}
