import { parseCorsOrigins } from './cors-origins.js';

describe('parseCorsOrigins', () => {
  it('falls back to the local frontend when unset or blank', () => {
    expect(parseCorsOrigins(undefined)).toEqual(['http://localhost:5173']);
    expect(parseCorsOrigins('')).toEqual(['http://localhost:5173']);
    expect(parseCorsOrigins('   ')).toEqual(['http://localhost:5173']);
  });

  it('returns a single configured origin', () => {
    expect(parseCorsOrigins('https://kata.satym.in')).toEqual(['https://kata.satym.in']);
  });

  it('splits a comma-separated list and trims each, dropping blanks and trailing slashes', () => {
    expect(parseCorsOrigins('https://kata.satym.in, https://kata.vercel.app ,')).toEqual([
      'https://kata.satym.in',
      'https://kata.vercel.app',
    ]);
  });
});
