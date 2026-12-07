import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  api,
  currentTokens,
  setApiTokens,
  setTokensListener,
  setUnauthorizedHandler,
} from './api/client';
import type { AuthSession, Child, User } from './api/types';

export type AccountInput = { email?: string; phone?: string };

type StoredSession = { user: User; child: Child };

type SessionContextValue = {
  booting: boolean;
  session: StoredSession | null;
  signIn: (account: AccountInput, password: string) => Promise<void>;
  register: (
    account: AccountInput,
    password: string,
    displayName: string,
  ) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

async function ensureChild() {
  const children = await api<Child[]>('/v1/children', { auth: true });
  if (children[0]) {
    return children[0];
  }
  return api<Child>('/v1/children', {
    method: 'POST',
    auth: true,
    body: { name: 'Bé', birth_year: null },
  });
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<StoredSession | null>(null);

  async function applyAuth(auth: AuthSession) {
    setApiTokens({
      accessToken: auth.tokens.access_token,
      refreshToken: auth.tokens.refresh_token,
    });
    const child = await ensureChild();
    const next = { user: auth.user, child };
    setSession(next);
  }

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setApiTokens(null);
      setSession(null);
    });
    setTokensListener(() => undefined);
    setBooting(false);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      booting,
      session,
      async signIn(account, password) {
        const auth = await api<AuthSession>('/v1/auth/login', {
          method: 'POST',
          body: { ...account, password },
        });
        await applyAuth(auth);
      },
      async register(account, password, displayName) {
        const auth = await api<AuthSession>('/v1/auth/register', {
          method: 'POST',
          body: { ...account, password, display_name: displayName },
        });
        await applyAuth(auth);
      },
      async signOut() {
        const refreshToken = currentTokens()?.refreshToken;
        setApiTokens(null);
        setSession(null);
        if (refreshToken) {
          api('/v1/auth/logout', {
            method: 'POST',
            body: { refresh_token: refreshToken },
          }).catch(() => undefined);
        }
      },
    }),
    [booting, session],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useSession phải nằm trong SessionProvider');
  }
  return value;
}

export function accountFromInput(value: string): AccountInput {
  const trimmed = value.trim();
  return trimmed.includes('@') ? { email: trimmed } : { phone: trimmed };
}