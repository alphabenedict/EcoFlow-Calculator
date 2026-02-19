import * as React from 'react';
import { Product, ProductQuantity, Currency } from '../../types';
import { Button } from '../common/Button';
import { QuantityInput } from '../common/QuantityInput';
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
    <tr key={product.id} className="border-b border-gray-200 last:border-b-0 even:bg-gray-50 hover:bg-blue-50 transition-colors duration-150">
      <td className="py-4 px-6 text-sm text-gray-800 font-medium whitespace-nowrap">
        <div>
          {product.name}
          {product.remarks && (
            <p className="text-xs text-[color:var(--theme-text-secondary)] mt-0.5 font-normal italic">
              {product.remarks}
            </p>
          )}
        </div>
      </td>
      <td className="py-4 px-6">
        <QuantityInput
          value={quantity}
          onChange={(newVal) => onQuantityChange(product.id, newVal)}
          min={0}
        />
      </td>
      <td className="py-4 px-6 text-sm text-right text-gray-600 whitespace-nowrap">
        {currencySymbol}{unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </td>
      <td className="py-4 px-6 text-sm font-semibold text-right text-gray-900 whitespace-nowrap">
        {currencySymbol}{totalProductPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </td>
      <td className="py-4 px-6 text-center">
        <Button
          onClick={() => onRemoveProduct(product.id)}
          variant="danger"
          size="sm"
          className="text-gray-400 hover:text-[color:var(--theme-danger)]"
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
      <div className="p-6 border border-dashed border-[color:var(--theme-border-primary)] rounded-lg text-center bg-gray-50">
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
    <div className="overflow-x-auto border border-gray-200 rounded-lg bg-white">
      <table className="min-w-full">
        <thead>
          <tr className="border-b-2 border-gray-200 bg-gray-50">
            <th scope="col" className="py-3 px-6 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Product</th>
            <th scope="col" className="py-3 px-6 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider">Quantity</th>
            <th scope="col" className="py-3 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Unit Price</th>
            <th scope="col" className="py-3 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Total Price</th>
            <th scope="col" className="py-3 px-6 text-center text-sm font-semibold text-gray-600 uppercase tracking-wider"></th>
          </tr>
        </thead>
        <tbody className="bg-white">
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
        <tfoot className="bg-gray-100">
          <tr className="border-t-2 border-gray-300">
            <td className="py-4 px-6 text-left text-base font-semibold text-gray-800">Total</td>
            <td className="py-4 px-6 text-center text-base font-semibold text-gray-800">{totalItemsQuantity}</td>
            <td className="py-4 px-6"></td>
            <td className="py-4 px-6 text-right text-base font-bold text-gray-900">
              {currencySymbol}{grandTotalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td className="py-4 px-6"></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
});