import * as React from 'react';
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
      <div className="break-inside-avoid">
        <h3 className="text-xl font-bold" style={{fontFamily: 'var(--font-headline)'}}>Direct Purchase Results</h3>
        <p className="text-[color:var(--theme-text-secondary)] mt-2 italic">Enter quantities and parameters to see the breakdown.</p>
      </div>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'р.ق' : '$')) : '$';

  const finalSellingPriceFormatted = costs.finalSellingPrice !== undefined
    ? `${currencySymbol}${costs.finalSellingPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : 'N/A';

  const actualGM = costs.grossMarginPercentage;
  const targetGM = directPurchaseInputs.targetGM !== undefined && directPurchaseInputs.targetGM > 0
                  ? directPurchaseInputs.targetGM
                  : DEFAULT_DIRECT_PURCHASE_TARGET_GM;

  return (
    <div className="space-y-6 break-inside-avoid">
      <div className="grid grid-cols-1 gap-6">
        <div className="text-center p-4 border-y-2 border-y-double border-[color:var(--theme-border-primary)]">
          <span className="text-sm font-medium text-[color:var(--theme-text-secondary)] font-headline uppercase tracking-wider">Final Selling Price</span>
          <p className="text-5xl font-bold mt-1 text-[color:var(--theme-text-headline)]" style={{fontFamily: 'var(--font-headline)'}}>
            {finalSellingPriceFormatted}
          </p>
        </div>
        <div className="text-center p-4">
           <span className="text-sm font-medium text-[color:var(--theme-text-secondary)] font-headline uppercase tracking-wider">Actual Gross Margin</span>
            <p className="text-5xl font-bold mt-1 text-[color:var(--theme-success)]" style={{fontFamily: 'var(--font-headline)'}}>
              {actualGM !== undefined ? `${actualGM.toFixed(1)}%` : 'N/A'}
            </p>
        </div>
      </div>
      
      <GMComparisonChart actualGM={actualGM} targetGM={targetGM} />

      <HorizontalWaterfallChart costs={costs} currency={currency} />
       {costs.uninstallationCostOptedOut && (
         <p className="text-xs text-center -mt-4 mb-4 text-[color:var(--theme-text-tertiary)] italic">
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