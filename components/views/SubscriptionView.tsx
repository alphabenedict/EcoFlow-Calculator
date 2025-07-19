import * as React from 'react';
import { CalculatedCosts, Currency, Product, ProductQuantity } from '../../types'; 
import { CostBreakdown } from '../pricing/CostBreakdown';
import { DetailedMaterialCostsTable } from '../pricing/DetailedMaterialCostsTable'; 
import { YearlySubscriptionBreakdownTable } from '../pricing/YearlySubscriptionBreakdownTable';
import { Card } from '../common/Card';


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

export const SubscriptionResultsView: React.FC<SubscriptionResultsViewProps> = React.memo(({ 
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
  
  return (
    <div className="space-y-8">
      
      <CostBreakdown 
        costs={costs} 
        currency={currency} 
        modelType={modelType}
        pricingDriver={pricingDriver} 
        targetGM={targetGM}
        targetPaybackPeriodMonths={targetPaybackPeriodMonths}
        subscriptionPeriodMonths={subscriptionPeriodMonths}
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
});
