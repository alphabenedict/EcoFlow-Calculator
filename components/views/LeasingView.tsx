


import * as React from 'react';
import { CalculatedCosts, Currency, Product, ProductQuantity, LeasingPricingParams } from '../../types'; 
import { CostBreakdown } from '../pricing/CostBreakdown';
import { DetailedMaterialCostsTable } from '../pricing/DetailedMaterialCostsTable'; 
import { YearlyLeasingClientBreakdownTable } from '../pricing/YearlyLeasingClientBreakdownTable';
import { LeasingSimulationTable } from '../pricing/LeasingSimulationTable'; // Import the new component
import { LoadingSpinner } from '../common/LoadingSpinner';
import { Card } from '../common/Card';


interface LeasingResultsViewProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  productQuantities: ProductQuantity[]; 
  allProducts: Product[];
  modelType: 'leasing';
  leasingParams: LeasingPricingParams; 
  leasingOverrideSellingPrice: number | null;
  onSetLeasingOverrideSellingPrice: (value: number | null) => void;
}

export const LeasingResultsView: React.FC<LeasingResultsViewProps> = ({ 
    costs, 
    currency,
    productQuantities, 
    allProducts,       
    modelType,
    leasingParams,
    leasingOverrideSellingPrice,
    onSetLeasingOverrideSellingPrice
}) => {
  if (!costs) {
     return (
      <Card title="Financing Lease Model Results">
        <div className="flex justify-center items-center h-40">
            <LoadingSpinner text="Calculating results... Ensure all inputs are provided." />
        </div>
      </Card>
    );
  }
  
  const { leasingPeriodMonths, optOutAirGuardCost } = leasingParams;

  return (
    <div className="space-y-8">
      <CostBreakdown 
        costs={costs} 
        currency={currency} 
        modelType={modelType}
        leasingParams={leasingParams}
        leasingOverrideSellingPrice={leasingOverrideSellingPrice}
        onSetLeasingOverrideSellingPrice={onSetLeasingOverrideSellingPrice}
      />
      
      <DetailedMaterialCostsTable
        productQuantities={productQuantities}
        allProducts={allProducts}
        currency={currency}
        modelCalculatedCosts={costs}
        sellingPriceMarkupPercentage={0} 
        modelType={modelType}
      /> 

      <LeasingSimulationTable
        costs={costs}
        leasingParams={leasingParams}
        currency={currency}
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
