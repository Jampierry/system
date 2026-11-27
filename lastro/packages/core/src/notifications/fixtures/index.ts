/**
 * ATENÇÃO: estes textos são EXEMPLOS INVENTADOS, escritos a partir de padrões comuns em português.
 * Substitua por notificações reais do dono do app (sem dados pessoais) antes de confiar nas regras.
 */
import type { RawNotification } from '../parse';

export const at = (y: number, m: number, d: number, hh = 12, mm = 0) => new Date(y, m - 1, d, hh, mm).getTime();

type Case = { name: string; raw: RawNotification; expected: Record<string, unknown> };

const NU = 'com.nu.production';
const INTER = 'br.com.intermedium';
const CAIXA = 'br.com.gabba.Caixa';
const C6 = 'com.c6bank.app';

export const accepted: Case[] = [
  {
    name: 'compra no cartão de crédito',
    raw: { packageName: NU, title: 'Compra aprovada', text: 'Compra de R$ 48,90 APROVADA em PADARIA CENTRAL no cartão de crédito.', postedAt: at(2026, 11, 27, 8, 15) },
    expected: { bankId: 'nubank', kind: 'expense', amount: 4890, method: 'credit', merchant: 'PADARIA CENTRAL', date: '2026-11-27' },
  },
  {
    name: 'Pix recebido com milhar',
    raw: { packageName: INTER, title: 'Pix recebido', text: 'Você recebeu um Pix de R$ 1.234,56 de MARIA SILVA.', postedAt: at(2026, 11, 27, 9, 0) },
    expected: { bankId: 'inter', kind: 'income', amount: 123456, method: 'pix', merchant: 'MARIA SILVA' },
  },
  {
    name: 'valor colado ao R$ e sem espaço',
    raw: { packageName: CAIXA, title: 'Pix recebido', text: 'Pix recebido: R$1234,56 de JOAO PEREIRA', postedAt: at(2026, 11, 27, 9, 5) },
    expected: { bankId: 'caixa', kind: 'income', amount: 123456 },
  },
  {
    name: 'menos de um real no débito',
    raw: { packageName: C6, title: 'Compra no débito', text: 'Compra no débito de R$ 0,99 em APP LOJA.', postedAt: at(2026, 11, 27, 10, 0) },
    expected: { bankId: 'c6', kind: 'expense', amount: 99, method: 'debit', merchant: 'APP LOJA' },
  },
  {
    name: 'Pix enviado',
    raw: { packageName: NU, title: 'Pix enviado', text: 'Você enviou um Pix de R$ 150,00 para JOSE SOUSA.', postedAt: at(2026, 11, 27, 11, 0) },
    expected: { bankId: 'nubank', kind: 'expense', amount: 15000, method: 'pix', merchant: 'JOSE SOUSA' },
  },
  {
    name: 'saque',
    raw: { packageName: CAIXA, title: 'Saque realizado', text: 'Saque de R$ 200,00 realizado na sua conta.', postedAt: at(2026, 11, 27, 13, 0) },
    expected: { bankId: 'caixa', kind: 'expense', amount: 20000, method: 'cash' },
  },
];

export const rejected: Array<{ name: string; raw: RawNotification }> = [
  { name: 'promoção com valor', raw: { packageName: NU, title: 'Oferta para você', text: 'Ganhe R$ 50 de cashback em compras no cartão. Aproveite!', postedAt: at(2026, 11, 27) } },
  { name: 'código de segurança', raw: { packageName: INTER, title: 'Código', text: 'Seu código de segurança é 123456. Não compartilhe.', postedAt: at(2026, 11, 27) } },
  { name: 'aviso de acesso', raw: { packageName: CAIXA, title: 'Novo acesso', text: 'Detectamos um novo acesso à sua conta em outro aparelho.', postedAt: at(2026, 11, 27) } },
  { name: 'fatura fechou', raw: { packageName: NU, title: 'Fatura fechada', text: 'Sua fatura fechou. Valor: R$ 1.240,00, vence dia 10.', postedAt: at(2026, 11, 27) } },
  { name: 'aplicativo que não é de banco', raw: { packageName: 'com.exemplo.jogo', title: 'Compra aprovada', text: 'Compra de R$ 9,90 APROVADA em LOJA.', postedAt: at(2026, 11, 27) } },
  { name: 'sem valor', raw: { packageName: NU, title: 'Pix recebido', text: 'Você recebeu um Pix.', postedAt: at(2026, 11, 27) } },
];
