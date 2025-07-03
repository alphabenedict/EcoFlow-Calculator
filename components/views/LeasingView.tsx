import * as React from 'react';
import { CalculatedCosts, Currency, Product, ProductQuantity, LeasingPricingParams } from '../../types'; 
import { CostBreakdown } from '../pricing/CostBreakdown';
import { DetailedMaterialCostsTable } from '../pricing/DetailedMaterialCostsTable'; 
import { YearlyLeasingClientBreakdownTable } from '../pricing/YearlyLeasingClientBreakdownTable';
import { LeaseFinancialFlowChart } from '../charts/LeaseFinancialFlowChart';
import { LeaseWarrantyResidualCurveChart } from '../charts/LeaseWarrantyResidualCurveChart';
import { NafasLeaseCashFlowChart } from '../charts/NafasLeaseCashFlowChart';
import { LoadingSpinner } from '../common/LoadingSpinner';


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
      <div>
        <h3 className="text-xl font-semibold">In-House Leasing Model Results</h3>
        <div className="flex justify-center items-center h-40 bg-[color:var(--theme-bg-card-secondary)] rounded-lg mt-4">
            <LoadingSpinner text="Calculating results... Ensure all inputs are provided." />
        </div>
      </div>
    );
  }
  
  const { leasingPeriodMonths, optOutAirGuardCost } = leasingParams;

  return (
    <div className="space-y-8">
      <LeaseFinancialFlowChart costs={costs} currency={currency} leasingParams={leasingParams} />
      
      <NafasLeaseCashFlowChart costs={costs} currency={currency} leasingParams={leasingParams} />

      <LeaseWarrantyResidualCurveChart 
        leasingPeriodMonths={leasingPeriodMonths}
        realizedResidualValue={costs.realizedResidualValue || 0}
        optOutAirGuardCost={optOutAirGuardCost || false}
        currency={currency}
      />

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