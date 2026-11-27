import { useEffect } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { ThemeProvider, useTheme } from '@lastro/ui';
import { todayLocal } from '@lastro/core';
import { DbProvider, useBump, useDb, useQuery } from '../src/data/DbProvider';
import { registry } from '../src/modules';
import { getAppearance } from '../src/modules/configuracoes/settings';
import { materializeDue } from '../src/modules/recorrentes/service';
import { syncCapture } from '../src/modules/notificacoes/capture';

/** Ao abrir: cria dados iniciais dos módulos e as recorrências que já venceram. */
function Startup() {
  const db = useDb();
  const bump = useBump();
  useEffect(() => {
    (async () => {
      for (const m of registry.all()) await m.seed?.(db);
      await materializeDue(db, todayLocal(new Date()));
      await syncCapture(db);
      bump();
    })();
    // Ao voltar para o app, busca o que chegou de notificações enquanto ele estava fechado.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncCapture(db).then((n) => n > 0 && bump());
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db]);
  return null;
}

function Shell() {
  const { scheme } = useTheme();
  return (
    <>
      <Startup />
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="novo" options={{ presentation: 'modal' }} />
      </Stack>
    </>
  );
}

function Themed({ children }: { children: React.ReactNode }) {
  const a = useQuery((d) => getAppearance(d));
  return <ThemeProvider mode={a?.mode ?? 'system'} glass={a?.glass ?? false}>{children}</ThemeProvider>;
}

export default function RootLayout() {
  const [loaded] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold });
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <DbProvider>
        <Themed>
          <Shell />
        </Themed>
      </DbProvider>
    </SafeAreaProvider>
  );
}
