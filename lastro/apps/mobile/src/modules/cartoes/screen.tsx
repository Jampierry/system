import { useState } from 'react';
import { Text, View } from 'react-native';
import { invoiceFor, parseBRL, todayLocal, formatBRL } from '@lastro/core';
import { Button, Card, ListRow, Money, ProgressBar, fonts, useTheme } from '@lastro/ui';
import { Chip } from '../../components/Chip';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { useBump, useDb, useQuery } from '../../data/DbProvider';
import { monthLabel, shiftMonth } from '../../lib/format';
import { createCard, listAccountsWithBalance, listCards } from '../contas/service';
import { listCategories } from '../categorias/service';
import { addCardPurchase, cardLimitUsed, invoiceHistory, invoiceItems, invoiceSummary, payInvoice } from './service';

const STATUS = { open: 'Aberta', closed: 'Fechada', paid: 'Paga' } as const;

export default function Cartoes() {
  const { palette } = useTheme();
  const db = useDb();
  const bump = useBump();
  const today = todayLocal(new Date());
  const [cardId, setCardId] = useState<string>();
  const [ref, setRef] = useState<string>();
  const [error, setError] = useState<string>();
  const [form, setForm] = useState({ name: '', closing: '', due: '', limit: '' });
  const [buy, setBuy] = useState<{ open: boolean; total: string; n: string; description: string; date: string; categoryId?: string; accountId?: string }>({ open: false, total: '', n: '1', description: '', date: today });

  const data = useQuery(async (d) => {
    const cards = await listCards(d);
    const card = cards.find((c) => c.id === cardId) ?? cards[0];
    if (!card) return { cards, accounts: await listAccountsWithBalance(d), cats: await listCategories(d) };
    const current = ref ?? invoiceFor(today, { closingDay: card.closingDay, dueDay: card.dueDay, limit: card.limitCents }).ref;
    return {
      cards, card, current,
      accounts: await listAccountsWithBalance(d),
      cats: await listCategories(d),
      summary: await invoiceSummary(d, card.id, current, today),
      items: await invoiceItems(d, card.id, current),
      history: await invoiceHistory(d, card.id, current, 6),
      used: await cardLimitUsed(d, card.id),
    };
  }, [cardId, ref]);

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : 'Não foi possível concluir.');

  async function addCard() {
    setError(undefined);
    try {
      const id = await createCard(db, {
        name: form.name, closingDay: Number(form.closing), dueDay: Number(form.due), limit: form.limit.trim() ? parseBRL(form.limit) : 0,
      });
      setCardId(id); setForm({ name: '', closing: '', due: '', limit: '' }); bump();
    } catch (e) { fail(e); }
  }

  if (!data) return <Screen title="Cartões"><View /></Screen>;

  if (!data.card) {
    return (
      <Screen title="Cartões">
        <Card>
          <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Adicionar cartão</Text>
          <Field label="Nome" value={form.name} onChangeText={(name) => setForm({ ...form, name })} placeholder="Nubank" />
          <Field label="Dia do fechamento" value={form.closing} onChangeText={(closing) => setForm({ ...form, closing })} placeholder="3" keyboardType="number-pad" />
          <Field label="Dia do vencimento" value={form.due} onChangeText={(due) => setForm({ ...form, due })} placeholder="10" keyboardType="number-pad" />
          <Field label="Limite" value={form.limit} onChangeText={(limit) => setForm({ ...form, limit })} placeholder="6.000,00" keyboardType="decimal-pad" />
          {error ? <Text accessibilityRole="alert" style={{ color: palette.expense, fontFamily: fonts.medium }}>{error}</Text> : null}
          <Button label="Salvar cartão" onPress={addCard} />
        </Card>
      </Screen>
    );
  }

  const { card, summary, items, history, used, accounts, current } = data as Required<typeof data>;
  const peak = Math.max(1, ...history.map((h) => h.total));
  const payer = accounts.find((a) => a.id === buy.accountId) ?? accounts[0];
  const cats = data.cats.filter((c) => c.kind !== 'income');

  async function savePurchase() {
    setError(undefined);
    if (!payer) return setError('Cadastre uma conta para pagar a fatura, em Mais, Contas.');
    try {
      await addCardPurchase(db, {
        cardId: card.id, accountId: payer.id, total: parseBRL(buy.total), installments: Number(buy.n) || 1,
        purchase: buy.date, ...(buy.categoryId ? { categoryId: buy.categoryId } : {}), ...(buy.description.trim() ? { description: buy.description } : {}),
      });
      setBuy({ open: false, total: '', n: '1', description: '', date: today }); bump();
    } catch (e) { fail(e); }
  }

  async function pay() {
    setError(undefined);
    if (!payer) return setError('Cadastre uma conta para pagar a fatura, em Mais, Contas.');
    try { await payInvoice(db, card.id, current, payer.id, today); bump(); } catch (e) { fail(e); }
  }

  return (
    <Screen title="Cartões">
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {data.cards.map((c) => <Chip key={c.id} label={c.name} on={c.id === card.id} onPress={() => { setCardId(c.id); setRef(undefined); }} />)}
      </View>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: palette.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>Fatura de {monthLabel(current)}</Text>
          <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 12 }}>{STATUS[summary.status]}</Text>
        </View>
        <Money value={summary.total} size={32} />
        <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 13 }}>
          Fecha em {summary.closesOn.split('-').reverse().join('/')} · vence em {summary.dueOn.split('-').reverse().join('/')}
        </Text>
        <ProgressBar pct={card.limitCents > 0 ? (used * 100) / card.limitCents : 0} warn={card.limitCents > 0 && used > card.limitCents} />
        <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>
          Usado {formatBRL(used)} de {formatBRL(card.limitCents)}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Mês anterior" onPress={() => setRef(shiftMonth(current, -1))} />
          <Chip label="Próximo mês" onPress={() => setRef(shiftMonth(current, 1))} />
        </View>
      </Card>
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Faturas dos últimos meses</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 80, gap: 8 }}>
          {history.map((h) => (
            <View key={h.ref} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
              <View
                accessibilityLabel={`${monthLabel(h.ref)}: ${formatBRL(h.total)}`}
                style={{ width: '100%', height: Math.max(3, (h.total / peak) * 56), borderRadius: 4, backgroundColor: h.ref === current ? palette.accent : palette.chart[2] }}
              />
              <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 11 }}>{monthLabel(h.ref).slice(0, 3)}</Text>
            </View>
          ))}
        </View>
      </Card>
      <Card>
        <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Compras desta fatura</Text>
        {items.length === 0 ? (
          <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 14 }}>Nenhuma compra nesta fatura.</Text>
        ) : (
          items.map((t) => <ListRow key={t.id} title={t.description ?? 'Compra'} subtitle={t.date.split('-').reverse().join('/')} trailing={<Money value={t.amount} tone="expense" />} />)
        )}
      </Card>
      {buy.open ? (
        <Card>
          <Text style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 15 }}>Nova compra</Text>
          <Field label="Valor total" value={buy.total} onChangeText={(total) => setBuy({ ...buy, total })} placeholder="300,00" keyboardType="decimal-pad" />
          <Field label="Parcelas" value={buy.n} onChangeText={(n) => setBuy({ ...buy, n })} keyboardType="number-pad" />
          <Field label="Descrição" value={buy.description} onChangeText={(description) => setBuy({ ...buy, description })} placeholder="Notebook" />
          <Field label="Data da compra (AAAA-MM-DD)" value={buy.date} onChangeText={(date) => setBuy({ ...buy, date })} />
          <Text style={{ color: palette.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>Categoria</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {cats.map((c) => <Chip key={c.id} label={c.name} on={buy.categoryId === c.id} onPress={() => setBuy({ ...buy, categoryId: c.id })} />)}
          </View>
          <Button label="Salvar compra" onPress={savePurchase} />
        </Card>
      ) : (
        <Button label="Nova compra no cartão" variant="secondary" onPress={() => setBuy({ ...buy, open: true })} />
      )}
      <Card>
        <Text style={{ color: palette.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>Conta que paga a fatura</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {accounts.map((a) => <Chip key={a.id} label={a.name} on={payer?.id === a.id} onPress={() => setBuy({ ...buy, accountId: a.id })} />)}
        </View>
      </Card>
      {error ? <Text accessibilityRole="alert" style={{ color: palette.expense, fontFamily: fonts.medium }}>{error}</Text> : null}
      <Button label={summary.remaining > 0 ? `Pagar fatura (${formatBRL(summary.remaining)})` : 'Fatura sem valor a pagar'} onPress={pay} />
    </Screen>
  );
}
