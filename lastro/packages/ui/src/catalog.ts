/** Catálogos sem React, para usar em testes e nos serviços. */

export const ICON_NAMES = [
  'home', 'list', 'plus', 'card', 'grid', 'eye', 'search', 'close', 'chevron-left', 'chevron-right',
  'bank', 'clock', 'chart', 'target', 'repeat', 'tag', 'settings', 'inbox',
  'cart', 'car', 'heart', 'utensils', 'play', 'briefcase', 'gift', 'book',
] as const;

export type IconName = (typeof ICON_NAMES)[number];

/** Cores permitidas para categorias: a família do Cobalto, que funciona nos dois temas. */
export const categoryColors = [
  '#1F4FD6', '#6F8FEA', '#B7C8F5', '#A9B2C6', '#86A6FF', '#5C7FE0', '#3A55A8', '#4A5470',
] as const;
