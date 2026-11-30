import { loadEnv } from './env';

describe('loadEnv', () => {
  const ok = { DATABASE_URL: 'postgresql://x', JWT_SECRET: 'a-very-long-secret-1234' };

  it('aplica defaults', () => {
    expect(loadEnv(ok)).toMatchObject({
      port: 3000,
      jwtExpiresIn: '1h',
      attachmentsDir: './uploads',
      attachmentMaxBytes: 5242880,
    });
  });
  it('ATTACHMENT_MAX_BYTES puede bajar el tope pero no superar el CHECK de la base', () => {
    expect(loadEnv({ ...ok, ATTACHMENT_MAX_BYTES: '1000' }).attachmentMaxBytes).toBe(1000);
    for (const bad of ['0', '-1', 'abc', '1.5', '5242881']) {
      expect(() => loadEnv({ ...ok, ATTACHMENT_MAX_BYTES: bad })).toThrow('ATTACHMENT_MAX_BYTES');
    }
  });
  it('falla si falta DATABASE_URL o el secret es corto', () => {
    expect(() => loadEnv({ JWT_SECRET: ok.JWT_SECRET })).toThrow('DATABASE_URL');
    expect(() => loadEnv({ DATABASE_URL: 'x', JWT_SECRET: 'corto' })).toThrow('JWT_SECRET');
  });
});
