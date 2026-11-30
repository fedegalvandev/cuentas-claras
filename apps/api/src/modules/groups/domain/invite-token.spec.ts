import { generateInviteToken, hashInviteToken } from './invite-token';

describe('invite token', () => {
  it('genera tokens distintos y largos', () => {
    const a = generateInviteToken();
    expect(a).not.toBe(generateInviteToken());
    expect(a.length).toBeGreaterThanOrEqual(43); // 32 bytes en base64url
  });

  it('el hash es SHA-256 hex (64 chars), estable y distinto del token', () => {
    const token = generateInviteToken();
    expect(hashInviteToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashInviteToken(token)).toBe(hashInviteToken(token));
    expect(hashInviteToken(token)).not.toContain(token);
  });
});
