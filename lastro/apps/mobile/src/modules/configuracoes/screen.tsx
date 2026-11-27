import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Button, Card, fonts, useTheme } from '@lastro/ui';
import { exportBackup, exportCsv, pickBackup, type PickedBackup } from '../../backup/files';
import { setMonthlyBackupReminder } from '../../backup/reminder';
import { Chip } from '../../components/Chip';
import { Screen } from '../../components/Screen';
import { useBump, useDb, useQuery } from '../../data/DbProvider';
import { getAppearance, getBackupReminder, setAppearance, setBackupReminder } from './settings';

const MODES = [['system', 'Sistema'], ['light', 'Claro'], ['dark', 'Escuro']] as const;

export default function Configuracoes() {
  const { palette } = useTheme();
  const db = useDb();
  const bump = useBump();
  const a = useQuery((d) => getAppearance(d));
  const reminder = useQuery((d) => getBackupReminder(d));
  const [message, setMessage] = useState<string>();
  const [picked, setPicked] = useState<PickedBackup>();
  const attempt = async (fn: () => Promise<void>) => {
    setMessage(undefined);
    try { await fn(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Não foi possível concluir.'); }
  };
  const change = async (patch: Parameters<typeof setAppearance>[1]) => { await setAppearance(db, patch); bump(); };
  return (
    <Screen title="Configurações">
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Tema</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {MODES.map(([k, l]) => <Chip key={k} label={l} on={a?.mode === k} onPress={() => change({ mode: k })} />)}
        </View>
      </Card>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Liquid Glass</Text>
            <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 13 }}>
              Cartões e barra de abas translúcidos. No iOS 26 ou superior usa o vidro do sistema; nos demais, um desfoque parecido.
            </Text>
          </View>
          <Switch accessibilityLabel="Liquid Glass" value={!!a?.glass} onValueChange={(glass) => change({ glass })} />
        </View>
      </Card>
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Dados e backup</Text>
        <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 13 }}>
          Seus dados ficam só neste aparelho. Exporte um backup para não perdê-los.
        </Text>
        <Button label="Exportar backup (.zip)" onPress={() => attempt(() => exportBackup(db))} />
        <Button label="Importar backup" variant="secondary" onPress={() => attempt(async () => { setPicked((await pickBackup(db)) ?? undefined); })} />
        <Button label="Exportar lançamentos (CSV)" variant="secondary" onPress={() => attempt(() => exportCsv(db))} />
        {picked ? (
          <View style={{ gap: 8 }}>
            <Text style={{ color: palette.text, fontFamily: fonts.medium, fontSize: 14 }}>
              Importar: {picked.report.added} novos, {picked.report.updated} atualizados, {picked.report.skipped} iguais.
            </Text>
            <Button label="Confirmar importação" onPress={() => attempt(async () => { await picked.apply(); setPicked(undefined); setMessage('Backup importado.'); bump(); })} />
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Text style={{ flex: 1, color: palette.text, fontFamily: fonts.medium, fontSize: 14 }}>Lembrete mensal de backup</Text>
          <Switch
            accessibilityLabel="Lembrete mensal de backup" value={!!reminder}
            onValueChange={(on) => attempt(async () => {
              const ok = await setMonthlyBackupReminder(on);
              if (!ok) return setMessage('Permita notificações nas configurações do sistema para receber o lembrete.');
              await setBackupReminder(db, on); bump();
            })}
          />
        </View>
        {message ? <Text accessibilityRole="alert" style={{ color: palette.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>{message}</Text> : null}
      </Card>
    </Screen>
  );
}
