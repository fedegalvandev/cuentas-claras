import { InvalidAmountError, parseAmount, UnsupportedCurrencyError } from './money';

describe('parseAmount', () => {
  it('convierte a unidad mínima sin floats', () => {
    expect(parseAmount('1500.50', 'ARS')).toBe(150050n);
    expect(parseAmount('1500.5', 'ARS')).toBe(150050n);
    expect(parseAmount('1500', 'USD')).toBe(150000n);
    expect(parseAmount('0.10', 'USD')).toBe(10n);
    expect(parseAmount('19.99', 'USD')).toBe(1999n); // 19.99 * 100 en float da 1998.9999...
  });

  it('respeta los decimales de cada moneda (JPY = 0)', () => {
    expect(parseAmount('500', 'JPY')).toBe(500n);
    expect(() => parseAmount('500.5', 'JPY')).toThrow(InvalidAmountError);
  });

  it('rechaza montos inválidos', () => {
    for (const bad of ['0', '0.00', '-5', '1e3', '1,5', ' 5', '', 'abc', '1.234']) {
      expect(() => parseAmount(bad, 'USD')).toThrow(InvalidAmountError);
    }
  });

  it('rechaza monedas desconocidas', () => {
    expect(() => parseAmount('10', 'XXQ')).toThrow(UnsupportedCurrencyError);
  });
});
