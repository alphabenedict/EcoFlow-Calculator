

import * as React from 'react';
import { Product, ProductQuantity, Currency, CalculatedCosts } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';
import { getPriceForQuantity } from '../../services/pricingService';

interface DetailedMaterialCostsTableProps {
  productQuantities: ProductQuantity[];
  allProducts: Product[];
  currency: Currency;
  modelCalculatedCosts: CalculatedCosts | null;
  sellingPriceMarkupPercentage?: number; 
  targetGMOnSaleToBank?: number;
  modelType: 'directPurchase' | 'subscription' | 'leasing' | 'bankLeasing';
  distributionMode?: 'proportional' | 'separate';
}

export const DetailedMaterialCostsTable: React.FC<DetailedMaterialCostsTableProps> = React.memo(({
  productQuantities,
  allProducts,
  currency,
  modelCalculatedCosts,
  modelType,
  distributionMode = 'separate',
}) => {
  if (!modelCalculatedCosts) {
    return (
        <Card title={`Details on Materials & Costs`}>
            <p className="text-gray-500">Cost data not available.</p>
        </Card>
    );
  }

  const getCurrencySymbol = (c: Currency) => {
    switch (c) {
      case 'USD': return '$';
      case 'IDR': return 'Rp';
      case 'QAR': return 'QAR';
      case 'SGD': return 'S$';
      default: return '$';
    }
  };
  const currencySymbol = getCurrencySymbol(currency);

  let totalMaterialCost_NafasCost_Sum = 0;
  let sumOfMaterialLineSellingPrice_Original = 0;
  let sumOfMaterialLineSellingPrice_Final = 0;
  let sumOfLineMonthlySubPrice_Final = 0; // For subscription grand total

  const itemsWithQuantity = productQuantities.filter(pq => pq.quantity > 0);
  
  let totalSubscriptionUpfrontMaterialNafasCost = 0;
  if (modelType === 'subscription') {
    itemsWithQuantity.forEach(pq => {
      const product = allProducts.find(p => p.id === pq.productId);
      if (product) {
        const unitCost_NafasCost = getPriceForQuantity(product, pq.quantity, currency);
        totalSubscriptionUpfrontMaterialNafasCost += unitCost_NafasCost * pq.quantity;
      }
    });
  }

  const netMaterialCostUsedForPricing = modelCalculatedCosts.breakdown.material; 
  const cogsUsedForPricing = modelCalculatedCosts.costOfGoodsSold;
  
  const isDirectPurchase = modelType === 'directPurchase';

  let totalCostOfServicesInCOGS = 0;
  if (isDirectPurchase) {
    if (modelCalculatedCosts.shippingCostIncludedInCOGS) totalCostOfServicesInCOGS += modelCalculatedCosts.totalUpfrontShippingCost || 0;
    if (modelCalculatedCosts.installationCostIncludedInCOGS) totalCostOfServicesInCOGS += modelCalculatedCosts.calculatedInstallationCost || 0;
    if (modelCalculatedCosts.airGuardCostIncludedInCOGS_DP) totalCostOfServicesInCOGS += modelCalculatedCosts.firstYearAirGuardCostForDP || 0;
    if (modelCalculatedCosts.uninstallationCostIncludedInCOGS) totalCostOfServicesInCOGS += modelCalculatedCosts.calculatedUninstallationCost || 0;
  }

  let sellingPriceOfServices = 0;
  let sellingPriceOfMaterials_Original = 0;
  let sellingPriceOfMaterials_Final = 0;

  if (isDirectPurchase && cogsUsedForPricing > 0) {
      sellingPriceOfServices = (modelCalculatedCosts.finalSellingPrice || 0) * (totalCostOfServicesInCOGS / cogsUsedForPricing);
      const materialProportionOfPricingCOGS = netMaterialCostUsedForPricing / cogsUsedForPricing;
      sellingPriceOfMaterials_Original = (modelCalculatedCosts.originalSellingPrice || 0) * materialProportionOfPricingCOGS;
      sellingPriceOfMaterials_Final = (modelCalculatedCosts.finalSellingPrice || 0) * materialProportionOfPricingCOGS;
  }

  const materialLineItems = itemsWithQuantity.map(pq => {
    const product = allProducts.find(p => p.id === pq.productId);
    if (!product) return null;

    const unitCost_NafasCost = getPriceForQuantity(product, pq.quantity, currency);
    const totalUnitCostForLine_NafasCost = unitCost_NafasCost * pq.quantity;
    totalMaterialCost_NafasCost_Sum += totalUnitCostForLine_NafasCost;

    let sellingPricePerUnit_Original_Display = 0;
    let totalLineSellingPrice_Original_Display = 0;
    let sellingPricePerUnit_Final_Display = 0;
    let totalLineSellingPrice_Final_Display = 0;

    let unitMonthlySubPrice_Final_Display = 0;
    let totalLineMonthlySubPrice_Final_Display = 0;

    if (modelType === 'directPurchase') {
        if (netMaterialCostUsedForPricing > 0) {
            const lineItemRatioOfTotalMaterialCost = totalUnitCostForLine_NafasCost / netMaterialCostUsedForPricing;

            totalLineSellingPrice_Original_Display = sellingPriceOfMaterials_Original * lineItemRatioOfTotalMaterialCost;
            
            let baseLineFinalSP = sellingPriceOfMaterials_Final * lineItemRatioOfTotalMaterialCost;

            if (distributionMode === 'proportional' && totalCostOfServicesInCOGS > 0) {
                const servicePortionForLine = sellingPriceOfServices * lineItemRatioOfTotalMaterialCost;
                baseLineFinalSP += servicePortionForLine;
            }

            totalLineSellingPrice_Final_Display = baseLineFinalSP;

            if (pq.quantity > 0) {
                sellingPricePerUnit_Original_Display = totalLineSellingPrice_Original_Display / pq.quantity;
                sellingPricePerUnit_Final_Display = totalLineSellingPrice_Final_Display / pq.quantity;
            }
        }
         sumOfMaterialLineSellingPrice_Original += totalLineSellingPrice_Original_Display;
         sumOfMaterialLineSellingPrice_Final += totalLineSellingPrice_Final_Display;
    } else if (modelType === 'bankLeasing') {
        if (modelCalculatedCosts.costOfGoodsSold > 0 && (modelCalculatedCosts.breakdown.material || 0) > 0) { 
             const lineItemRatioOfTotalMaterialCost = totalUnitCostForLine_NafasCost / (modelCalculatedCosts.breakdown.material || 1); 
             totalLineSellingPrice_Original_Display = (modelCalculatedCosts.originalSellingPrice || 0) * lineItemRatioOfTotalMaterialCost;
             totalLineSellingPrice_Final_Display = (modelCalculatedCosts.finalSellingPrice || 0) * lineItemRatioOfTotalMaterialCost;
             if (pq.quantity > 0) {
                sellingPricePerUnit_Original_Display = totalLineSellingPrice_Original_Display / pq.quantity;
                sellingPricePerUnit_Final_Display = totalLineSellingPrice_Final_Display / pq.quantity;
            }
        }
    } else if (modelType === 'subscription') {
        const finalMonthlyOverallSubPrice = modelCalculatedCosts.finalSellingPrice || 0;
        const costShareRatio = totalSubscriptionUpfrontMaterialNafasCost > 0 
            ? totalUnitCostForLine_NafasCost / totalSubscriptionUpfrontMaterialNafasCost 
            : (itemsWithQuantity.length > 0 ? 1 / itemsWithQuantity.length : 0); 

        totalLineMonthlySubPrice_Final_Display = costShareRatio * finalMonthlyOverallSubPrice;
        unitMonthlySubPrice_Final_Display = pq.quantity > 0 ? totalLineMonthlySubPrice_Final_Display / pq.quantity : 0;
        sumOfLineMonthlySubPrice_Final += totalLineMonthlySubPrice_Final_Display;
    }

    return {
      product, quantity: pq.quantity, unitCost_NafasCost, totalUnitCostForLine_NafasCost,
      sellingPricePerUnit_Original_Display, totalLineSellingPrice_Original_Display,
      sellingPricePerUnit_Final_Display, totalLineSellingPrice_Final_Display,
      unitMonthlySubPrice_Final_Display, totalLineMonthlySubPrice_Final_Display,
    };
  }).filter(item => item !== null);

  if (modelType === 'bankLeasing') {
    sumOfMaterialLineSellingPrice_Original = materialLineItems.reduce((sum, item) => sum + (item?.totalLineSellingPrice_Original_Display || 0), 0);
    sumOfMaterialLineSellingPrice_Final = materialLineItems.reduce((sum, item) => sum + (item?.totalLineSellingPrice_Final_Display || 0), 0);
  }

  const showDirectPurchaseSellingPriceCols = modelType === 'directPurchase' || modelType === 'bankLeasing';
  const showSubscriptionMonthlyPriceCols = modelType === 'subscription';

  const costColHeader = "Unit Cost (Nafas Cost)";
  const totalCostColHeader = "Total Cost (Nafas Cost)";
  
  const dpSellingPriceCol1Header = modelType === 'bankLeasing' ? "Unit Sale Price to Bank (Orig.)" : "Unit Selling Price (Orig.)";
  const dpSellingPriceCol2Header = modelType === 'bankLeasing' ? "Total Line Sale Price to Bank (Orig.)" : "Total Line Selling Price (Orig.)";
  const dpSellingPriceCol3Header = modelType === 'bankLeasing' ? "Unit Sale Price to Bank (Final)" : "Unit Selling Price (Final)";
  const dpSellingPriceCol4Header = modelType === 'bankLeasing' ? "Total Line Sale Price to Bank (Final)" : "Total Line Selling Price (Final)";
  const subMonthlyPriceCol1Header = "Unit Monthly Price (final, excl. tax)";
  const subMonthlyPriceCol2Header = "Line Monthly Price (final, excl. tax)";

  const totalShipping_NafasCost = modelCalculatedCosts.totalUpfrontShippingCost || 0;
  const totalInstallation_NafasCost = modelCalculatedCosts.calculatedInstallationCost || 0;
  const totalAirGuard_NafasCost = modelType === 'directPurchase' || modelType === 'bankLeasing' ? (modelCalculatedCosts.firstYearAirGuardCostForDP || 0) : (modelCalculatedCosts.calculatedAirGuardCostAnnual || 0);
  const totalUninstallation_NafasCost = modelCalculatedCosts.calculatedUninstallationCost || 0;

  const formatCurrency = (value: number | undefined, defaultIfNaN: string | number = 'N/A') => {
    if (value === undefined || isNaN(value)) return String(defaultIfNaN);
     if (value < 0) {
      return `(${currencySymbol}${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`;
    }
    return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getTableTitle = () => {
    switch(modelType) {
        case 'directPurchase': 
          const suffix = distributionMode === 'proportional' ? "(Distributed Costs)" : "(Itemized Costs)";
          return `Detailed Costs Breakdown ${suffix}`;
        case 'subscription': return "Detailed Upfront Costs & Monthly Price Allocation (Subscription - Nafas Cost)";
        case 'leasing': return "Detailed Upfront Costs (Financing Lease - Nafas Cost)";
        case 'bankLeasing': return "Detailed Costs & Sale Price to Bank (Bank/3rd Party Leasing)";
        default: return "Detailed Material Costs";
    }
  };

  const getNote = () => {
    switch (modelType) {
      case 'directPurchase':
        const baseNote = "Note: 'Nafas Cost' values show Nafas's direct costs for each component. The selling price for materials is derived from the material's share of the COGS used for pricing. Refer to the main Cost Breakdown for overall final selling price and profit.";
        if (distributionMode === 'proportional') {
          return `In this table, the selling price of services included in COGS (e.g., Shipping, Installation) is proportionally distributed into each material line item's final price. ${baseNote}`;
        }
        return `In this table, service costs are itemized in the footer and not distributed into material line item prices. ${baseNote}`;
      case 'subscription':
      case 'leasing':
        return "Note: For Subscription and Financing Lease, 'Nafas Cost' values represent Nafas's upfront investment for materials and associated services like shipping and installation. The \"Line Monthly Price\" for Subscription allocates the total monthly charge (excl. tax) to each device based on its share of total upfront material cost. AirGuard Cost is an ongoing operational expense, shown annually in the footer for reference, and amortized for profitability in the main breakdown.";
      case 'bankLeasing':
        return "Note: For Bank/3rd Party Leasing, 'Nafas Cost' are Nafas's costs to acquire, install, and provide 1st year AirGuard service for the hardware. 'Sale Price to Bank' columns show the breakdown of Nafas's sale price to the bank/lessor.";
      default:
        return '';
    }
  };

  const getColSpanForFooterCostLabels = () => {
    return 3;
  };
  
  const getColSpanForFooterEmptyCells = () => {
    if (showDirectPurchaseSellingPriceCols) return 4;
    if (showSubscriptionMonthlyPriceCols) return 2;
    return 0;
  };

  return (
    <Card title={getTableTitle()} className="overflow-x-auto mt-6">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="py-4 px-6 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Materials/Cost Item</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider">Qty</th>
            <th className="py-4 px-6 text-left text-sm font-semibold text-gray-600 uppercase tracking-wider">Unit</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">{costColHeader}</th>
            <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">{totalCostColHeader}</th>
            {showDirectPurchaseSellingPriceCols && (
              <>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">{dpSellingPriceCol1Header}</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">{dpSellingPriceCol2Header}</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">{dpSellingPriceCol3Header}</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">{dpSellingPriceCol4Header}</th>
              </>
            )}
            {showSubscriptionMonthlyPriceCols && (
              <>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">{subMonthlyPriceCol1Header}</th>
                <th className="py-4 px-6 text-right text-sm font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">{subMonthlyPriceCol2Header}</th>
              </>
            )}
          </tr>
        </thead>
        <tbody className="bg-white">
          {materialLineItems.map(item => {
            if (!item || !item.product) return null;
            return (
              <tr key={item.product.id} className="border-b border-gray-200 last:border-b-0 hover:bg-gray-50 transition-colors">
                <td className="py-4 px-6 text-gray-800 whitespace-nowrap">{item.product.name}</td>
                <td className="py-4 px-6 text-right text-gray-700">{item.quantity}</td>
                <td className="py-4 px-6 text-gray-700">{item.product.unit}</td>
                <td className="py-4 px-6 text-right text-gray-700 whitespace-nowrap">{formatCurrency(item.unitCost_NafasCost)}</td>
                <td className="py-4 px-6 text-right font-medium text-gray-900 whitespace-nowrap">{formatCurrency(item.totalUnitCostForLine_NafasCost)}</td>
                {showDirectPurchaseSellingPriceCols && (
                  <>
                    <td className="py-4 px-6 text-right text-gray-700 whitespace-nowrap">{formatCurrency(item.sellingPricePerUnit_Original_Display, 0)}</td>
                    <td className="py-4 px-6 text-right text-gray-700 whitespace-nowrap">{formatCurrency(item.totalLineSellingPrice_Original_Display, 0)}</td>
                    <td className="py-4 px-6 text-right font-medium text-gray-900 whitespace-nowrap">{formatCurrency(item.sellingPricePerUnit_Final_Display, 0)}</td>
                    <td className="py-4 px-6 text-right font-medium text-gray-900 whitespace-nowrap">{formatCurrency(item.totalLineSellingPrice_Final_Display, 0)}</td>
                  </>
                )}
                {showSubscriptionMonthlyPriceCols && (
                  <>
                    <td className="py-4 px-6 text-right font-medium text-gray-900 whitespace-nowrap">{formatCurrency(item.unitMonthlySubPrice_Final_Display)}</td>
                    <td className="py-4 px-6 text-right font-medium text-gray-900 whitespace-nowrap">{formatCurrency(item.totalLineMonthlySubPrice_Final_Display)}</td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
        <tfoot className="bg-gray-100 font-semibold">
          <tr className="border-t-2 border-gray-200">
            <td colSpan={getColSpanForFooterCostLabels()} className="py-3 px-6 text-right text-gray-700">
                TOTAL MATERIALS COST (NAFAS COST)
            </td>
            <td className="py-3 px-6 text-right text-blue-600 font-bold">{formatCurrency(totalMaterialCost_NafasCost_Sum)}</td>
            {getColSpanForFooterEmptyCells() > 0 && <td colSpan={getColSpanForFooterEmptyCells()}></td>}
          </tr>

          {(distributionMode === 'separate' || modelType !== 'directPurchase') && (
            <>
              <tr>
                <td colSpan={getColSpanForFooterCostLabels()} className="py-3 px-6 text-right text-gray-600">SHIPPING COST (NAFAS COST)</td>
                <td className="py-3 px-6 text-right text-gray-800">{formatCurrency(totalShipping_NafasCost)}</td>
                {getColSpanForFooterEmptyCells() > 0 && <td colSpan={getColSpanForFooterEmptyCells()}></td>}
              </tr>
              <tr>
                <td colSpan={getColSpanForFooterCostLabels()} className="py-3 px-6 text-right text-gray-600">INSTALLATION COST (NAFAS COST)</td>
                <td className="py-3 px-6 text-right text-gray-800">{formatCurrency(totalInstallation_NafasCost)}</td>
                {getColSpanForFooterEmptyCells() > 0 && <td colSpan={getColSpanForFooterEmptyCells()}></td>}
              </tr>
              <tr>
                <td colSpan={getColSpanForFooterCostLabels()} className="py-3 px-6 text-right text-gray-600">
                    {modelType === 'directPurchase' || modelType === 'bankLeasing' ? '1ST YEAR AIRGUARD SERVICE COST (NAFAS COST)' : 'AIRGUARD SERVICE COST (ANNUAL, NAFAS COST)'}
                </td>
                <td className="py-3 px-6 text-right text-gray-800">{formatCurrency(totalAirGuard_NafasCost)}</td>
                {getColSpanForFooterEmptyCells() > 0 && <td colSpan={getColSpanForFooterEmptyCells()}></td>}
              </tr>
              <tr>
                <td colSpan={getColSpanForFooterCostLabels()} className="py-3 px-6 text-right text-gray-600">UNINSTALLATION COST (NAFAS COST)</td>
                <td className="py-3 px-6 text-right text-gray-800">{formatCurrency(totalUninstallation_NafasCost)}</td>
                {getColSpanForFooterEmptyCells() > 0 && <td colSpan={getColSpanForFooterEmptyCells()}></td>}
              </tr>
            </>
          )}

          {showDirectPurchaseSellingPriceCols && (
            <tr className="border-t-2 border-blue-200">
                <td colSpan={5} className="py-4 px-6 text-right text-blue-700 font-bold text-base">
                    GRAND TOTAL ({modelType === 'bankLeasing' ? 'SALE PRICE TO BANK' : 'SELLING PRICE'}) - ORIGINAL
                </td>
                <td colSpan={2} className="py-4 px-6 text-right text-blue-700 font-bold text-base">
                    {formatCurrency(modelCalculatedCosts.originalSellingPrice)}
                </td>
                <td className="py-4 px-6 text-right text-blue-700 font-bold text-base">
                     GRAND TOTAL ({modelType === 'bankLeasing' ? 'SALE PRICE TO BANK' : 'SELLING PRICE'}) - FINAL
                </td>
                 <td className="py-4 px-6 text-right text-blue-700 font-bold text-base">
                    {formatCurrency(modelCalculatedCosts.finalSellingPrice)}
                </td>
            </tr>
          )}
          {showSubscriptionMonthlyPriceCols && (
            <tr className="border-t-2 border-blue-200">
              <td colSpan={6} className="py-4 px-6 text-right text-blue-700 font-bold text-base">
                  GRAND TOTAL MONTHLY SUBSCRIPTION PRICE (EXCL. TAX)
              </td>
              <td className="py-4 px-6 text-right text-blue-700 font-bold text-base">
                {formatCurrency(sumOfLineMonthlySubPrice_Final)}
              </td>
            </tr>
          )}
        </tfoot>
      </table>
      <p className="text-xs text-gray-500 mt-4 px-1">
        {getNote()}
      </p>
    </Card>
  );
});
