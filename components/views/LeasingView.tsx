
import * as React from 'react';
import { CalculatedCosts, Currency, Product, ProductQuantity, LeasingPricingParams } from '../../types'; 
import { CostBreakdown } from '../pricing/CostBreakdown';
import { DetailedMaterialCostsTable } from '../pricing/DetailedMaterialCostsTable'; 
import { YearlyLeasingClientBreakdownTable } from '../pricing/YearlyLeasingClientBreakdownTable';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';
import { LeasingCharts } from '../charts/LeasingCharts';


interface LeasingResultsViewProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  productQuantities: ProductQuantity[]; 
  allProducts: Product[];
  modelType: 'leasing';
  leasingParams: LeasingPricingParams; 
}

export const LeasingResultsView: React.FC<LeasingResultsViewProps> = ({ 
    costs, 
    currency,
    productQuantities, 
    allProducts,       
    modelType,
    leasingParams
}) => {
  if (!costs) {
     return (
      <Card title="In-House Leasing Model Results">
        <div className="flex justify-center items-center h-40">
            <LoadingSpinner text="Calculating results... Ensure all inputs are provided." />
        </div>
      </Card>
    );
  }
  
  const { leasingPeriodMonths, optOutAirGuardCost } = leasingParams;

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'р.ق' : '$')) : '$';
  
  const formatValue = (value: number | undefined, options: { isCurrency?: boolean; isPercent?: boolean; decimals?: number; } = {}) => {
    if (value === undefined || isNaN(value)) return 'N/A';
    const { isCurrency, isPercent, decimals = 1 } = options;
    if (isCurrency) {
      return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    if (isPercent) {
      return `${value.toFixed(decimals)}%`;
    }
    return value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };


  return (
    <div className="space-y-8">

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm">
            <h4 className="text-sm font-medium text-[color:var(--theme-text-secondary)]">Total Monthly Payment (by Client)</h4>
            <p className="text-3xl font-bold text-[color:var(--theme-text-primary)] mt-1">
                {formatValue(costs.totalMonthlyClientOutlayForLease, { isCurrency: true })}
            </p>
             <p className="text-xs text-right -mt-1 text-[color:var(--theme-text-tertiary)]">HW Lease + AG Fee, incl. Tax</p>
        </div>
        <div className="bg-white p-4 border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm">
            <h4 className="text-sm font-medium text-[color:var(--theme-text-secondary)]">Nafas's Lease Gross Margin</h4>
            <p className={`text-3xl font-bold mt-1 ${costs.calculatedLeaseGM === undefined || costs.calculatedLeaseGM >= 0 ? 'text-[color:var(--theme-success)]' : 'text-[color:var(--theme-danger)]'}`}>
              {formatValue(costs.calculatedLeaseGM, { isPercent: true, decimals: 1 })}
            </p>
        </div>
        <div className="bg-white p-4 border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm">
            <h4 className="text-sm font-medium text-[color:var(--theme-text-secondary)]">Client Down Payment</h4>
            <p className="text-3xl font-bold text-[color:var(--theme-primary-accent)] mt-1">
                {formatValue(costs.downPaymentAmount, { isCurrency: true })}
            </p>
        </div>
         <div className="bg-white p-4 border border-[color:var(--theme-border-primary)] rounded-lg shadow-sm">
            <h4 className="text-sm font-medium text-[color:var(--theme-text-secondary)]">Realized Residual Value</h4>
            <p className="text-3xl font-bold text-[color:var(--theme-primary-accent)] mt-1">
                {formatValue(costs.realizedResidualValue, { isCurrency: true })}
            </p>
             <p className="text-xs text-right -mt-1 text-[color:var(--theme-text-tertiary)]">After {leasingPeriodMonths} months</p>
        </div>
      </div>

      <LeasingCharts costs={costs} currency={currency} />

      <CostBreakdown costs={costs} currency={currency} modelType={modelType} />
      
      <DetailedMaterialCostsTable
        productQuantities={productQuantities}
        allProducts={allProducts}
        currency={currency}
        modelCalculatedCosts={costs}
        sellingPriceMarkupPercentage={0} 
        modelType={modelType}
      /> 
      
      {((costs.yearlyLeasingClientBreakdown && costs.yearlyLeasingClientBreakdown.length > 0) || 
       (costs.nafasBankLoanAmortizationSchedule && costs.nafasBankLoanAmortizationSchedule.length > 0)) && (
        <YearlyLeasingClientBreakdownTable 
            clientYearlyData={costs.yearlyLeasingClientBreakdown} 
            nafasInternalAmortizationData={costs.nafasBankLoanAmortizationSchedule}
            currency={currency} 
            calculatedCosts={costs}
            leasingParams={leasingParams} 
        />
      )}
    </div>
  );
};
