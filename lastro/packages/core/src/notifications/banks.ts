export type BankId =
  | 'inter' | 'caixa' | 'nubank' | 'c6' | 'itau' | 'bradesco' | 'bb' | 'santander' | 'picpay' | 'mercadopago';

export type Bank = {
  name: string;
  /** Nome do pacote Android do aplicativo do banco. */
  packageNames: string[];
  /**
   * `false` = nome de pacote escrito de memória, NÃO confirmado.
   * Confirme instalando o app ou pela página dele na Play Store antes de publicar.
   * Pacote errado só faz o app não capturar nada daquele banco; não causa dano.
   */
  verified: boolean;
};

/** Ordem: os bancos de desenvolvimento do dono primeiro (Inter, Caixa, Nubank, C6). */
export const BANKS: Record<BankId, Bank> = {
  inter: { name: 'Inter', packageNames: ['br.com.intermedium'], verified: false },
  caixa: { name: 'Caixa', packageNames: ['br.com.gabba.Caixa'], verified: false },
  nubank: { name: 'Nubank', packageNames: ['com.nu.production'], verified: false },
  c6: { name: 'C6 Bank', packageNames: ['com.c6bank.app'], verified: false },
  itau: { name: 'Itaú', packageNames: ['com.itau'], verified: false },
  bradesco: { name: 'Bradesco', packageNames: ['com.bradesco'], verified: false },
  bb: { name: 'Banco do Brasil', packageNames: ['br.com.bb.android'], verified: false },
  santander: { name: 'Santander', packageNames: ['com.santander.app'], verified: false },
  picpay: { name: 'PicPay', packageNames: ['com.picpay'], verified: false },
  mercadopago: { name: 'Mercado Pago', packageNames: ['com.mercadopago.wallet'], verified: false },
};

export function bankForPackage(packageName: string): BankId | undefined {
  return (Object.keys(BANKS) as BankId[]).find((id) => BANKS[id].packageNames.includes(packageName));
}
