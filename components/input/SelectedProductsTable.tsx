
import * as React from 'react';
import { Product, ProductQuantity, Currency } from '../../types';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { CURRENCY_OPTIONS, ALL_PRODUCTS } from '../../constants';
import { getPriceForQuantity } from '../../services/pricingService';

interface ProductRowProps {
  product: Product;
  quantity: number;
  currency: Currency;
  currencySymbol: string;
  onQuantityChange: (productId: string, quantity: number) => void;
  onRemoveProduct: (productId: string) => void;
}

const ProductRow: React.FC<ProductRowProps> = React.memo(({
  product,
  quantity,
  currency,
  currencySymbol,
  onQuantityChange,
  onRemoveProduct
}) => {
  const unitPrice = getPriceForQuantity(product, quantity, currency);
  const totalProductPrice = unitPrice * quantity;

  return (
    <tr key={product.id}>
      <td className="py-3 px-4 text-sm text-[color:var(--theme-text-primary)]">{product.name}</td>
      <td className="py-3 px-4">
        <Input
          type="number"
          value={quantity}
          onChange={(e) => onQuantityChange(product.id, Math.max(0, parseInt(e.target.value, 10) || 0))}
          min="0"
          className="w-20 text-center"
          aria-label={`Quantity for ${product.name}`}
        />
      </td>
      <td className="py-3 px-4 text-sm text-right text-[color:var(--theme-text-secondary)]">
        {currencySymbol}{unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </td>
      <td className="py-3 px-4 text-sm font-medium text-right text-[color:var(--theme-text-primary)]">
        {currencySymbol}{totalProductPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </td>
      <td className="py-3 px-4 text-center">
        <Button
          onClick={() => onRemoveProduct(product.id)}
          variant="link"
          size="sm"
          className="hover:text-red-700"
          aria-label={`Remove ${product.name} from quote`}
        >
          ✕
        </Button>
      </td>
    </tr>
  );
});


interface SelectedProductsTableProps {
  productQuantities: ProductQuantity[];
  allProducts: Product[];
  currency: Currency;
  onQuantityChange: (productId: string, quantity: number) => void;
  onRemoveProduct: (productId: string) => void;
}

export const SelectedProductsTable: React.FC<SelectedProductsTableProps> = React.memo(({
  productQuantities,
  allProducts,
  currency,
  onQuantityChange,
  onRemoveProduct,
}) => {
  const selectedItems = productQuantities.filter(pq => pq.quantity > 0);

  if (selectedItems.length === 0) {
    return (
      <div className="p-6 border border-dashed border-[color:var(--theme-border-primary)] rounded-lg text-center bg-white">
        <p className="text-[color:var(--theme-text-secondary)]">No products added to the quote yet.</p>
      </div>
    );
  }

  const getCurrencySymbol = (c: Currency) => {
    switch (c) {
      case 'USD': return '$';
      case 'IDR': return 'Rp';
      case 'QAR': return 'QAR';
      case 'SGD': return 'S$';
      default: return '$';
    }
  };
  const currencySymbol = getCurrencySymbol(currency);

  let totalItemsQuantity = 0;
  let grandTotalPrice = 0;

  selectedItems.forEach(pq => {
    const product = allProducts.find(p => p.id === pq.productId);
    if (product) {
      totalItemsQuantity += pq.quantity;
      const unitPrice = getPriceForQuantity(product, pq.quantity, currency);
      grandTotalPrice += unitPrice * pq.quantity;
    }
  });

  return (
    <div className="overflow-x-auto border border-[color:var(--theme-border-primary)] rounded-lg bg-white shadow-sm">
      <table className="min-w-full">
        <thead>
          <tr className="border-b border-[color:var(--theme-border-primary)] bg-[color:var(--theme-bg-card-secondary)]">
            <th scope="col" className="py-2 px-4 text-left text-xs font-medium uppercase tracking-wider text-[color:var(--theme-text-secondary)]">Product</th>
            <th scope="col" className="py-2 px-4 text-center text-xs font-medium uppercase tracking-wider text-[color:var(--theme-text-secondary)]">Quantity</th>
            <th scope="col" className="py-2 px-4 text-right text-xs font-medium uppercase tracking-wider text-[color:var(--theme-text-secondary)]">Unit Price</th>
            <th scope="col" className="py-2 px-4 text-right text-xs font-medium uppercase tracking-wider text-[color:var(--theme-text-secondary)]">Total Price</th>
            <th scope="col" className="py-2 px-4 text-center text-xs font-medium uppercase tracking-wider text-[color:var(--theme-text-secondary)]"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[color:var(--theme-border-secondary)]">
          {selectedItems.map(pq => {
            const product = allProducts.find(p => p.id === pq.productId);
            if (!product) return null;
            return (
              <ProductRow
                key={product.id}
                product={product}
                quantity={pq.quantity}
                currency={currency}
                currencySymbol={currencySymbol}
                onQuantityChange={onQuantityChange}
                onRemoveProduct={onRemoveProduct}
              />
            );
          })}
        </tbody>
        <tfoot className="border-t-2 border-[color:var(--theme-primary-accent)] bg-[color:var(--theme-bg-card-secondary)]">
          <tr>
            <td className="py-3 px-4 text-left text-sm font-medium text-[color:var(--theme-text-primary)]">Total</td>
            <td className="py-3 px-4 text-center text-sm font-medium text-[color:var(--theme-text-primary)]">{totalItemsQuantity}</td>
            <td className="py-3 px-4"></td>
            <td className="py-3 px-4 text-right text-sm font-bold text-[color:var(--theme-text-primary)]">
              {currencySymbol}{grandTotalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td className="py-3 px-4"></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
});