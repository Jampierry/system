import { Switch, Text, View } from 'react-native';
import { Card, fonts, useTheme } from '@lastro/ui';
import { Chip } from '../../components/Chip';
import { Screen } from '../../components/Screen';
import { useBump, useDb, useQuery } from '../../data/DbProvider';
import { getAppearance, setAppearance } from './settings';

const MODES = [['system', 'Sistema'], ['light', 'Claro'], ['dark', 'Escuro']] as const;

export default function Configuracoes() {
  const { palette } = useTheme();
  const db = useDb();
  const bump = useBump();
  const a = useQuery((d) => getAppearance(d));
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
    </Screen>
  );
}
