
import {
    Product,
    ProductQuantity,
    PricingTier,
    DirectPurchasePricingParams,
    SubscriptionPricingParams,
    LeasingPricingParams,
    BankLeasingPricingParams,
    CalculatedCosts,
    Currency,
    ShipToDestination,
    Incoterm,
    YearlySubscriptionBreakdownItem,
    YearlyLeasingClientPaymentItem,
    SubscriptionPricePoint,
    CommonPricingParamsBase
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
    DEFAULT_BANK_LEASING_PARAMS,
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

const getAirGuardCostAnnual = ( // Replaces getMaintenanceCost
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
    // AirGuard (1st year) might be part of this for other models if bundled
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
  const actualFirstYearAirGuardCost = getAirGuardCostAnnual(params, productQuantities); // Renamed from actualMaintenanceCost
  const actualUninstallationCost = getUninstallationCost(params, productQuantities);

  const {
    totalMaterialCostInSelectedCurrency: grossMaterialCost,
    discountAmount: supplierMaterialDiscountAmount,
    netMaterialCostAfterDiscount
  } = calculateBaseMaterialAndDiscount(productQuantities, params.currency, params.materialDiscountPercentage || 0, allProducts);

  let cogsForPricing = netMaterialCostAfterDiscount;
  if (params.includeShippingInCOGS) cogsForPricing += actualShippingCost;
  if (params.includeInstallationInCOGS) cogsForPricing += actualInstallationCost;
  if (params.includeFirstYearAirGuardInCOGS) cogsForPricing += actualFirstYearAirGuardCost; // Renamed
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
  if (!params.includeFirstYearAirGuardInCOGS) finalNetProfit -= actualFirstYearAirGuardCost; // Renamed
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

    firstYearAirGuardCostForDP: actualFirstYearAirGuardCost, // Renamed from calculatedMaintenanceCost
    airGuardCostOptedOut: params.optOutAirGuardCost, // Check against general AirGuard opt-out
    airGuardCostIncludedInCOGS_DP: params.includeFirstYearAirGuardInCOGS, // Renamed

    calculatedUninstallationCost: actualUninstallationCost,
    uninstallationCostOptedOut: params.optOutUninstallationCost,
    uninstallationCostIncludedInCOGS: params.includeUninstallationInCOGS,

    totalUpfrontShippingCost: actualShippingCost,
    shippingCostIncludedInCOGS: params.includeShippingInCOGS,
    
    calculatedAirGuardCostAnnual: actualFirstYearAirGuardCost, // For consistency, even if only 1st year used

    breakdown: {
      material: netMaterialCostAfterDiscount,
      shipping: actualShippingCost,
      installation: actualInstallationCost,
      firstYearAirGuard: actualFirstYearAirGuardCost, // Renamed from maintenance
      uninstallation: actualUninstallationCost,
      tax: taxAmountOnFinalSellingPrice,
      referralFee: referralFeeAmountPaid,
      discount: sellingPriceDiscountAmountValue,
      cogsForChart: cogsForPricing,
      gmForChart: grossProfitForGMCalc,
      airGuard: 0, // Not ongoing for DP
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
    // Calculate resulting payback
    const netMonthlyCashInflow = originalMonthlyServicePrice * (1 - (params.referralFeePercentage/100)) - monthlyAirGuardCost;
    actualPaybackPeriodMonths = netMonthlyCashInflow > 0 ? totalUpfrontCOGS / netMonthlyCashInflow : params.subscriptionPeriodMonths * 2; // High if no payback
    calculatedSubscriptionGMValue = params.targetGM;

  } else { // Driver is 'payback' or GM is 0/undefined
    const targetPayback = params.targetPaybackPeriodMonths || SUBSCRIPTION_PAYBACK_TARGETS[params.subscriptionPeriodMonths] || params.subscriptionPeriodMonths;
    actualPaybackPeriodMonths = targetPayback;

    const primaryProduct = productQuantities.length > 0 ? allProducts.find(p => p.id === productQuantities[0].productId) : undefined;
    let productSpecificSubOption: SubscriptionPricePoint | undefined = undefined;

    if (primaryProduct && primaryProduct.subscriptionOptions && calculateTotalUnits(productQuantities) === productQuantities.find(pq => pq.productId === primaryProduct.id)?.quantity) {
      const targetYears = params.subscriptionPeriodMonths / 12;
      productSpecificSubOption = primaryProduct.subscriptionOptions.find(opt => opt.contractLengthYears === targetYears);
      if (productSpecificSubOption && productSpecificSubOption.paybackPeriodMonths === targetPayback) { // Use if payback matches
          let baseMonthlyPrice = productSpecificSubOption.monthlyPriceUSD;
          if (params.currency === Currency.IDR && productSpecificSubOption.monthlyPriceIDR) {
              baseMonthlyPrice = convertPrice(productSpecificSubOption.monthlyPriceIDR, Currency.IDR, Currency.USD);
          }
          originalMonthlyServicePrice = convertPrice(baseMonthlyPrice, Currency.USD, params.currency);
      }
    }
    
    if (originalMonthlyServicePrice === 0) { // Fallback if product specific option not found or not used
        if (targetPayback > 0) {
          const costToRecoupPerMonthDuringPayback = totalUpfrontCOGS / targetPayback;
          const monthlyOperatingCostDuringPayback = costToRecoupPerMonthDuringPayback + monthlyAirGuardCost;

          if (params.referralFeePercentage < 100 && params.referralFeePercentage >= 0) {
              originalMonthlyServicePrice = monthlyOperatingCostDuringPayback / (1 - params.referralFeePercentage / 100);
          } else {
              originalMonthlyServicePrice = monthlyOperatingCostDuringPayback;
          }
        } else { // Fallback if payback target is 0 or invalid
            const monthlyUpfrontHardwareAmortized = params.subscriptionPeriodMonths > 0 ? totalUpfrontCOGS / params.subscriptionPeriodMonths : totalUpfrontCOGS;
            const totalMonthlyOperationalBase = monthlyUpfrontHardwareAmortized + monthlyAirGuardCost;
            const effectiveReferralPercentage = params.referralFeePercentage || 0;
            originalMonthlyServicePrice = totalMonthlyOperationalBase / (1 - effectiveReferralPercentage / 100);
        }
    }
    // Calculate resulting GM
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
  const referralFeeOnService = originalMonthlyServicePrice * (params.referralFeePercentage / 100); // Based on original before discount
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
      let cumulativeRevenueCalc = 0; // Added for cumulative revenue

      const actualSubscriptionYears = params.subscriptionPeriodMonths / 12;

      for (let year = 1; year <= actualSubscriptionYears; year++) {
          const isLastYearOfSubscription = (year >= actualSubscriptionYears);

          const yearlyRevenue = finalMonthlyPriceToCustomer * 12;
          cumulativeRevenueCalc += yearlyRevenue; // Accumulate revenue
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
              cumulativeRevenue: cumulativeRevenueCalc, // Store cumulative revenue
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
  const dynamicAirGuardCostAnnual = getAirGuardCostAnnual(params, productQuantities); // Nafas's annual cost for AirGuard
  const dynamicUninstallationCost = getUninstallationCost(params, productQuantities);

  const {
    totalMaterialCostInSelectedCurrency: ecoflowActualGrossMaterialCost,
    discountAmount: supplierMaterialDiscountAmount,
    netMaterialCostAfterDiscount: ecoflowNetMaterialCostAfterDiscount
  } = calculateBaseMaterialAndDiscount(productQuantities, params.currency, params.discountPercentage, allProducts);

  const ecoflowActualHardwareCOGS = ecoflowNetMaterialCostAfterDiscount + dynamicShippingCost + dynamicInstallationCost;
  const totalAirGuardCostForNafasOverTerm = dynamicAirGuardCostAnnual * (params.leasingPeriodMonths / 12);
  
  const bundleAirGuard = params.bundleAirGuardInLease !== undefined ? params.bundleAirGuardInLease : DEFAULT_LEASING_PARAMS.bundleAirGuardInLease;

  let baseAssetValueForLeasePricing = ecoflowActualHardwareCOGS;
  if (bundleAirGuard) {
    // If bundled, the lease must cover AirGuard cost too from Nafas's perspective.
    // However, the targetGM is usually applied on the total value Nafas wants to get back for *everything* it provides.
    // So, if AirGuard cost is bundled, it effectively becomes part of the "cost base" that targetGM is applied on (implicitly or explicitly).
    // The initialAssetValueForLeaseTerms needs to be the total value the client is leasing.
    // If AirGuard is part of lease rate, then this total value needs to generate enough to cover HW COGS + AirGuard COGS + Profit on both.
  }

  // Determine the value that the lease terms (payment, residual, DP) are based on.
  // This is effectively the "selling price" of the leased asset/service package.
  let initialAssetValueForLeaseTerms = 0;
  if (params.targetGM !== undefined && params.targetGM > 0 && params.targetGM < 100) {
    let costsToCoverByLeaseValue = ecoflowActualHardwareCOGS;
    if (bundleAirGuard) {
        costsToCoverByLeaseValue += totalAirGuardCostForNafasOverTerm;
        // Referral fee would be on this larger value if it's bundled.
    }
    // Target GM is on the total value that Nafas receives (DP + Payments + RVR) minus total costs (HW COGS + AG OpEx + Referral).
    // Let V = initialAssetValueForLeaseTerms.
    // Total Payments + DP + RVR = V (this is how lease financing works, V is the principal being financed/paid).
    // Nafas Profit = V - costsToCoverByLeaseValue - (Referral * V).
    // Target GM = (Nafas Profit) / V
    // V * TargetGM = V - costsToCoverByLeaseValue - Referral * V
    // V * TargetGM + Referral*V - V = -costsToCoverByLeaseValue
    // V * (TargetGM + Referral - 1) = -costsToCoverByLeaseValue
    // V = costsToCoverByLeaseValue / (1 - TargetGM - Referral)
    const denominator = 1 - (params.targetGM / 100) - (params.referralFeePercentage / 100);
    if (denominator > 0) {
      initialAssetValueForLeaseTerms = costsToCoverByLeaseValue / denominator;
    } else {
      initialAssetValueForLeaseTerms = calculateDirectPurchaseEquivalentValues(productQuantities, {...params, optOutAirGuardCost: !bundleAirGuard }, allProducts).directPurchaseEquivalentSellingPrice;
      if (bundleAirGuard) initialAssetValueForLeaseTerms += totalAirGuardCostForNafasOverTerm / (1 - params.referralFeePercentage / 100); // Add AG cost recovery part
      console.warn("Leasing Target GM and Referral Fee combination is too high, defaulting asset value derivation.");
    }
  } else {
     initialAssetValueForLeaseTerms = calculateDirectPurchaseEquivalentValues(productQuantities, {...params, optOutAirGuardCost: !bundleAirGuard }, allProducts).directPurchaseEquivalentSellingPrice;
     if (bundleAirGuard) initialAssetValueForLeaseTerms += totalAirGuardCostForNafasOverTerm / (1 - params.referralFeePercentage / 100);
  }

  const downPaymentPercentage = params.downPaymentPercentage || 0;
  const downPaymentAmountValue = initialAssetValueForLeaseTerms * (downPaymentPercentage / 100);

  const residualValue = initialAssetValueForLeaseTerms * (params.residualValuePercentage / 100);
  // AmountToFinance is based on initialAssetValueForLeaseTerms
  const amountToFinance = Math.max(0, initialAssetValueForLeaseTerms - downPaymentAmountValue - residualValue);

  const monthlyInterestRate = params.interestRateAnnual / 100 / 12;
  const N = params.leasingPeriodMonths;
  let originalMonthlyLeasePayment_HardwareComponent_ExTax = 0; // This will be for the hardware part if AG is unbundled

  if (N > 0) {
    if (monthlyInterestRate > 0 && amountToFinance > 0) {
      originalMonthlyLeasePayment_HardwareComponent_ExTax = (amountToFinance * monthlyInterestRate * Math.pow(1 + monthlyInterestRate, N)) / (Math.pow(1 + monthlyInterestRate, N) - 1);
    } else if (amountToFinance >= 0) {
      originalMonthlyLeasePayment_HardwareComponent_ExTax = amountToFinance / N;
    }
  } else {
    originalMonthlyLeasePayment_HardwareComponent_ExTax = amountToFinance;
  }
  
  let separateMonthlyAirGuardFeeClientExTaxValue: number | undefined = undefined;
  if (!bundleAirGuard && !params.optOutAirGuardCost) {
    separateMonthlyAirGuardFeeClientExTaxValue = dynamicAirGuardCostAnnual / 12;
    // The initialAssetValueForLeaseTerms and thus originalMonthlyLeasePayment_HardwareComponent_ExTax should have been calculated WITHOUT AirGuard cost factored in.
    // If it was, we need to re-calculate it or adjust. The current logic for initialAssetValueForLeaseTerms might overstate it if AG is unbundled but targetGM was based on bundled costs.
    // For simplicity, if unbundled, the originalMonthlyLeasePayment_HardwareComponent_ExTax calculated above is assumed to be for the hardware only.
  }

  // Apply selling price discount only to the hardware lease component
  const monthlySellingPriceDiscountAmount = originalMonthlyLeasePayment_HardwareComponent_ExTax * (params.sellingPriceDiscountPercentage / 100);
  const finalMonthlyHardwareLeasePayment_ExTax = originalMonthlyLeasePayment_HardwareComponent_ExTax - monthlySellingPriceDiscountAmount;
  
  const taxOnHardwareLeaseMonthly = finalMonthlyHardwareLeasePayment_ExTax * (params.taxPercentage / 100);
  const finalMonthlyHardwareLeasePayment_IncTax = finalMonthlyHardwareLeasePayment_ExTax + taxOnHardwareLeaseMonthly;

  const totalMonthlyClientOutlayForLeaseValue = finalMonthlyHardwareLeasePayment_IncTax + (separateMonthlyAirGuardFeeClientExTaxValue || 0);
  // Note: If separate AG fee is taxable, that tax needs to be added here. Assuming it's passed ex-tax for now.

  const referralFeeOnHardwareLeaseMonthly = originalMonthlyLeasePayment_HardwareComponent_ExTax * (params.referralFeePercentage / 100);
  const totalReferralFeePaidForPeriod = referralFeeOnHardwareLeaseMonthly * N;
  
  // Nafas Total Revenue (ex-client-tax)
  const totalHardwareLeaseRevenueExTax = finalMonthlyHardwareLeasePayment_ExTax * N;
  const totalSeparateAirGuardRevenueExTax = (separateMonthlyAirGuardFeeClientExTaxValue || 0) * N;
  const nafASTotalLeaseRevenueExClientTax = downPaymentAmountValue + totalHardwareLeaseRevenueExTax + totalSeparateAirGuardRevenueExTax + residualValue;

  // Nafas Total Costs
  const nafasTotalLeasePeriodCosts = ecoflowActualHardwareCOGS + totalAirGuardCostForNafasOverTerm + totalReferralFeePaidForPeriod + dynamicUninstallationCost;
  
  const leaseProfitValue = nafASTotalLeaseRevenueExClientTax - nafasTotalLeasePeriodCosts;
  const calculatedLeaseGMValue = nafASTotalLeaseRevenueExClientTax > 0 ? (leaseProfitValue / nafASTotalLeaseRevenueExClientTax) * 100 : 0;
  
  // For breakdown pie chart (monthly components)
  const monthlyHwAmortization = N > 0 ? ecoflowActualHardwareCOGS / N : ecoflowActualHardwareCOGS;
  const monthlyAirGuardCostToNafas = dynamicAirGuardCostAnnual / 12;
  const monthlyBreakdownDiscount = (supplierMaterialDiscountAmount / N) + monthlySellingPriceDiscountAmount;

  let monthlyCogsForChart = monthlyHwAmortization;
  let monthlyGmForChart = finalMonthlyHardwareLeasePayment_ExTax - monthlyHwAmortization - referralFeeOnHardwareLeaseMonthly;

  if (bundleAirGuard) {
    monthlyCogsForChart += monthlyAirGuardCostToNafas; // Add AG cost to monthly COGS if bundled in rate
    monthlyGmForChart -= monthlyAirGuardCostToNafas;  // Adjust GM accordingly
  } else {
    // If unbundled, monthlyGmForChart is purely on hardware. AirGuard fee is separate revenue.
    // The pie chart breakdown for 'leasing' shows cost comp of 'monthly price base'.
    // If AG is separate, the 'monthly price base' is just HW.
  }
  
  const yearlyLeasingClientBreakdown: YearlyLeasingClientPaymentItem[] = [];
  if (N > 0) {
    let cumulativePayment = 0;
    let tempRemainingPrincipal = amountToFinance;

    for (let year = 1; year <= Math.ceil(N / 12); year++) {
      const monthsInThisYear = (year * 12 <= N) ? 12 : N % 12;
      if (monthsInThisYear === 0 && N >=12) continue; // Skip if it's a non-year for partial final years handled later
      
      const annualHardwarePaymentInclTax = finalMonthlyHardwareLeasePayment_IncTax * monthsInThisYear;
      const annualSeparateAirGuardFee = (separateMonthlyAirGuardFeeClientExTaxValue || 0) * monthsInThisYear;
      cumulativePayment += annualHardwarePaymentInclTax + annualSeparateAirGuardFee; // Client total outlay
      
      let annualInterestComponent = 0;
      let annualPrincipalRepayment = 0;
      let annualReferralFeeComponent = 0;

      for (let i = 0; i < monthsInThisYear; i++) {
        const interestForMonth = tempRemainingPrincipal * monthlyInterestRate;
        const principalForMonth = finalMonthlyHardwareLeasePayment_ExTax - interestForMonth;
        annualInterestComponent += interestForMonth;
        annualPrincipalRepayment += principalForMonth;
        annualReferralFeeComponent += referralFeeOnHardwareLeaseMonthly;
        tempRemainingPrincipal -= principalForMonth;
      }
      
      const financingCostComponent = annualInterestComponent + annualReferralFeeComponent;
      const annualUninstallationForNafas = (year === Math.ceil(N / 12)) ? dynamicUninstallationCost : 0;
      const nafasAnnualNetRevenue = 
          (finalMonthlyHardwareLeasePayment_ExTax * monthsInThisYear) +
          annualSeparateAirGuardFee - 
          financingCostComponent - 
          (dynamicAirGuardCostAnnual * (monthsInThisYear / 12)) -
          annualUninstallationForNafas;

      yearlyLeasingClientBreakdown.push({
        year,
        annualLeasePaymentByClient: annualHardwarePaymentInclTax, // Only HW part here for this column's original meaning
        cumulativeLeasePaymentByClient: cumulativePayment, // This is total cumulative outlay
        annualSeparateAirGuardFeeClientExTax: annualSeparateAirGuardFee,
        financingCostComponent,
        principalRepaymentComponent: annualPrincipalRepayment,
        nafasAnnualNetRevenue,
      });
    }
  }


  return {
    totalMaterialCost: ecoflowActualGrossMaterialCost,
    costOfGoodsSold: ecoflowActualHardwareCOGS, // This is HW COGS
    discountAmount: supplierMaterialDiscountAmount,
    priceAfterDiscount: initialAssetValueForLeaseTerms, // The "value" being leased/financed

    originalSellingPrice: originalMonthlyLeasePayment_HardwareComponent_ExTax, // Original HW lease component ex-tax
    sellingPriceDiscountAmount: monthlySellingPriceDiscountAmount, // Discount on HW lease component
    finalSellingPrice: finalMonthlyHardwareLeasePayment_ExTax, // Final HW lease component ex-tax

    taxAmount: taxOnHardwareLeaseMonthly * N, // Total tax on HW lease component for period
    referralFeeAmount: totalReferralFeePaidForPeriod, // Total referral fee on HW lease
    
    // finalPrice: For leasing, this field is ambiguous with unbundling.
    // Use totalMonthlyClientOutlayForLease for the actual total monthly payment by client.
    // monthlyLeasePayment will store the HW part (incl. tax).
    finalPrice: totalMonthlyClientOutlayForLeaseValue, // Represents total effective monthly cost to client

    downPaymentAmount: downPaymentAmountValue,
    totalLeasedValue: amountToFinance, // Amount financed for HW lease
    monthlyLeasePayment: finalMonthlyHardwareLeasePayment_IncTax, // HW lease monthly (incl. tax)
    totalLeaseRevenue: nafASTotalLeaseRevenueExClientTax, // Nafas's total revenue (ex-client-tax) from all sources
    totalLeaseCost: nafasTotalLeasePeriodCosts, // Nafas's total costs for the period
    leaseProfit: leaseProfitValue,
    calculatedLeaseGM: calculatedLeaseGMValue,
    realizedResidualValue: residualValue,
    calculatedInstallationCost: dynamicInstallationCost,
    installationCostOptedOut: params.optOutInstallationCost,
    calculatedAirGuardCostAnnual: dynamicAirGuardCostAnnual, // Nafas's annual cost for AG
    airGuardCostOptedOut: params.optOutAirGuardCost,
    calculatedUninstallationCost: dynamicUninstallationCost,
    uninstallationCostOptedOut: params.optOutUninstallationCost,
    totalUpfrontShippingCost: dynamicShippingCost,
    yearlyLeasingClientBreakdown: yearlyLeasingClientBreakdown,

    bundleAirGuardInLease: bundleAirGuard,
    separateMonthlyAirGuardFeeClientExTax: separateMonthlyAirGuardFeeClientExTaxValue,
    totalMonthlyClientOutlayForLease: totalMonthlyClientOutlayForLeaseValue,

    breakdown: {
      material: N > 0 ? ecoflowNetMaterialCostAfterDiscount / N : ecoflowNetMaterialCostAfterDiscount,
      shipping: N > 0 ? dynamicShippingCost / N : dynamicShippingCost,
      installation: N > 0 ? dynamicInstallationCost / N : dynamicInstallationCost,
      airGuard: monthlyAirGuardCostToNafas, // Nafas's monthly cost for AG for pie chart
      uninstallation: N > 0 ? dynamicUninstallationCost / N : dynamicUninstallationCost,
      tax: taxOnHardwareLeaseMonthly + (bundleAirGuard ? 0 : ((separateMonthlyAirGuardFeeClientExTaxValue || 0) * (params.taxPercentage / 100))), // Tax on HW + Tax on AG if separate & taxable
      referralFee: referralFeeOnHardwareLeaseMonthly,
      discount: (supplierMaterialDiscountAmount / N) + monthlySellingPriceDiscountAmount,
      cogsForChart: monthlyCogsForChart, // Monthly COGS for pie (HW amort + AG cost if bundled)
      gmForChart: monthlyGmForChart, // Monthly GM for pie (on HW lease, less AG cost if bundled)
    }
  };
};

export const calculateBankLeasingCosts = (
  productQuantities: ProductQuantity[],
  params: BankLeasingPricingParams,
  allProducts: Product[]
): CalculatedCosts => {
  const dynamicInstallationCost = getInstallationCost(params, productQuantities);
  const dynamicShippingCost = params.shippingCost;
  const firstYearAirGuardCostForSale = getAirGuardCostAnnual(params, productQuantities); // 1st year AirGuard cost

  const {
    totalMaterialCostInSelectedCurrency: ecoflowActualGrossMaterialCost,
    discountAmount: materialDiscountAmount,
    netMaterialCostAfterDiscount: ecoflowNetMaterialCostAfterDiscount
  } = calculateBaseMaterialAndDiscount(productQuantities, params.currency, params.discountPercentage || 0, allProducts);

  const mespTotalHardwareCostForSaleToBank = ecoflowNetMaterialCostAfterDiscount + dynamicShippingCost + dynamicInstallationCost + firstYearAirGuardCostForSale;

  let salePriceToBank = 0;
  if (params.targetGM !== undefined && params.targetGM > 0 && params.targetGM < 100) {
    const denominator = 1 - (params.targetGM / 100) - (params.referralFeePercentage / 100);
    if (denominator > 0) {
      salePriceToBank = mespTotalHardwareCostForSaleToBank / denominator;
    } else {
      salePriceToBank = mespTotalHardwareCostForSaleToBank / (1 - params.referralFeePercentage / 100);
      console.warn("Bank Leasing Target GM and Referral Fee combination is too high, sale price to bank calculated to cover COGS & referral only.");
    }
  } else {
     const defaultMarkupForBankSale = DEFAULT_BANK_LEASING_PARAMS.targetGM === 0 ?
                                      DIRECT_PURCHASE_SELLING_PRICE_MARKUP_PERCENTAGE :
                                      DEFAULT_BANK_LEASING_PARAMS.targetGM || 20;
    salePriceToBank = mespTotalHardwareCostForSaleToBank * (1 + defaultMarkupForBankSale / 100);
  }

  const taxOnSaleToBank = salePriceToBank * (params.taxPercentage / 100);
  const totalInvoiceToBank = salePriceToBank + taxOnSaleToBank;
  const referralFeePaidByMesp = salePriceToBank * (params.referralFeePercentage / 100);

  const mespProfitFromBankSale = salePriceToBank - mespTotalHardwareCostForSaleToBank - referralFeePaidByMesp;
  const mespGrossMarginOnBankSale = salePriceToBank > 0 ? (mespProfitFromBankSale / salePriceToBank) * 100 : 0;

  const customerDownPaymentPercentage = params.downPaymentPercentage || 0;
  const customerDownPaymentAmount = salePriceToBank * (customerDownPaymentPercentage / 100);

  return {
    totalMaterialCost: ecoflowActualGrossMaterialCost,
    costOfGoodsSold: mespTotalHardwareCostForSaleToBank,
    discountAmount: materialDiscountAmount,

    originalSellingPrice: salePriceToBank,
    sellingPriceDiscountAmount: 0,
    finalSellingPrice: salePriceToBank,

    taxAmount: taxOnSaleToBank,
    referralFeeAmount: referralFeePaidByMesp,
    finalPrice: totalInvoiceToBank,

    grossProfitAmount: mespProfitFromBankSale,
    grossMarginPercentage: mespGrossMarginOnBankSale,

    priceAfterDiscount: mespTotalHardwareCostForSaleToBank,

    calculatedInstallationCost: dynamicInstallationCost,
    installationCostOptedOut: params.optOutInstallationCost,
    
    firstYearAirGuardCostForDP: firstYearAirGuardCostForSale, // Used for Bank COGS
    airGuardCostOptedOut: params.optOutAirGuardCost,
    
    calculatedUninstallationCost: getUninstallationCost(params, productQuantities),
    uninstallationCostOptedOut: params.optOutUninstallationCost,
    calculatedAirGuardCostAnnual: firstYearAirGuardCostForSale, // Store the value used
    totalUpfrontShippingCost: dynamicShippingCost,

    downPaymentAmount: customerDownPaymentAmount,

    monthlyUpfrontCostAmortized: undefined,
    monthlyAirGuardCost: undefined,
    totalMonthlyCostBase: undefined,
    monthlySubscriptionPrice: undefined,
    annualRecurringRevenue: undefined,
    totalSubscriptionRevenue: undefined,
    totalSubscriptionCost: undefined,
    subscriptionProfit: undefined,
    paybackPeriodMonths: undefined,
    calculatedSubscriptionGM: undefined,
    totalLeasedValue: undefined,
    monthlyLeasePayment: undefined,
    totalLeaseRevenue: undefined,
    totalLeaseCost: undefined,
    leaseProfit: undefined,
    calculatedLeaseGM: undefined,
    realizedResidualValue: undefined,
    yearlySubscriptionBreakdown: undefined,
    yearlyLeasingClientBreakdown: undefined,

    breakdown: {
      material: ecoflowNetMaterialCostAfterDiscount,
      shipping: dynamicShippingCost,
      installation: dynamicInstallationCost,
      firstYearAirGuard: firstYearAirGuardCostForSale,
      uninstallation: getUninstallationCost(params, productQuantities),
      tax: taxOnSaleToBank,
      referralFee: referralFeePaidByMesp,
      discount: 0,
      cogsForChart: mespTotalHardwareCostForSaleToBank,
      gmForChart: mespProfitFromBankSale,
      airGuard: 0, // Not ongoing for Bank sale
    }
  };
};
