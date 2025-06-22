
import React from 'react';
import { CalculatedCosts, Currency, Product, ProductQuantity, LeasingPricingParams } from '../../types'; 
import { CostBreakdown } from '../pricing/CostBreakdown';
// BreakdownPieChart and OverviewBarChart might be replaced or supplemented
// import { BreakdownPieChart } from '../charts/BreakdownPieChart';
// import { OverviewBarChart } from '../charts/OverviewBarChart';
import { Card } from '../common/Card';
import { DetailedMaterialCostsTable } from '../pricing/DetailedMaterialCostsTable'; 
import { YearlyLeasingClientBreakdownTable } from '../pricing/YearlyLeasingClientBreakdownTable';
import { LeaseFinancialFlowChart } from '../charts/LeaseFinancialFlowChart';
import { LeaseWarrantyResidualCurveChart } from '../charts/LeaseWarrantyResidualCurveChart';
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
      <Card title="In-House Leasing Model Results">
        <div className="flex justify-center items-center h-40">
            <LoadingSpinner text="Calculating results... Ensure all inputs are provided." />
        </div>
      </Card>
    );
  }
  
  const { leasingPeriodMonths, optOutAirGuardCost, bundleAirGuardInLease } = leasingParams;

  return (
    <div className="space-y-6">
      <LeaseFinancialFlowChart costs={costs} currency={currency} leasingParams={leasingParams} />
      
      <LeaseWarrantyResidualCurveChart 
        leasingPeriodMonths={leasingPeriodMonths}
        realizedResidualValue={costs.realizedResidualValue || 0}
        optOutAirGuardCost={optOutAirGuardCost || false} // Warranty chart might not depend on bundling, but on actual opt-out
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
      
      {costs.yearlyLeasingClientBreakdown && costs.yearlyLeasingClientBreakdown.length > 0 && (
        <YearlyLeasingClientBreakdownTable 
            yearlyData={costs.yearlyLeasingClientBreakdown} 
            currency={currency} 
            calculatedCosts={costs}
            leasingParams={leasingParams} // Pass full params including bundleAirGuardInLease
        />
      )}
    </div>
  );
};
