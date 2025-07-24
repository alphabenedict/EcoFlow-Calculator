

import * as React from 'react';
import { CalculatedCosts, Currency, Product, ProductQuantity, DirectPurchasePricingParams } from '../../types';
import { CostBreakdown } from '../pricing/CostBreakdown';
import { DetailedMaterialCostsTable } from '../pricing/DetailedMaterialCostsTable';
import { CURRENCY_OPTIONS } from '../../constants';

interface DirectPurchaseResultsViewProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  productQuantities: ProductQuantity[];
  allProducts: Product[];
  modelType: 'directPurchase';
  directPurchaseInputs: DirectPurchasePricingParams;
}

export const DirectPurchaseResultsView: React.FC<DirectPurchaseResultsViewProps> = React.memo(({
  costs,
  currency,
  productQuantities,
  allProducts,
  modelType,
  directPurchaseInputs,
}) => {
  if (!costs) {
    return (
      <div className="p-6 bg-white rounded-lg border border-[color:var(--theme-border-primary)] shadow-sm">
        <h3 className="text-lg font-medium">Direct Purchase Results</h3>
        <p className="text-[color:var(--theme-text-secondary)] mt-2">Enter quantities and parameters to see the breakdown.</p>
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

  const finalSellingPriceFormatted = costs.finalSellingPrice !== undefined
    ? `${currencySymbol}${costs.finalSellingPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : 'N/A';

  const actualGM = costs.grossMarginPercentage;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-4 border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm">
            <h4 className="text-sm font-medium text-[color:var(--theme-text-secondary)]">Final Selling Price</h4>
            <p className="text-3xl font-bold text-[color:var(--theme-text-primary)] mt-1">
                {finalSellingPriceFormatted}
            </p>
        </div>
        <div className="bg-white p-4 border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm">
            <h4 className="text-sm font-medium text-[color:var(--theme-text-secondary)]">Actual Gross Margin</h4>
            <p className={`text-3xl font-bold mt-1 ${actualGM === undefined || actualGM >= 0 ? 'text-[color:var(--theme-success)]' : 'text-[color:var(--theme-danger)]'}`}>
              {actualGM !== undefined ? `${actualGM.toFixed(1)}%` : 'N/A'}
            </p>
        </div>
      </div>
      
       {costs.uninstallationCostOptedOut && (
         <p className="text-xs text-center -mt-4 mb-4 text-[color:var(--theme-text-tertiary)]">
           Note: Uninstallation cost was opted out and is excluded from COGS.
         </p>
       )}

      <CostBreakdown costs={costs} currency={currency} modelType={modelType} />

      <div className="space-y-8">
        <DetailedMaterialCostsTable
          productQuantities={productQuantities}
          allProducts={allProducts}
          currency={currency}
          modelCalculatedCosts={costs}
          modelType={modelType}
          distributionMode="proportional"
        />

        <DetailedMaterialCostsTable
          productQuantities={productQuantities}
          allProducts={allProducts}
          currency={currency}
          modelCalculatedCosts={costs}
          modelType={modelType}
          distributionMode="separate"
        />
      </div>
    </div>
  );
});