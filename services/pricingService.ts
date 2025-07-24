

import {
    Product,
    ProductQuantity,
    DirectPurchasePricingParams,
    SubscriptionPricingParams,
    LeasingPricingParams,
    AirGuardOnlyPricingParams,
    CalculatedCosts,
} from '../types';
import * as helpers from './pricingHelpers';

export const getPriceForQuantity = helpers.getPriceForQuantity;
export const calculateTotalCBM = helpers.calculateTotalCBM;
export const calculateDynamicShippingCost = helpers.calculateDynamicShippingCost;

export const calculateDirectPurchaseCosts = (
    productQuantities: ProductQuantity[],
    params: DirectPurchasePricingParams,
    allProducts: Product[]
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
    allProducts: Product[]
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
    // Total cost for profit calculation uses the actual (post-discount) COGS.
    const totalSubscriptionCost = actualUpfrontCogs + totalAirGuardCost + totalUninstallationCost + totalReferralFee;
    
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
        paybackPeriodMonths,
        calculatedSubscriptionGM,
        calculatedInstallationCost: serviceCosts.installation,
        installationCostOptedOut: params.optOutInstallationCost,
        calculatedAirGuardCostAnnual: serviceCosts.airguardAnnual,
        airGuardCostOptedOut: params.optOutAirGuardCost,
        calculatedUninstallationCost: serviceCosts.uninstallation,
        uninstallationCostOptedOut: params.optOutUninstallationCost,
        totalUpfrontShippingCost: params.shippingCost,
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
    directPurchaseCosts: CalculatedCosts | null
): CalculatedCosts | null => {
    const totalUnits = productQuantities.reduce((sum, pq) => sum + pq.quantity, 0);
    if (totalUnits === 0 || !directPurchaseCosts) return null;
    
    return helpers.calculateFullLeasingCosts(params, directPurchaseCosts, productQuantities);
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