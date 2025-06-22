
import React from 'react';
import { CalculatedCosts, Currency, Product, ProductQuantity } from '../../types'; 
import { CostBreakdown } from '../pricing/CostBreakdown';
import { BreakdownPieChart } from '../charts/BreakdownPieChart';
import { OverviewBarChart } from '../charts/OverviewBarChart';
import { Card } from '../common/Card';
import { DetailedMaterialCostsTable } from '../pricing/DetailedMaterialCostsTable';

interface BankLeasingResultsViewProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  productQuantities: ProductQuantity[]; 
  allProducts: Product[];
  targetGMOnSaleToBank: number; // Changed from bankSaleMarkupPercentage
  modelType: 'bankLeasing';
}

export const BankLeasingResultsView: React.FC<BankLeasingResultsViewProps> = ({ 
    costs, 
    currency,
    productQuantities, 
    allProducts,       
    targetGMOnSaleToBank, // Changed
    modelType          
}) => {
  if (!costs) {
     return (
      <Card title="Bank/3rd Party Leasing Results (MESP Sale to Lessor)">
        <p className="text-slate-400">Calculating results... Ensure all inputs are provided in the section above.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
         <BreakdownPieChart costs={costs} currency={currency} modelType={modelType} /> 
         <OverviewBarChart costs={costs} modelType={modelType} />
      </div>
      <CostBreakdown costs={costs} currency={currency} modelType={modelType} />
      <DetailedMaterialCostsTable
        productQuantities={productQuantities}
        allProducts={allProducts}
        currency={currency}
        modelCalculatedCosts={costs}
        targetGMOnSaleToBank={targetGMOnSaleToBank} // Pass the target GM
        modelType={modelType}
      /> 
    </div>
  );
};