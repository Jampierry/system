import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { openDatabaseSync } from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { coreMigrations, runMigrations, type Db } from '@lastro/core';
import { registry } from '../modules';

type DbContext = { db: Db; version: number; bump: () => void };
const Ctx = createContext<DbContext | null>(null);

/** Abre o banco local, aplica as migrações do núcleo e dos módulos e entrega o `Db`. */
export function DbProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const db = useMemo<Db>(() => {
    const handle = drizzle(openDatabaseSync('lastro.db'));
    runMigrations(handle, [...coreMigrations, ...registry.migrations()]);
    return handle;
  }, []);
  const value = useMemo(() => ({ db, version, bump: () => setVersion((v) => v + 1) }), [db, version]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDb(): Db {
  const c = useContext(Ctx);
  if (!c) throw new Error('DbProvider ausente');
  return c.db;
}

/** Chame depois de gravar para as telas recarregarem. */
export function useBump(): () => void {
  const c = useContext(Ctx);
  if (!c) throw new Error('DbProvider ausente');
  return c.bump;
}

export function useDbVersion(): number {
  return useContext(Ctx)?.version ?? 0;
}

/** Lê dados ao abrir a tela e sempre que algo for gravado. */
export function useQuery<T>(read: (db: Db) => T | Promise<T>, deps: unknown[] = []): T | undefined {
  const db = useDb();
  const version = useDbVersion();
  const [data, setData] = useState<T>();
  useEffect(() => {
    let live = true;
    Promise.resolve(read(db)).then((v) => live && setData(v));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, version, ...deps]);
  return data;
}
