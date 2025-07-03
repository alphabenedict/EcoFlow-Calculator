import * as React from 'react';
import { CalculatedCosts, Currency, Product, ProductQuantity } from '../../types'; 
import { CostBreakdown } from '../pricing/CostBreakdown';
import { BreakdownPieChart } from '../charts/BreakdownPieChart';
import { OverviewBarChart } from '../charts/OverviewBarChart';
import { DetailedMaterialCostsTable } from '../pricing/DetailedMaterialCostsTable'; 
import { YearlySubscriptionBreakdownTable } from '../pricing/YearlySubscriptionBreakdownTable';
import { SubscriptionMonthlyFeeWaterfall } from '../charts/SubscriptionMonthlyFeeWaterfall';
import { SubscriptionPaybackCurve } from '../charts/SubscriptionPaybackCurve';
import { SubscriptionYearlyPnlChart } from '../charts/SubscriptionYearlyPnlChart';
import { SubscriptionGmPaybackComparisonChart } from '../charts/SubscriptionGmPaybackComparisonChart';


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
      <div>
        <h3 className="text-xl font-semibold">Subscription Model Results</h3>
        <p className="text-[color:var(--theme-text-secondary)] mt-2">Calculating results... Ensure all inputs are provided.</p>
      </div>
    );
  }
  
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <BreakdownPieChart costs={costs} currency={currency} modelType={modelType}/> 
        <OverviewBarChart costs={costs} modelType={modelType} />
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <SubscriptionMonthlyFeeWaterfall costs={costs} currency={currency} subscriptionPeriodMonths={subscriptionPeriodMonths} />
        <SubscriptionGmPaybackComparisonChart
            costs={costs}
            pricingDriver={pricingDriver}
            targetGM={targetGM}
            targetPaybackPeriodMonths={targetPaybackPeriodMonths}
        />
      </div>

       <SubscriptionPaybackCurve costs={costs} currency={currency} subscriptionPeriodMonths={subscriptionPeriodMonths} />

      {costs.yearlySubscriptionBreakdown && costs.yearlySubscriptionBreakdown.length > 0 && (
        <SubscriptionYearlyPnlChart costs={costs} currency={currency} />
      )}
      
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