export interface AppAEnv {
  DB?: any;
  JWT_SECRET?: string;
  ENVIRONMENT?: string;
  STORE_PHONE?: string;
  STORE_CITY?: string;
  STORE_PINCODE?: string;
  ALLOWED_ORIGINS?: string;
}

const DEFAULT_ALLOWED_ORIGINS = new Set<string>([
  'https://raakky-app-a.pages.dev',
  'https://raakky-app-b.pages.dev',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:4173',
  'http://localhost:4174',
  'http://localhost:8787',
  'http://localhost:8788',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5175',
  'http://127.0.0.1:8787',
  'http://127.0.0.1:8788',
]);

const PAGES_PREVIEW_REGEX = /^https:\/\/[a-z0-9-]+\.raakky-app-[ab]\.pages\.dev$/i;

export function getAllowedOrigins(env?: AppAEnv): Set<string> {
  const allowed = new Set<string>(DEFAULT_ALLOWED_ORIGINS);
  if (env?.ALLOWED_ORIGINS) {
    for (const part of env.ALLOWED_ORIGINS.split(',')) {
      const trimmed = part.trim().replace(/\/+$/, '');
      if (trimmed) allowed.add(trimmed);
    }
  }
  return allowed;
}

export function isOriginAllowed(origin: string | null, env?: AppAEnv): boolean {
  if (!origin) return true;
  const normalized = origin.trim().replace(/\/+$/, '');
  if (PAGES_PREVIEW_REGEX.test(normalized)) {
    return true;
  }
  return getAllowedOrigins(env).has(normalized);
}

export function buildCorsHeaders(request: Request, env?: AppAEnv): Record<string, string> {
  const origin = request.headers.get('Origin');
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Operator-Label, X-Device-Id',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
    'X-Content-Type-Options': 'nosniff',
  };

  if (origin && isOriginAllowed(origin, env)) {
    headers['Access-Control-Allow-Origin'] = origin.trim().replace(/\/+$/, '');
  }

  return headers;
}

export function jsonResponse(
  request: Request,
  env: AppAEnv | undefined,
  data: unknown,
  status = 200
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...buildCorsHeaders(request, env),
    },
  });
}

export function errorResponse(
  request: Request,
  env: AppAEnv | undefined,
  message: string,
  status = 400,
  code?: string
): Response {
  return jsonResponse(
    request,
    env,
    code ? { error: message, code } : { error: message },
    status
  );
}
