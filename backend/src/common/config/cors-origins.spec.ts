import { describe, expect, it } from '@jest/globals';
import { getCorsAllowedOrigins } from './cors-origins';

describe('getCorsAllowedOrigins', () => {
  it('allows localhost and CLIENT_PUBLIC_URL in development', () => {
    expect(
      getCorsAllowedOrigins({
        NODE_ENV: 'development',
        CLIENT_PUBLIC_URL: 'https://shop.trycloudflare.com/',
      }),
    ).toEqual(['http://localhost:5173', 'https://shop.trycloudflare.com']);
  });

  it('combines additional configured origins without adding localhost in production', () => {
    expect(
      getCorsAllowedOrigins({
        NODE_ENV: 'production',
        CLIENT_PUBLIC_URL: 'https://shop.example.com',
        CORS_ORIGINS: 'https://admin.example.com, https://shop.example.com/',
      }),
    ).toEqual(['https://shop.example.com', 'https://admin.example.com']);
  });

  it('disables CORS when production has no configured origins', () => {
    expect(getCorsAllowedOrigins({ NODE_ENV: 'production' })).toBe(false);
  });

  it('rejects non-origin values in CORS_ORIGINS', () => {
    expect(() =>
      getCorsAllowedOrigins({
        NODE_ENV: 'production',
        CORS_ORIGINS: 'https://shop.example.com/path',
      }),
    ).toThrow('CORS_ORIGINS must contain HTTP(S) origins');
  });
});
