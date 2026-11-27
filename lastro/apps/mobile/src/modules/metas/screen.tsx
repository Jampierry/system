import { useState } from 'react';
import { Text, View } from 'react-native';
import { formatBRL, parseBRL, todayLocal } from '@lastro/core';
import { Button, Card, ProgressBar, fonts, useTheme } from '@lastro/ui';
import { Chip } from '../../components/Chip';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { useBump, useDb, useQuery } from '../../data/DbProvider';
import { addContribution, createGoal, listGoals } from './service';

export default function Metas() {
  const { palette } = useTheme();
  const db = useDb();
  const bump = useBump();
  const goals = useQuery((d) => listGoals(d)) ?? [];
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [goalId, setGoalId] = useState<string>();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string>();
  const run = async (fn: () => Promise<void>) => { setError(undefined); try { await fn(); bump(); } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível salvar.'); } };

  return (
    <Screen title="Metas">
      {goals.map((g) => (
        <Card key={g.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>{g.name}</Text>
            <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 14 }}>{g.pct}%</Text>
          </View>
          <ProgressBar pct={g.pct} />
          <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 13 }}>
            {formatBRL(g.saved)} de {formatBRL(g.targetCents)}{g.deadline ? ` · até ${g.deadline.split('-').reverse().join('/')}` : ''}
          </Text>
        </Card>
      ))}
      {goals.length === 0 ? <Card><Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 14 }}>Nenhuma meta ainda.</Text></Card> : null}
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Nova meta</Text>
        <Field label="Nome" value={name} onChangeText={setName} placeholder="Reserva de emergência" />
        <Field label="Valor-alvo" value={target} onChangeText={setTarget} placeholder="10.000,00" keyboardType="decimal-pad" />
        <Button label="Salvar meta" onPress={() => run(async () => { await createGoal(db, { name, target: parseBRL(target) }); setName(''); setTarget(''); })} />
      </Card>
      {goals.length > 0 ? (
        <Card>
          <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Novo aporte</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {goals.map((g) => <Chip key={g.id} label={g.name} on={goalId === g.id} onPress={() => setGoalId(g.id)} />)}
          </View>
          <Field label="Valor do aporte" value={amount} onChangeText={setAmount} placeholder="500,00" keyboardType="decimal-pad" />
          <Button label="Salvar aporte" onPress={() => run(async () => {
            if (!goalId) throw new Error('Escolha uma meta.');
            await addContribution(db, goalId, parseBRL(amount), todayLocal(new Date())); setAmount('');
          })} />
        </Card>
      ) : null}
      {error ? <Text accessibilityRole="alert" style={{ color: palette.expense, fontFamily: fonts.medium }}>{error}</Text> : null}
    </Screen>
  );
}
