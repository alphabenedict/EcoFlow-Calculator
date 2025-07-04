

import {
    Product,
    ProductQuantity,
    PricingTier,
    DirectPurchasePricingParams,
    SubscriptionPricingParams,
    LeasingPricingParams,
    CalculatedCosts,
    Currency,
    ShipToDestination,
    Incoterm,
    YearlySubscriptionBreakdownItem,
    YearlyLeasingClientPaymentItem,
    SubscriptionPricePoint,
    CommonPricingParamsBase,
    NafasBankLoanAmortizationItem,
} from '../types';
import {
    EXCHANGE_RATES_FROM_USD,
    DIRECT_PURCHASE_SELLING_PRICE_MARKUP_PERCENTAGE,
    SHIPPING_RATES,
    PER_UNIT_INSTALLATION_COST_USD,
    PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD,
    PER_UNIT_UNINSTALLATION_COST_USD,
    SUBSCRIPTION_PAYBACK_TARGETS,
    DEFAULT_SUBSCRIPTION_PARAMS,
    DEFAULT_DIRECT_PURCHASE_PARAMS,
    DEFAULT_LEASING_PARAMS,
} from '../constants';

const convertPrice = (amount: number, sourceCurrency: Currency, targetCurrency: Currency): number => {
  if (sourceCurrency === targetCurrency) {
    return amount;
  }
  const amountInUSD = sourceCurrency === Currency.USD ? amount : amount / (EXCHANGE_RATES_FROM_USD[sourceCurrency] || 1);
  if (targetCurrency === Currency.USD) {
    return amountInUSD;
  }
  return amountInUSD * (EXCHANGE_RATES_FROM_USD[targetCurrency] || 1);
};


export const getPriceForQuantity = (product: Product, quantity: number, targetCurrency: Currency): number => {
  if (quantity <= 0 && product.tiers.length > 0) {
    const usdPrice = product.tiers[0].price;
    return convertPrice(usdPrice, Currency.USD, targetCurrency);
  }

  let applicableTier: PricingTier | undefined = undefined;
  for (const tier of product.tiers) {
    if (quantity >= tier.minQty && quantity <= tier.maxQty) {
      applicableTier = tier;
      break;
    }
  }

  if (!applicableTier && product.tiers.length > 0) {
     applicableTier = product.tiers.sort((a,b) => a.minQty - b.minQty)[0];
     for (const tier of product.tiers.sort((a,b) => b.maxQty - a.maxQty)) {
        if (quantity >= tier.minQty) {
            applicableTier = tier;
            break;
        }
     }
  }

  const usdPrice = applicableTier ? applicableTier.price : (product.tiers[0]?.price || 0);
  return convertPrice(usdPrice, Currency.USD, targetCurrency);
};

export const calculateTotalCBM = (productQuantities: ProductQuantity[], allProducts: Product[]): number => {
  let totalCBM = 0;
  productQuantities.forEach(pq => {
    const product = allProducts.find(p => p.id === pq.productId);
    if (product && pq.quantity > 0) {
      totalCBM += (product.packingCBM || 0) * pq.quantity;
    }
  });
  return totalCBM;
};

const calculateTotalUnits = (productQuantities: ProductQuantity[]): number => {
  return productQuantities.reduce((sum, pq) => sum + pq.quantity, 0);
};

export const calculateDynamicShippingCost = (
  totalCBM: number,
  destination: ShipToDestination,
  incoterm: Incoterm,
  targetCurrency: Currency
): { cost: number; rateUSD: number } => {
  const rateInfo = SHIPPING_RATES.find(r => r.destination === destination && r.incoterm === incoterm);
  if (!rateInfo) {
    console.warn(`Shipping rate for ${destination} ${incoterm} not found. Defaulting shipping cost to 0.`);
    return { cost: 0, rateUSD: 0 };
  }
  const shippingCostUSD = totalCBM * rateInfo.ratePerCBM_USD;
  return { cost: convertPrice(shippingCostUSD, Currency.USD, targetCurrency), rateUSD: rateInfo.ratePerCBM_USD };
};

const calculateBaseMaterialAndDiscount = (
  productQuantities: ProductQuantity[],
  currency: Currency,
  materialDiscountPercentage: number,
  allProducts: Product[]
): { totalMaterialCostInSelectedCurrency: number, discountAmount: number, netMaterialCostAfterDiscount: number } => {

  let totalMaterialCostInSelectedCurrency = 0;
  productQuantities.forEach(pq => {
    const product = allProducts.find(p => p.id === pq.productId);
    if (product && pq.quantity > 0) {
      totalMaterialCostInSelectedCurrency += getPriceForQuantity(product, pq.quantity, currency) * pq.quantity;
    }
  });

  const discountAmount = totalMaterialCostInSelectedCurrency * (materialDiscountPercentage / 100);
  const netMaterialCostAfterDiscount = totalMaterialCostInSelectedCurrency - discountAmount;

  return {
    totalMaterialCostInSelectedCurrency,
    discountAmount,
    netMaterialCostAfterDiscount,
  };
};

const getInstallationCost = (
    params: CommonPricingParamsBase,
    productQuantities: ProductQuantity[]
): number => {
    if (params.optOutInstallationCost) return 0;
    if (params.useCustomInstallationCost && params.customInstallationCost !== undefined) return params.customInstallationCost;
    const totalUnits = calculateTotalUnits(productQuantities);
    return convertPrice(totalUnits * PER_UNIT_INSTALLATION_COST_USD, Currency.USD, params.currency);
};

const getAirGuardCostAnnual = ( 
    params: CommonPricingParamsBase,
    productQuantities: ProductQuantity[]
): number => {
    if (params.optOutAirGuardCost) return 0;
    if (params.useCustomAirGuardCost && params.customAirGuardCostAnnual !== undefined) return params.customAirGuardCostAnnual;
    const totalUnits = calculateTotalUnits(productQuantities);
    return convertPrice(totalUnits * PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD, Currency.USD, params.currency);
};

const getUninstallationCost = (
    params: CommonPricingParamsBase,
    productQuantities: ProductQuantity[]
): number => {
    if (params.optOutUninstallationCost) return 0;
    if (params.useCustomUninstallationCost && params.customUninstallationCost !== undefined) return params.customUninstallationCost;
    const totalUnits = calculateTotalUnits(productQuantities);
    return convertPrice(totalUnits * PER_UNIT_UNINSTALLATION_COST_USD, Currency.USD, params.currency);
};


const calculateDirectPurchaseEquivalentValues = (
    productQuantities: ProductQuantity[],
    params: CommonPricingParamsBase,
    allProducts: Product[]
) => {
    const { netMaterialCostAfterDiscount: materialCOGS_DP_Basis } =
        calculateBaseMaterialAndDiscount(productQuantities, params.currency, 0, allProducts);

    const dynamicInstallationCost = getInstallationCost(params, productQuantities);
    const firstYearAirGuardCost = getAirGuardCostAnnual(params, productQuantities); 
    const totalCOGS_DP_Basis = materialCOGS_DP_Basis + params.shippingCost + dynamicInstallationCost + firstYearAirGuardCost;
    const directPurchaseEquivalentSellingPrice = totalCOGS_DP_Basis * (1 + DIRECT_PURCHASE_SELLING_PRICE_MARKUP_PERCENTAGE / 100);

    return {
        materialCOGS_DP_Basis,
        totalCOGS_DP_Basis,
        directPurchaseEquivalentSellingPrice
    };
};


export const calculateDirectPurchaseCosts = (
  productQuantities: ProductQuantity[],
  params: DirectPurchasePricingParams,
  allProducts: Product[]
): CalculatedCosts => {

  const actualShippingCost = params.shippingCost;
  const actualInstallationCost = getInstallationCost(params, productQuantities);
  const actualFirstYearAirGuardCost = getAirGuardCostAnnual(params, productQuantities);
  const actualUninstallationCost = getUninstallationCost(params, productQuantities);

  const {
    totalMaterialCostInSelectedCurrency: grossMaterialCost,
    discountAmount: supplierMaterialDiscountAmount,
    netMaterialCostAfterDiscount
  } = calculateBaseMaterialAndDiscount(productQuantities, params.currency, params.materialDiscountPercentage || 0, allProducts);

  let cogsForPricing = netMaterialCostAfterDiscount;
  if (params.includeShippingInCOGS) cogsForPricing += actualShippingCost;
  if (params.includeInstallationInCOGS) cogsForPricing += actualInstallationCost;
  if (params.includeFirstYearAirGuardInCOGS) cogsForPricing += actualFirstYearAirGuardCost;
  if (params.includeUninstallationInCOGS) cogsForPricing += actualUninstallationCost;

  let originalSellingPriceValue = 0;
  if (params.targetGM !== undefined && params.targetGM > 0 && params.targetGM < 100) {
    const denominator = 1 - (params.targetGM / 100);
    if (denominator > 0) {
      originalSellingPriceValue = cogsForPricing / denominator;
    } else {
      originalSellingPriceValue = cogsForPricing * (1 + DIRECT_PURCHASE_SELLING_PRICE_MARKUP_PERCENTAGE / 100);
      console.warn("Direct Purchase: Target GM is too high. Defaulting to standard markup on configured COGS.");
    }
  } else {
    let allMarketSpecific = productQuantities.length > 0 && productQuantities.filter(pq => pq.quantity > 0).every(pq => {
        const p = allProducts.find(prod => prod.id === pq.productId);
        return p && p.marketSpecificDirectPurchasePrice;
    });
    if (allMarketSpecific && productQuantities.filter(pq => pq.quantity > 0).length > 0) {
        productQuantities.forEach(pq => {
            const product = allProducts.find(p => p.id === pq.productId);
            if (product && product.marketSpecificDirectPurchasePrice && pq.quantity > 0) {
                originalSellingPriceValue += convertPrice(product.marketSpecificDirectPurchasePrice.amount * pq.quantity, product.marketSpecificDirectPurchasePrice.currency, params.currency);
            }
        });
    } else {
        originalSellingPriceValue = cogsForPricing * (1 + DIRECT_PURCHASE_SELLING_PRICE_MARKUP_PERCENTAGE / 100);
    }
  }

  const sellingPriceDiscountAmountValue = originalSellingPriceValue * (params.sellingPriceDiscountPercentage / 100);
  const finalSellingPriceAfterDiscount = originalSellingPriceValue - sellingPriceDiscountAmountValue;
  const taxAmountOnFinalSellingPrice = finalSellingPriceAfterDiscount * (params.taxPercentage / 100);
  const customerInvoiceTotal = finalSellingPriceAfterDiscount + taxAmountOnFinalSellingPrice;
  const referralFeeAmountPaid = finalSellingPriceAfterDiscount * (params.referralFeePercentage / 100);

  const grossProfitForGMCalc = finalSellingPriceAfterDiscount - cogsForPricing;
  let finalNetProfit = grossProfitForGMCalc - referralFeeAmountPaid;

  if (!params.includeShippingInCOGS) finalNetProfit -= actualShippingCost;
  if (!params.includeInstallationInCOGS) finalNetProfit -= actualInstallationCost;
  if (!params.includeFirstYearAirGuardInCOGS) finalNetProfit -= actualFirstYearAirGuardCost;
  if (!params.includeUninstallationInCOGS) finalNetProfit -= actualUninstallationCost;

  const grossMarginPercentageValue = finalSellingPriceAfterDiscount > 0 ? (grossProfitForGMCalc / finalSellingPriceAfterDiscount) * 100 : 0;
  
  const totalMESPDirectOutlay = netMaterialCostAfterDiscount + actualShippingCost + actualInstallationCost + actualFirstYearAirGuardCost + actualUninstallationCost;

  return {
    totalMaterialCost: grossMaterialCost,
    costOfGoodsSold: cogsForPricing,
    discountAmount: supplierMaterialDiscountAmount,

    originalSellingPrice: originalSellingPriceValue,
    sellingPriceDiscountAmount: sellingPriceDiscountAmountValue,
    finalSellingPrice: finalSellingPriceAfterDiscount,

    taxAmount: taxAmountOnFinalSellingPrice,
    referralFeeAmount: referralFeeAmountPaid,
    finalPrice: customerInvoiceTotal,

    grossProfitAmount: finalNetProfit,
    grossMarginPercentage: grossMarginPercentageValue,

    priceAfterDiscount: totalMESPDirectOutlay,

    calculatedInstallationCost: actualInstallationCost,
    installationCostOptedOut: params.optOutInstallationCost,
    installationCostIncludedInCOGS: params.includeInstallationInCOGS,

    firstYearAirGuardCostForDP: actualFirstYearAirGuardCost,
    airGuardCostOptedOut: params.optOutAirGuardCost,
    airGuardCostIncludedInCOGS_DP: params.includeFirstYearAirGuardInCOGS,

    calculatedUninstallationCost: actualUninstallationCost,
    uninstallationCostOptedOut: params.optOutUninstallationCost,
    uninstallationCostIncludedInCOGS: params.includeUninstallationInCOGS,

    totalUpfrontShippingCost: actualShippingCost,
    shippingCostIncludedInCOGS: params.includeShippingInCOGS,
    
    calculatedAirGuardCostAnnual: actualFirstYearAirGuardCost,

    breakdown: {
      material: netMaterialCostAfterDiscount,
      shipping: actualShippingCost,
      installation: actualInstallationCost,
      firstYearAirGuard: actualFirstYearAirGuardCost,
      uninstallation: actualUninstallationCost,
      tax: taxAmountOnFinalSellingPrice,
      referralFee: referralFeeAmountPaid,
      discount: sellingPriceDiscountAmountValue,
      cogsForChart: cogsForPricing,
      gmForChart: grossProfitForGMCalc,
      airGuard: 0,
    }
  };
};

export const calculateSubscriptionCosts = (
  productQuantities: ProductQuantity[],
  params: SubscriptionPricingParams,
  allProducts: Product[]
): CalculatedCosts => {
  const dynamicInstallationCost = getInstallationCost(params, productQuantities);
  const dynamicShippingCost = params.shippingCost;
  const dynamicAirGuardCostAnnual = getAirGuardCostAnnual(params, productQuantities); 
  const dynamicUninstallationCost = getUninstallationCost(params, productQuantities);

  const {
    totalMaterialCostInSelectedCurrency: grossMaterialCost,
    discountAmount: supplierMaterialDiscountAmount,
    netMaterialCostAfterDiscount
  } = calculateBaseMaterialAndDiscount(productQuantities, params.currency, params.discountPercentage, allProducts);

  const totalUpfrontCOGS = netMaterialCostAfterDiscount + dynamicShippingCost + dynamicInstallationCost;
  const monthlyAirGuardCost = dynamicAirGuardCostAnnual / 12;

  let originalMonthlyServicePrice = 0;
  let calculatedSubscriptionGMValue = 0;
  let actualPaybackPeriodMonths = params.targetPaybackPeriodMonths || SUBSCRIPTION_PAYBACK_TARGETS[params.subscriptionPeriodMonths] || params.subscriptionPeriodMonths;

  if (params.pricingDriver === 'gm' && params.targetGM !== undefined && params.targetGM > 0 && params.targetGM < 100) {
    const totalRecurringCostsOverTerm = dynamicAirGuardCostAnnual * (params.subscriptionPeriodMonths / 12);
    const totalCostsOverTermExcludingReferral = totalUpfrontCOGS + totalRecurringCostsOverTerm + dynamicUninstallationCost;
    const totalCostsPerMonthExcludingReferral = totalCostsOverTermExcludingReferral / params.subscriptionPeriodMonths;
    
    const denominator = 1 - (params.targetGM / 100) - (params.referralFeePercentage / 100);
    if (denominator > 0) {
        originalMonthlyServicePrice = totalCostsPerMonthExcludingReferral / denominator;
    } else {
        originalMonthlyServicePrice = totalCostsPerMonthExcludingReferral / (1 - (params.referralFeePercentage / 100));
        console.warn("Subscription Target GM and Referral Fee combination is too high, price calculated to cover costs & referral only.");
    }
    const netMonthlyCashInflow = originalMonthlyServicePrice * (1 - (params.referralFeePercentage/100)) - monthlyAirGuardCost;
    actualPaybackPeriodMonths = netMonthlyCashInflow > 0 ? totalUpfrontCOGS / netMonthlyCashInflow : params.subscriptionPeriodMonths * 2;
    calculatedSubscriptionGMValue = params.targetGM;

  } else { 
    const targetPayback = params.targetPaybackPeriodMonths || SUBSCRIPTION_PAYBACK_TARGETS[params.subscriptionPeriodMonths] || params.subscriptionPeriodMonths;
    actualPaybackPeriodMonths = targetPayback;

    const primaryProduct = productQuantities.length > 0 ? allProducts.find(p => p.id === productQuantities[0].productId) : undefined;
    let productSpecificSubOption: SubscriptionPricePoint | undefined = undefined;

    if (primaryProduct && primaryProduct.subscriptionOptions && calculateTotalUnits(productQuantities) === productQuantities.find(pq => pq.productId === primaryProduct.id)?.quantity) {
      const targetYears = params.subscriptionPeriodMonths / 12;
      productSpecificSubOption = primaryProduct.subscriptionOptions.find(opt => opt.contractLengthYears === targetYears);
      if (productSpecificSubOption && productSpecificSubOption.paybackPeriodMonths === targetPayback) {
          let baseMonthlyPrice = productSpecificSubOption.monthlyPriceUSD;
          if (params.currency === Currency.IDR && productSpecificSubOption.monthlyPriceIDR) {
              baseMonthlyPrice = convertPrice(productSpecificSubOption.monthlyPriceIDR, Currency.IDR, Currency.USD);
          }
          originalMonthlyServicePrice = convertPrice(baseMonthlyPrice, Currency.USD, params.currency);
      }
    }
    
    if (originalMonthlyServicePrice === 0) { 
        if (targetPayback > 0) {
          const costToRecoupPerMonthDuringPayback = totalUpfrontCOGS / targetPayback;
          const monthlyOperatingCostDuringPayback = costToRecoupPerMonthDuringPayback + monthlyAirGuardCost;

          if (params.referralFeePercentage < 100 && params.referralFeePercentage >= 0) {
              originalMonthlyServicePrice = monthlyOperatingCostDuringPayback / (1 - params.referralFeePercentage / 100);
          } else {
              originalMonthlyServicePrice = monthlyOperatingCostDuringPayback;
          }
        } else { 
            const monthlyUpfrontHardwareAmortized = params.subscriptionPeriodMonths > 0 ? totalUpfrontCOGS / params.subscriptionPeriodMonths : totalUpfrontCOGS;
            const totalMonthlyOperationalBase = monthlyUpfrontHardwareAmortized + monthlyAirGuardCost;
            const effectiveReferralPercentage = params.referralFeePercentage || 0;
            originalMonthlyServicePrice = totalMonthlyOperationalBase / (1 - effectiveReferralPercentage / 100);
        }
    }
    const monthlySellingPriceDiscountAmountTemp = originalMonthlyServicePrice * (params.sellingPriceDiscountPercentage / 100);
    const finalMonthlyServicePriceAfterDiscountTemp = originalMonthlyServicePrice - monthlySellingPriceDiscountAmountTemp;
    const taxOnServiceTemp = finalMonthlyServicePriceAfterDiscountTemp * (params.taxPercentage / 100);
    const finalMonthlyPriceToCustomerTemp = finalMonthlyServicePriceAfterDiscountTemp + taxOnServiceTemp;
    const totalSubscriptionRevenueFromCustomerTemp = finalMonthlyPriceToCustomerTemp * params.subscriptionPeriodMonths;
    const referralFeeOnServiceTemp = originalMonthlyServicePrice * (params.referralFeePercentage / 100);
    const totalReferralFeePaidForPeriodTemp = referralFeeOnServiceTemp * params.subscriptionPeriodMonths;
    const totalAirGuardCostForPeriodTemp = dynamicAirGuardCostAnnual * (params.subscriptionPeriodMonths / 12);
    const totalSubscriptionPeriodCostsTemp = totalUpfrontCOGS + totalAirGuardCostForPeriodTemp + dynamicUninstallationCost + totalReferralFeePaidForPeriodTemp;
    const subscriptionProfitOverTermTemp = totalSubscriptionRevenueFromCustomerTemp - totalSubscriptionPeriodCostsTemp;
    if (totalSubscriptionRevenueFromCustomerTemp > 0) {
      calculatedSubscriptionGMValue = (subscriptionProfitOverTermTemp / totalSubscriptionRevenueFromCustomerTemp) * 100;
    } else if (subscriptionProfitOverTermTemp === 0) {
      calculatedSubscriptionGMValue = 0;
    } else {
      calculatedSubscriptionGMValue = -Infinity; 
    }
  }


  const monthlySellingPriceDiscountAmount = originalMonthlyServicePrice * (params.sellingPriceDiscountPercentage / 100);
  const finalMonthlyServicePriceAfterDiscount = originalMonthlyServicePrice - monthlySellingPriceDiscountAmount;

  const taxOnService = finalMonthlyServicePriceAfterDiscount * (params.taxPercentage / 100);
  const referralFeeOnService = originalMonthlyServicePrice * (params.referralFeePercentage / 100); 
  const finalMonthlyPriceToCustomer = finalMonthlyServicePriceAfterDiscount + taxOnService;

  const annualRecurringRevenue = finalMonthlyPriceToCustomer * 12;
  const totalSubscriptionRevenueFromCustomer = finalMonthlyPriceToCustomer * params.subscriptionPeriodMonths;

  const totalAirGuardCostForPeriod = dynamicAirGuardCostAnnual * (params.subscriptionPeriodMonths / 12);
  const totalReferralFeePaidForPeriod = referralFeeOnService * params.subscriptionPeriodMonths;
  const totalSubscriptionPeriodCosts = totalUpfrontCOGS + totalAirGuardCostForPeriod + dynamicUninstallationCost + totalReferralFeePaidForPeriod;
  const subscriptionProfitOverTerm = totalSubscriptionRevenueFromCustomer - totalSubscriptionPeriodCosts;

  const monthlyNetMaterialAmortized = params.subscriptionPeriodMonths > 0 ? netMaterialCostAfterDiscount / params.subscriptionPeriodMonths : netMaterialCostAfterDiscount;
  const monthlyShippingAmortized = params.subscriptionPeriodMonths > 0 ? dynamicShippingCost / params.subscriptionPeriodMonths : dynamicShippingCost;
  const monthlyInstallationAmortized = params.subscriptionPeriodMonths > 0 ? dynamicInstallationCost / params.subscriptionPeriodMonths : dynamicInstallationCost;
  const monthlyUninstallationAmortized = params.subscriptionPeriodMonths > 0 ? dynamicUninstallationCost / params.subscriptionPeriodMonths : dynamicUninstallationCost;
  const monthlyMaterialDiscountAmortized = params.subscriptionPeriodMonths > 0 ? supplierMaterialDiscountAmount / params.subscriptionPeriodMonths : supplierMaterialDiscountAmount;

  const yearlySubscriptionBreakdown: YearlySubscriptionBreakdownItem[] = [];
  if (params.subscriptionPeriodMonths >= 12) {
      let cumulativeProfitCalc = 0;
      let cumulativeCashFlowCalc = -totalUpfrontCOGS;
      let cumulativeRevenueCalc = 0;

      const actualSubscriptionYears = params.subscriptionPeriodMonths / 12;

      for (let year = 1; year <= actualSubscriptionYears; year++) {
          const isLastYearOfSubscription = (year >= actualSubscriptionYears);

          const yearlyRevenue = finalMonthlyPriceToCustomer * 12;
          cumulativeRevenueCalc += yearlyRevenue;
          const yearlyOperatingCosts = dynamicAirGuardCostAnnual;
          const yearlyHardwareAmortization = totalUpfrontCOGS / actualSubscriptionYears;
          const yearlyReferralFeeCost = referralFeeOnService * 12;

          let yearlyUninstallationCostImpact = 0;
          if (isLastYearOfSubscription) {
              yearlyUninstallationCostImpact = dynamicUninstallationCost;
          }

          const yearlyProfit = yearlyRevenue - yearlyHardwareAmortization - yearlyOperatingCosts - yearlyReferralFeeCost - yearlyUninstallationCostImpact;
          cumulativeProfitCalc += yearlyProfit;

          let cashFlowThisYear = yearlyRevenue - yearlyOperatingCosts - yearlyReferralFeeCost;
          if (isLastYearOfSubscription) {
              cashFlowThisYear -= dynamicUninstallationCost;
          }
          cumulativeCashFlowCalc += cashFlowThisYear;

          yearlySubscriptionBreakdown.push({
              year,
              annualRevenue: yearlyRevenue,
              cumulativeRevenue: cumulativeRevenueCalc,
              annualHardwareAmortization: yearlyHardwareAmortization,
              annualAirGuardCost: yearlyOperatingCosts,
              annualReferralFee: yearlyReferralFeeCost,
              annualUninstallationCostIncurred: yearlyUninstallationCostImpact,
              annualProfit: yearlyProfit,
              cumulativeProfit: cumulativeProfitCalc,
              cumulativeCashFlow: cumulativeCashFlowCalc,
          });
      }
  }

  return {
    totalMaterialCost: grossMaterialCost,
    costOfGoodsSold: totalUpfrontCOGS,
    discountAmount: supplierMaterialDiscountAmount,
    priceAfterDiscount: totalUpfrontCOGS,
    originalSellingPrice: originalMonthlyServicePrice,
    sellingPriceDiscountAmount: monthlySellingPriceDiscountAmount,
    finalSellingPrice: finalMonthlyServicePriceAfterDiscount,
    taxAmount: taxOnService * params.subscriptionPeriodMonths,
    referralFeeAmount: totalReferralFeePaidForPeriod,
    finalPrice: finalMonthlyPriceToCustomer,
    monthlyUpfrontCostAmortized: params.subscriptionPeriodMonths > 0 ? totalUpfrontCOGS / params.subscriptionPeriodMonths : totalUpfrontCOGS,
    monthlyAirGuardCost: monthlyAirGuardCost,
    totalMonthlyCostBase: (params.subscriptionPeriodMonths > 0 ? totalUpfrontCOGS / params.subscriptionPeriodMonths : totalUpfrontCOGS) + monthlyAirGuardCost,
    monthlySubscriptionPrice: finalMonthlyPriceToCustomer,
    annualRecurringRevenue,
    totalSubscriptionRevenue: totalSubscriptionRevenueFromCustomer,
    totalSubscriptionCost: totalSubscriptionPeriodCosts,
    subscriptionProfit: subscriptionProfitOverTerm,
    paybackPeriodMonths: actualPaybackPeriodMonths,
    calculatedInstallationCost: dynamicInstallationCost,
    installationCostOptedOut: params.optOutInstallationCost,
    calculatedAirGuardCostAnnual: dynamicAirGuardCostAnnual,
    airGuardCostOptedOut: params.optOutAirGuardCost,
    calculatedUninstallationCost: dynamicUninstallationCost,
    uninstallationCostOptedOut: params.optOutUninstallationCost,
    calculatedSubscriptionGM: calculatedSubscriptionGMValue,
    totalUpfrontShippingCost: dynamicShippingCost,
    yearlySubscriptionBreakdown: yearlySubscriptionBreakdown,
    breakdown: {
      material: monthlyNetMaterialAmortized,
      shipping: monthlyShippingAmortized,
      installation: monthlyInstallationAmortized,
      airGuard: monthlyAirGuardCost,
      uninstallation: monthlyUninstallationAmortized,
      tax: taxOnService,
      referralFee: referralFeeOnService,
      discount: monthlyMaterialDiscountAmortized + monthlySellingPriceDiscountAmount,
      cogsForChart: (params.subscriptionPeriodMonths > 0 ? totalUpfrontCOGS / params.subscriptionPeriodMonths : totalUpfrontCOGS) + monthlyAirGuardCost,
      gmForChart: (finalMonthlyServicePriceAfterDiscount) - ((params.subscriptionPeriodMonths > 0 ? totalUpfrontCOGS / params.subscriptionPeriodMonths : totalUpfrontCOGS) + monthlyAirGuardCost) - referralFeeOnService,
    }
  };
};

export const calculateLeasingCosts = (
  productQuantities: ProductQuantity[],
  params: LeasingPricingParams,
  allProducts: Product[],
  dpCosts: CalculatedCosts | null
): CalculatedCosts | null => {
  if (!dpCosts) {
    return null; 
  }

  // 1. Calculate Nafas's base costs
  const dynamicInstallationCost = getInstallationCost(params, productQuantities);
  const dynamicShippingCost = params.shippingCost;
  const dynamicAirGuardCostAnnual = getAirGuardCostAnnual(params, productQuantities);
  const dynamicUninstallationCost = getUninstallationCost(params, productQuantities);

  const {
    totalMaterialCostInSelectedCurrency: ecoflowActualGrossMaterialCost,
    discountAmount: supplierMaterialDiscountAmount,
    netMaterialCostAfterDiscount: ecoflowNetMaterialCostAfterDiscount
  } = calculateBaseMaterialAndDiscount(productQuantities, params.currency, params.discountPercentage, allProducts);

  const nafasActualHardwareCOGS = ecoflowNetMaterialCostAfterDiscount + dynamicShippingCost + dynamicInstallationCost;
  const leasingPeriodYears = params.leasingPeriodMonths / 12;
  const bundleAirGuard = params.bundleAirGuardInLease !== undefined ? params.bundleAirGuardInLease : DEFAULT_LEASING_PARAMS.bundleAirGuardInLease;
  const totalAirGuardCostForNafasOverTerm = dynamicAirGuardCostAnnual * leasingPeriodYears;

  // 2. Calculate Nafas's internal bank loan details if applicable
  let nafasBankLoanPrincipal = 0;
  let totalInterestPaidToBankByNafas = 0;
  const nafasBankLoanAmortizationSchedule: NafasBankLoanAmortizationItem[] = [];

  if (params.useNafasBankFinancing) {
      nafasBankLoanPrincipal = ecoflowNetMaterialCostAfterDiscount + dynamicInstallationCost;
      if (params.includeShippingInNafasBankLoan) {
          nafasBankLoanPrincipal += dynamicShippingCost;
      }
      if (bundleAirGuard) {
          nafasBankLoanPrincipal += totalAirGuardCostForNafasOverTerm;
      }
      
      const nafasBankInterestRateAnnual = params.nafasBankInterestRateAnnual || 0;
      if (nafasBankInterestRateAnnual > 0 && params.leasingPeriodMonths > 0) {
          const monthlyBankRate = nafasBankInterestRateAnnual / 100 / 12;
          const monthlyBankPayment = (nafasBankLoanPrincipal * monthlyBankRate) / (1 - Math.pow(1 + monthlyBankRate, -params.leasingPeriodMonths));
          totalInterestPaidToBankByNafas = (monthlyBankPayment * params.leasingPeriodMonths) - nafasBankLoanPrincipal;
          
          // Generate amortization schedule for Nafas bank loan
          let bankLoanRemainingBalance = nafasBankLoanPrincipal;
          for (let year = 1; year <= leasingPeriodYears; year++) {
              const startLoanPrincipal = bankLoanRemainingBalance;
              let interestPaidThisYear = 0;
              let principalPaidThisYear = 0;
              for (let month = 1; month <= 12; month++) {
                  const interestForMonth = bankLoanRemainingBalance * monthlyBankRate;
                  const principalForMonth = monthlyBankPayment - interestForMonth;
                  interestPaidThisYear += interestForMonth;
                  principalPaidThisYear += principalForMonth;
                  bankLoanRemainingBalance -= principalForMonth;
              }
              const endLoanPrincipal = bankLoanRemainingBalance;
              nafasBankLoanAmortizationSchedule.push({
                  year,
                  startLoanPrincipal,
                  interestPaidToBank: interestPaidThisYear,
                  loanPrincipalPaydownByNafas: principalPaidThisYear,
                  totalPaymentToBankByNafas: interestPaidThisYear + principalPaidThisYear,
                  endLoanPrincipal,
                  remainingLoanPrincipalPercentage: nafasBankLoanPrincipal > 0 ? (endLoanPrincipal / nafasBankLoanPrincipal) * 100 : 0
              });
          }
      }
  }

  // 3. Determine Client Asset Value (handle goal-seeking override)
  const costBaseForPricing = nafasActualHardwareCOGS + totalInterestPaidToBankByNafas + (bundleAirGuard ? totalAirGuardCostForNafasOverTerm : 0);
  let clientAssetValue = 0;
  let grossMarginForLeasePricing = dpCosts.grossMarginPercentage;

  if (params.overrideSellingPrice && params.overrideSellingPrice > 0) {
      clientAssetValue = params.overrideSellingPrice;
      if (clientAssetValue > 0) {
          grossMarginForLeasePricing = ((clientAssetValue - costBaseForPricing) / clientAssetValue) * 100;
      } else {
          grossMarginForLeasePricing = -Infinity;
      }
  } else {
      if (dpCosts.grossMarginPercentage !== undefined && dpCosts.grossMarginPercentage > 0 && dpCosts.grossMarginPercentage < 100) {
          const denominator = 1 - (dpCosts.grossMarginPercentage / 100);
          clientAssetValue = costBaseForPricing / denominator;
      } else {
        clientAssetValue = costBaseForPricing;
      }
  }
  
  // 4. Calculate client's lease payments using standard amortization
  const downPaymentAmount = clientAssetValue * ((params.downPaymentPercentage || 0) / 100);
  const realizedResidualValue = clientAssetValue * (params.residualValuePercentage / 100);
  const amountFinancedByClient = clientAssetValue - downPaymentAmount - realizedResidualValue;
  
  const clientMonthlyInterestRate = params.interestRateAnnual / 100 / 12;
  let clientMonthlyHardwarePayment = 0;
  if (params.leasingPeriodMonths > 0 && amountFinancedByClient > 0) {
      if (clientMonthlyInterestRate > 0) {
          clientMonthlyHardwarePayment = (amountFinancedByClient * clientMonthlyInterestRate) / (1 - Math.pow(1 + clientMonthlyInterestRate, -params.leasingPeriodMonths));
      } else {
          clientMonthlyHardwarePayment = amountFinancedByClient / params.leasingPeriodMonths;
      }
  }

  const totalClientPaymentsForFinancedPortion = clientMonthlyHardwarePayment * params.leasingPeriodMonths;
  const totalClientInterestPaid = Math.max(0, totalClientPaymentsForFinancedPortion - amountFinancedByClient);

  // 5. Calculate total revenue, costs, and profit for Nafas
  let totalLeaseRevenueForNafas = downPaymentAmount + totalClientPaymentsForFinancedPortion + realizedResidualValue;
  if (!bundleAirGuard) {
      // If AG is not bundled, it's a separate revenue stream for Nafas (assuming it's charged at cost)
      totalLeaseRevenueForNafas += totalAirGuardCostForNafasOverTerm;
  }
  
  const referralFeeAmountPaid = clientAssetValue * (params.referralFeePercentage / 100);
  const totalLeaseCostsForNafas = nafasActualHardwareCOGS + totalInterestPaidToBankByNafas + totalAirGuardCostForNafasOverTerm + dynamicUninstallationCost + referralFeeAmountPaid;
  const leaseProfitForNafas = totalLeaseRevenueForNafas - totalLeaseCostsForNafas;
  const calculatedLeaseGM = totalLeaseRevenueForNafas > 0 ? (leaseProfitForNafas / totalLeaseRevenueForNafas) * 100 : 0;
  const gmDifference = calculatedLeaseGM - (dpCosts.grossMarginPercentage || 0);

  // 6. Generate yearly breakdown for client perspective
  const yearlyLeasingClientBreakdown: YearlyLeasingClientPaymentItem[] = [];
  let clientRemainingBalance = amountFinancedByClient;
  let cumulativeClientPayments = downPaymentAmount;

  let nafasCumulativeHwCogsRecovery = -nafasActualHardwareCOGS;
  
  for (let year = 1; year <= leasingPeriodYears; year++) {
      let annualClientInterest = 0;
      let annualClientPrincipal = 0;
      for (let month = 1; month <= 12; month++) {
          const interestForMonth = clientRemainingBalance * clientMonthlyInterestRate;
          const principalForMonth = clientMonthlyHardwarePayment - interestForMonth;
          annualClientInterest += interestForMonth;
          annualClientPrincipal += principalForMonth;
          clientRemainingBalance -= principalForMonth;
      }
      
      const annualClientHwPaymentExTax = clientMonthlyHardwarePayment * 12;
      const annualClientHwPaymentInclTax = annualClientHwPaymentExTax * (1 + params.taxPercentage / 100);
      cumulativeClientPayments += annualClientHwPaymentInclTax;

      const annualReferralFeeComponent = referralFeeAmountPaid / leasingPeriodYears;
      const annualNafasBankInterestComponent = totalInterestPaidToBankByNafas / leasingPeriodYears;
      const annualUninstallationCostComponent = (year === leasingPeriodYears) ? dynamicUninstallationCost : 0;
      
      let nafasAnnualNetRevenue = annualClientHwPaymentExTax - annualClientInterest - annualReferralFeeComponent - dynamicAirGuardCostAnnual - annualUninstallationCostComponent - annualNafasBankInterestComponent;

      nafasCumulativeHwCogsRecovery += annualClientPrincipal;

      yearlyLeasingClientBreakdown.push({
          year,
          annualLeasePaymentByClient: annualClientHwPaymentInclTax,
          cumulativeLeasePaymentByClient: cumulativeClientPayments,
          annualInterestComponent: annualClientInterest,
          principalRepaymentComponent: annualClientPrincipal,
          annualReferralFeeComponent,
          nafasAnnualNetRevenue,
          isHwCogsRecovered: nafasCumulativeHwCogsRecovery >= 0
      });
  }

  const clientMonthlyTaxOnHW = clientMonthlyHardwarePayment * (params.taxPercentage / 100);
  let totalMonthlyClientOutlay = clientMonthlyHardwarePayment + clientMonthlyTaxOnHW;
  let separateMonthlyAirGuardFeeClientExTax = 0;
  if (!bundleAirGuard) {
      separateMonthlyAirGuardFeeClientExTax = dynamicAirGuardCostAnnual / 12;
      totalMonthlyClientOutlay += separateMonthlyAirGuardFeeClientExTax * (1 + params.taxPercentage / 100);
  }

  return {
    totalMaterialCost: ecoflowActualGrossMaterialCost,
    costOfGoodsSold: nafasActualHardwareCOGS,
    discountAmount: supplierMaterialDiscountAmount,
    priceAfterDiscount: nafasActualHardwareCOGS,
    originalSellingPrice: clientAssetValue, 
    sellingPriceDiscountAmount: 0,
    finalSellingPrice: clientAssetValue,
    taxAmount: (clientMonthlyTaxOnHW * params.leasingPeriodMonths),
    referralFeeAmount: referralFeeAmountPaid,
    finalPrice: totalMonthlyClientOutlay,
    totalLeasedValue: amountFinancedByClient,
    monthlyLeasePayment: clientMonthlyHardwarePayment + clientMonthlyTaxOnHW,
    totalLeaseRevenue: totalLeaseRevenueForNafas,
    totalLeaseCost: totalLeaseCostsForNafas,
    leaseProfit: leaseProfitForNafas,
    calculatedLeaseGM: calculatedLeaseGM,
    realizedResidualValue: realizedResidualValue,
    downPaymentAmount: downPaymentAmount,
    yearlyLeasingClientBreakdown,
    nafasBankLoanAmortizationSchedule,
    nafasBankLoanPrincipal,
    totalInterestPaidToBankByNafas,
    bundleAirGuardInLease: bundleAirGuard,
    separateMonthlyAirGuardFeeClientExTax,
    totalMonthlyClientOutlayForLease: totalMonthlyClientOutlay,
    totalClientPaymentInclTax: downPaymentAmount + (totalMonthlyClientOutlay * params.leasingPeriodMonths) + realizedResidualValue,
    calculatedInstallationCost: dynamicInstallationCost,
    installationCostOptedOut: params.optOutInstallationCost,
    calculatedAirGuardCostAnnual: dynamicAirGuardCostAnnual,
    airGuardCostOptedOut: params.optOutAirGuardCost,
    calculatedUninstallationCost: dynamicUninstallationCost,
    uninstallationCostOptedOut: params.optOutUninstallationCost,
    totalUpfrontShippingCost: dynamicShippingCost,
    directPurchaseSellingPriceForLease: dpCosts.finalSellingPrice,
    nafasBankInterestOnCost: totalInterestPaidToBankByNafas,
    nafasCostWithBankInterest: costBaseForPricing,
    grossMarginForLeasePricing: grossMarginForLeasePricing,
    totalAirGuardCostForLease: bundleAirGuard ? totalAirGuardCostForNafasOverTerm : 0,
    clientAmountToPayNoInterest: amountFinancedByClient,
    monthlyPaymentNoInterest: params.leasingPeriodMonths > 0 ? amountFinancedByClient / params.leasingPeriodMonths : 0,
    totalClientInterest: totalClientInterestPaid,
    amountFinancedWithInterest: totalClientPaymentsForFinancedPortion,
    monthlyPaymentWithInterest: clientMonthlyHardwarePayment,
    totalRevenueWithInterest: totalLeaseRevenueForNafas,
    gmDifference: gmDifference,
    breakdown: {
        material: ecoflowNetMaterialCostAfterDiscount,
        shipping: dynamicShippingCost,
        installation: dynamicInstallationCost,
        uninstallation: dynamicUninstallationCost,
        tax: clientMonthlyTaxOnHW,
        referralFee: referralFeeAmountPaid / params.leasingPeriodMonths,
        discount: 0,
        airGuard: dynamicAirGuardCostAnnual / 12
    }
  };
};