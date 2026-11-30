import { loadEnv } from './env';

describe('loadEnv', () => {
  const ok = { DATABASE_URL: 'postgresql://x', JWT_SECRET: 'a-very-long-secret-1234' };

  it('aplica defaults', () => {
    expect(loadEnv(ok)).toMatchObject({ port: 3000, jwtExpiresIn: '1h', attachmentsDir: './uploads' });
  });
  it('falla si falta DATABASE_URL o el secret es corto', () => {
    expect(() => loadEnv({ JWT_SECRET: ok.JWT_SECRET })).toThrow('DATABASE_URL');
    expect(() => loadEnv({ DATABASE_URL: 'x', JWT_SECRET: 'corto' })).toThrow('JWT_SECRET');
  });
});
