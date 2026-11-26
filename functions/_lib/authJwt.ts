import type { AppAEnv } from './cors.ts';

export interface VerifiedStaffClaims {
  sub: string;
  username: string;
  fullName: string;
  role: 'OWNER' | 'MANAGER' | 'STAFF';
  sid?: string;
  deviceId?: string;
  deviceLabel?: string;
  iat: number;
  exp: number;
}

export class AdminAuthError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'AdminAuthError';
    this.status = status;
    this.code = code;
  }
}

const DEFAULT_DEV_JWT_FALLBACK = 'raakky-dev-only-jwt-secret-key';

function getSecret(env?: AppAEnv): string {
  const configured = env?.JWT_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (env?.ENVIRONMENT === 'production') {
    throw new AdminAuthError('Server JWT configuration missing', 500, 'SERVER_AUTH_MISCONFIGURED');
  }
  return DEFAULT_DEV_JWT_FALLBACK;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPasswordPbkdf2(password: string): Promise<{ hash: string; salt: string }> {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = bytesToHex(saltBytes);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new TextEncoder().encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return {
    salt,
    hash: `pbkdf2$${bytesToHex(new Uint8Array(derived))}`,
  };
}

export async function verifyPasswordAgainstRecord(
  password: string,
  storedHash: string,
  salt: string
): Promise<{ valid: boolean; needsUpgrade: boolean }> {
  if (!password || !storedHash) return { valid: false, needsUpgrade: false };

  if (storedHash.startsWith('pbkdf2$')) {
    const expectedHex = storedHash.slice('pbkdf2$'.length);
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derived = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: new TextEncoder().encode(salt),
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    const actualHex = bytesToHex(new Uint8Array(derived));
    return { valid: constantTimeEqual(actualHex, expectedHex), needsUpgrade: false };
  }

  if (salt) {
    const digestBuf = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(`${salt}:${password}`)
    );
    const shaHex = bytesToHex(new Uint8Array(digestBuf));
    if (constantTimeEqual(shaHex, storedHash)) {
      return { valid: true, needsUpgrade: true };
    }
  }

  // Backward-compatible transition support for initial plaintext seed rows before migration/password change
  if (storedHash === password) {
    return { valid: true, needsUpgrade: true };
  }

  return { valid: false, needsUpgrade: false };
}

function base64UrlEncodeBytes(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecodeToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function base64UrlEncodeJson(obj: unknown): string {
  return base64UrlEncodeBytes(new TextEncoder().encode(JSON.stringify(obj)));
}

async function importHmacKey(secret: string, usage: 'sign' | 'verify'): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    [usage]
  );
}

export async function signAdminJwt(
  staff: {
    id: string;
    username: string;
    fullName: string;
    role: 'OWNER' | 'MANAGER' | 'STAFF';
    sid?: string;
    deviceId?: string;
    deviceLabel?: string;
  },
  env?: AppAEnv,
  ttlSeconds = 7 * 24 * 60 * 60
): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncodeJson({ alg: 'HS256', typ: 'JWT' });
  const payloadObj: VerifiedStaffClaims = {
    sub: staff.id,
    username: staff.username,
    fullName: staff.fullName,
    role: staff.role,
    iat: nowSec,
    exp: nowSec + ttlSeconds,
  };
  if (staff.sid) payloadObj.sid = staff.sid;
  if (staff.deviceId) payloadObj.deviceId = staff.deviceId;
  if (staff.deviceLabel) payloadObj.deviceLabel = staff.deviceLabel;

  const payload = base64UrlEncodeJson(payloadObj);
  const signingInput = `${header}.${payload}`;
  const key = await importHmacKey(getSecret(env), 'sign');
  const sigBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(signingInput)
  );
  const signature = base64UrlEncodeBytes(new Uint8Array(sigBuffer));
  return `${signingInput}.${signature}`;
}

export async function verifyAdminRequest(
  request: Request,
  env?: AppAEnv
): Promise<VerifiedStaffClaims> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AdminAuthError('Missing Bearer authentication token', 401, 'MISSING_ADMIN_TOKEN');
  }

  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new AdminAuthError('Malformed admin token', 401, 'INVALID_ADMIN_TOKEN');
  }

  const [headerB64, payloadB64, sigB64] = parts;
  let header: { alg?: string };
  let claims: VerifiedStaffClaims;

  try {
    header = JSON.parse(new TextDecoder().decode(base64UrlDecodeToBytes(headerB64)));
    claims = JSON.parse(new TextDecoder().decode(base64UrlDecodeToBytes(payloadB64)));
  } catch {
    throw new AdminAuthError('Unparseable admin token', 401, 'INVALID_ADMIN_TOKEN');
  }

  if (header.alg !== 'HS256') {
    throw new AdminAuthError('Unsupported JWT signing algorithm', 401, 'INVALID_ADMIN_ALG');
  }

  const key = await importHmacKey(getSecret(env), 'verify');
  const providedSig = base64UrlDecodeToBytes(sigB64);
  const isValidSig = await crypto.subtle.verify(
    'HMAC',
    key,
    providedSig as BufferSource,
    new TextEncoder().encode(`${headerB64}.${payloadB64}`)
  );

  if (!isValidSig) {
    throw new AdminAuthError('Invalid admin token signature', 401, 'INVALID_ADMIN_SIGNATURE');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!claims.sub || !claims.exp || claims.exp <= nowSec) {
    throw new AdminAuthError('Session expired. Please sign in again.', 401, 'ADMIN_TOKEN_EXPIRED');
  }

  return claims;
}
