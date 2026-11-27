import { useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
import { BANKS, formatBRL, type BankId } from '@lastro/core';
import { Button, Card, fonts, layout, radius, useTheme } from '@lastro/ui';
import { NotificationListener } from '../../../modules/notification-listener/src';
import { Chip } from '../../components/Chip';
import { Screen } from '../../components/Screen';
import { useBump, useDb, useQuery } from '../../data/DbProvider';
import { listAccountsWithBalance } from '../contas/service';
import { listCategories } from '../categorias/service';
import { listCards } from '../contas/service';
import { syncCapture } from './capture';
import { acceptInboxItem, ignoreInboxItem, importFromText, listInbox } from './service';

const dmy = (d: string) => d.split('-').reverse().join('/');

export default function CaixaDeEntrada() {
  const { palette } = useTheme();
  const db = useDb();
  const bump = useBump();
  const data = useQuery(async (d) => ({
    items: await listInbox(d),
    accs: await listAccountsWithBalance(d),
    cats: await listCategories(d),
    cards: await listCards(d),
    enabled: NotificationListener.isEnabled(),
  }));
  const [pasted, setPasted] = useState('');
  const [bank, setBank] = useState<BankId>();
  const [chosen, setChosen] = useState<Record<string, { accountId?: string; categoryId?: string; cardId?: string }>>({});
  const [message, setMessage] = useState<string>();

  const attempt = async (fn: () => Promise<void>) => {
    setMessage(undefined);
    try { await fn(); bump(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Não foi possível concluir.'); }
  };
  const muted = { color: palette.textSecondary, fontFamily: fonts.regular, fontSize: 13 } as const;
  const title = { color: palette.text, fontFamily: fonts.semibold, fontSize: 15 } as const;
  const android = Platform.OS === 'android';

  return (
    <Screen title="Caixa de entrada">
      {android && NotificationListener.supported && !data?.enabled ? (
        <Card>
          <Text style={title}>Ler notificações dos bancos</Text>
          <Text style={muted}>
            O app lê só as notificações dos aplicativos de bancos da lista e transforma compras e Pix em sugestões de lançamento. Nada sai do seu celular, e o texto original é apagado quando você aceita ou ignora. Você pode desligar quando quiser nas configurações do sistema.
          </Text>
          <Button label="Permitir acesso a notificações" onPress={() => NotificationListener.openSettings()} />
        </Card>
      ) : null}
      {android && data?.enabled ? (
        <Button label="Buscar novas notificações" variant="secondary" onPress={() => attempt(async () => { const n = await syncCapture(db); setMessage(n ? `${n} nova(s) sugestão(ões).` : 'Nada novo.'); })} />
      ) : null}
      {!android ? (
        <Card>
          <Text style={title}>No iPhone, cole o texto</Text>
          <Text style={muted}>O iOS não deixa um app ler notificações de outros aplicativos. Copie o texto da notificação do banco e cole abaixo.</Text>
        </Card>
      ) : null}

      <Card>
        <Text style={title}>Colar texto de uma notificação</Text>
        <TextInput
          accessibilityLabel="Texto da notificação" value={pasted} onChangeText={setPasted} multiline placeholder="Você recebeu um Pix de R$ 150,00 de ANA LIMA."
          placeholderTextColor={palette.textSecondary}
          style={{ minHeight: 88, borderRadius: radius.control, borderWidth: 1, borderColor: palette.line, padding: 12, color: palette.text, fontFamily: fonts.regular, fontSize: 15, textAlignVertical: 'top' }}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(Object.keys(BANKS) as BankId[]).slice(0, 4).map((id) => <Chip key={id} label={BANKS[id].name} on={bank === id} onPress={() => setBank(bank === id ? undefined : id)} />)}
        </View>
        <Button label="Interpretar texto" onPress={() => attempt(async () => {
          const n = await importFromText(db, pasted, bank);
          setMessage(n ? 'Sugestão criada.' : 'Não encontrei uma compra ou Pix nesse texto.');
          if (n) setPasted('');
        })} />
      </Card>

      {data?.items.length === 0 ? <Card><Text style={muted}>Nenhuma sugestão por enquanto.</Text></Card> : null}
      {data?.items.map((i) => {
        const pick = chosen[i.id] ?? {};
        const accountId = pick.accountId ?? data.accs[0]?.id;
        const categoryId = pick.categoryId ?? i.suggestedCategoryId ?? undefined;
        const credit = i.kind === 'expense' && i.method === 'credit';
        const cardId = pick.cardId ?? data.cards[0]?.id;
        return (
          <Card key={i.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={title}>{i.merchant ?? (i.kind === 'income' ? 'Receita' : 'Despesa')}</Text>
                <Text style={muted}>{[i.bankId === 'manual' ? 'Texto colado' : BANKS[i.bankId].name, dmy(i.date)].join(' · ')}</Text>
              </View>
              <Text style={{ color: i.kind === 'income' ? palette.income : palette.expense, fontFamily: fonts.semibold, fontSize: 16, fontVariant: ['tabular-nums'] }}>
                {i.kind === 'income' ? '+' : '−'} {formatBRL(i.amount)}
              </Text>
            </View>
            {i.possibleDuplicate ? <Text style={{ color: palette.expense, fontFamily: fonts.medium, fontSize: 12 }}>Parece um lançamento que você já fez.</Text> : null}
            {credit ? (
              <>
                <Text style={muted}>Cartão (compra no crédito: entra na fatura, não sai da conta)</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {data.cards.length === 0 ? <Text style={muted}>Cadastre um cartão em Cartões.</Text> : null}
                  {data.cards.map((c) => <Chip key={c.id} label={c.name} on={cardId === c.id} onPress={() => setChosen({ ...chosen, [i.id]: { ...pick, cardId: c.id } })} />)}
                </View>
              </>
            ) : null}
            <Text style={muted}>{credit ? 'Conta que paga a fatura' : 'Conta'}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {data.accs.map((a) => <Chip key={a.id} label={a.name} on={accountId === a.id} onPress={() => setChosen({ ...chosen, [i.id]: { ...pick, accountId: a.id } })} />)}
            </View>
            <Text style={muted}>Categoria</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {data.cats.filter((c) => c.kind === 'both' || c.kind === i.kind).map((c) => <Chip key={c.id} label={c.name} on={categoryId === c.id} onPress={() => setChosen({ ...chosen, [i.id]: { ...pick, categoryId: c.id } })} />)}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button label="Aceitar" onPress={() => attempt(async () => {
                  if (!accountId) throw new Error('Cadastre uma conta antes, em Mais, Contas.');
                  await acceptInboxItem(db, i.id, { accountId, ...(categoryId ? { categoryId } : {}), ...(credit && cardId ? { cardId } : {}) });
                })} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Ignorar" variant="secondary" onPress={() => attempt(() => ignoreInboxItem(db, i.id))} />
              </View>
            </View>
          </Card>
        );
      })}
      {message ? <Text accessibilityRole="alert" style={{ color: palette.textSecondary, fontFamily: fonts.medium, fontSize: 13, minHeight: layout.minTouch }}>{message}</Text> : null}
    </Screen>
  );
}
