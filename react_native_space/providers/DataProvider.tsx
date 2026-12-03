import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

type DataCtx = { version: number; bump: () => void };
const Ctx = createContext<DataCtx>({ version: 0, bump: () => {} });

export function DataProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const bump = useCallback(() => setVersion(v => v + 1), []);
  return <Ctx.Provider value={{ version, bump }}>{children}</Ctx.Provider>;
}

export function useData() {
  return useContext(Ctx);
}
