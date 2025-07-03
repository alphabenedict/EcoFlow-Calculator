
import * as React from 'react';
import { CalculatedCosts, Currency, Product, ProductQuantity } from '../../types'; 
import { CostBreakdown } from '../pricing/CostBreakdown';
import { DetailedMaterialCostsTable } from '../pricing/DetailedMaterialCostsTable'; 
import { YearlySubscriptionBreakdownTable } from '../pricing/YearlySubscriptionBreakdownTable';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';
import { SubscriptionCharts } from '../charts/SubscriptionCharts';


interface SubscriptionResultsViewProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  productQuantities: ProductQuantity[]; 
  allProducts: Product[];
  modelType: 'subscription';
  pricingDriver?: 'gm' | 'payback';
  targetGM?: number;
  targetPaybackPeriodMonths?: number;
  subscriptionPeriodMonths: number;
}

export const SubscriptionResultsView: React.FC<SubscriptionResultsViewProps> = ({ 
    costs, 
    currency, 
    productQuantities, 
    allProducts,
    modelType,
    pricingDriver, 
    targetGM, 
    targetPaybackPeriodMonths,
    subscriptionPeriodMonths
}) => {
  if (!costs) {
    return (
      <Card title="Subscription Model Results">
        <p className="text-[color:var(--theme-text-secondary)] mt-2">Calculating results... Ensure all inputs are provided.</p>
      </Card>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'р.ق' : '$')) : '$';

  const formatValue = (value: number | undefined, options: { isCurrency?: boolean; isPercent?: boolean; decimals?: number; unit?: string } = {}) => {
    if (value === undefined || isNaN(value)) return 'N/A';
    const { isCurrency, isPercent, decimals = 1, unit = '' } = options;
    if (isCurrency) {
      return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    if (isPercent) {
      return `${value.toFixed(decimals)}%`;
    }
    return `${value.toFixed(decimals)}${unit}`;
  };
  
  return (
    <div className="space-y-8">
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm">
            <h4 className="text-sm font-medium text-[color:var(--theme-text-secondary)]">Final Monthly Price (to Client)</h4>
            <p className="text-3xl font-bold text-[color:var(--theme-text-primary)] mt-1">
                {formatValue(costs.monthlySubscriptionPrice, { isCurrency: true })}
            </p>
        </div>
        <div className="bg-white p-4 border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm">
            <h4 className="text-sm font-medium text-[color:var(--theme-text-secondary)]">{pricingDriver === 'payback' ? 'Target Payback Period' : 'Resulting Payback Period'}</h4>
            <p className={`text-3xl font-bold mt-1 text-[color:var(--theme-primary-accent)]`}>
              {formatValue(costs.paybackPeriodMonths, { decimals: 1, unit: ' mo' })}
            </p>
        </div>
        <div className="bg-white p-4 border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm">
            <h4 className="text-sm font-medium text-[color:var(--theme-text-secondary)]">{pricingDriver === 'gm' ? 'Target Gross Margin' : 'Resulting Gross Margin'}</h4>
            <p className={`text-3xl font-bold mt-1 ${costs.calculatedSubscriptionGM === undefined || costs.calculatedSubscriptionGM >= 0 ? 'text-[color:var(--theme-success)]' : 'text-[color:var(--theme-danger)]'}`}>
              {formatValue(costs.calculatedSubscriptionGM, { isPercent: true })}
            </p>
        </div>
         <div className="bg-white p-4 border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm">
            <h4 className="text-sm font-medium text-[color:var(--theme-text-secondary)]">Total Contract Revenue</h4>
            <p className="text-3xl font-bold text-[color:var(--theme-text-primary)] mt-1">
                {formatValue(costs.totalSubscriptionRevenue, { isCurrency: true })}
            </p>
            <p className="text-xs text-right -mt-1 text-[color:var(--theme-text-tertiary)]">Over {subscriptionPeriodMonths} months</p>
        </div>
      </div>
      
      <SubscriptionCharts costs={costs} currency={currency} subscriptionPeriodMonths={subscriptionPeriodMonths} />

      <CostBreakdown 
        costs={costs} 
        currency={currency} 
        modelType={modelType}
        pricingDriver={pricingDriver} 
        targetGM={targetGM}
        targetPaybackPeriodMonths={targetPaybackPeriodMonths}
      />
      <DetailedMaterialCostsTable
        productQuantities={productQuantities}
        allProducts={allProducts}
        currency={currency}
        modelCalculatedCosts={costs}
        sellingPriceMarkupPercentage={0} 
        modelType={modelType} 
      />
      {costs.yearlySubscriptionBreakdown && costs.yearlySubscriptionBreakdown.length > 0 && (
        <YearlySubscriptionBreakdownTable 
            yearlyData={costs.yearlySubscriptionBreakdown} 
            currency={currency} 
        />
      )}
    </div>
  );
};
