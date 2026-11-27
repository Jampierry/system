import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabBar, type TabItem } from '@lastro/ui';
import { registry } from '../../src/modules';

/** As abas vêm do registro de módulos: para ganhar uma aba, registre o módulo e crie a rota. */
export default function TabsLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const items: TabItem[] = registry.tabs().map((m) => ({
    key: m.routeDir,
    label: m.title,
    icon: m.tab!.icon as TabItem['icon'],
  }));
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <TabBar
          items={items}
          activeKey={props.state.routes[props.state.index]?.name ?? ''}
          onSelect={(key) => router.navigate(`/(tabs)/${key}` as never)}
          onAdd={() => router.push('/novo')}
          bottomInset={insets.bottom}
        />
      )}
    >
      {items.map((i) => (
        <Tabs.Screen key={i.key} name={i.key} />
      ))}
    </Tabs>
  );
}
