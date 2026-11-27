import { useState } from 'react';
import { Text, View } from 'react-native';
import { parseBRL } from '@lastro/core';
import { Button, Card, HeroCard, ListRow, Money, fonts, useTheme } from '@lastro/ui';
import { Chip } from '../../components/Chip';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { useBump, useDb, useQuery } from '../../data/DbProvider';
import { createAccount, listAccountsWithBalance } from './service';

const TYPES = [['corrente', 'Corrente'], ['carteira', 'Carteira'], ['poupanca', 'Poupança']] as const;

export default function Contas() {
  const { palette } = useTheme();
  const db = useDb();
  const bump = useBump();
  const accounts = useQuery((d) => listAccountsWithBalance(d)) ?? [];
  const [name, setName] = useState('');
  const [type, setType] = useState<(typeof TYPES)[number][0]>('corrente');
  const [initial, setInitial] = useState('');
  const [error, setError] = useState<string>();

  async function add() {
    setError(undefined);
    try {
      await createAccount(db, { name, type, initialBalance: initial.trim() ? parseBRL(initial) : 0 });
      setName(''); setInitial('');
      bump();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível salvar.');
    }
  }

  return (
    <Screen title="Contas">
      <HeroCard>
        <Text style={{ color: palette.heroMuted, fontFamily: fonts.medium, fontSize: 13 }}>Total em contas</Text>
        <Money value={accounts.reduce((s, a) => s + a.balance, 0)} size={30} style={{ color: palette.heroOn }} />
      </HeroCard>
      <Card>
        {accounts.length === 0 ? (
          <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 14 }}>Nenhuma conta ainda.</Text>
        ) : (
          accounts.map((a) => <ListRow key={a.id} title={a.name} subtitle={a.type} trailing={<Money value={a.balance} />} />)
        )}
      </Card>
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Adicionar conta</Text>
        <Field label="Nome" value={name} onChangeText={setName} placeholder="Nubank" />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {TYPES.map(([k, l]) => <Chip key={k} label={l} on={type === k} onPress={() => setType(k)} />)}
        </View>
        <Field label="Saldo inicial" value={initial} onChangeText={setInitial} placeholder="0,00" keyboardType="decimal-pad" />
        {error ? <Text accessibilityRole="alert" style={{ color: palette.expense, fontFamily: fonts.medium }}>{error}</Text> : null}
        <Button label="Salvar conta" onPress={add} />
      </Card>
      <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>
        Os saldos são calculados pelos lançamentos de cada conta.
      </Text>
    </Screen>
  );
}
