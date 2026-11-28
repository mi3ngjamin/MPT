export const PASSWORD_RECOVERY_HASH = '#/settings?focus=password';

export function isRecoveryAuthType(type: string | null): boolean {
  return type === 'recovery';
}

export function postAuthHash(recovery: boolean, hasAuthError: boolean): string {
  return recovery && !hasAuthError ? PASSWORD_RECOVERY_HASH : '#/';
}
