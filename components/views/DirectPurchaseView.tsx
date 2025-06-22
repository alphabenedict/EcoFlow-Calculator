
import React from 'react';
import { CalculatedCosts, Currency, Product, ProductQuantity, DirectPurchasePricingParams } from '../../types';
import { CostBreakdown } from '../pricing/CostBreakdown';
import { Card } from '../common/Card';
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
      <Card title="Direct Purchase Results">
        <p style={{color: 'var(--theme-text-tertiary)'}}>Calculating results... Ensure all inputs are provided.</p>
      </Card>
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
    <div className="space-y-6">
      <Card title={`Final Selling Price: ${finalSellingPriceFormatted}`} className="mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <div className="flex flex-col justify-center items-center p-4 rounded-md" style={{backgroundColor: 'var(--theme-bg-card-secondary)'}}>
            <span className="text-sm font-medium" style={{color: 'var(--theme-text-tertiary)'}}>Actual Gross Margin</span>
            <span className="text-4xl font-bold mt-1" style={{color: 'var(--theme-primary-blue)'}}>
              {actualGM !== undefined ? `${actualGM.toFixed(1)}%` : 'N/A'}
            </span>
          </div>
          <GMComparisonChart actualGM={actualGM} targetGM={targetGM} />
        </div>
      </Card>

      <HorizontalWaterfallChart costs={costs} currency={currency} />
       {costs.uninstallationCostOptedOut && (
         <p className="text-xs text-center -mt-4 mb-4" style={{ color: 'var(--theme-text-tertiary)' }}>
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
