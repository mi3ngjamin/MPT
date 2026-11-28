import { describe, expect, it } from 'vitest';
import { passwordUpdateError } from './password';

describe('passwordUpdateError', () => {
  it('rejects short passwords', () => {
    expect(passwordUpdateError('short', 'short')).toBe('Use at least 10 characters.');
  });

  it('rejects mismatched passwords', () => {
    expect(passwordUpdateError('long-enough-password', 'long-enough-passwort')).toBe(
      'Those passwords do not match.',
    );
  });

  it('accepts matching passwords of at least 10 characters', () => {
    expect(passwordUpdateError('long-enough', 'long-enough')).toBeNull();
  });
});
