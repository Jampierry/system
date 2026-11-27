import { useState } from 'react';
import { Text, View } from 'react-native';
import { formatBRL, parseBRL, todayLocal } from '@lastro/core';
import { Button, Card, ListRow, fonts, useTheme } from '@lastro/ui';
import { Chip } from '../../components/Chip';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { useBump, useDb, useQuery } from '../../data/DbProvider';
import { listAccountsWithBalance } from '../contas/service';
import { createRecurrence, endRecurrence, listRecurrences, materializeDue } from './service';

export default function Recorrentes() {
  const { palette } = useTheme();
  const db = useDb();
  const bump = useBump();
  const data = useQuery(async (d) => ({ rules: await listRecurrences(d), accs: await listAccountsWithBalance(d) }));
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [every, setEvery] = useState<'month' | 'week'>('month');
  const [error, setError] = useState<string>();

  async function save() {
    setError(undefined);
    const accountId = data?.accs[0]?.id;
    if (!accountId) return setError('Cadastre uma conta antes, em Mais, Contas.');
    try {
      await createRecurrence(db, { kind, amount: parseBRL(amount), description: description.trim() || undefined as never, accountId, every, start: todayLocal(new Date()) });
      await materializeDue(db, todayLocal(new Date()));
      setDescription(''); setAmount(''); bump();
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível salvar.'); }
  }
  return (
    <Screen title="Recorrentes">
      <Card>
        {data?.rules.length ? data.rules.map((r) => (
          <ListRow key={r.id} title={r.description ?? 'Lançamento'} subtitle={`${r.every === 'month' ? 'Todo mês' : 'Toda semana'} desde ${r.start.split('-').reverse().join('/')}`}
            trailing={
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Text style={{ color: r.kind === 'income' ? palette.income : palette.expense, fontFamily: fonts.semibold, fontVariant: ['tabular-nums'] }}>{formatBRL(r.amount)}</Text>
                {r.end ? <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>Encerrada</Text> : (
                  <Chip label="Encerrar" onPress={async () => { await endRecurrence(db, r.id, todayLocal(new Date())); bump(); }} />
                )}
              </View>
            } />
        )) : <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 14 }}>Nenhuma recorrência ainda.</Text>}
      </Card>
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Nova recorrência</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Despesa" on={kind === 'expense'} onPress={() => setKind('expense')} />
          <Chip label="Receita" on={kind === 'income'} onPress={() => setKind('income')} />
        </View>
        <Field label="Descrição" value={description} onChangeText={setDescription} placeholder="Aluguel" />
        <Field label="Valor" value={amount} onChangeText={setAmount} placeholder="1.450,00" keyboardType="decimal-pad" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Todo mês" on={every === 'month'} onPress={() => setEvery('month')} />
          <Chip label="Toda semana" on={every === 'week'} onPress={() => setEvery('week')} />
        </View>
        {error ? <Text accessibilityRole="alert" style={{ color: palette.expense, fontFamily: fonts.medium }}>{error}</Text> : null}
        <Button label="Salvar recorrência" onPress={save} />
      </Card>
    </Screen>
  );
}
