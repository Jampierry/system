export type GlassMode = 'off' | 'native' | 'blur';

/**
 * Como desenhar o vidro. Ligado no iOS 26 ou superior usa o vidro nativo; nos demais
 * (iOS anterior e Android) usa desfoque com translucidez, sem a refração real.
 */
export function glassMode(platform: 'ios' | 'android', osVersion: number, enabled: boolean): GlassMode {
  if (!enabled) return 'off';
  if (platform === 'ios' && osVersion >= 26) return 'native';
  return 'blur';
}

/** `Platform.Version` vem como número no Android e texto no iOS. */
export function parseOsVersion(v: string | number): number {
  const n = typeof v === 'number' ? v : parseInt(v, 10);
  return Number.isFinite(n) ? n : 0;
}
