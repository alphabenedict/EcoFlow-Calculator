import * as React from 'react';
import { Product, Currency } from '../../types';
import { Input } from '../common/Input';
import { getPriceForQuantity } from '../../services/pricingService';

interface ProductRowProps {
  product: Product;
  quantity: number;
  onQuantityChange: (productId: string, quantity: number) => void;
  currencySymbol: string;
  currency: Currency; // Added currency prop
}

export const ProductRow: React.FC<ProductRowProps> = ({ product, quantity, onQuantityChange, currencySymbol, currency }) => {
  // Use selected currency for price calculation
  const unitPrice = getPriceForQuantity(product, quantity, currency);
  const totalProductPrice = unitPrice * quantity;

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    onQuantityChange(product.id, isNaN(value) || value < 0 ? 0 : value);
  };

  return (
    <tr className="border-b border-slate-700 hover:bg-slate-750 transition-colors duration-150">
      <td className="py-3 px-4 text-sm text-slate-300">{product.name}</td>
      <td className="py-3 px-4">
        <Input
          type="number"
          value={quantity}
          onChange={handleQuantityChange}
          min="0"
          className="w-24 text-right bg-slate-700 border-slate-600 text-slate-100"
          aria-label={`Quantity for ${product.name}`}
        />
      </td>
      <td className="py-3 px-4 text-sm text-slate-300 text-right">{product.unit}</td>
      <td className="py-3 px-4 text-sm text-slate-300 text-right">
        {currencySymbol}{unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </td>
      <td className="py-3 px-4 text-sm font-medium text-cyan-400 text-right">
        {currencySymbol}{totalProductPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </td>
    </tr>
  );
};