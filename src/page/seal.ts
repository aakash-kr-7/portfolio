/**
 * Real encryption, in the visitor's own browser, built the way Asweare builds it: one root key, a key derived for
 * each person with HKDF, and AES-256-GCM tied to the exact record it belongs to. The root here is random and
 * thrown away with the tab.
 */
const te = new TextEncoder(), td = new TextDecoder();
const b64 = (b: Uint8Array): string => btoa(String.fromCharCode(...b));
const root = crypto.getRandomValues(new Uint8Array(32)), person = crypto.randomUUID();

export interface Sealed { record: string; nonce: Uint8Array<ArrayBuffer>; body: Uint8Array<ArrayBuffer>; text: string }

async function key(): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', root, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('portfolio:demo:v1'), info: te.encode(`account-key:${person}`) }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const bound = (record: string): Uint8Array<ArrayBuffer> => te.encode(JSON.stringify(['dm_message', person, record]));

export async function seal(plain: string): Promise<Sealed> {
  const record = crypto.randomUUID(), nonce = crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, additionalData: bound(record), tagLength: 128 }, await key(), te.encode(plain)));
  return { record, nonce, body, text: b64(body) };
}
/** Null when it won't open. */
export async function open(s: Sealed, record = s.record): Promise<string | null> {
  try { return td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: s.nonce, additionalData: bound(record), tagLength: 128 }, await key(), s.body)); } catch { return null; }
}
/** Flips one bit. */
export function tamper(s: Sealed): Sealed { const body = s.body.slice(); body[Math.floor(Math.random() * Math.max(1, body.length - 16))] ^= 1; return { ...s, body, text: b64(body) }; }
