import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';

const KEY_VERSION = 'v1';
const IV_LENGTH = 12;

export const ALLOWED_ENV_KEYS_BY_PROVIDER: Record<string, readonly string[]> = {
  gemini: ['GEMINI_API_KEY', 'GOOGLE_AI_API_KEY'],
  openai: ['OPENAI_API_KEY'],
  anthropic: ['ANTHROPIC_API_KEY'],
  elevenlabs: ['ELEVENLABS_API_KEY'],
  youtube: ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET'],
  instagram: ['INSTAGRAM_CLIENT_ID', 'INSTAGRAM_CLIENT_SECRET'],
};

export function isAllowedEnvKey(providerKey: string, envKeyName: string): boolean {
  const allowed = ALLOWED_ENV_KEYS_BY_PROVIDER[providerKey.toLowerCase()];
  return Array.isArray(allowed) && allowed.includes(envKeyName);
}

function parseEncryptionKey(rawKey?: string): Buffer {
  const keyStr = (rawKey ?? process.env.INTEGRATION_ENCRYPTION_KEY ?? '').trim();
  if (!keyStr) {
    throw new Error('INTEGRATION_ENCRYPTION_KEY is not configured');
  }

  let buf: Buffer;
  if (/^[0-9a-fA-F]{64}$/.test(keyStr)) {
    buf = Buffer.from(keyStr, 'hex');
  } else {
    buf = Buffer.from(keyStr, 'base64');
  }

  if (buf.length !== 32) {
    throw new Error('INTEGRATION_ENCRYPTION_KEY must decode to exactly 32 bytes');
  }
  return buf;
}

export function encryptCredential(plaintext: string, rawKey?: string): string {
  if (!plaintext) {
    throw new Error('Credential plaintext cannot be empty');
  }
  const key = parseEncryptionKey(rawKey);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${KEY_VERSION}:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptCredential(payload: string, rawKey?: string): string {
  const parts = payload.split(':');
  if (parts.length !== 4 || parts[0] !== KEY_VERSION) {
    throw new Error('Invalid encrypted credential format or unsupported key version');
  }
  const [, ivHex, tagHex, cipherHex] = parts;
  const key = parseEncryptionKey(rawKey);
  const iv = Buffer.from(ivHex, 'hex');
  const tag = Buffer.from(tagHex, 'hex');
  const ciphertext = Buffer.from(cipherHex, 'hex');

  if (iv.length !== IV_LENGTH || tag.length !== 16) {
    throw new Error('Invalid encrypted credential metadata');
  }

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(normalized.slice(7));
  }

  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }

  if (net.isIPv6(normalized)) {
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe80')) return true;
    return false;
  }

  return true;
}

export async function validateExternalEndpointUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Endpoint URL must use http or https');
  }
  if (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:') {
    throw new Error('Endpoint URL must use https in production');
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Private or local hostnames are not allowed');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Private or reserved IP addresses are not allowed');
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true });
  if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
    throw new Error('Endpoint resolves to a private or reserved IP address');
  }

  return parsed;
}
