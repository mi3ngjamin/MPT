import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { clearPasswordRecoveryFlag, peekPasswordRecovery, markPasswordRecovery } from '../lib/authUrl';
import { emailRedirectTo, supabase } from '../lib/supabase';

interface AuthValue {
  session: Session | null;
  loading: boolean;
  email: string | null;
  passwordRecovery: boolean;
  sendMagicLink: (email: string) => Promise<string | null>;
  signInWithPassword: (email: string, password: string) => Promise<string | null>;
  verifyCode: (email: string, token: string) => Promise<string | null>;
  resetPassword: (email: string) => Promise<string | null>;
  updatePassword: (password: string) => Promise<string | null>;
  clearPasswordRecovery: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children, disabled = false }: { children: ReactNode; disabled?: boolean }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!disabled);
  const [passwordRecovery, setPasswordRecovery] = useState(() => !disabled && peekPasswordRecovery());

  useEffect(() => {
    if (disabled) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') {
        markPasswordRecovery();
        setPasswordRecovery(true);
      }
      setSession(next);
      setLoading(false);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [disabled]);

  const value = useMemo<AuthValue>(
    () => ({
      session: disabled ? null : session,
      loading,
      email: session?.user.email ?? null,
      passwordRecovery: disabled ? false : passwordRecovery,
      async sendMagicLink(email) {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo: emailRedirectTo() },
        });
        return error?.message ?? null;
      },
      async signInWithPassword(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return error?.message ?? null;
      },
      async verifyCode(email, token) {
        const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
        return error?.message ?? null;
      },
      async resetPassword(email) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: emailRedirectTo(),
        });
        return error?.message ?? null;
      },
      async updatePassword(password) {
        const { error } = await supabase.auth.updateUser({ password });
        return error?.message ?? null;
      },
      clearPasswordRecovery() {
        clearPasswordRecoveryFlag();
        setPasswordRecovery(false);
      },
      async signOut() {
        clearPasswordRecoveryFlag();
        setPasswordRecovery(false);
        await supabase.auth.signOut();
      },
    }),
    [disabled, loading, passwordRecovery, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('Auth is unavailable.');
  return value;
}
