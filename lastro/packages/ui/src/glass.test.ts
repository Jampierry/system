import { describe, it, expect } from 'vitest';
import { glassMode, parseOsVersion } from './glass';

describe('glassMode', () => {
  it('desligado devolve off em qualquer plataforma', () => {
    expect(glassMode('ios', 26, false)).toBe('off');
    expect(glassMode('android', 35, false)).toBe('off');
  });
  it('iOS 26 ou superior ligado usa o vidro nativo', () => {
    expect(glassMode('ios', 26, true)).toBe('native');
    expect(glassMode('ios', 27, true)).toBe('native');
  });
  it('iOS anterior ao 26 usa o desfoque', () => {
    expect(glassMode('ios', 25, true)).toBe('blur');
    expect(glassMode('ios', 16, true)).toBe('blur');
  });
  it('Android ligado usa o desfoque', () => {
    expect(glassMode('android', 14, true)).toBe('blur');
  });
});

describe('parseOsVersion', () => {
  it('lê a versão principal de texto ou número', () => {
    expect(parseOsVersion('26.0.1')).toBe(26);
    expect(parseOsVersion(34)).toBe(34);
    expect(parseOsVersion('abc')).toBe(0);
  });
});
