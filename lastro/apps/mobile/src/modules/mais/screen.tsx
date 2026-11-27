import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Icon, ListRow, fonts, useTheme, type IconName } from '@lastro/ui';
import { Screen } from '../../components/Screen';
import { useQuery } from '../../data/DbProvider';
import { inboxCount } from '../notificacoes/service';
import { registry } from '..';

const ITEMS: Array<[id: string, icon: IconName]> = [
  ['contas', 'bank'], ['notificacoes', 'inbox'], ['orcamento', 'clock'], ['relatorios', 'chart'], ['metas', 'target'],
  ['recorrentes', 'repeat'], ['categorias', 'tag'], ['configuracoes', 'settings'],
];

export default function Mais() {
  const { palette } = useTheme();
  const router = useRouter();
  const pending = useQuery((d) => inboxCount(d)) ?? 0;
  const soon = registry.all().filter((m) => m.comingSoon);
  const badge = (name: IconName) => (
    <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.track }}>
      <Icon name={name} color={palette.accent} />
    </View>
  );
  return (
    <Screen title="Mais">
      <Card>
        {ITEMS.map(([id, icon]) => (
          <ListRow
            key={id}
            title={registry.get(id)?.title ?? id}
            subtitle={id === 'notificacoes' && pending > 0 ? `${pending} sugestão(ões) esperando` : undefined}
            leading={badge(icon)}
            trailing={<Icon name="chevron-right" size={18} color={palette.textSecondary} />}
            onPress={() => router.push(`/${id}` as never)}
          />
        ))}
      </Card>
      {soon.map((m) => (
        <View
          key={m.id}
          style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: palette.textSecondary, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}
        >
          {badge('chart')}
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>{m.title}</Text>
            <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>Carteira de ativos. Entra como novo módulo.</Text>
          </View>
          <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 12, backgroundColor: palette.track, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 }}>Em breve</Text>
        </View>
      ))}
    </Screen>
  );
}
