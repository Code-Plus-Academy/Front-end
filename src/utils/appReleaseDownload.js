export function formatFileSize(value) {
  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Size unavailable';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return (bytes / (1024 ** index)).toFixed(index === 0 ? 0 : 1) + ' ' + units[index];
}

export function formatPublishedDate(value, locale = 'en-IN') {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export function isSafeDownloadUrl(value, production = process.env.NODE_ENV === 'production') {
  try {
    const url = new URL(String(value));
    if (url.username || url.password) return false;
    if (production) return url.protocol === 'https:';
    return url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
  } catch (_) {
    return false;
  }
}

export function buildDownloadEndpoint(apiBaseUrl, versionCode, production = process.env.NODE_ENV === 'production') {
  const code = Number(versionCode);
  if (!Number.isSafeInteger(code) || code <= 0) throw new Error('INVALID_VERSION_CODE');
  const url = new URL(String(apiBaseUrl).replace(/\/+$/, '') + '/v1/app-releases/android/' + encodeURIComponent(String(code)) + '/download');
  if (!isSafeDownloadUrl(url.toString(), production)) throw new Error('UNSAFE_DOWNLOAD_ENDPOINT');
  return url.toString();
}

export function androidRequirement(minSdk) {
  const sdk = Number(minSdk);
  return Number.isSafeInteger(sdk) && sdk > 0 ? 'Android API level ' + sdk + ' or later' : 'Android version requirement unavailable';
}
