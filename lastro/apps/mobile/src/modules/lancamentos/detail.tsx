import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { formatBRL, parseBRL } from '@lastro/core';
import { Button, Card, fonts, useTheme } from '@lastro/ui';
import { Chip } from '../../components/Chip';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { useBump, useDb, useQuery } from '../../data/DbProvider';
import { deleteOccurrence } from '../recorrentes/service';
import { deleteTransaction, getTransaction, updateTransaction } from './service';

const toText = (cents: number) => `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}`;

/** Editar, marcar como pago e excluir um lançamento. Se vem de uma recorrência, pergunta o alcance da exclusão. */
export default function DetalheLancamento() {
  const { palette } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const db = useDb();
  const bump = useBump();
  const tx = useQuery((d) => getTransaction(d, String(id)), [id]);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [pending, setPending] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!tx) return;
    setAmount(toText(tx.amount)); setDescription(tx.description ?? ''); setDate(tx.date); setPending(tx.status === 'pending');
  }, [tx?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (fn: () => Promise<void>, leave = false) => {
    setError(undefined);
    try { await fn(); bump(); if (leave) router.back(); } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível concluir.'); }
  };

  if (!tx) {
    return <Screen title="Lançamento"><Text style={{ color: palette.textSecondary, fontFamily: fonts.regular }}>Lançamento não encontrado.</Text></Screen>;
  }
  const recurring = !!tx.recurrenceId;
  return (
    <Screen title="Lançamento">
      <Card>
        <Text style={{ color: palette.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>
          {tx.kind === 'income' ? 'Receita' : tx.kind === 'expense' ? 'Despesa' : 'Transferência'} · hoje {formatBRL(tx.amount)}
        </Text>
        <Field label="Valor" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
        <Field label="Descrição" value={description} onChangeText={setDescription} />
        <Field label="Data (AAAA-MM-DD)" value={date} onChangeText={setDate} />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label={pending ? 'Pendente (ainda não pago)' : 'Efetivado'} on={pending} onPress={() => setPending((p) => !p)} />
        </View>
        {pending ? (
          <Button label="Marcar como pago" variant="secondary" onPress={() => run(async () => { await updateTransaction(db, tx.id, { status: 'effective' }); setPending(false); })} />
        ) : null}
        {error ? <Text accessibilityRole="alert" style={{ color: palette.expense, fontFamily: fonts.medium }}>{error}</Text> : null}
        <Button label="Salvar alterações" onPress={() => run(async () => {
          await updateTransaction(db, tx.id, {
            amount: parseBRL(amount), date, status: pending ? 'pending' : 'effective',
            description: description.trim() || undefined,
          });
        }, true)} />
      </Card>
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Excluir</Text>
        {recurring ? (
          <>
            <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 13 }}>Este lançamento vem de uma recorrência.</Text>
            <Button label="Excluir só este" variant="secondary" onPress={() => run(() => deleteOccurrence(db, tx.id, 'this'), true)} />
            <Button label="Excluir este e os seguintes" variant="secondary" onPress={() => run(() => deleteOccurrence(db, tx.id, 'following'), true)} />
          </>
        ) : confirm ? (
          <Button label="Confirmar exclusão" onPress={() => run(() => deleteTransaction(db, tx.id), true)} />
        ) : (
          <Button label="Excluir lançamento" variant="secondary" onPress={() => setConfirm(true)} />
        )}
      </Card>
    </Screen>
  );
}
