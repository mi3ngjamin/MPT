import type { EmailOtpType } from '@supabase/supabase-js';
import { supabase } from './supabase';

export const PASSWORD_RECOVERY_FLAG = 'mpt-password-recovery';
export const PASSWORD_RECOVERY_HASH = '#/settings?focus=password';

export function isRecoveryAuthType(type: string | null): boolean {
  return type === 'recovery';
}

export function postAuthHash(recovery: boolean, hasAuthError: boolean): string {
  return recovery && !hasAuthError ? PASSWORD_RECOVERY_HASH : '#/';
}

export function markPasswordRecovery(): void {
  sessionStorage.setItem(PASSWORD_RECOVERY_FLAG, '1');
}

export function peekPasswordRecovery(): boolean {
  return sessionStorage.getItem(PASSWORD_RECOVERY_FLAG) === '1';
}

export function clearPasswordRecoveryFlag(): void {
  sessionStorage.removeItem(PASSWORD_RECOVERY_FLAG);
}

/**
 * Pull Supabase tokens out of the URL before HashRouter claims the hash.
 * Implicit magic links arrive as #access_token. PKCE uses ?code. A token-hash
 * template uses ?token_hash&type.
 */
export async function bootstrapAuthFromUrl(): Promise<void> {
  const url = new URL(window.location.href);
  const hash = url.hash.startsWith('#') ? url.hash.slice(1) : '';
  const hashParams = new URLSearchParams(hash);
  const accessToken = hashParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token');
  const hashError = hashParams.get('error_description') || hashParams.get('error');

  if (accessToken || hashError) {
    if (accessToken && refreshToken) {
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (error) rememberAuthError(error.message);
    } else if (hashError) {
      rememberAuthError(hashError);
    }
    finishAuthRedirect(url, isRecoveryAuthType(hashParams.get('type')));
    return;
  }

  const code = url.searchParams.get('code');
  if (code) {
    const recovery = isRecoveryAuthType(url.searchParams.get('type'));
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    url.searchParams.delete('code');
    if (error) url.searchParams.set('auth_error', error.message);
    finishAuthRedirect(url, recovery, url.searchParams.toString());
    return;
  }

  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type');
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as EmailOtpType,
    });
    url.searchParams.delete('token_hash');
    url.searchParams.delete('type');
    if (error) url.searchParams.set('auth_error', error.message);
    finishAuthRedirect(url, isRecoveryAuthType(type), url.searchParams.toString());
  }
}

function finishAuthRedirect(url: URL, recovery: boolean, searchOverride?: string) {
  const storedError = sessionStorage.getItem('mpt-auth-error');
  const search = searchOverride != null ? (searchOverride ? `?${searchOverride}` : '') : storedError ? `?auth_error=${encodeURIComponent(storedError)}` : '';
  const hasAuthError = Boolean(storedError || (searchOverride && new URLSearchParams(searchOverride).has('auth_error')));
  if (recovery && !hasAuthError) markPasswordRecovery();
  window.history.replaceState(null, '', `${url.pathname}${search}${postAuthHash(recovery, hasAuthError)}`);
}

function rememberAuthError(message: string) {
  sessionStorage.setItem('mpt-auth-error', message);
}
