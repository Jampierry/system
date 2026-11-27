import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { isNull } from 'drizzle-orm';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { accounts, categories, parseBRL, todayLocal, addMonthsClamped, type ISODate } from '@lastro/core';
import { Button, Card, Icon, fonts, layout, radius, useTheme } from '@lastro/ui';
import { Chip } from '../../components/Chip';
import { useBump, useDb, useQuery } from '../../data/DbProvider';
import { createTransaction } from '../lancamentos/service';
import { addAttachment } from '../lancamentos/attachments';
import { saveReceipt } from '../../backup/files';

type Kind = 'expense' | 'income' | 'transfer';
const KINDS: Array<[Kind, string]> = [['expense', 'Despesa'], ['income', 'Receita'], ['transfer', 'Transferência']];

function yesterday(today: ISODate): ISODate {
  const [y, m, d] = today.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

export default function NovoLancamento() {
  const { palette } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const db = useDb();
  const bump = useBump();
  const today = todayLocal(new Date());
  const data = useQuery((d) => ({
    accs: d.select().from(accounts).where(isNull(accounts.deletedAt)).all(),
    cats: d.select().from(categories).where(isNull(categories.deletedAt)).all(),
  }));

  const [kind, setKind] = useState<Kind>('expense');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState<string>();
  const [toAccountId, setToAccountId] = useState<string>();
  const [categoryId, setCategoryId] = useState<string>();
  const [date, setDate] = useState<ISODate>(today);
  const [description, setDescription] = useState('');
  const [pending, setPending] = useState(false);
  const [receipt, setReceipt] = useState<string>();
  const [error, setError] = useState<string>();

  const accs = data?.accs ?? [];
  const cats = (data?.cats ?? []).filter((c) => c.kind === 'both' || c.kind === kind);
  const account = accountId ?? accs[0]?.id;

  async function save() {
    setError(undefined);
    let cents: number;
    try {
      cents = parseBRL(amount);
    } catch {
      return setError('Digite um valor válido, como 48,90.');
    }
    if (cents <= 0) return setError('O valor deve ser maior que zero.');
    if (!account) return setError('Cadastre uma conta antes, em Mais, Contas.');
    if (kind === 'transfer' && (!toAccountId || toAccountId === account)) return setError('Escolha uma conta de destino diferente.');
    try {
      const id = await createTransaction(db, {
        kind, amount: cents, date, accountId: account,
        status: pending ? 'pending' : 'effective',
        ...(kind === 'transfer' ? { toAccountId } : {}),
        ...(categoryId && kind !== 'transfer' ? { categoryId } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
      });
      if (receipt) await addAttachment(db, id, saveReceipt(receipt));
    } catch (e) {
      return setError(e instanceof Error ? e.message : 'Não foi possível salvar.');
    }
    bump();
    router.back();
  }

  const label = (t: string) => <Text style={{ color: palette.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>{t}</Text>;
  const color = kind === 'income' ? palette.income : kind === 'expense' ? palette.expense : palette.text;

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: layout.gutter, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={() => router.back()}
          style={{ width: layout.minTouch, height: layout.minTouch, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line }}>
          <Icon name="close" color={palette.text} />
        </Pressable>
        <Text accessibilityRole="header" style={{ color: palette.text, fontFamily: fonts.semibold, fontSize: 17 }}>Novo lançamento</Text>
        <View style={{ width: layout.minTouch }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: layout.gutter, gap: 14, paddingBottom: insets.bottom + 24 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {KINDS.map(([k, l]) => <Chip key={k} label={l} on={kind === k} onPress={() => setKind(k)} />)}
        </View>
        <View style={{ alignItems: 'center', gap: 4, paddingVertical: 12 }}>
          {label('Valor')}
          <TextInput
            accessibilityLabel="Valor" value={amount} onChangeText={setAmount} placeholder="0,00" keyboardType="decimal-pad"
            placeholderTextColor={palette.textSecondary}
            style={{ color, fontFamily: fonts.semibold, fontSize: 44, textAlign: 'center', minWidth: 200, fontVariant: ['tabular-nums'] }}
          />
        </View>
        <Card>
          {label(kind === 'transfer' ? 'Conta de origem' : 'Conta')}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {accs.length === 0 ? <Text style={{ color: palette.textSecondary, fontFamily: fonts.regular }}>Nenhuma conta cadastrada.</Text> : null}
            {accs.map((a) => <Chip key={a.id} label={a.name} on={account === a.id} onPress={() => setAccountId(a.id)} />)}
          </View>
          {kind === 'transfer' ? (
            <>
              {label('Conta de destino')}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {accs.filter((a) => a.id !== account).map((a) => <Chip key={a.id} label={a.name} on={toAccountId === a.id} onPress={() => setToAccountId(a.id)} />)}
              </View>
            </>
          ) : (
            <>
              {label('Categoria')}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {cats.map((c) => <Chip key={c.id} label={c.name} on={categoryId === c.id} onPress={() => setCategoryId(c.id)} />)}
              </View>
            </>
          )}
          {label('Data')}
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Chip label="Hoje" on={date === today} onPress={() => setDate(today)} />
            <Chip label="Ontem" on={date === yesterday(today)} onPress={() => setDate(yesterday(today))} />
            <Chip label="Mês passado" on={date === addMonthsClamped(today, -1)} onPress={() => setDate(addMonthsClamped(today, -1))} />
          </View>
          {label('Descrição')}
          <TextInput
            accessibilityLabel="Descrição" value={description} onChangeText={setDescription} placeholder="Padaria"
            placeholderTextColor={palette.textSecondary}
            style={{ minHeight: layout.minTouch, borderRadius: radius.control, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 12, color: palette.text, fontFamily: fonts.regular, fontSize: 15 }}
          />
          <Chip label={pending ? 'Pendente (ainda não pago)' : 'Efetivado'} on={pending} onPress={() => setPending((p) => !p)} />
          <Chip
            label={receipt ? 'Recibo anexado' : 'Anexar foto do recibo'} on={!!receipt}
            onPress={async () => {
              const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
              if (!r.canceled && r.assets[0]) setReceipt(r.assets[0].uri);
            }}
          />
        </Card>
        {error ? <Text accessibilityRole="alert" style={{ color: palette.expense, fontFamily: fonts.medium, fontSize: 14 }}>{error}</Text> : null}
        <Button label={kind === 'income' ? 'Salvar receita' : kind === 'transfer' ? 'Salvar transferência' : 'Salvar despesa'} onPress={save} />
      </ScrollView>
    </View>
  );
}
