export type PurchasePriceMode = 'unit' | 'total';

export interface ProductPurchasePrices {
  buy_price: number;
  total_buy_price: number;
}

export function calculateProductPurchasePrices(
  quantity: number,
  enteredPrice: number,
  mode: PurchasePriceMode
): ProductPurchasePrices {
  if (!Number.isFinite(quantity) || quantity < 0 || !Number.isInteger(quantity)) {
    throw new Error('La quantité doit être un nombre entier positif ou nul.');
  }

  if (!Number.isFinite(enteredPrice) || enteredPrice < 0) {
    throw new Error('Le prix d’achat doit être un montant positif ou nul.');
  }

  if (mode === 'total') {
    if (quantity === 0 && enteredPrice > 0) {
      throw new Error('Ajoutez une quantité pour calculer le prix d’achat unitaire.');
    }

    return {
      buy_price: quantity > 0 ? enteredPrice / quantity : 0,
      total_buy_price: enteredPrice,
    };
  }

  return {
    buy_price: enteredPrice,
    total_buy_price: quantity * enteredPrice,
  };
}

export function calculateUnitMargin(buyPrice: number, sellPrice: number) {
  const amount = sellPrice - buyPrice;

  return {
    amount,
    percentage: sellPrice > 0 ? (amount / sellPrice) * 100 : 0,
  };
}

export function getStockStatus(stock: number, alertThreshold: number): 'En stock' | 'Stock bas' | 'Rupture' {
  if (stock <= 0) return 'Rupture';
  if (stock <= alertThreshold) return 'Stock bas';
  return 'En stock';
}