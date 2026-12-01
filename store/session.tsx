"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  fetchAccount,
  signIn as signInRequest,
  signOut as signOutRequest,
  signUp as signUpRequest,
  type Credentials,
} from "./client";
import type { Account } from "./schema";

export type SessionApi = {
  account: Account | null;
  isLoading: boolean;
  signIn: (input: Credentials) => Promise<void>;
  signUp: (input: Credentials) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionApi | null>(null);

export function useSession(): SessionApi {
  const api = useContext(SessionContext);
  if (!api) throw new Error("useSession must be used inside <SessionProvider>");
  return api;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchAccount()
      .then((current) => {
        if (active) setAccount(current);
      })
      .catch(() => {
        if (active) setAccount(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const api = useMemo<SessionApi>(
    () => ({
      account,
      isLoading,
      signIn: async (input) => {
        setAccount(await signInRequest(input));
      },
      signUp: async (input) => {
        setAccount(await signUpRequest(input));
      },
      signOut: async () => {
        await signOutRequest();
        setAccount(null);
      },
    }),
    [account, isLoading],
  );

  return (
    <SessionContext.Provider value={api}>{children}</SessionContext.Provider>
  );
}
