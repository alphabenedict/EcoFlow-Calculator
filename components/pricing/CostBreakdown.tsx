









import * as React from 'react';
import { CalculatedCosts, Currency, LeasingPricingParams } from '../../types';
import { CURRENCY_OPTIONS } from '../../constants';
import { Input } from '../common/Input';

interface CostBreakdownProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  modelType: 'directPurchase' | 'subscription' | 'leasing' | 'bankLeasing';
  // Subscription specific props for dynamic labeling
  pricingDriver?: 'gm' | 'payback';
  targetGM?: number;
  targetPaybackPeriodMonths?: number;
  // Period props to fix calculation bugs
  subscriptionPeriodMonths?: number;
  leasingParams?: LeasingPricingParams;
  leasingOverrideSellingPrice?: number | null;
  onSetLeasingOverrideSellingPrice?: (value: number | null) => void;
}

const BreakdownItem: React.FC<{
    label: string;
    value: number | undefined;
    currencySymbol: string;
    isEmphasized?: boolean;
    unit?: string;
    isPercentage?: boolean;
    isNegativeRed?: boolean; 
    isOptedOut?: boolean;
    className?: string;
    valueClassName?: string;
}> =
    ({ label, value, currencySymbol, isEmphasized, unit, isPercentage, isNegativeRed, isOptedOut, className, valueClassName }) => {

  const baseTextColor = isEmphasized ? 'var(--theme-text-primary)' : 'var(--theme-text-secondary)';
  const labelStyle = { color: isEmphasized ? 'var(--theme-text-primary)' : 'var(--theme-text-secondary)', fontWeight: isEmphasized ? '500' : 'normal' };

  if (isOptedOut) {
    return (
        <div className={`flex justify-between items-center py-2.5 text-sm border-b last:border-b-0 border-[color:var(--theme-border-secondary)] ${className || ''}`}>
        <span style={{...labelStyle, color: 'var(--theme-text-tertiary)'}}>{label}</span>
        <span className="italic text-xs px-2 py-0.5 rounded-md bg-yellow-100 text-yellow-800">Opted Out</span>
      </div>
    );
  }

  if (value === undefined || isNaN(value)) {
    return (
        <div className={`flex justify-between items-center py-2.5 text-sm border-b last:border-b-0 border-[color:var(--theme-border-secondary)] ${className || ''}`}>
        <span style={labelStyle}>{label}</span>
        <span style={{color: 'var(--theme-text-tertiary)'}}>N/A</span>
      </div>
    );
  }

  let displayValue: string;
  let valueColor = baseTextColor;

  if (isPercentage) {
    displayValue = `${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
  } else if (unit) {
    displayValue = `${value.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${unit}`;
  } else {
    if (value < 0) {
      displayValue = `(${currencySymbol}${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`;
      if (isNegativeRed) valueColor = 'var(--theme-danger)';
    } else {
      displayValue = `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
  }

  return (
    <div className={`flex justify-between items-center py-2.5 text-sm border-b last:border-b-0 border-[color:var(--theme-border-secondary)] ${className || ''}`}>
      <span style={labelStyle}>{label}</span>
      <span style={{ color: valueColor, fontWeight: isEmphasized ? '500' : 'normal' }} className={valueClassName || ''}>{displayValue}</span>
    </div>
  );
}


export const CostBreakdown: React.FC<CostBreakdownProps> = ({ 
    costs, 
    currency, 
    modelType, 
    pricingDriver,
    targetGM, 
    targetPaybackPeriodMonths,
    subscriptionPeriodMonths,
    leasingParams,
    leasingOverrideSellingPrice,
    onSetLeasingOverrideSellingPrice
}) => {
  if (!costs) {
    return (
      <div>
        <h3 className="text-lg font-medium mb-4">Cost Breakdown</h3>
        <p className="text-[color:var(--theme-text-secondary)]">Enter quantities and parameters to see the breakdown.</p>
      </div>
    );
  }
  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'р.ق' : '$')) : '$';
  
  const periodMonthsForTax = modelType === 'subscription' 
                            ? subscriptionPeriodMonths || 1 
                            : (modelType === 'leasing' ? leasingParams?.leasingPeriodMonths || 1 : 1);


  const sectionTitleStyle = `text-sm font-medium mt-6 pt-4 border-t border-[color:var(--theme-border-secondary)] text-[color:var(--theme-text-primary)]`;


  const renderDirectPurchaseBreakdown = () => {
    const cogsComponents: string[] = ["Material"];
    if (costs.shippingCostIncludedInCOGS) cogsComponents.push("Shipping");
    if (costs.installationCostIncludedInCOGS) cogsComponents.push("Installation");
    if (costs.airGuardCostIncludedInCOGS_DP) cogsComponents.push("1st Yr AirGuard"); // Renamed
    if (costs.uninstallationCostIncludedInCOGS) cogsComponents.push("Uninstallation");

    const cogsLabel = `Total Direct Costs (COGS: ${cogsComponents.join('+')})`;

    const optionalServiceCostsItems: JSX.Element[] = [];
    
    if (!costs.shippingCostIncludedInCOGS) {
        optionalServiceCostsItems.push(
            <BreakdownItem 
                key="shipping-exp" 
                label="Shipping Cost (Nafas Expense)" 
                value={costs.breakdown.shipping} 
                currencySymbol={currencySymbol} 
            />
        );
    }

    if (!costs.installationCostIncludedInCOGS && !costs.installationCostOptedOut) {
        optionalServiceCostsItems.push(
            <BreakdownItem 
                key="install-exp" 
                label="Installation Cost (Client-Opted Service Cost)" 
                value={costs.calculatedInstallationCost} 
                currencySymbol={currencySymbol} 
            />
        );
    }
    if (!costs.airGuardCostIncludedInCOGS_DP && !costs.airGuardCostOptedOut) { 
        optionalServiceCostsItems.push(
            <BreakdownItem 
                key="airguard-exp-dp" 
                label="1st Year AirGuard Service (Client-Opted Service Cost)" 
                value={costs.firstYearAirGuardCostForDP} 
                currencySymbol={currencySymbol} 
            />
        );
    }
    if (!costs.uninstallationCostIncludedInCOGS && !costs.uninstallationCostOptedOut) {
        optionalServiceCostsItems.push(
            <BreakdownItem 
                key="uninstall-exp" 
                label="Uninstallation Cost (Client-Opted Service Cost)" 
                value={costs.calculatedUninstallationCost} 
                currencySymbol={currencySymbol} 
            />
        );
    }

    return (
      <>
        <BreakdownItem label="Net Material Cost (After Supplier Discount)" value={costs.breakdown.material} currencySymbol={currencySymbol} />
        <BreakdownItem label="Installation Cost" value={costs.calculatedInstallationCost} currencySymbol={currencySymbol} isOptedOut={costs.installationCostOptedOut} isEmphasized={costs.installationCostIncludedInCOGS} />
        <BreakdownItem label="1st Year AirGuard Service Cost" value={costs.firstYearAirGuardCostForDP} currencySymbol={currencySymbol} isOptedOut={costs.airGuardCostOptedOut} isEmphasized={costs.airGuardCostIncludedInCOGS_DP} />
        <BreakdownItem label="Uninstallation Cost" value={costs.calculatedUninstallationCost} currencySymbol={currencySymbol} isOptedOut={costs.uninstallationCostOptedOut} isEmphasized={costs.uninstallationCostIncludedInCOGS} />
        <BreakdownItem label="Shipping Cost" value={costs.breakdown.shipping} currencySymbol={currencySymbol} isEmphasized={costs.shippingCostIncludedInCOGS} />
        
        <BreakdownItem label={cogsLabel} value={costs.costOfGoodsSold} currencySymbol={currencySymbol} isEmphasized />

        {optionalServiceCostsItems.length > 0 && (
            <>
                <h4 className={sectionTitleStyle}>Optional Service Costs</h4>
                {optionalServiceCostsItems}
            </>
        )}

        <h4 className={sectionTitleStyle}>Pricing & Profitability</h4>
        <BreakdownItem label="Original Suggested Selling Price" value={costs.originalSellingPrice} currencySymbol={currencySymbol} />
        <BreakdownItem label="Selling Price Discount Applied" value={costs.sellingPriceDiscountAmount} currencySymbol={currencySymbol} />
        <BreakdownItem label="Final Selling Price (After Discount)" value={costs.finalSellingPrice} currencySymbol={currencySymbol} isEmphasized />
        <BreakdownItem label="Tax Amount (on Final Selling Price)" value={costs.taxAmount} currencySymbol={currencySymbol} />
        <BreakdownItem label="Customer Invoice Total" value={costs.finalPrice} currencySymbol={currencySymbol} isEmphasized />
        <BreakdownItem label="Referral Fee Paid (on Final Selling Price)" value={costs.referralFeeAmount} currencySymbol={currencySymbol} />
        <BreakdownItem label="Net Profit Amount (In Pocket)" value={costs.grossProfitAmount} currencySymbol={currencySymbol} isEmphasized isNegativeRed/>
        <BreakdownItem label="Gross Margin (on Final Selling Price, vs COGS)" value={costs.grossMarginPercentage} currencySymbol={currencySymbol} isPercentage isEmphasized />
      </>
    );
  };

  const renderSubscriptionBreakdown = () => {
    let gmLabel = "Subscription GM (%)";
    let paybackLabel = "Payback Period (months)";

    if (pricingDriver === 'gm' && targetGM !== undefined && targetGM > 0) {
        gmLabel = "Target Subscription GM (%)";
        paybackLabel = "Resulting Payback Period (months)";
    } else if (pricingDriver === 'payback' && targetPaybackPeriodMonths !== undefined && targetPaybackPeriodMonths > 0) {
        paybackLabel = "Target Payback Period (months)";
        gmLabel = "Resulting Subscription GM (%)";
    }

    return (
    <>
      <BreakdownItem label="Original Monthly Subscription Price" value={costs.originalSellingPrice} currencySymbol={currencySymbol} />
      <BreakdownItem label="Monthly Selling Price Discount Applied" value={costs.sellingPriceDiscountAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Final Monthly Subscription Price (Incl. AirGuard, After Disc.)" value={costs.finalSellingPrice} currencySymbol={currencySymbol} />
      <BreakdownItem label="Monthly Tax (on Final Subscription Price)" value={(costs.taxAmount || 0) / (periodMonthsForTax || 1) } currencySymbol={currencySymbol} />
      <BreakdownItem label="Final Monthly Price (To Customer)" value={costs.monthlySubscriptionPrice} currencySymbol={currencySymbol} isEmphasized />

      <BreakdownItem label="Annual Recurring Revenue (ARR)" value={costs.annualRecurringRevenue} currencySymbol={currencySymbol} />
      <BreakdownItem label="Total Revenue (Subscription Period)" value={costs.totalSubscriptionRevenue} currencySymbol={currencySymbol} />
      <BreakdownItem label={paybackLabel} value={costs.paybackPeriodMonths} currencySymbol={currencySymbol} unit="months" isEmphasized={pricingDriver === 'payback'}/>
      <BreakdownItem label={gmLabel} value={costs.calculatedSubscriptionGM} currencySymbol={currencySymbol} isPercentage isEmphasized={pricingDriver === 'gm'}/>


      <h4 className={sectionTitleStyle}>Underlying Costs & Profit (Subscription Period)</h4>
      <BreakdownItem label="Total Material Cost (Supplier Price)" value={costs.totalMaterialCost} currencySymbol={currencySymbol} />
      <BreakdownItem label="Supplier Material Discount Received" value={costs.discountAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Installation Cost" value={costs.calculatedInstallationCost} currencySymbol={currencySymbol} isOptedOut={costs.installationCostOptedOut} />
      <BreakdownItem label="Total Upfront Investment (Net Mat. + Ship + Install)" value={costs.costOfGoodsSold} currencySymbol={currencySymbol} />
      <BreakdownItem label="Total AirGuard Service Cost (Period)" value={costs.calculatedAirGuardCostAnnual ? costs.calculatedAirGuardCostAnnual * (periodMonthsForTax / 12) : 0} currencySymbol={currencySymbol} isOptedOut={costs.airGuardCostOptedOut} />
      <BreakdownItem label="Total Uninstallation Cost (End of Period)" value={costs.calculatedUninstallationCost} currencySymbol={currencySymbol} isOptedOut={costs.uninstallationCostOptedOut} />
      <BreakdownItem label="Total Referral Fee Paid (Period)" value={costs.referralFeeAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Total Subscription Costs (Period)" value={costs.totalSubscriptionCost} currencySymbol={currencySymbol} />
      <BreakdownItem label="Total Subscription Profit (Period)" value={costs.subscriptionProfit} currencySymbol={currencySymbol} isEmphasized isNegativeRed />
    </>
  );
  }

  const renderLeasingBreakdown = () => {
    const isOverrideActive = leasingOverrideSellingPrice !== undefined && leasingOverrideSellingPrice !== null && leasingOverrideSellingPrice > 0;
    const [overridePriceStr, setOverridePriceStr] = React.useState<string>('');

    React.useEffect(() => {
        // Sync local input state with global override or calculated value
        if (isOverrideActive) {
            setOverridePriceStr(String(leasingOverrideSellingPrice));
        } else {
            setOverridePriceStr(costs.finalSellingPrice > 0 ? String(Math.round(costs.finalSellingPrice)) : '');
        }
    }, [isOverrideActive, leasingOverrideSellingPrice, costs.finalSellingPrice]);


    const handleOverrideBlur = () => {
        if (!onSetLeasingOverrideSellingPrice) return;
        
        const numericValue = parseFloat(overridePriceStr);
        if (!isNaN(numericValue) && numericValue > 0) {
             onSetLeasingOverrideSellingPrice(numericValue);
        } else {
            // If input is cleared or invalid, reset the override
            onSetLeasingOverrideSellingPrice(null);
        }
    };
    
    const gmLabel = isOverrideActive ? "Resulting Gross Margin (%)" : "Current Gross Margin (%)";
    const newSellingPriceLabel = "New Selling Price w/ Current Gross";

    return (
     <>
        <h4 className="text-md font-medium mb-3 text-[color:var(--theme-text-primary)]">Lease Financial Structure</h4>
        
        <BreakdownItem label="Total Lease Asset Value" value={costs.directPurchaseSellingPriceForLease} currencySymbol={currencySymbol} />
        <BreakdownItem label="Cost (Hardware + Install + Ship)" value={costs.costOfGoodsSold} currencySymbol={currencySymbol} />
        {costs.bundleAirGuardInLease && leasingParams && (
            <BreakdownItem label={`Bundled AirGuard Cost (${leasingParams.leasingPeriodMonths} mos)`} value={costs.totalAirGuardCostForLease} currencySymbol={currencySymbol} />
        )}
        <BreakdownItem label="Bank Interest on Cost" value={costs.nafasBankInterestOnCost} currencySymbol={currencySymbol} />
        
        {leasingParams?.useNafasBankFinancing && (
            <div className="text-xs text-[color:var(--theme-text-tertiary)] px-2 py-3 my-1 leading-relaxed border-y border-dashed border-[color:var(--theme-border-secondary)] bg-sky-50">
                <strong className="text-[color:var(--theme-text-secondary)] block mb-2 text-sm">Calculation Details for "Bank Interest on Cost"</strong>
                <p className="mb-3">This is an internal financing cost for Nafas, calculated using standard loan amortization on the declining balance (not simple interest).</p>
                <table className="w-full text-left text-xs">
                    <thead className="border-b border-dashed border-sky-300">
                        <tr>
                            <th className="pb-1 font-medium text-[color:var(--theme-text-secondary)]">Description</th>
                            <th className="pb-1 font-medium text-[color:var(--theme-text-secondary)] text-right">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="font-semibold text-sky-800">
                            <td colSpan={2} className="pt-2 pb-1">Loan Principal Components</td>
                        </tr>
                        <tr>
                            <td className="py-0.5 pl-2">Net Hardware & Install Cost</td>
                            <td className="py-0.5 text-right">{currencySymbol}{(costs.breakdown.material + costs.breakdown.installation).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        </tr>
                        {leasingParams.includeShippingInNafasBankLoan && (
                            <tr>
                                <td className="py-0.5 pl-2">Shipping Cost</td>
                                <td className="py-0.5 text-right">{currencySymbol}{costs.breakdown.shipping.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                            </tr>
                        )}
                        {leasingParams.bundleAirGuardInLease && costs.totalAirGuardCostForLease && (
                             <tr>
                                <td className="py-0.5 pl-2">Bundled AirGuard Cost (for term)</td>
                                <td className="py-0.5 text-right">{currencySymbol}{costs.totalAirGuardCostForLease.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                            </tr>
                        )}
                        <tr className="font-semibold border-t border-dashed border-sky-300">
                            <td className="py-1 pl-2 text-[color:var(--theme-text-primary)]">Total Loan Principal</td>
                            <td className="py-1 text-right text-[color:var(--theme-text-primary)]">{currencySymbol}{(costs.nafasBankLoanPrincipal || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        </tr>

                        <tr className="font-semibold text-sky-800">
                            <td colSpan={2} className="pt-2 pb-1">Financing Terms</td>
                        </tr>
                         <tr>
                            <td className="py-0.5 pl-2">Annual Interest Rate (Nafas's Cost)</td>
                            <td className="py-0.5 text-right">{(leasingParams.nafasBankInterestRateAnnual || 0).toLocaleString()}%</td>
                        </tr>
                         <tr>
                            <td className="py-0.5 pl-2">Loan Period</td>
                            <td className="py-0.5 text-right">{leasingParams.leasingPeriodMonths} months</td>
                        </tr>

                         <tr className="font-semibold border-t border-dashed border-sky-300">
                            <td className="py-1 pl-2 text-[color:var(--theme-text-primary)]">Total Interest Paid by Nafas</td>
                            <td className="py-1 text-right text-[color:var(--theme-text-primary)]">{currencySymbol}{(costs.nafasBankInterestOnCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        )}

        <BreakdownItem label="NEW Cost with Bank Interest" value={costs.nafasCostWithBankInterest} currencySymbol={currencySymbol} />
        <BreakdownItem label={gmLabel} value={costs.grossMarginForLeasePricing} currencySymbol={currencySymbol} isPercentage />
        <BreakdownItem label="Tenor (Lease Period)" value={leasingParams?.leasingPeriodMonths} currencySymbol={currencySymbol} unit="months" />
        
        <div className="py-2.5 border-b border-[color:var(--theme-border-secondary)]">
          <Input 
            label={newSellingPriceLabel}
            id="selling-price-override"
            type="number"
            value={overridePriceStr}
            onChange={(e) => setOverridePriceStr(e.target.value)}
            onBlur={handleOverrideBlur}
            helperText="Enter a target price to recalculate margin."
            className="border-t-2 border-[color:var(--theme-primary-accent)] pt-3 mt-3"
          />
        </div>


        <BreakdownItem label="Client Down Payment (%)" value={leasingParams?.downPaymentPercentage} currencySymbol={currencySymbol} isPercentage className="pt-3 mt-3 border-t border-[color:var(--theme-border-secondary)]" />
        <BreakdownItem label="Client Down Payment from New Selling Price" value={costs.downPaymentAmount} currencySymbol={currencySymbol} />
        <BreakdownItem label="Client have to pay" value={costs.clientAmountToPayNoInterest} currencySymbol={currencySymbol} />
        <BreakdownItem label="Monthly payment by tenor (lease period)" value={costs.monthlyPaymentNoInterest} currencySymbol={currencySymbol} />

        <div className="pt-3 mt-3 border-t border-[color:var(--theme-border-secondary)]">
          <BreakdownItem label="Nafas Interest to Client" value={leasingParams?.interestRateAnnual} currencySymbol={currencySymbol} isPercentage valueClassName="text-[color:var(--theme-danger)] font-semibold" />
          <BreakdownItem label="New Amount Client have to pay after Nafas Interest" value={costs.amountFinancedWithInterest} currencySymbol={currencySymbol} />
          <BreakdownItem label="New Monthly payment with Nafas Interest" value={costs.monthlyPaymentWithInterest} currencySymbol={currencySymbol} />
          <BreakdownItem label="Revenue Total (DP + Lease + Residual Value)" value={costs.totalRevenueWithInterest} currencySymbol={currencySymbol} />
          <BreakdownItem label="Changes Gross Margin (%) after interest" value={costs.calculatedLeaseGM} currencySymbol={currencySymbol} isPercentage />
          <BreakdownItem label="Difference" value={costs.gmDifference} currencySymbol={currencySymbol} isPercentage />
        </div>
     </>
   );
  }

  const renderBankLeasingBreakdown = () => (
    <>
      <h4 className={sectionTitleStyle}>Nafas Costs:</h4>
      <BreakdownItem label="Material COGS (Partner Price)" value={costs.totalMaterialCost} currencySymbol={currencySymbol} />
      <BreakdownItem label="Supplier Material Discount Received" value={costs.discountAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Shipping Cost" value={costs.breakdown.shipping} currencySymbol={currencySymbol} />
      <BreakdownItem label="Installation Cost" value={costs.calculatedInstallationCost} currencySymbol={currencySymbol} isOptedOut={costs.installationCostOptedOut} />
      <BreakdownItem label="1st Year AirGuard Service (Pre-Sale)" value={costs.firstYearAirGuardCostForDP} currencySymbol={currencySymbol} isOptedOut={costs.airGuardCostOptedOut} />
      <BreakdownItem label="Total Hardware Costs (COGS for Sale to Bank)" value={costs.costOfGoodsSold} currencySymbol={currencySymbol} isEmphasized />

      <h4 className={sectionTitleStyle}>Nafas Sale to Bank/Lessor:</h4>
      <BreakdownItem label="Sale Price to Bank/Lessor" value={costs.finalSellingPrice} currencySymbol={currencySymbol} isEmphasized />
      <BreakdownItem label="Tax on Sale to Bank/Lessor (Collected by Nafas)" value={costs.taxAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Total Invoice to Bank/Lessor" value={costs.finalPrice} currencySymbol={currencySymbol} isEmphasized />
      <BreakdownItem label="Referral Fee Paid by Nafas (on Sale to Bank)" value={costs.referralFeeAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Nafas Profit from Sale to Bank" value={costs.grossProfitAmount} currencySymbol={currencySymbol} isEmphasized isNegativeRed />
      <BreakdownItem label="Nafas Gross Margin (on Sale to Bank)" value={costs.grossMarginPercentage} currencySymbol={currencySymbol} isPercentage isEmphasized />

      <h4 className={`${sectionTitleStyle} text-[color:var(--theme-text-tertiary)]`}>Note on End-Customer Lease Structure:</h4>
      <BreakdownItem label="Customer Down Payment (Paid to Bank/Lessor)" value={costs.downPaymentAmount} currencySymbol={currencySymbol} />
      <p className="text-xs mt-1 text-[color:var(--theme-text-tertiary)]">The customer's lease terms (monthly payment, period) with the bank/lessor are separate and not detailed here.</p>
    </>
  );

  const getTitle = () => {
    switch(modelType) {
      case 'directPurchase': return `Direct Purchase Cost Breakdown`;
      case 'subscription': return `Subscription Cost Breakdown`;
      case 'leasing': return `Financing Lease Cost Breakdown`;
      case 'bankLeasing': return `Bank/3rd Party Leasing Breakdown`;
      default: return `Cost Breakdown`;
    }
  }

  return (
    <div className="bg-white p-6 rounded-lg border border-[color:var(--theme-border-primary)] shadow-sm">
        <h3 className="text-lg font-medium mb-4">{getTitle()} ({currency})</h3>
        <div className="space-y-1">
            {modelType === 'directPurchase' && renderDirectPurchaseBreakdown()}
            {modelType === 'subscription' && renderSubscriptionBreakdown()}
            {modelType === 'leasing' && leasingParams && renderLeasingBreakdown()}
            {modelType === 'bankLeasing' && renderBankLeasingBreakdown()}
        </div>
    </div>
  );
};