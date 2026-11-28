import { describe, expect, it } from 'vitest';
import { isRecoveryAuthType, postAuthHash } from './authLanding';

describe('recovery landing', () => {
  it('recognizes the recovery auth type', () => {
    expect(isRecoveryAuthType('recovery')).toBe(true);
    expect(isRecoveryAuthType('signup')).toBe(false);
    expect(isRecoveryAuthType(null)).toBe(false);
  });

  it('sends a successful recovery session to the password settings card', () => {
    expect(postAuthHash(true, false)).toBe('#/settings?focus=password');
  });

  it('keeps errors and other sessions on the sign-in landing hash', () => {
    expect(postAuthHash(true, true)).toBe('#/');
    expect(postAuthHash(false, false)).toBe('#/');
    expect(postAuthHash(false, true)).toBe('#/');
  });
});
