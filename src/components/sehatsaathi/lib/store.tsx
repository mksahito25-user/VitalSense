"use client";
// App-wide auth + profile state.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import type { Me } from "../types";

interface AppCtx {
  me: Me | null;
  loading: boolean;
  refresh: () => Promise<void>;
  setUser: (me: Me) => void;
}

const Ctx = createContext<AppCtx>({ me: null, loading: true, refresh: async () => {}, setUser: () => {} });

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api.get<Me>("/api/auth/me");
      setMe(data);
    } catch {
      setMe({ authenticated: false });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ me, loading, refresh, setUser: setMe }), [me, loading, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
