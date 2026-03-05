

import {
    Product,
    ProductQuantity,
    DirectPurchasePricingParams,
    SubscriptionPricingParams,
    LeasingPricingParams,
    AirGuardOnlyPricingParams,
    CalculatedCosts,
    Currency,
    ShipToDestination,
    Incoterm,
    ShippingRules,
    ShippingCostBreakdown,
} from '../types';
import * as helpers from './pricingHelpers';
import { SHIPPING_RULES, SHIPPING_RATES, SURCHARGES_LOCAL, TAX_PROFILE, EXCHANGE_RATES_FROM_USD, ALL_PRODUCTS } from '../constants';

export const getPriceForQuantity = helpers.getPriceForQuantity;
export const calculateTotalCBM = helpers.calculateTotalCBM;

export const calculateTotalWeightAndValueUSD = (productQuantities: ProductQuantity[], allProducts: Product[]): { totalWeightKg: number, goodsValueUSD: number } => {
    let totalWeightKg = 0;
    let goodsValueUSD = 0;
    productQuantities.forEach(pq => {
        const product = allProducts.find(p => p.id === pq.productId);
        if (product) {
            totalWeightKg += (product.weightKg || 0) * pq.quantity;
            goodsValueUSD += getPriceForQuantity(product, pq.quantity, Currency.USD) * pq.quantity;
        }
    });
    return { totalWeightKg, goodsValueUSD };
};

const computeChargeables = (
    totalCBM: number, totalWeightKg: number, isPalletized: boolean, numPallets: number, rules: ShippingRules
): { actualCBM: number; flooredCBM: number; weightTons: number; chargeableCBM: number } => {
    const palletAdj = isPalletized ? rules.palletCBMAdder * numPallets : 0;
    const actualCBM = totalCBM + palletAdj;
    const weightTons = totalWeightKg / rules.wmDivisorKgPerTon;
    const flooredCBM = Math.max(actualCBM, rules.minChargeableCBM);
    const chargeableCBM = Math.max(flooredCBM, weightTons); // W/M rule
    return { actualCBM, flooredCBM, weightTons, chargeableCBM };
};

const calcFreightUSD = (
    chargeableCBM: number, destination: ShipToDestination, incoterm: Incoterm
): { freightUSD: number; baseUSD: number; rateUSD: number } => {
    const rate = SHIPPING_RATES.find(r => r.destination === destination && r.incoterm === incoterm)?.ratePerCBM_USD ?? 0;
    const freightUSD = chargeableCBM * rate;
    return { freightUSD, baseUSD: SHIPPING_RULES.baseFeeUSD, rateUSD: rate };
};

const calcDDP = (
    destination: ShipToDestination, productGroup: string, goodsValueUSD: number, cifUSD: number
): { dutyUSD: number; vatUSD: number; localUSD: number } => {
    const local = SURCHARGES_LOCAL[destination] ?? { brokerageUSD: 0, terminalUSD: 0, lastMileUSD: 0 };
    const tax = (TAX_PROFILE[productGroup]?.[destination]) ?? { dutyPct: 0, vatPct: 0, vatBase: 'CIF' };

    const dutyUSD = tax.dutyPct * goodsValueUSD;
    
    let vatBaseUSD;
    switch(tax.vatBase) {
        case 'CIF':
            vatBaseUSD = cifUSD;
            break;
        case 'CIF+duty':
            vatBaseUSD = cifUSD + dutyUSD;
            break;
        case 'CIF+duty+local':
            vatBaseUSD = cifUSD + dutyUSD + local.terminalUSD + local.brokerageUSD;
            break;
        default:
            vatBaseUSD = cifUSD;
    }

    const vatUSD = tax.vatPct * vatBaseUSD;
    const localUSD = local.brokerageUSD + local.terminalUSD + local.lastMileUSD;

    return { dutyUSD, vatUSD, localUSD };
};

interface AdvancedShippingParams {
    totalCBM: number;
    totalWeightKg: number;
    goodsValueUSD: number;
    destination: ShipToDestination;
    incoterm: Incoterm;
    currency: Currency;
    productGroup: string;
    isPalletized: boolean;
    numPallets: number;
}

export const calculateAdvancedShippingCost = (params: AdvancedShippingParams): { total: number; breakdown: ShippingCostBreakdown, rateUSD: number } => {
    const { totalCBM, totalWeightKg, goodsValueUSD, destination, incoterm, currency, productGroup, isPalletized, numPallets } = params;

    const chg = computeChargeables(totalCBM, totalWeightKg, isPalletized, numPallets, SHIPPING_RULES);
    const { freightUSD, baseUSD, rateUSD } = calcFreightUSD(chg.chargeableCBM, destination, incoterm);

    const cifUSD = freightUSD + baseUSD;

    let dutyUSD = 0, vatUSD = 0, localUSD = 0;
    if (incoterm === 'DDP') {
        ({ dutyUSD, vatUSD, localUSD } = calcDDP(destination, productGroup, goodsValueUSD, cifUSD));
    }

    const totalUSD = cifUSD + localUSD + dutyUSD + vatUSD;
    const totalInCurrency = helpers.convertPrice(totalUSD, Currency.USD, currency);

    const breakdown: ShippingCostBreakdown = {
        actualCBM: chg.actualCBM,
        weightTons: chg.weightTons,
        chargeableCBM: chg.chargeableCBM,
        freightUSD,
        baseUSD,
        localUSD,
        dutyUSD,
        vatUSD,
        rateUSD,
    };

    return { total: totalInCurrency, breakdown, rateUSD };
};


export const calculateDirectPurchaseCosts = (
    productQuantities: ProductQuantity[],
    params: DirectPurchasePricingParams,
    allProducts: Product[],
    shippingBreakdown?: ShippingCostBreakdown
): CalculatedCosts | null => {
    const totalUnits = productQuantities.reduce((sum, pq) => sum + pq.quantity, 0);
    if (totalUnits === 0) return null;

    const { baseMaterialCost, materialDiscountAmount, netMaterialCost } = helpers.calculateBaseMaterialCostAndDiscount(productQuantities, allProducts, params.currency, params.materialDiscountPercentage);
    const serviceCosts = helpers.calculateAllServiceCosts(totalUnits, params.currency, params);

    // COGS for pricing is based on the pre-discount material cost.
    const pricingCogs = helpers.calculateDirectPurchaseCogs(baseMaterialCost, serviceCosts, params);
    // Actual COGS for profit calculation is based on the post-discount material cost.
    const actualCogs = helpers.calculateDirectPurchaseCogs(netMaterialCost, serviceCosts, params);
    
    // Selling price is now calculated from the pre-discount COGS and material cost.
    const { originalSellingPrice, finalSellingPrice, sellingPriceDiscountAmount } = helpers.calculateDirectPurchaseSellingPrice(pricingCogs, baseMaterialCost, params.targetGM, params.sellingPriceDiscountPercentage);

    const finalPrice = finalSellingPrice;
    const referralFeeAmount = finalSellingPrice * (params.referralFeePercentage / 100);

    // Gross Profit is calculated against the actual (post-discount) COGS.
    const grossProfit = finalSellingPrice - actualCogs;
    const grossProfitAmount = grossProfit - referralFeeAmount; // This is the net profit

    // The gross margin is now calculated based on net profit (after referral fee) as per user request.
    const grossMarginPercentage = finalSellingPrice > 0 ? (grossProfitAmount / finalSellingPrice) * 100 : 0;

    return {
        totalMaterialCost: baseMaterialCost,
        costOfGoodsSold: actualCogs,
        discountAmount: materialDiscountAmount,
        originalSellingPrice,
        sellingPriceDiscountAmount,
        finalSellingPrice,
        referralFeeAmount,
        finalPrice,
        grossProfitAmount,
        grossMarginPercentage,
        priceAfterDiscount: netMaterialCost,
        calculatedInstallationCost: serviceCosts.installation,
        installationCostOptedOut: params.optOutInstallationCost,
        installationCostIncludedInCOGS: params.includeInstallationInCOGS,
        firstYearAirGuardCostForDP: serviceCosts.airguardAnnual,
        airGuardCostIncludedInCOGS_DP: params.includeFirstYearAirGuardInCOGS,
        calculatedAirGuardCostAnnual: serviceCosts.airguardAnnual,
        airGuardCostOptedOut: params.optOutAirGuardCost,
        calculatedUninstallationCost: serviceCosts.uninstallation,
        uninstallationCostOptedOut: params.optOutUninstallationCost,
        uninstallationCostIncludedInCOGS: params.includeUninstallationInCOGS,
        totalUpfrontShippingCost: params.shippingCost,
        shippingCostIncludedInCOGS: params.includeShippingInCOGS,
        shippingBreakdown,
        breakdown: {
            material: netMaterialCost,
            shipping: params.shippingCost,
            installation: serviceCosts.installation,
            firstYearAirGuard: serviceCosts.airguardAnnual,
            uninstallation: serviceCosts.uninstallation,
            referralFee: referralFeeAmount,
            discount: materialDiscountAmount,
        },
    };
};

export const calculateSubscriptionCosts = (
    productQuantities: ProductQuantity[],
    params: SubscriptionPricingParams,
    allProducts: Product[],
    shippingBreakdown?: ShippingCostBreakdown
): CalculatedCosts | null => {
    const totalUnits = productQuantities.reduce((sum, pq) => sum + pq.quantity, 0);
    if (totalUnits === 0) return null;

    const { baseMaterialCost, materialDiscountAmount, netMaterialCost } = helpers.calculateBaseMaterialCostAndDiscount(productQuantities, allProducts, params.currency, params.materialDiscountPercentage);
    const serviceCosts = helpers.calculateAllServiceCosts(totalUnits, params.currency, params);

    // Pricing is based on pre-discount cost.
    const pricingUpfrontCogs = helpers.calculateSubscriptionUpfrontCogs(baseMaterialCost, serviceCosts, params);
    // Actual cost is based on post-discount cost.
    const actualUpfrontCogs = helpers.calculateSubscriptionUpfrontCogs(netMaterialCost, serviceCosts, params);
    
    const { monthlyPrice, originalMonthlyPrice, paybackPeriodMonths, calculatedSubscriptionGM } = helpers.calculateSubscriptionMonthlyPrice(pricingUpfrontCogs, params);

    const sellingPriceDiscountAmount = originalMonthlyPrice - monthlyPrice;
    const periodInYears = params.subscriptionPeriodMonths / 12;

    const totalSubscriptionRevenue = monthlyPrice * params.subscriptionPeriodMonths;
    const totalAirGuardCost = serviceCosts.airguardAnnual * periodInYears;
    const totalReferralFee = totalSubscriptionRevenue * (params.referralFeePercentage / 100);
    const totalUninstallationCost = serviceCosts.uninstallation;
    
    // Calculate Cost of Funds (Capital Carry Cost)
    const costOfFundsAnnualRate = params.costOfFundsAnnualRate || 0;
    const subscriptionCostOfFundsAmount = actualUpfrontCogs * (costOfFundsAnnualRate / 100 / 12) * params.subscriptionPeriodMonths;

    // Total cost for profit calculation uses the actual (post-discount) COGS.
    const totalSubscriptionCost = actualUpfrontCogs + totalAirGuardCost + totalUninstallationCost + totalReferralFee + subscriptionCostOfFundsAmount;
    
    const subscriptionProfit = totalSubscriptionRevenue - totalSubscriptionCost;
    const monthlySubscriptionPrice = monthlyPrice;

    // The breakdown should reflect the actual (post-discount) upfront COGS.
    const yearlyBreakdown = helpers.generateYearlySubscriptionBreakdown(
        params.subscriptionPeriodMonths,
        actualUpfrontCogs,
        monthlyPrice * 12,
        serviceCosts.airguardAnnual,
        (monthlyPrice * 12) * (params.referralFeePercentage / 100),
        serviceCosts.uninstallation
    );
    
    return {
        totalMaterialCost: baseMaterialCost,
        costOfGoodsSold: actualUpfrontCogs,
        discountAmount: materialDiscountAmount,
        originalSellingPrice: originalMonthlyPrice,
        sellingPriceDiscountAmount,
        finalSellingPrice: monthlyPrice,
        referralFeeAmount: totalReferralFee,
        finalPrice: monthlySubscriptionPrice * params.subscriptionPeriodMonths,
        priceAfterDiscount: netMaterialCost,
        monthlySubscriptionPrice,
        annualRecurringRevenue: monthlyPrice * 12,
        totalSubscriptionRevenue,
        totalSubscriptionCost,
        subscriptionProfit,
        subscriptionCostOfFundsAmount,
        paybackPeriodMonths,
        calculatedSubscriptionGM,
        calculatedInstallationCost: serviceCosts.installation,
        installationCostOptedOut: params.optOutInstallationCost,
        calculatedAirGuardCostAnnual: serviceCosts.airguardAnnual,
        airGuardCostOptedOut: params.optOutAirGuardCost,
        calculatedUninstallationCost: serviceCosts.uninstallation,
        uninstallationCostOptedOut: params.optOutUninstallationCost,
        totalUpfrontShippingCost: params.shippingCost,
        shippingBreakdown,
        yearlySubscriptionBreakdown: yearlyBreakdown,
        breakdown: {
            material: netMaterialCost,
            shipping: params.shippingCost,
            installation: serviceCosts.installation,
            referralFee: totalReferralFee / params.subscriptionPeriodMonths,
            discount: materialDiscountAmount,
        },
    };
};

export const calculateLeasingCosts = (
    productQuantities: ProductQuantity[],
    params: LeasingPricingParams,
    allProducts: Product[],
    directPurchaseCosts: CalculatedCosts | null,
    shippingBreakdown?: ShippingCostBreakdown
): CalculatedCosts | null => {
    const totalUnits = productQuantities.reduce((sum, pq) => sum + pq.quantity, 0);
    if (totalUnits === 0 || !directPurchaseCosts) return null;
    
    const leasingCosts = helpers.calculateFullLeasingCosts(params, directPurchaseCosts, productQuantities);
    if (leasingCosts) {
        leasingCosts.shippingBreakdown = shippingBreakdown;
    }
    return leasingCosts;
};

export const calculateAirGuardOnlyCosts = (
    productQuantities: ProductQuantity[],
    params: AirGuardOnlyPricingParams,
    allProducts: Product[]
): CalculatedCosts | null => {
    const totalUnits = productQuantities.reduce((sum, pq) => sum + pq.quantity, 0);
    if (totalUnits === 0) return null;

    const serviceCosts = helpers.calculateAllServiceCosts(totalUnits, params.currency, params);
    const baseAnnualServiceCost = serviceCosts.airguardAnnual;
    const discountAmount = baseAnnualServiceCost * (params.sellingPriceDiscountPercentage / 100);
    const finalAnnualServiceCost = baseAnnualServiceCost - discountAmount;
    const annualClientCost = finalAnnualServiceCost;
    const annualReferralFee = finalAnnualServiceCost * (params.referralFeePercentage / 100);

    const totalTermPrice = annualClientCost * params.periodYears;
    const totalProfit = (finalAnnualServiceCost - annualReferralFee) * params.periodYears;

    return {
        totalMaterialCost: 0,
        costOfGoodsSold: 0,
        discountAmount: discountAmount * params.periodYears,
        originalSellingPrice: baseAnnualServiceCost,
        sellingPriceDiscountAmount: discountAmount,
        finalSellingPrice: finalAnnualServiceCost,
        referralFeeAmount: annualReferralFee * params.periodYears,
        finalPrice: totalTermPrice,
        priceAfterDiscount: 0,
        grossProfitAmount: totalProfit,
        annualServicePrice: annualClientCost,
        totalTermPrice: totalTermPrice,
        monthlyServicePrice: annualClientCost / 12,
        breakdown: { material: 0, shipping: 0, installation: 0, referralFee: annualReferralFee, discount: discountAmount },
    };
};