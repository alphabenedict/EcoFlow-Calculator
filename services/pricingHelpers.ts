



import {
    Product,
    ProductQuantity,
    PricingTier,
    Currency,
    ShipToDestination,
    Incoterm,
    CommonPricingParamsBase,
    DirectPurchasePricingParams,
    SubscriptionPricingParams,
    LeasingPricingParams,
    AirGuardOnlyPricingParams,
    YearlySubscriptionBreakdownItem,
    CalculatedCosts,
    YearlyLeasingClientPaymentItem,
    NafasBankLoanAmortizationItem,
} from '../types';
import {
    EXCHANGE_RATES_FROM_USD,
    DIRECT_PURCHASE_SELLING_PRICE_MARKUP_PERCENTAGE,
    SHIPPING_RATES,
    PER_UNIT_INSTALLATION_COST_USD,
    PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD,
    PER_UNIT_UNINSTALLATION_COST_USD,
} from '../constants';


// CONVERSION & BASIC PRICING HELPERS

export const convertPrice = (amount: number, sourceCurrency: Currency, targetCurrency: Currency): number => {
  if (sourceCurrency === targetCurrency) return amount;
  const amountInUSD = sourceCurrency === Currency.USD ? amount : amount / (EXCHANGE_RATES_FROM_USD[sourceCurrency] || 1);
  if (targetCurrency === Currency.USD) return amountInUSD;
  return amountInUSD * (EXCHANGE_RATES_FROM_USD[targetCurrency] || 1);
};

export const getPriceForQuantity = (product: Product, quantity: number, targetCurrency: Currency): number => {
  if (quantity <= 0 && product.tiers.length > 0) {
    return convertPrice(product.tiers[0].price, Currency.USD, targetCurrency);
  }
  const applicableTier = product.tiers.find(tier => quantity >= tier.minQty && quantity <= tier.maxQty) || product.tiers[product.tiers.length - 1];
  return applicableTier ? convertPrice(applicableTier.price, Currency.USD, targetCurrency) : 0;
};

export const calculateTotalCBM = (productQuantities: ProductQuantity[], allProducts: Product[]): number => {
    return productQuantities.reduce((total, pq) => {
        const product = allProducts.find(p => p.id === pq.productId);
        return total + (product ? product.packingCBM * pq.quantity : 0);
    }, 0);
};

export const calculateDynamicShippingCost = (
    totalCBM: number,
    destination: ShipToDestination,
    incoterm: Incoterm,
    currency: Currency
): { cost: number; rateUSD: number } => {
    const rateInfo = SHIPPING_RATES.find(r => r.destination === destination && r.incoterm === incoterm);
    const ratePerCBM_USD = rateInfo ? rateInfo.ratePerCBM_USD : 0;
    const costUSD = totalCBM * ratePerCBM_USD;
    return { cost: convertPrice(costUSD, Currency.USD, currency), rateUSD: ratePerCBM_USD };
};


// COST CALCULATION HELPERS

export const calculateBaseMaterialCostAndDiscount = (
    productQuantities: ProductQuantity[],
    allProducts: Product[],
    currency: Currency,
    materialDiscountPercentage: number = 0
) => {
    const baseMaterialCost = productQuantities.reduce((total, pq) => {
        const product = allProducts.find(p => p.id === pq.productId);
        if (product) {
            return total + getPriceForQuantity(product, pq.quantity, currency) * pq.quantity;
        }
        return total;
    }, 0);

    const materialDiscountAmount = baseMaterialCost * (materialDiscountPercentage / 100);
    const netMaterialCost = baseMaterialCost - materialDiscountAmount;
    
    return { baseMaterialCost, materialDiscountAmount, netMaterialCost };
};

export const calculateAllServiceCosts = (
    totalUnits: number,
    currency: Currency,
    params: CommonPricingParamsBase | AirGuardOnlyPricingParams
) => {
    const p = params as CommonPricingParamsBase;
    const totalInstallationCostUSD = totalUnits * PER_UNIT_INSTALLATION_COST_USD;
    const calculatedInstallationCost = p.useCustomInstallationCost 
        ? p.customInstallationCost ?? 0 
        : convertPrice(totalInstallationCostUSD, Currency.USD, currency);

    const totalAirGuardCostAnnualUSD = totalUnits * PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD;
    const calculatedAirGuardCostAnnual = params.useCustomAirGuardCost
        ? params.customAirGuardCostAnnual ?? 0
        : convertPrice(totalAirGuardCostAnnualUSD, Currency.USD, currency);
    
    const totalUninstallationCostUSD = totalUnits * PER_UNIT_UNINSTALLATION_COST_USD;
    const calculatedUninstallationCost = p.useCustomUninstallationCost
        ? p.customUninstallationCost ?? 0
        : convertPrice(totalUninstallationCostUSD, Currency.USD, currency);
    
    return {
        installation: p.optOutInstallationCost ? 0 : calculatedInstallationCost,
        airguardAnnual: params.optOutAirGuardCost ? 0 : calculatedAirGuardCostAnnual,
        uninstallation: p.optOutUninstallationCost ? 0 : calculatedUninstallationCost,
    };
};

export const calculateDirectPurchaseCogs = (
    materialCostComponent: number,
    serviceCosts: { installation: number, airguardAnnual: number, uninstallation: number },
    params: DirectPurchasePricingParams
): number => {
    let cogs = materialCostComponent;
    if (params.includeShippingInCOGS) cogs += params.shippingCost;
    if (params.includeInstallationInCOGS) cogs += serviceCosts.installation;
    if (params.includeFirstYearAirGuardInCOGS) cogs += serviceCosts.airguardAnnual;
    if (params.includeUninstallationInCOGS) cogs += serviceCosts.uninstallation;
    return cogs;
};

export const calculateSubscriptionUpfrontCogs = (
    materialCostComponent: number,
    serviceCosts: { installation: number, airguardAnnual: number, uninstallation: number },
    params: SubscriptionPricingParams
): number => {
    return materialCostComponent + params.shippingCost + serviceCosts.installation;
};


// SELLING PRICE & BREAKDOWN HELPERS

export const calculateDirectPurchaseSellingPrice = (
    pricingCogs: number,
    materialCostForPricing: number,
    targetGM: number | undefined,
    sellingPriceDiscountPercentage: number
) => {
    const hasTargetGM = targetGM !== undefined && targetGM > 0;
    // When not using Target GM, the selling price is based on the pre-discount material cost.
    const originalSellingPrice = hasTargetGM
        ? pricingCogs / (1 - targetGM / 100)
        : materialCostForPricing * (1 + DIRECT_PURCHASE_SELLING_PRICE_MARKUP_PERCENTAGE / 100);
    
    const sellingPriceDiscountAmount = originalSellingPrice * (sellingPriceDiscountPercentage / 100);
    const finalSellingPrice = originalSellingPrice - sellingPriceDiscountAmount;

    return { originalSellingPrice, finalSellingPrice, sellingPriceDiscountAmount };
};

export const calculateSubscriptionMonthlyPrice = (
    upfrontCogs: number,
    params: SubscriptionPricingParams
) => {
    let monthlyPrice: number;
    let paybackPeriodMonths: number;
    let calculatedSubscriptionGM: number;

    const periodInYears = params.subscriptionPeriodMonths / 12;
    const totalAirGuardCostForPeriod = (params.optOutAirGuardCost ? 0 : (params.useCustomAirGuardCost ? params.customAirGuardCostAnnual ?? 0 : upfrontCogs * 0.1 /* fallback */)) * periodInYears; // Simplified fallback, original was complex
    const totalUninstallationCostForPeriod = params.optOutUninstallationCost ? 0 : (params.useCustomUninstallationCost ? params.customUninstallationCost ?? 0 : upfrontCogs * 0.05);

    if (params.pricingDriver === 'gm' && params.targetGM !== undefined) {
        calculatedSubscriptionGM = params.targetGM;
        const totalRevenueNeeded = (upfrontCogs + totalAirGuardCostForPeriod + totalUninstallationCostForPeriod) / (1 - (params.targetGM / 100) - (params.referralFeePercentage / 100));
        monthlyPrice = totalRevenueNeeded / params.subscriptionPeriodMonths;
        const totalProfit = totalRevenueNeeded - (upfrontCogs + totalAirGuardCostForPeriod + totalUninstallationCostForPeriod + (totalRevenueNeeded * (params.referralFeePercentage / 100)));
        paybackPeriodMonths = upfrontCogs / (totalProfit / params.subscriptionPeriodMonths + upfrontCogs / params.subscriptionPeriodMonths);
    } else { // Payback driver
        paybackPeriodMonths = params.targetPaybackPeriodMonths || 12;
        monthlyPrice = upfrontCogs / paybackPeriodMonths;
        const totalRevenue = monthlyPrice * params.subscriptionPeriodMonths;
        const totalCosts = upfrontCogs + totalAirGuardCostForPeriod + totalUninstallationCostForPeriod + (totalRevenue * (params.referralFeePercentage / 100));
        const totalProfit = totalRevenue - totalCosts;
        calculatedSubscriptionGM = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
    }

    const sellingPriceDiscount = params.sellingPriceDiscountPercentage / 100;
    const originalMonthlyPrice = monthlyPrice / (1 - sellingPriceDiscount);

    return { monthlyPrice, originalMonthlyPrice, paybackPeriodMonths, calculatedSubscriptionGM };
};

export const generateYearlySubscriptionBreakdown = (
    subscriptionPeriodMonths: number,
    upfrontCogs: number,
    annualRevenue: number,
    annualAirGuardCost: number,
    annualReferralFee: number,
    uninstallationCost: number
): YearlySubscriptionBreakdownItem[] => {
    const breakdown: YearlySubscriptionBreakdownItem[] = [];
    let cumulativeRevenue = 0;
    let cumulativeProfit = 0;
    let cumulativeCashFlow = -upfrontCogs;
    const annualHardwareAmortization = upfrontCogs / (subscriptionPeriodMonths / 12);

    for (let year = 1; year <= subscriptionPeriodMonths / 12; year++) {
        cumulativeRevenue += annualRevenue;
        const annualUninstallationCostIncurred = (year === Math.ceil(subscriptionPeriodMonths / 12)) ? uninstallationCost : 0;
        const annualProfit = annualRevenue - annualHardwareAmortization - annualAirGuardCost - annualReferralFee - annualUninstallationCostIncurred;
        cumulativeProfit += annualProfit;
        cumulativeCashFlow += annualRevenue - annualAirGuardCost - annualReferralFee - annualUninstallationCostIncurred;
        
        breakdown.push({
            year,
            annualRevenue,
            cumulativeRevenue,
            annualHardwareAmortization,
            annualAirGuardCost,
            annualReferralFee,
            annualUninstallationCostIncurred,
            annualProfit,
            cumulativeProfit,
            cumulativeCashFlow
        });
    }
    return breakdown;
};


// LEASING HELPERS

function calculateAmortizationInterest(principal: number, annualRate: number, periodMonths: number): number {
    if (principal <= 0 || annualRate <= 0 || periodMonths <= 0) return 0;
    const monthlyRate = annualRate / 100 / 12;
    if (monthlyRate === 0) return 0;
    
    const monthlyPayment = principal * (monthlyRate * Math.pow(1 + monthlyRate, periodMonths)) / (Math.pow(1 + monthlyRate, periodMonths) - 1);
    const totalPayment = monthlyPayment * periodMonths;
    return totalPayment - principal;
}

const generateNafasBankLoanAmortizationSchedule = (
    principal: number,
    annualRate: number,
    periodMonths: number
): NafasBankLoanAmortizationItem[] => {
    const schedule: NafasBankLoanAmortizationItem[] = [];
    if (principal <= 0 || periodMonths <= 0) return schedule;

    const monthlyRate = annualRate / 100 / 12;
    const monthlyPayment = monthlyRate > 0 
        ? (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -periodMonths))
        : principal / periodMonths;

    let remainingPrincipal = principal;
    let yearlyInterest = 0;
    let yearlyPrincipalPaydown = 0;

    for (let month = 1; month <= periodMonths; month++) {
        const interestForMonth = remainingPrincipal * monthlyRate;
        const principalForMonth = monthlyPayment - interestForMonth;

        yearlyInterest += interestForMonth;
        yearlyPrincipalPaydown += principalForMonth;
        remainingPrincipal -= principalForMonth;

        if (month % 12 === 0 || month === periodMonths) {
            const year = Math.ceil(month / 12);
            schedule.push({
                year,
                startLoanPrincipal: principal - schedule.reduce((sum, item) => sum + item.loanPrincipalPaydownByNafas, 0),
                interestPaidToBank: yearlyInterest,
                loanPrincipalPaydownByNafas: yearlyPrincipalPaydown,
                totalPaymentToBankByNafas: yearlyInterest + yearlyPrincipalPaydown,
                endLoanPrincipal: remainingPrincipal < 0.01 ? 0 : remainingPrincipal, // Rounding for final payment
                remainingLoanPrincipalPercentage: ((remainingPrincipal < 0.01 ? 0 : remainingPrincipal) / principal) * 100,
            });
            yearlyInterest = 0;
            yearlyPrincipalPaydown = 0;
        }
    }
    return schedule;
};


const generateYearlyLeasingClientBreakdown = (
    params: LeasingPricingParams,
    costs: CalculatedCosts,
    serviceCosts: { installation: number; airguardAnnual: number; uninstallation: number; },
    nafasBankAmortizationSchedule: NafasBankLoanAmortizationItem[]
): YearlyLeasingClientPaymentItem[] => {
    const breakdown: YearlyLeasingClientPaymentItem[] = [];
    const { leasingPeriodMonths, referralFeePercentage, useNafasBankFinancing, interestRateAnnual } = params;
    const { 
        downPaymentAmount, 
        monthlyPaymentWithInterest, 
        clientAmountToPayNoInterest: amountFinanced,
        costOfGoodsSold,
        nafasBankLoanPrincipal
    } = costs;

    if (!leasingPeriodMonths || leasingPeriodMonths <= 0 || monthlyPaymentWithInterest === undefined) return breakdown;

    const monthlyInterestRate = interestRateAnnual / 100 / 12;
    const recoveryTarget = useNafasBankFinancing ? (nafasBankLoanPrincipal || 0) : (costOfGoodsSold || 0);

    let remainingPrincipal = amountFinanced || 0;
    let cumulativePayment = downPaymentAmount || 0;
    let cumulativeClientPrincipalRepaid = 0;
    let isRecoveryTargetMet = false;
    
    const leasePeriodInYears = leasingPeriodMonths / 12;
    const annualAmortizedUninstallationCost = (leasePeriodInYears > 0 && serviceCosts.uninstallation > 0) 
        ? serviceCosts.uninstallation / leasePeriodInYears 
        : 0;

    // Aggregate into yearly breakdown
    for (let year = 1; year <= Math.ceil(leasingPeriodMonths / 12); year++) {
        let annualInterestComponent = 0;
        let principalRepaymentComponent = 0;
        
        const startMonth = (year - 1) * 12;
        const endMonth = Math.min(year * 12, leasingPeriodMonths);
        const monthsInYear = endMonth - startMonth;

        // For simple interest, interest per month is constant
        const totalInterestForPeriod = (amountFinanced || 0) * (interestRateAnnual / 100) * (leasingPeriodMonths / 12);
        const interestPerMonth = leasingPeriodMonths > 0 ? totalInterestForPeriod / leasingPeriodMonths : 0;
        
        for (let m = 0; m < monthsInYear; m++) {
            const principal = (amountFinanced || 0) / leasingPeriodMonths; // Simple principal reduction
            annualInterestComponent += interestPerMonth;
            principalRepaymentComponent += principal;
            remainingPrincipal -= principal;
        }
        
        cumulativeClientPrincipalRepaid += principalRepaymentComponent;
        
        const annualHwLeasePayment = monthlyPaymentWithInterest * monthsInYear;
        const annualSeparateAirGuardFee = !params.bundleAirGuardInLease ? serviceCosts.airguardAnnual : 0;
        
        cumulativePayment += annualHwLeasePayment + annualSeparateAirGuardFee;
        
        const annualReferralFeeComponent = annualHwLeasePayment * (referralFeePercentage / 100);

        const annualNafasInterestPaidToBank = nafasBankAmortizationSchedule.find(item => item.year === year)?.interestPaidToBank || 0;
        
        // Net Revenue/Cash Flow from Nafas perspective for the year
        const nafasAnnualNetRevenue = 
            annualHwLeasePayment + 
            annualSeparateAirGuardFee -
            annualReferralFeeComponent -
            serviceCosts.airguardAnnual -
            annualAmortizedUninstallationCost -
            annualNafasInterestPaidToBank;

        let isHwCogsRecovered = false;
        if (!isRecoveryTargetMet && recoveryTarget > 0 && cumulativeClientPrincipalRepaid >= recoveryTarget) {
            isHwCogsRecovered = true;
            isRecoveryTargetMet = true;
        }

        breakdown.push({
            year,
            annualLeasePaymentByClient: annualHwLeasePayment,
            cumulativeLeasePaymentByClient: cumulativePayment,
            annualSeparateAirGuardFeeClientExTax: annualSeparateAirGuardFee,
            annualInterestComponent,
            annualReferralFeeComponent,
            principalRepaymentComponent,
            nafasAnnualNetRevenue,
            isHwCogsRecovered
        });
    }

    return breakdown;
};


export const calculateFullLeasingCosts = (
    params: LeasingPricingParams,
    directPurchaseCosts: CalculatedCosts,
    productQuantities: ProductQuantity[]
): CalculatedCosts | null => {
    const totalUnits = productQuantities.reduce((sum, pq) => sum + pq.quantity, 0);
    if (totalUnits === 0) return null;

    const serviceCosts = calculateAllServiceCosts(totalUnits, params.currency, params);
    
    const directPurchaseSellingPriceForLease = directPurchaseCosts.finalSellingPrice;
    const costOfGoodsSold = directPurchaseCosts.costOfGoodsSold;
    const totalAirGuardCostForLease = params.bundleAirGuardInLease ? serviceCosts.airguardAnnual * (params.leasingPeriodMonths / 12) : 0;
    
    let nafasBankLoanPrincipal = 0;
    let nafasBankInterestOnCost = 0;

    if (params.useNafasBankFinancing) {
        let principal = directPurchaseCosts.breakdown.material + serviceCosts.installation;
        if (params.includeShippingInNafasBankLoan) {
            principal += directPurchaseCosts.breakdown.shipping;
        }
        nafasBankLoanPrincipal = principal;
        nafasBankInterestOnCost = calculateAmortizationInterest(nafasBankLoanPrincipal, params.nafasBankInterestRateAnnual || 0, params.nafasBankLoanPeriodMonths || params.leasingPeriodMonths);
    }
    
    const nafasCostWithBankInterest = costOfGoodsSold + nafasBankInterestOnCost;
    
    const finalSellingPrice = params.useOverrideSellingPrice && params.overrideSellingPrice !== undefined && params.overrideSellingPrice !== null && params.overrideSellingPrice > 0
        ? params.overrideSellingPrice
        : directPurchaseSellingPriceForLease;

    const grossMarginForLeasePricing = finalSellingPrice > 0 ? ((finalSellingPrice - nafasCostWithBankInterest) / finalSellingPrice) * 100 : 0;
    
    const downPaymentAmount = finalSellingPrice * ((params.downPaymentPercentage || 0) / 100);

    const residualValueAmount = finalSellingPrice * (params.residualValuePercentage / 100);
    const amountToFinance = finalSellingPrice - downPaymentAmount - residualValueAmount;

    const monthlyPaymentNoInterest = params.leasingPeriodMonths > 0 && amountToFinance > 0 ? amountToFinance / params.leasingPeriodMonths : 0;

    let monthlyPaymentWithInterest = 0;
    let totalClientInterest = 0;

    if (params.leasingPeriodMonths > 0 && amountToFinance > 0) {
        // Use simple interest calculation
        totalClientInterest = amountToFinance * (params.interestRateAnnual / 100) * (params.leasingPeriodMonths / 12);
        const totalRepayment = amountToFinance + totalClientInterest;
        monthlyPaymentWithInterest = totalRepayment / params.leasingPeriodMonths;
    }
    
    const totalLeasePaymentsWithInterest = monthlyPaymentWithInterest * params.leasingPeriodMonths;
    const totalRevenueWithInterest = downPaymentAmount + totalLeasePaymentsWithInterest + residualValueAmount;

    const referralFeeAmount = totalRevenueWithInterest * (params.referralFeePercentage / 100);
    const totalCostsForLease = nafasCostWithBankInterest + referralFeeAmount;
    const leaseProfit = totalRevenueWithInterest - totalCostsForLease;
    
    const calculatedLeaseGM = totalRevenueWithInterest > 0 ? (leaseProfit / totalRevenueWithInterest) * 100 : 0;
    const gmDifference = calculatedLeaseGM - grossMarginForLeasePricing;
    
    const separateMonthlyAirGuardFeeClientExTax = !params.bundleAirGuardInLease ? serviceCosts.airguardAnnual / 12 : 0;
    const totalMonthlyClientOutlayForLease = monthlyPaymentWithInterest + separateMonthlyAirGuardFeeClientExTax;

    const breakdown = {
        material: directPurchaseCosts.breakdown.material,
        shipping: directPurchaseCosts.breakdown.shipping,
        installation: serviceCosts.installation,
        referralFee: referralFeeAmount,
        discount: directPurchaseCosts.discountAmount,
    };

    const nafasBankLoanAmortizationSchedule = params.useNafasBankFinancing 
        ? generateNafasBankLoanAmortizationSchedule(
            nafasBankLoanPrincipal, 
            params.nafasBankInterestRateAnnual || 0, 
            params.nafasBankLoanPeriodMonths || params.leasingPeriodMonths
          )
        : [];
        
    const finalCostsObjectForBreakdown: CalculatedCosts = {
        ...directPurchaseCosts,
        ...breakdown,
        directPurchaseSellingPriceForLease: directPurchaseSellingPriceForLease,
        nafasBankInterestOnCost,
        nafasCostWithBankInterest,
        grossMarginForLeasePricing,
        finalSellingPrice,
        downPaymentAmount,
        clientAmountToPayNoInterest: amountToFinance,
        monthlyPaymentNoInterest,
        amountFinancedWithInterest: totalLeasePaymentsWithInterest,
        monthlyPaymentWithInterest,
        totalRevenueWithInterest,
        totalClientInterest,
        calculatedLeaseGM,
        gmDifference,
        nafasBankLoanPrincipal,
        totalAirGuardCostForLease,
        totalMonthlyClientOutlayForLease,
        leasingPeriodMonths: params.leasingPeriodMonths,
        bundleAirGuardInLease: params.bundleAirGuardInLease,
        separateMonthlyAirGuardFeeClientExTax,
        monthlyLeasePayment: monthlyPaymentWithInterest,
        leaseProfit,
        totalLeaseCost: totalCostsForLease,
        referralFeeAmount,
    };

    const yearlyLeasingClientBreakdown = generateYearlyLeasingClientBreakdown(
        params,
        finalCostsObjectForBreakdown,
        serviceCosts,
        nafasBankLoanAmortizationSchedule
    );

    return {
        ...finalCostsObjectForBreakdown,
        yearlyLeasingClientBreakdown,
        nafasBankLoanAmortizationSchedule
    };
};
