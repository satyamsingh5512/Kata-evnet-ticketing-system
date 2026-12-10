import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import bcrypt from 'bcryptjs';

// scrypt from OWASP's password storage cheat sheet (N=2^14, r=8, p=5, 16 MiB per hash).
// Node runs it on the libuv thread pool, so hashing never blocks other requests the way
// pure-JavaScript bcrypt did. Parameters live in the stored string so they can be raised later.
const LOG2_N = 14;
const BLOCK_SIZE = 8;
const PARALLELISM = 5;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const PREFIX = `$scrypt$ln=${LOG2_N},r=${BLOCK_SIZE},p=${PARALLELISM}$`;

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keyLength: number,
  options: { N: number; r: number; p: number; maxmem: number },
) => Promise<Buffer>;

function deriveKey(password: string, salt: Buffer, params: { log2N: number; r: number; p: number }) {
  const N = 2 ** params.log2N;
  // Node's default memory cap is 32 MiB; allow twice what these parameters need.
  return scryptAsync(password, salt, KEY_LENGTH, { N, r: params.r, p: params.p, maxmem: 256 * N * params.r });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH);
  const key = await deriveKey(password, salt, { log2N: LOG2_N, r: BLOCK_SIZE, p: PARALLELISM });
  return `${PREFIX}${toUnpaddedBase64(salt)}$${toUnpaddedBase64(key)}`;
}

// The PHC string format leaves out base64 padding.
function toUnpaddedBase64(bytes: Buffer): string {
  return bytes.toString('base64').replace(/=+$/, '');
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (isBcrypt(stored)) return bcrypt.compare(password, stored);

  const match = /^\$scrypt\$ln=(\d+),r=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/.exec(stored);
  if (!match) return false;

  const [, log2N, r, p, salt, expectedKey] = match;
  const expected = Buffer.from(expectedKey, 'base64');
  const actual = await deriveKey(password, Buffer.from(salt, 'base64'), {
    log2N: Number(log2N),
    r: Number(r),
    p: Number(p),
  });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// True for hashes made before the switch to scrypt, or with weaker parameters than today's.
export function needsRehash(stored: string): boolean {
  return !stored.startsWith(PREFIX);
}

function isBcrypt(stored: string): boolean {
  return /^\$2[aby]\$/.test(stored);
}
