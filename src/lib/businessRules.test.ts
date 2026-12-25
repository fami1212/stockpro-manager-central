import { describe, expect, test } from 'bun:test';
import { inventoryValue } from './inventoryValue';
import { preparePurchase } from './purchaseOrderInput';
import { normalizePhone } from './phone';
import { parseCSV, parseVCard } from './contactsImport';
import { calculateProductPurchasePrices, calculateUnitMargin, getStockStatus } from './productPricing';

describe('Inventory at cost price', () => {
  test('values 10 units at cost 200, not selling price 500', () => {
    const product = { stock: 10, buy_price: 200, sell_price: 500 };
    expect(inventoryValue(product)).toBe(2000);
  });
  test('zero cost must not fall back to a different alias', () => {
    expect(inventoryValue({ stock: 10, buy_price: 0, buyPrice: 500 })).toBe(0);
  });
});
const input = { supplier_id: 'supplier', expected_date: '', items: [{ product_id: 'product', quantity: 2, unit_price: 125 }] };
test('purchase without delivery date has null date and calculated total', () => {
  expect(preparePurchase(input)).toEqual({ expected_date: null, items: [{ product_id: 'product', quantity: 2, unit_price: 125, total: 250 }], total: 250 });
});
test('purchase rejects an unselected product', () => {
  expect(() => preparePurchase({ ...input, items: [{ product_id: '', quantity: 1, unit_price: 10 }] })).toThrow();
});
test('purchase rejects fractional quantities', () => {
  expect(() => preparePurchase({ ...input, items: [{ product_id: 'product', quantity: 1.5, unit_price: 10 }] })).toThrow();
});
test('precise Senegal and France numbers normalize; malformed lengths are excluded', () => {
  expect(normalizePhone('77 123 45 67', '221')).toBe('221771234567');
  expect(normalizePhone('00221771234567')).toBe('221771234567');
  expect(normalizePhone('06 12 34 56 78', '33')).toBe('33612345678');
  expect(normalizePhone('+22177123')).toBeNull();
});
test('CSV import preserves quoted names containing delimiters', () => {
  expect(parseCSV('nom,phone,email\n"Lo, Ibrahima",+221771234567,ibra@example.com')[0]).toEqual({ name: 'Lo, Ibrahima', phone: '+221771234567', email: 'ibra@example.com' });
});
test('vCard imports the exported contact phone', () => {
  expect(parseVCard('BEGIN:VCARD\nVERSION:3.0\nFN:Anna Camara\nTEL:+221771234567\nEND:VCARD')[0]).toEqual({ name: 'Anna Camara', phone: '+221771234567', email: null });
});

test('unit purchase price stores the unit cost and total for the entered stock', () => {
  expect(calculateProductPurchasePrices(10, 200, 'unit')).toEqual({ buy_price: 200, total_buy_price: 2000 });
});

test('bulk purchase total derives the unit cost and preserves the paid total', () => {
  expect(calculateProductPurchasePrices(10, 2000, 'total')).toEqual({ buy_price: 200, total_buy_price: 2000 });
});

test('bulk total cannot be converted without a positive quantity', () => {
  expect(() => calculateProductPurchasePrices(0, 2000, 'total')).toThrow('Ajoutez une quantité');
});

test('unit margin is measured against the selling price', () => {
  expect(calculateUnitMargin(200, 500)).toEqual({ amount: 300, percentage: 60 });
});

test('stock alert includes the exact threshold and distinguishes empty stock', () => {
  expect(getStockStatus(5, 5)).toBe('Stock bas');
  expect(getStockStatus(0, 5)).toBe('Rupture');
  expect(getStockStatus(6, 5)).toBe('En stock');
});