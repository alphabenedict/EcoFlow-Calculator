
import React from 'react';
import { Product, ProductQuantity, Currency } from '../../types';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS, ALL_PRODUCTS } from '../../constants';
import { getPriceForQuantity } from '../../services/pricingService';

interface SelectedProductsTableProps {
  productQuantities: ProductQuantity[];
  allProducts: Product[]; 
  currency: Currency;
  onQuantityChange: (productId: string, quantity: number) => void;
  onRemoveProduct: (productId: string) => void;
}

export const SelectedProductsTable: React.FC<SelectedProductsTableProps> = ({
  productQuantities,
  allProducts,
  currency,
  onQuantityChange,
  onRemoveProduct,
}) => {
  const selectedItems = productQuantities.filter(pq => pq.quantity > 0);

  if (selectedItems.length === 0) {
    return (
      <Card title="Selected Products for Quote">
        <p style={{ color: 'var(--theme-text-tertiary)' }}>No products added to the quote yet. Use the 'Add Products to Quote' section above.</p>
      </Card>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$') : '$';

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
    <Card title="Selected Products for Quote" className="overflow-x-auto">
      <table className="min-w-full divide-y" style={{ borderColor: 'var(--theme-border-secondary)', fontFamily: 'var(--font-primary)'}}>
        <thead style={{ backgroundColor: 'var(--theme-bg-card-secondary)' }}>
          <tr>
            <th scope="col" className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--theme-text-tertiary)'}}>Product Name</th>
            <th scope="col" className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--theme-text-tertiary)'}}>Quantity</th>
            <th scope="col" className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--theme-text-tertiary)'}}>Unit Price ({currency})</th>
            <th scope="col" className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--theme-text-tertiary)'}}>Total Price ({currency})</th>
            <th scope="col" className="py-3 px-4 text-center text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--theme-text-tertiary)'}}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y" style={{ backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-secondary)'}}>
          {selectedItems.map(pq => {
            const product = allProducts.find(p => p.id === pq.productId);
            if (!product) return null;

            const unitPrice = getPriceForQuantity(product, pq.quantity, currency);
            const totalProductPrice = unitPrice * pq.quantity;

            return (
              <tr key={product.id} className="border-b transition-colors duration-150" style={{borderColor: 'var(--theme-border-secondary)'}} 
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--theme-bg-card-secondary)'}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = 'var(--theme-bg-card)'}
              >
                <td className="py-3 px-4 text-sm" style={{color: 'var(--theme-text-primary)'}}>{product.name}</td>
                <td className="py-3 px-4">
                  <Input
                    type="number"
                    value={pq.quantity}
                    onChange={(e) => onQuantityChange(product.id, Math.max(0, parseInt(e.target.value, 10) || 0))}
                    min="0"
                    className="w-24 text-right" 
                    aria-label={`Quantity for ${product.name}`}
                  />
                </td>
                <td className="py-3 px-4 text-sm text-right" style={{color: 'var(--theme-text-primary)'}}>
                  {currencySymbol}{unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="py-3 px-4 text-sm font-medium text-right" style={{color: 'var(--theme-primary-blue)'}}>
                  {currencySymbol}{totalProductPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="py-3 px-4 text-center">
                  <Button
                    onClick={() => onRemoveProduct(product.id)}
                    variant="danger"
                    size="sm"
                    aria-label={`Remove ${product.name} from quote`}
                  >
                    Remove
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot style={{ backgroundColor: 'var(--theme-bg-card-secondary)', borderTop: '2px solid var(--theme-primary-blue)'}}>
          <tr>
            <td className="py-3 px-4 text-left text-sm font-semibold" style={{color: 'var(--theme-primary-blue)'}}>GRAND TOTAL</td>
            <td className="py-3 px-4 text-left text-sm font-semibold" style={{color: 'var(--theme-text-primary)'}}>{totalItemsQuantity}</td>
            <td className="py-3 px-4 text-right text-sm font-semibold" colSpan={1}></td>
            <td className="py-3 px-4 text-right text-sm font-bold" style={{color: 'var(--theme-primary-blue)'}}>
              {currencySymbol}{grandTotalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </td>
            <td className="py-3 px-4"></td>
          </tr>
        </tfoot>
      </table>
    </Card>
  );
};