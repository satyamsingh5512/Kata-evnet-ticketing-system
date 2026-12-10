import bcrypt from 'bcryptjs';
import { hashPassword, needsRehash, verifyPassword } from './password-hasher.js';

describe('password hasher', () => {
  it('produces a self-describing scrypt hash', async () => {
    expect(await hashPassword('correct-horse')).toMatch(/^\$scrypt\$ln=14,r=8,p=5\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/);
  });

  it('salts every hash, so the same password never hashes the same way twice', async () => {
    expect(await hashPassword('correct-horse')).not.toBe(await hashPassword('correct-horse'));
  });

  it('accepts the right password and rejects a wrong one', async () => {
    const stored = await hashPassword('correct-horse');

    expect(await verifyPassword('correct-horse', stored)).toBe(true);
    expect(await verifyPassword('wrong-horse', stored)).toBe(false);
  });

  it('still verifies bcrypt hashes stored before the switch', async () => {
    const legacy = await bcrypt.hash('correct-horse', 4);

    expect(await verifyPassword('correct-horse', legacy)).toBe(true);
    expect(await verifyPassword('wrong-horse', legacy)).toBe(false);
  });

  it('rejects a stored value it does not recognise instead of throwing', async () => {
    expect(await verifyPassword('correct-horse', 'not-a-hash')).toBe(false);
  });

  it('flags bcrypt hashes for upgrade and keeps current scrypt hashes', async () => {
    expect(needsRehash(await bcrypt.hash('x', 4))).toBe(true);
    expect(needsRehash(await hashPassword('x'))).toBe(false);
  });
});
