
import React from 'react';
import { CalculatedCosts, Currency } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';

interface CostBreakdownProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  modelType: 'directPurchase' | 'subscription' | 'leasing' | 'bankLeasing';
  // Subscription specific props for dynamic labeling
  pricingDriver?: 'gm' | 'payback';
  targetGM?: number;
  targetPaybackPeriodMonths?: number;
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
}> =
    ({ label, value, currencySymbol, isEmphasized, unit, isPercentage, isNegativeRed, isOptedOut }) => {

  const baseTextColor = isEmphasized ? 'var(--theme-primary-blue)' : 'var(--theme-text-primary)';
  const labelStyle = { color: isEmphasized ? 'var(--theme-primary-blue)' : 'var(--theme-text-secondary)', fontWeight: isEmphasized ? '600' : 'normal' };

  if (isOptedOut) {
    return (
        <div className={`flex justify-between py-1.5 text-sm border-b last:border-b-0`} style={{borderColor: 'var(--theme-border-secondary)'}}>
        <span style={labelStyle}>{label}:</span>
        <span className="italic" style={{color: 'var(--theme-warning)'}}>Opted Out</span>
      </div>
    );
  }

  if (value === undefined || isNaN(value)) {
    return (
        <div className={`flex justify-between py-1.5 text-sm border-b last:border-b-0`} style={{borderColor: 'var(--theme-border-secondary)'}}>
        <span style={labelStyle}>{label}:</span>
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
    <div className={`flex justify-between py-1.5 text-sm border-b last:border-b-0`} style={{borderColor: 'var(--theme-border-secondary)'}}>
      <span style={labelStyle}>{label}:</span>
      <span style={{ color: valueColor, fontWeight: isEmphasized ? '600' : 'normal' }}>{displayValue}</span>
    </div>
  );
}


export const CostBreakdown: React.FC<CostBreakdownProps> = ({ 
    costs, 
    currency, 
    modelType, 
    pricingDriver,
    targetGM,
    targetPaybackPeriodMonths 
}) => {
  if (!costs) {
    return (
      <Card title="Cost Breakdown">
        <p style={{ color: 'var(--theme-text-tertiary)' }}>Enter quantities and parameters to see the breakdown.</p>
      </Card>
    );
  }
  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';

  const getLeasingPeriodMonths = () => {
    // Attempt to get from yearly breakdown if available, else from monthly payment and total revenue logic
    if (costs.yearlyLeasingClientBreakdown && costs.yearlyLeasingClientBreakdown.length > 0) {
        let totalMonths = 0;
        const lastYearData = costs.yearlyLeasingClientBreakdown[costs.yearlyLeasingClientBreakdown.length - 1];
        if (lastYearData) {
            const fullYears = costs.yearlyLeasingClientBreakdown.length -1;
            totalMonths = fullYears * 12;
            // Infer months in last year based on ratio of annual payment if possible, or assume full if not partial
            // This part is tricky if the table structure is not perfectly aligned with period.
            // For tax, we need a reliable period.
            // Safest might be to use the input period directly if passed or a primary calculation from costs.
             if (costs.monthlyLeasePayment && costs.totalLeaseRevenue) {
                const calculatedPeriod = costs.monthlyLeasePayment !== 0 ? costs.totalLeaseRevenue / costs.monthlyLeasePayment : 1;
                 return Math.max(1, Math.round(calculatedPeriod));
             }
        }
    }
     if (costs.monthlyLeasePayment && costs.totalLeaseRevenue) {
        const calculatedPeriod = costs.monthlyLeasePayment !== 0 ? costs.totalLeaseRevenue / costs.monthlyLeasePayment : 1;
         return Math.max(1, Math.round(calculatedPeriod));
     }
    return 1;
  };
  
  const getSubscriptionPeriodMonths = () => {
     if (costs.monthlySubscriptionPrice && costs.totalSubscriptionRevenue) {
        const calculatedPeriod = costs.monthlySubscriptionPrice !== 0 ? costs.totalSubscriptionRevenue / costs.monthlySubscriptionPrice : 1;
        return Math.max(1, Math.round(calculatedPeriod));
    }
    return 1;
  }

  const periodMonthsForTax = modelType === 'subscription' 
                            ? getSubscriptionPeriodMonths() 
                            : (modelType === 'leasing' ? getLeasingPeriodMonths() : 1);


  const sectionTitleStyle = `text-md font-semibold mt-4 pt-3 border-t`;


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
                <h4 className={sectionTitleStyle} style={{color: 'var(--theme-secondary-blue)', borderColor: 'var(--theme-border-secondary)'}}>Optional Service Costs</h4>
                {optionalServiceCostsItems}
            </>
        )}

        <h4 className={sectionTitleStyle} style={{color: 'var(--theme-secondary-blue)', borderColor: 'var(--theme-border-secondary)'}}>Pricing & Profitability</h4>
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


      <h4 className={sectionTitleStyle} style={{color: 'var(--theme-secondary-blue)', borderColor: 'var(--theme-border-secondary)'}}>Underlying Costs & Profit (Subscription Period)</h4>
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
    const isAirGuardBundled = costs.bundleAirGuardInLease;
    const monthlyHwLeasePaymentExTax = costs.finalSellingPrice; // This is monthly HW lease component (ex-tax, after discount)
    const monthlyHwLeasePaymentIncTax = costs.monthlyLeasePayment; // This is monthly HW lease component (inc-tax, after discount)
    const separateMonthlyAGFeeExTax = costs.separateMonthlyAirGuardFeeClientExTax;
    // Assuming tax on separate AG fee is not yet calculated or added into a single taxAmount for simplicity.
    // If AG fee is also subject to params.taxPercentage, it should be calculated.
    // For now, display total outlay simply.
    const totalMonthlyClientOutlay = costs.totalMonthlyClientOutlayForLease;


    return (
     <>
      <BreakdownItem label="Original Monthly Hardware Lease Payment (Ex-Tax)" value={costs.originalSellingPrice} currencySymbol={currencySymbol} />
      <BreakdownItem label="Monthly HW Lease Discount Applied" value={costs.sellingPriceDiscountAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Final Monthly Hardware Lease Payment (Ex-Tax, After Disc.)" value={monthlyHwLeasePaymentExTax} currencySymbol={currencySymbol} />
      <BreakdownItem label="Monthly Tax (on HW Lease Payment)" value={(costs.taxAmount || 0) / (periodMonthsForTax || 1)} currencySymbol={currencySymbol} />
      <BreakdownItem label="Final Monthly Hardware Lease Payment (Inc-Tax)" value={monthlyHwLeasePaymentIncTax} currencySymbol={currencySymbol} isEmphasized={isAirGuardBundled} />
      
      {!isAirGuardBundled && !costs.airGuardCostOptedOut && (
          <BreakdownItem label="Separate AirGuard Service Fee (Monthly, Ex-Tax)" value={separateMonthlyAGFeeExTax} currencySymbol={currencySymbol} />
      )}
      {!isAirGuardBundled && (
          <BreakdownItem label="Total Monthly Client Outlay (HW Lease + AG Fee, Incl. HW Tax)" value={totalMonthlyClientOutlay} currencySymbol={currencySymbol} isEmphasized />
      )}


      <h4 className={sectionTitleStyle} style={{color: 'var(--theme-secondary-blue)', borderColor: 'var(--theme-border-secondary)'}}>Financial Structure</h4>
      <BreakdownItem label="Down Payment Amount (Paid by Customer)" value={costs.downPaymentAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Net Amount Financed for Hardware (After DP & Residual)" value={costs.totalLeasedValue} currencySymbol={currencySymbol} />
      <BreakdownItem label="Residual Value Realized (End of Lease)" value={costs.realizedResidualValue} currencySymbol={currencySymbol} />
      <BreakdownItem label="Total Revenue from Monthly Payments (Lease Period, Ex-Client Tax)" value={costs.totalLeaseRevenue - (costs.downPaymentAmount || 0) - (costs.realizedResidualValue || 0)} currencySymbol={currencySymbol} />


      <h4 className={sectionTitleStyle} style={{color: 'var(--theme-secondary-blue)', borderColor: 'var(--theme-border-secondary)'}}>Nafas Costs & Profit (Lease Period)</h4>
      <BreakdownItem label="Total Material Cost (Supplier Price)" value={costs.totalMaterialCost} currencySymbol={currencySymbol} />
      <BreakdownItem label="Supplier Material Discount Received" value={costs.discountAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Installation Cost" value={costs.calculatedInstallationCost} currencySymbol={currencySymbol} isOptedOut={costs.installationCostOptedOut} />
      <BreakdownItem label="Total Hardware COGS (Net Mat. + Ship + Install)" value={costs.costOfGoodsSold} currencySymbol={currencySymbol} />
      <BreakdownItem label="AirGuard Service Cost (Total Period, Nafas OpEx)" value={costs.calculatedAirGuardCostAnnual ? costs.calculatedAirGuardCostAnnual * (periodMonthsForTax / 12) : 0} currencySymbol={currencySymbol} isOptedOut={costs.airGuardCostOptedOut} />
      { (costs.calculatedUninstallationCost && costs.calculatedUninstallationCost > 0) || costs.uninstallationCostOptedOut ?
        <BreakdownItem label="Uninstallation Cost" value={costs.calculatedUninstallationCost} currencySymbol={currencySymbol} isOptedOut={costs.uninstallationCostOptedOut} /> : null }
      <BreakdownItem label="Total Referral Fee Paid (Period)" value={costs.referralFeeAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Total Lease Costs (Nafas)" value={costs.totalLeaseCost} currencySymbol={currencySymbol} />
      <BreakdownItem label="Total Lease Profit (Nafas)" value={costs.leaseProfit} currencySymbol={currencySymbol} isEmphasized isNegativeRed />
      <BreakdownItem label="Calculated Lease GM (Nafas)" value={costs.calculatedLeaseGM} currencySymbol={currencySymbol} isPercentage isEmphasized />
    </>
  );
 }

  const renderBankLeasingBreakdown = () => (
    <>
      <h4 className={sectionTitleStyle} style={{color: 'var(--theme-secondary-blue)', borderColor: 'var(--theme-border-secondary)'}}>Nafas Costs:</h4>
      <BreakdownItem label="Material COGS (Partner Price)" value={costs.totalMaterialCost} currencySymbol={currencySymbol} />
      <BreakdownItem label="Supplier Material Discount Received" value={costs.discountAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Shipping Cost" value={costs.breakdown.shipping} currencySymbol={currencySymbol} />
      <BreakdownItem label="Installation Cost" value={costs.calculatedInstallationCost} currencySymbol={currencySymbol} isOptedOut={costs.installationCostOptedOut} />
      <BreakdownItem label="1st Year AirGuard Service (Pre-Sale)" value={costs.firstYearAirGuardCostForDP} currencySymbol={currencySymbol} isOptedOut={costs.airGuardCostOptedOut} />
      <BreakdownItem label="Total Hardware Costs (COGS for Sale to Bank)" value={costs.costOfGoodsSold} currencySymbol={currencySymbol} isEmphasized />

      <h4 className={sectionTitleStyle} style={{color: 'var(--theme-secondary-blue)', borderColor: 'var(--theme-border-secondary)'}}>Nafas Sale to Bank/Lessor:</h4>
      <BreakdownItem label="Sale Price to Bank/Lessor" value={costs.finalSellingPrice} currencySymbol={currencySymbol} isEmphasized />
      <BreakdownItem label="Tax on Sale to Bank/Lessor (Collected by Nafas)" value={costs.taxAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Total Invoice to Bank/Lessor" value={costs.finalPrice} currencySymbol={currencySymbol} isEmphasized />
      <BreakdownItem label="Referral Fee Paid by Nafas (on Sale to Bank)" value={costs.referralFeeAmount} currencySymbol={currencySymbol} />
      <BreakdownItem label="Nafas Profit from Sale to Bank" value={costs.grossProfitAmount} currencySymbol={currencySymbol} isEmphasized isNegativeRed />
      <BreakdownItem label="Nafas Gross Margin (on Sale to Bank)" value={costs.grossMarginPercentage} currencySymbol={currencySymbol} isPercentage isEmphasized />

      <h4 className={sectionTitleStyle} style={{color: 'var(--theme-text-tertiary)', borderColor: 'var(--theme-border-secondary)'}}>Note on End-Customer Lease Structure:</h4>
      <BreakdownItem label="Customer Down Payment (Paid to Bank/Lessor)" value={costs.downPaymentAmount} currencySymbol={currencySymbol} />
      <p className="text-xs mt-1" style={{color: 'var(--theme-text-tertiary)'}}>The customer's lease terms (monthly payment, period) with the bank/lessor are separate and not detailed here.</p>
    </>
  );

  const getTitle = () => {
    switch(modelType) {
      case 'directPurchase': return `Direct Purchase Cost Breakdown (${currency})`;
      case 'subscription': return `Subscription Cost Breakdown (${currency})`;
      case 'leasing': return `In-House Leasing Cost Breakdown (${currency})`;
      case 'bankLeasing': return `Bank/3rd Party Leasing (Nafas Sale to Lessor) Breakdown (${currency})`;
      default: return `Cost Breakdown (${currency})`;
    }
  }

  return (
    <Card title={getTitle()}>
      <div className="space-y-1" style={{ fontFamily: 'var(--font-primary)' }}>
        {modelType === 'directPurchase' && renderDirectPurchaseBreakdown()}
        {modelType === 'subscription' && renderSubscriptionBreakdown()}
        {modelType === 'leasing' && renderLeasingBreakdown()}
        {modelType === 'bankLeasing' && renderBankLeasingBreakdown()}
      </div>
    </Card>
  );
};
