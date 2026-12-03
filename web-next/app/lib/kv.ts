import { getCloudflareContext } from '@opennextjs/cloudflare';
import { cookies } from 'next/headers';

export type StoredUser = {
  id: string;
  provider: string;
  provider_user_id: string;
  username?: string | null;
  password_hash?: string | null;
  name: string;
  email?: string | null;
  avatar_url?: string | null;
  leaderboard_anonymous?: boolean;
  terms_version?: number | null;
  terms_accepted_at?: string | null;
  created_at: string;
  updated_at: string;
};

export type StoredSession = {
  token: string;
  user_id: string;
  expires_at: number;
  created_at: string;
};

export function newId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replaceAll('-', '')}`;
}

export async function kv() {
  const context = await getCloudflareContext({ async: true });
  const env = context.env as CloudflareEnv & { kv_git?: KVNamespace };
  const namespace = (env.KV ?? env.kv_git) as KVNamespace | undefined;
  if (!namespace) throw new Error('Missing Cloudflare KV binding');
  return namespace;
}

export async function getJson<T>(key: string): Promise<T | null> {
  const value = await (await kv()).get(key);
  return value ? (JSON.parse(value) as T) : null;
}

export async function putJson(key: string, value: unknown, options?: { expirationTtl?: number }) {
  await (await kv()).put(key, JSON.stringify(value), options);
}

export async function currentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get('omg_session')?.value;
  if (!token) return null;
  const session = await getJson<StoredSession>(`session:${token}`);
  if (!session || session.expires_at < Date.now()) return null;
  return getJson<StoredUser>(`user:${session.user_id}`);
}

export function publicUser(user: StoredUser) {
  const { password_hash: _passwordHash, ...safe } = user;
  return safe;
}

export async function requireUser() {
  const user = await currentUser();
  if (!user) throw new Response('Unauthorized', { status: 401 });
  return user;
}

function bytesToHex(bytes: Uint8Array) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function timingSafeEqualHex(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function derivePbkdf2Hex(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt as BufferSource, iterations: 100_000, hash: 'SHA-256' }, key, 256);
  return bytesToHex(new Uint8Array(bits));
}

export async function hashPassword(password: string) {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const hashHex = await derivePbkdf2Hex(password, salt);
  return `pbkdf2$${bytesToHex(salt)}$${hashHex}`;
}

export async function verifyPassword(password: string, storedHash?: string | null) {
  if (!storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const [, saltHex, expectedHex] = parts;
  if (!saltHex || !expectedHex || saltHex.length % 2 !== 0) return false;
  const derivedHex = await derivePbkdf2Hex(password, hexToBytes(saltHex));
  return timingSafeEqualHex(derivedHex, expectedHex);
}

export function normalizeUsername(username: string) {
  return username.trim().toLowerCase();
}

export async function registerLocalUser(input: { username: string; password: string; name?: string }) {
  const namespace = await kv();
  const normalized = normalizeUsername(input.username);
  const indexKey = `local-user:${normalized}`;
  const existingId = await namespace.get(indexKey);
  if (existingId) return { ok: false as const, error: '用户名已被注册，请直接登录或更换用户名。' };

  const now = new Date().toISOString();
  const id = newId('usr');
  const password_hash = await hashPassword(input.password);
  const user: StoredUser = {
    id,
    provider: 'local',
    provider_user_id: normalized,
    username: normalized,
    password_hash,
    name: input.name?.trim() || input.username.trim(),
    email: null,
    avatar_url: null,
    leaderboard_anonymous: false,
    terms_version: 1,
    terms_accepted_at: now,
    created_at: now,
    updated_at: now
  };
  await putJson(`user:${id}`, user);
  await namespace.put(indexKey, id);
  return { ok: true as const, user };
}

export async function authenticateLocalUser(input: { username: string; password: string }) {
  const namespace = await kv();
  const normalized = normalizeUsername(input.username);
  const userId = await namespace.get(`local-user:${normalized}`);
  if (!userId) return null;
  const user = await getJson<StoredUser>(`user:${userId}`);
  if (!user || !(await verifyPassword(input.password, user.password_hash))) return null;
  return user;
}

export async function upsertOAuthUser(input: Omit<StoredUser, 'id' | 'created_at' | 'updated_at'>) {
  const namespace = await kv();
  const indexKey = `oauth:${input.provider}:${input.provider_user_id}`;
  const existingId = await namespace.get(indexKey);
  const now = new Date().toISOString();
  const id = existingId || newId('usr');
  const existing = existingId ? await getJson<StoredUser>(`user:${existingId}`) : null;
  const user: StoredUser = {
    id,
    provider: input.provider,
    provider_user_id: input.provider_user_id,
    name: existing?.name || input.name,
    email: input.email || null,
    avatar_url: input.avatar_url || null,
    leaderboard_anonymous: existing?.leaderboard_anonymous ?? false,
    terms_version: input.terms_version ?? existing?.terms_version ?? null,
    terms_accepted_at: input.terms_version ? now : existing?.terms_accepted_at ?? null,
    created_at: existing?.created_at || now,
    updated_at: now
  };
  await putJson(`user:${id}`, user);
  await namespace.put(indexKey, id);
  return user;
}

export async function createSession(userId: string) {
  const cookieStore = await cookies();
  const token = newId('ses');
  const ttl = 60 * 60 * 24 * 30;
  const session: StoredSession = {
    token,
    user_id: userId,
    expires_at: Date.now() + ttl * 1000,
    created_at: new Date().toISOString()
  };
  await putJson(`session:${token}`, session, { expirationTtl: ttl });
  cookieStore.set('omg_session', token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: ttl });
  return token;
}
