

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

export const convertPrice = (amount: number, sourceCurrency: Currency, targetCurrency: Currency): number => {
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
  allProducts: Product[]
): CalculatedCosts => {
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
  const totalAirGuardCostForNafasOverTerm = dynamicAirGuardCostAnnual * (params.leasingPeriodMonths / 12);
  
  const bundleAirGuard = params.bundleAirGuardInLease !== undefined ? params.bundleAirGuardInLease : DEFAULT_LEASING_PARAMS.bundleAirGuardInLease;

  let nafasBankLoanPrincipalAmount = 0;
  let totalInterestPaidToBankByNafasAccumulated = 0; // Used for GM calculation
  const nafasBankLoanAmortizationSchedule: NafasBankLoanAmortizationItem[] = [];

  if (params.useNafasBankFinancing) {
    nafasBankLoanPrincipalAmount = ecoflowNetMaterialCostAfterDiscount;
    if (params.includeShippingInNafasBankLoan) {
      nafasBankLoanPrincipalAmount += dynamicShippingCost;
    }
  }
  
  let costsToCoverByLeaseForNafasGM = nafasActualHardwareCOGS + dynamicUninstallationCost;
  if (bundleAirGuard) {
    costsToCoverByLeaseForNafasGM += totalAirGuardCostForNafasOverTerm;
  }

  // Simulate bank loan interest for GM calculation
  if (params.useNafasBankFinancing && nafasBankLoanPrincipalAmount > 0 && params.nafasBankInterestRateAnnual !== undefined) {
    const monthlyBankInterestRate = params.nafasBankInterestRateAnnual / 100 / 12;
    let tempLoanPrincipalForGMSim = nafasBankLoanPrincipalAmount;
    // Rough estimation for total interest, not full amortization for GM planning
    for (let m = 0; m < params.leasingPeriodMonths; m++) {
        const interestForMonthToBank = tempLoanPrincipalForGMSim * monthlyBankInterestRate;
        totalInterestPaidToBankByNafasAccumulated += interestForMonthToBank;
        // This is a simplification. For a more accurate GM, a full loan amortization to find total interest paid would be better.
        // For now, we add this estimated total interest to the cost base.
    }
     costsToCoverByLeaseForNafasGM += totalInterestPaidToBankByNafasAccumulated;
  }

  let initialAssetValueForClientLeaseTerms = 0;
  if (params.targetGM !== undefined && params.targetGM > 0 && params.targetGM < 100) {
    const denominator = 1 - (params.targetGM / 100) - (params.referralFeePercentage / 100);
    if (denominator > 0) {
      initialAssetValueForClientLeaseTerms = costsToCoverByLeaseForNafasGM / denominator;
    } else {
      initialAssetValueForClientLeaseTerms = calculateDirectPurchaseEquivalentValues(productQuantities, {...params, optOutAirGuardCost: !bundleAirGuard }, allProducts).directPurchaseEquivalentSellingPrice;
      const referralDenominator = 1 - ((params.referralFeePercentage || 0) / 100);
      if (referralDenominator > 0) {
          initialAssetValueForClientLeaseTerms /= referralDenominator;
      }
      console.warn("Leasing Target GM and Referral Fee combination is too high, defaulting asset value derivation.");
    }
  } else {
     initialAssetValueForClientLeaseTerms = calculateDirectPurchaseEquivalentValues(productQuantities, {...params, optOutAirGuardCost: !bundleAirGuard }, allProducts).directPurchaseEquivalentSellingPrice;
     const referralDenominator = 1 - ((params.referralFeePercentage || 0) / 100);
     if (referralDenominator > 0) {
        initialAssetValueForClientLeaseTerms /= referralDenominator;
     } else {
        console.warn("Leasing referral fee is 100% or more, cannot adjust asset value for it.");
     }
  }

  const downPaymentPercentage = params.downPaymentPercentage || 0;
  const clientDownPaymentAmountValue = initialAssetValueForClientLeaseTerms * (downPaymentPercentage / 100);

  const clientResidualValue = initialAssetValueForClientLeaseTerms * (params.residualValuePercentage / 100);
  const amountClientFinances = Math.max(0, initialAssetValueForClientLeaseTerms - clientDownPaymentAmountValue - clientResidualValue);

  const monthlyInterestRateClient = params.interestRateAnnual / 100 / 12;
  const N_client = params.leasingPeriodMonths;
  let originalMonthlyLeasePayment_HardwareComponent_ExTax = 0; 

  if (N_client > 0) {
    if (monthlyInterestRateClient > 0 && amountClientFinances > 0) {
      originalMonthlyLeasePayment_HardwareComponent_ExTax = (amountClientFinances * monthlyInterestRateClient * Math.pow(1 + monthlyInterestRateClient, N_client)) / (Math.pow(1 + monthlyInterestRateClient, N_client) - 1);
    } else if (amountClientFinances >= 0) {
      originalMonthlyLeasePayment_HardwareComponent_ExTax = amountClientFinances / N_client;
    }
  } else {
    originalMonthlyLeasePayment_HardwareComponent_ExTax = amountClientFinances;
  }
  
  let separateMonthlyAirGuardFeeClientExTaxValue: number | undefined = undefined;
  if (!bundleAirGuard && !params.optOutAirGuardCost) {
    separateMonthlyAirGuardFeeClientExTaxValue = dynamicAirGuardCostAnnual / 12;
  }

  const monthlySellingPriceDiscountAmount = originalMonthlyLeasePayment_HardwareComponent_ExTax * (params.sellingPriceDiscountPercentage / 100);
  const finalMonthlyHardwareLeasePayment_ExTax = originalMonthlyLeasePayment_HardwareComponent_ExTax - monthlySellingPriceDiscountAmount;
  
  const taxOnHardwareLeaseMonthly = finalMonthlyHardwareLeasePayment_ExTax * (params.taxPercentage / 100);
  const finalMonthlyHardwareLeasePayment_IncTax_Client = finalMonthlyHardwareLeasePayment_ExTax + taxOnHardwareLeaseMonthly;

  const taxOnSeparateAGFeeMonthly = (separateMonthlyAirGuardFeeClientExTaxValue || 0) * (params.taxPercentage / 100);
  const separateMonthlyAGFee_IncTax = (separateMonthlyAirGuardFeeClientExTaxValue || 0) + taxOnSeparateAGFeeMonthly;
  
  const totalMonthlyClientOutlayForLeaseValue = finalMonthlyHardwareLeasePayment_IncTax_Client + separateMonthlyAGFee_IncTax;

  const referralFeeOnHardwareLeaseMonthly = originalMonthlyLeasePayment_HardwareComponent_ExTax * (params.referralFeePercentage / 100);
  const totalReferralFeePaidForPeriod = referralFeeOnHardwareLeaseMonthly * N_client;
  
  const totalHardwareLeaseRevenueExTax = finalMonthlyHardwareLeasePayment_ExTax * N_client;
  const totalSeparateAirGuardRevenueExTax = (separateMonthlyAirGuardFeeClientExTaxValue || 0) * N_client;
  const nafasTotalLeaseRevenueExClientTax = clientDownPaymentAmountValue + totalHardwareLeaseRevenueExTax + totalSeparateAirGuardRevenueExTax + clientResidualValue;
  
  const totalTaxOnHardwareLease = taxOnHardwareLeaseMonthly * N_client;
  const totalTaxOnAGLease = taxOnSeparateAGFeeMonthly * N_client;
  const totalClientPaymentInclTaxValue = nafasTotalLeaseRevenueExClientTax + totalTaxOnHardwareLease + totalTaxOnAGLease;
  const totalTaxForPeriod = totalTaxOnHardwareLease + totalTaxOnAGLease;

  const nafasTotalLeasePeriodCosts = nafasActualHardwareCOGS + totalAirGuardCostForNafasOverTerm + totalReferralFeePaidForPeriod + dynamicUninstallationCost + totalInterestPaidToBankByNafasAccumulated; // Use accumulated interest for profit calc
  
  const leaseProfitValue = nafasTotalLeaseRevenueExClientTax - nafasTotalLeasePeriodCosts;
  const calculatedLeaseGMValue = nafasTotalLeaseRevenueExClientTax > 0 ? (leaseProfitValue / nafasTotalLeaseRevenueExClientTax) * 100 : 0;
  
  const monthlyHwAmortization = N_client > 0 ? nafasActualHardwareCOGS / N_client : nafasActualHardwareCOGS;
  const monthlyAirGuardCostToNafas = dynamicAirGuardCostAnnual / 12;

  let monthlyCogsForChart = monthlyHwAmortization;
  let monthlyGmForChart = finalMonthlyHardwareLeasePayment_ExTax - monthlyHwAmortization - referralFeeOnHardwareLeaseMonthly;
  if (params.useNafasBankFinancing) { 
      monthlyCogsForChart += (totalInterestPaidToBankByNafasAccumulated / N_client);
      monthlyGmForChart -= (totalInterestPaidToBankByNafasAccumulated / N_client);
  }
  if (bundleAirGuard) {
    monthlyCogsForChart += monthlyAirGuardCostToNafas;
    monthlyGmForChart -= monthlyAirGuardCostToNafas;
  }
  
  const tempYearlyLeasingClientBreakdown: YearlyLeasingClientPaymentItem[] = [];
  let actualNafasBankLoanRecoveryYear: number | undefined = undefined;

  // First, calculate Nafas Bank Loan Amortization if applicable
  if (params.useNafasBankFinancing && nafasBankLoanPrincipalAmount > 0 && params.nafasBankInterestRateAnnual !== undefined) {
    let currentNafasLoanPrincipal = nafasBankLoanPrincipalAmount;
    const monthlyBankInterestRateNafas = params.nafasBankInterestRateAnnual / 100 / 12;
    const originalNafasLoanPrincipalForPercentage = nafasBankLoanPrincipalAmount;
    let tempCumulativeClientPrincipalForLoanPaydown = clientDownPaymentAmountValue;

    for (let year = 1; year <= Math.ceil(N_client / 12); year++) {
        const monthsThisEntryRepresents = (year * 12 <= N_client) ? 12 : N_client % 12 || 12;
        const startLoanPrincipalForYear = currentNafasLoanPrincipal > 0.005 ? currentNafasLoanPrincipal : 0;
        
        let yearlyInterestPaidToBank = 0;
        let yearlyPrincipalPaydownByNafas = 0;
        let yearlyClientPrincipalContributionThisYear = 0;

        // Calculate client's principal repayment for this year to determine funds available for Nafas's bank loan
        let tempClientFinancedPrincipalForYear = amountClientFinances - tempCumulativeClientPrincipalForLoanPaydown + clientDownPaymentAmountValue; // Start from where client left off
        if (year === 1) tempClientFinancedPrincipalForYear = amountClientFinances; // For year 1, it's the full amount financed by client

        let clientPrincipalProcessedThisYear = 0;
        let runningClientPrincipalForThisYearLoop = tempClientFinancedPrincipalForYear;
        
        for(let m=0; m < monthsThisEntryRepresents; m++){
            const interestForMonthClient = runningClientPrincipalForThisYearLoop * monthlyInterestRateClient;
            const principalForMonthClient = finalMonthlyHardwareLeasePayment_ExTax - interestForMonthClient;
            yearlyClientPrincipalContributionThisYear += principalForMonthClient;
            runningClientPrincipalForThisYearLoop -= principalForMonthClient;
        }
        tempCumulativeClientPrincipalForLoanPaydown += yearlyClientPrincipalContributionThisYear;


        let tempPrincipalForMonthlyCalc = startLoanPrincipalForYear;
        for (let m = 0; m < monthsThisEntryRepresents; m++) {
            const interestForMonthToBank = tempPrincipalForMonthlyCalc * monthlyBankInterestRateNafas;
            yearlyInterestPaidToBank += interestForMonthToBank;
            
            const monthlyCashAvailableFromClientPrincipal = yearlyClientPrincipalContributionThisYear / monthsThisEntryRepresents;
            const principalPaidThisMonth = Math.min(tempPrincipalForMonthlyCalc, Math.max(0, monthlyCashAvailableFromClientPrincipal - interestForMonthToBank));
            yearlyPrincipalPaydownByNafas += principalPaidThisMonth;
            tempPrincipalForMonthlyCalc -= principalPaidThisMonth;
            if (tempPrincipalForMonthlyCalc < 0.005) tempPrincipalForMonthlyCalc = 0;
        }
        
        currentNafasLoanPrincipal = startLoanPrincipalForYear - yearlyPrincipalPaydownByNafas;
        if (currentNafasLoanPrincipal < 0.005) currentNafasLoanPrincipal = 0;

        nafasBankLoanAmortizationSchedule.push({
            year,
            startLoanPrincipal: startLoanPrincipalForYear,
            interestPaidToBank: yearlyInterestPaidToBank,
            loanPrincipalPaydownByNafas: yearlyPrincipalPaydownByNafas,
            totalPaymentToBankByNafas: yearlyInterestPaidToBank + yearlyPrincipalPaydownByNafas,
            endLoanPrincipal: currentNafasLoanPrincipal,
            remainingLoanPrincipalPercentage: originalNafasLoanPrincipalForPercentage > 0 ? (currentNafasLoanPrincipal / originalNafasLoanPrincipalForPercentage) * 100 : 0,
        });
        if (currentNafasLoanPrincipal === 0 && actualNafasBankLoanRecoveryYear === undefined) {
            actualNafasBankLoanRecoveryYear = year;
        }
    }
  }


  // Then, build the client-facing yearly breakdown
  if (N_client > 0) {
    let cumulativeClientPaymentTotal = 0; 
    let tempRemainingClientFinancedPrincipal = amountClientFinances; 
    let cumulativePrincipalRepaidByClientForCOGS = 0; // For self-funded COGS recovery
    let selfFundedHwCogsRecovered = false;

    for (let year = 1; year <= Math.ceil(N_client / 12); year++) {
      const monthsInThisYear = (year * 12 <= N_client) ? 12 : N_client % 12 || 12;
      
      const annualHwLeasePaymentByClientInclTax = finalMonthlyHardwareLeasePayment_IncTax_Client * monthsInThisYear;
      const annualSeparateAirGuardFeeByClientExTax = (separateMonthlyAirGuardFeeClientExTaxValue || 0) * monthsInThisYear;
      cumulativeClientPaymentTotal += annualHwLeasePaymentByClientInclTax + annualSeparateAirGuardFeeByClientExTax;
      
      let annualInterestComponentOnClientLease = 0;
      let annualPrincipalRepaymentByClient = 0;
      let annualReferralFeeOnHwClientLease = 0;

      for (let i = 0; i < monthsInThisYear; i++) {
        const interestForMonthClient = tempRemainingClientFinancedPrincipal * monthlyInterestRateClient;
        const principalForMonthClient = finalMonthlyHardwareLeasePayment_ExTax - interestForMonthClient;
        annualInterestComponentOnClientLease += interestForMonthClient;
        annualPrincipalRepaymentByClient += principalForMonthClient;
        annualReferralFeeOnHwClientLease += referralFeeOnHardwareLeaseMonthly;
        tempRemainingClientFinancedPrincipal -= principalForMonthClient;
      }
      cumulativePrincipalRepaidByClientForCOGS += annualPrincipalRepaymentByClient;
      
      let currentYearRecoveryMet = false;
      if (params.useNafasBankFinancing) {
        currentYearRecoveryMet = (actualNafasBankLoanRecoveryYear !== undefined && year === actualNafasBankLoanRecoveryYear);
      } else { // Self-funded logic
        if (!selfFundedHwCogsRecovered && (clientDownPaymentAmountValue + cumulativePrincipalRepaidByClientForCOGS) >= nafasActualHardwareCOGS) {
            currentYearRecoveryMet = true;
            selfFundedHwCogsRecovered = true;
        } else if (selfFundedHwCogsRecovered) {
            currentYearRecoveryMet = true; // Stay true once recovered
        }
      }
      
      const annualUninstallationCostForNafas = (year === Math.ceil(N_client / 12)) ? dynamicUninstallationCost : 0;
      const annualInterestPaidToBankByNafasForThisYear = params.useNafasBankFinancing ? 
            (nafasBankLoanAmortizationSchedule.find(item => item.year === year)?.interestPaidToBank || 0) : 0;

      const nafasAnnualNetRevenueForYear = 
          (finalMonthlyHardwareLeasePayment_ExTax * monthsInThisYear) +
          annualSeparateAirGuardFeeByClientExTax - 
          annualInterestComponentOnClientLease - 
          annualReferralFeeOnHwClientLease - 
          (dynamicAirGuardCostAnnual * (monthsInThisYear / 12)) -
          annualUninstallationCostForNafas -
          annualInterestPaidToBankByNafasForThisYear;

      tempYearlyLeasingClientBreakdown.push({
        year,
        annualLeasePaymentByClient: annualHwLeasePaymentByClientInclTax,
        annualSeparateAirGuardFeeClientExTax: bundleAirGuard ? undefined : annualSeparateAirGuardFeeByClientExTax,
        cumulativeLeasePaymentByClient: cumulativeClientPaymentTotal,
        financingCostComponent: annualInterestComponentOnClientLease + annualReferralFeeOnHwClientLease,
        principalRepaymentComponent: annualPrincipalRepaymentByClient,
        nafasAnnualNetRevenue: nafasAnnualNetRevenueForYear,
        annualInterestComponent: annualInterestComponentOnClientLease,
        annualReferralFeeComponent: annualReferralFeeOnHwClientLease,
        isHwCogsRecovered: currentYearRecoveryMet,
      });
    }
  }


  return {
    totalMaterialCost: ecoflowActualGrossMaterialCost,
    costOfGoodsSold: nafasActualHardwareCOGS, 
    discountAmount: supplierMaterialDiscountAmount,
    priceAfterDiscount: initialAssetValueForClientLeaseTerms, 

    originalSellingPrice: originalMonthlyLeasePayment_HardwareComponent_ExTax,
    sellingPriceDiscountAmount: monthlySellingPriceDiscountAmount, 
    finalSellingPrice: finalMonthlyHardwareLeasePayment_ExTax, 

    taxAmount: totalTaxForPeriod, 
    referralFeeAmount: totalReferralFeePaidForPeriod, 
    
    finalPrice: totalMonthlyClientOutlayForLeaseValue, 

    downPaymentAmount: clientDownPaymentAmountValue,
    totalLeasedValue: amountClientFinances, 
    monthlyLeasePayment: finalMonthlyHardwareLeasePayment_IncTax_Client, 
    totalLeaseRevenue: nafasTotalLeaseRevenueExClientTax, 
    totalLeaseCost: nafasTotalLeasePeriodCosts, 
    leaseProfit: leaseProfitValue,
    calculatedLeaseGM: calculatedLeaseGMValue,
    realizedResidualValue: clientResidualValue,
    calculatedInstallationCost: dynamicInstallationCost,
    installationCostOptedOut: params.optOutInstallationCost,
    calculatedAirGuardCostAnnual: dynamicAirGuardCostAnnual, 
    airGuardCostOptedOut: params.optOutAirGuardCost,
    calculatedUninstallationCost: dynamicUninstallationCost,
    uninstallationCostOptedOut: params.optOutUninstallationCost,
    totalUpfrontShippingCost: dynamicShippingCost,
    yearlyLeasingClientBreakdown: tempYearlyLeasingClientBreakdown, // Use the final array
    nafasBankLoanAmortizationSchedule: params.useNafasBankFinancing ? nafasBankLoanAmortizationSchedule : undefined,
    nafasBankLoanPrincipal: params.useNafasBankFinancing ? nafasBankLoanPrincipalAmount : undefined,
    totalInterestPaidToBankByNafas: params.useNafasBankFinancing ? totalInterestPaidToBankByNafasAccumulated : undefined, // Store the one used for GM

    bundleAirGuardInLease: bundleAirGuard,
    separateMonthlyAirGuardFeeClientExTax: separateMonthlyAirGuardFeeClientExTaxValue,
    totalMonthlyClientOutlayForLease: totalMonthlyClientOutlayForLeaseValue,
    totalClientPaymentInclTax: totalClientPaymentInclTaxValue,

    breakdown: {
      material: N_client > 0 ? ecoflowNetMaterialCostAfterDiscount / N_client : ecoflowNetMaterialCostAfterDiscount,
      shipping: N_client > 0 ? dynamicShippingCost / N_client : dynamicShippingCost,
      installation: N_client > 0 ? dynamicInstallationCost / N_client : dynamicInstallationCost,
      airGuard: monthlyAirGuardCostToNafas, 
      uninstallation: N_client > 0 ? dynamicUninstallationCost / N_client : dynamicUninstallationCost,
      tax: taxOnHardwareLeaseMonthly + taxOnSeparateAGFeeMonthly,
      referralFee: referralFeeOnHardwareLeaseMonthly,
      discount: (supplierMaterialDiscountAmount / N_client) + monthlySellingPriceDiscountAmount, 
      cogsForChart: monthlyCogsForChart, 
      gmForChart: monthlyGmForChart, 
    }
  };
};