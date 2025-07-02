
import React from 'react';
import { CalculatedCosts, Currency, Product, ProductQuantity, DirectPurchasePricingParams } from '../../types';
import { CostBreakdown } from '../pricing/CostBreakdown';
import { DetailedMaterialCostsTable } from '../pricing/DetailedMaterialCostsTable';
import { HorizontalWaterfallChart } from '../charts/HorizontalWaterfallChart';
import { GMComparisonChart } from '../charts/GMComparisonChart';
import { DEFAULT_DIRECT_PURCHASE_TARGET_GM, CURRENCY_OPTIONS } from '../../constants';

interface DirectPurchaseResultsViewProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  productQuantities: ProductQuantity[];
  allProducts: Product[];
  modelType: 'directPurchase';
  directPurchaseInputs: DirectPurchasePricingParams;
}

export const DirectPurchaseResultsView: React.FC<DirectPurchaseResultsViewProps> = ({
  costs,
  currency,
  productQuantities,
  allProducts,
  modelType,
  directPurchaseInputs,
}) => {
  if (!costs) {
    return (
      <div>
        <h3 className="text-xl font-semibold">Direct Purchase Results</h3>
        <p className="text-[color:var(--theme-text-secondary)] mt-2">Calculating results... Ensure all inputs are provided.</p>
      </div>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';

  const finalSellingPriceFormatted = costs.finalSellingPrice !== undefined
    ? `${currencySymbol}${costs.finalSellingPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : 'N/A';

  const actualGM = costs.grossMarginPercentage;
  const targetGM = directPurchaseInputs.targetGM !== undefined && directPurchaseInputs.targetGM > 0
                  ? directPurchaseInputs.targetGM
                  : DEFAULT_DIRECT_PURCHASE_TARGET_GM;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div className="p-4 rounded-lg bg-[color:var(--theme-bg-card-secondary)]">
          <span className="text-sm font-medium text-[color:var(--theme-text-secondary)]">Final Selling Price</span>
          <p className="text-5xl font-bold mt-1 text-[color:var(--theme-primary-blue)]">
            {finalSellingPriceFormatted}
          </p>
        </div>
        <div className="p-4 rounded-lg bg-[color:var(--theme-bg-card-secondary)]">
           <span className="text-sm font-medium text-[color:var(--theme-text-secondary)]">Actual Gross Margin</span>
            <p className="text-5xl font-bold mt-1 text-[color:var(--theme-success)]">
              {actualGM !== undefined ? `${actualGM.toFixed(1)}%` : 'N/A'}
            </p>
        </div>
      </div>
      
      <GMComparisonChart actualGM={actualGM} targetGM={targetGM} />

      <HorizontalWaterfallChart costs={costs} currency={currency} />
       {costs.uninstallationCostOptedOut && (
         <p className="text-xs text-center -mt-4 mb-4 text-[color:var(--theme-text-tertiary)]">
           Note: Uninstallation cost was opted out and is excluded from COGS.
         </p>
       )}

      <CostBreakdown costs={costs} currency={currency} modelType={modelType} />

      <DetailedMaterialCostsTable
        productQuantities={productQuantities}
        allProducts={allProducts}
        currency={currency}
        modelCalculatedCosts={costs}
        sellingPriceMarkupPercentage={directPurchaseInputs.targetGM === 0 ? (directPurchaseInputs.materialDiscountPercentage !== undefined ? 0 : 45) : undefined} // Logic simplification for table display
        modelType={modelType}
      />
    </div>
  );
};