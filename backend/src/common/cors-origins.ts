const DEFAULT_ORIGIN = 'http://localhost:5173';

// CORS_ORIGIN may be one origin or a comma-separated list (custom domain, vercel.app, localhost).
// Each is trimmed and any trailing slash removed, since the browser's Origin header has none.
export function parseCorsOrigins(value: string | undefined): string[] {
  const origins = (value ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin.length > 0);
  return origins.length > 0 ? origins : [DEFAULT_ORIGIN];
}
