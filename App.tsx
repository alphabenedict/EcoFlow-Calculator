





import * as React from 'react';
import { TabsComponent } from './components/common/TabsComponent';
import { DirectPurchaseResultsView } from './components/views/DirectPurchaseView';
import { SubscriptionResultsView } from './components/views/SubscriptionView';
import { LeasingResultsView } from './components/views/LeasingView';
import { EnvironmentalImpactView } from './components/views/EnvironmentalImpactView';
import { Button } from './components/common/Button';
import { Input } from './components/common/Input';
import { Select } from './components/common/Select';
import { Checkbox } from './components/common/Checkbox';
import { ProductAdder } from './components/input/ProductAdder';
import { SelectedProductsTable } from './components/input/SelectedProductsTable';
import { CollapsibleSection } from './components/common/CollapsibleSection';
import {
  Tab,
  ProductQuantity,
  Currency,
  CalculatedCosts,
  DirectPurchasePricingParams,
  SubscriptionPricingParams,
  LeasingPricingParams,
  ShipToDestination,
  Incoterm,
  ReportData,
  EnvironmentalImpactParams,
  EnvironmentalImpactResults,
  GenerateContentResponseData,
  BuildingType,
} from './types';
import {
  ALL_PRODUCTS,
  PRODUCT_CATEGORIES_DATA,
  DEFAULT_COMMON_PARAMS_BASE,
  DEFAULT_DIRECT_PURCHASE_PARAMS,
  DEFAULT_SUBSCRIPTION_PARAMS,
  DEFAULT_LEASING_PARAMS,
  CURRENCY_OPTIONS,
  DEFAULT_ENVIRONMENTAL_IMPACT_PARAMS,
  LOCATION_SPECIFIC_ENERGY_FACTORS,
  DEFAULT_DIRECT_PURCHASE_TARGET_GM,
  DEFAULT_DIRECT_PURCHASE_MATERIAL_DISCOUNT_PERCENTAGE,
  DEFAULT_SUBSCRIPTION_TARGET_GM,
  DEFAULT_LEASING_TARGET_GM,
  DEFAULT_USE_CUSTOM_INSTALLATION_COST,
  DEFAULT_CUSTOM_INSTALLATION_COST,
  DEFAULT_USE_CUSTOM_AIRGUARD_COST,
  DEFAULT_CUSTOM_AIRGUARD_COST_ANNUAL,
  DEFAULT_USE_CUSTOM_UNINSTALLATION_COST,
  DEFAULT_CUSTOM_UNINSTALLATION_COST,
  DEFAULT_USE_CUSTOM_SHIPPING_COST,
  DEFAULT_CUSTOM_SHIPPING_COST,
  SHIP_TO_OPTIONS,
  INCOTERM_OPTIONS,
  SUBSCRIPTION_PERIOD_SELECT_OPTIONS,
  LEASING_PERIOD_SELECT_OPTIONS,
  DOWN_PAYMENT_OPTIONS,
  SUBSCRIPTION_PAYBACK_TARGETS,
  LEASING_RESIDUAL_VALUE_SCHEDULES,
  DEFAULT_USE_NAFAS_BANK_FINANCING,
  DEFAULT_NAFAS_BANK_INTEREST_RATE,
  DEFAULT_INCLUDE_SHIPPING_IN_NAFAS_BANK_LOAN,
  BUILDING_TYPE_OPTIONS,
  EXCHANGE_RATES_FROM_USD,
  PER_UNIT_INSTALLATION_COST_USD,
  PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD,
  PER_UNIT_UNINSTALLATION_COST_USD,
} from './constants';
import {
  calculateDirectPurchaseCosts,
  calculateSubscriptionCosts,
  calculateLeasingCosts,
  calculateTotalCBM,
  calculateDynamicShippingCost
} from './services/pricingService';
import { generatePdfReport } from './services/pdfReportService';
import { calculateEnvironmentalImpact } from './services/environmentalImpactService';

const App: React.FC = () => {
  const pricingModelTabs: Tab[] = [ 
    { id: 'directPurchase', label: 'Direct Purchase' },
    { id: 'leasing', label: 'Financing Lease' },
    { id: 'subscription', label: 'Subscription' },
  ];

  const resultsTabs: Tab[] = [
    ...pricingModelTabs,
    { id: 'environmentalImpact', label: 'Environmental Impact' }
  ];

  const [openSections, setOpenSections] = React.useState({
    products: true,
    financials: true,
    models: false,
  });

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };
  
  const [activeResultsTab, setActiveResultsTab] = React.useState<string>(pricingModelTabs[0].id);


  const [projectName, setProjectName] = React.useState<string>("");
  const [productQuantities, setProductQuantities] = React.useState<ProductQuantity[]>(
    ALL_PRODUCTS.map(p => ({ productId: p.id, quantity: 0 }))
  );

  const [currency, setCurrency] = React.useState<Currency>(DEFAULT_COMMON_PARAMS_BASE.currency);
  const [shipToDestination, setShipToDestination] = React.useState<ShipToDestination>(DEFAULT_COMMON_PARAMS_BASE.shipToDestination);
  const [incoterm, setIncoterm] = React.useState<Incoterm>(DEFAULT_COMMON_PARAMS_BASE.incoterm);

  const [totalCalculatedCBM, setTotalCalculatedCBM] = React.useState<number>(0);
  const [finalShippingCost, setFinalShippingCost] = React.useState<number>(0);
  const [selectedShippingRateUSD, setSelectedShippingRateUSD] = React.useState<number>(0);
  const [useCustomShippingCost, setUseCustomShippingCost] = React.useState<boolean>(DEFAULT_USE_CUSTOM_SHIPPING_COST);
  const [customShippingCost, setCustomShippingCost] = React.useState<number>(DEFAULT_CUSTOM_SHIPPING_COST);

  const [directPurchaseTargetGM, setDirectPurchaseTargetGM] = React.useState<number>(DEFAULT_DIRECT_PURCHASE_TARGET_GM);
  const [directPurchaseMaterialDiscountPercentage, setDirectPurchaseMaterialDiscountPercentage] = React.useState<number>(DEFAULT_DIRECT_PURCHASE_MATERIAL_DISCOUNT_PERCENTAGE);
  const [directPurchaseSellingPriceDiscount, setDirectPurchaseSellingPriceDiscount] = React.useState<number>(DEFAULT_DIRECT_PURCHASE_PARAMS.sellingPriceDiscountPercentage);
  const [directPurchaseTaxPercentage, setDirectPurchaseTaxPercentage] = React.useState<number>(DEFAULT_DIRECT_PURCHASE_PARAMS.taxPercentage);
  const [directPurchaseReferralFeePercentage, setDirectPurchaseReferralFeePercentage] = React.useState<number>(DEFAULT_DIRECT_PURCHASE_PARAMS.referralFeePercentage);
  const [directPurchaseIncludeShippingInCOGS, setDirectPurchaseIncludeShippingInCOGS] = React.useState<boolean>(DEFAULT_DIRECT_PURCHASE_PARAMS.includeShippingInCOGS || false);
  const [directPurchaseIncludeInstallationInCOGS, setDirectPurchaseIncludeInstallationInCOGS] = React.useState<boolean>(DEFAULT_DIRECT_PURCHASE_PARAMS.includeInstallationInCOGS || true);
  const [directPurchaseIncludeFirstYearAirGuardInCOGS, setDirectPurchaseIncludeFirstYearAirGuardInCOGS] = React.useState<boolean>(DEFAULT_DIRECT_PURCHASE_PARAMS.includeFirstYearAirGuardInCOGS || false);
  const [directPurchaseIncludeUninstallationInCOGS, setDirectPurchaseIncludeUninstallationInCOGS] = React.useState<boolean>(DEFAULT_DIRECT_PURCHASE_PARAMS.includeUninstallationInCOGS || true);

  const [subscriptionTargetGM, setSubscriptionTargetGM] = React.useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.targetGM || 0);
  const [subscriptionSellingPriceDiscount, setSubscriptionSellingPriceDiscount] = React.useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.sellingPriceDiscountPercentage);
  const [subscriptionPeriodMonths, setSubscriptionPeriodMonths] = React.useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.subscriptionPeriodMonths);
  const [subscriptionTaxPercentage, setSubscriptionTaxPercentage] = React.useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.taxPercentage);
  const [subscriptionReferralFeePercentage, setSubscriptionReferralFeePercentage] = React.useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.referralFeePercentage);
  const [subscriptionMaterialDiscountPercentage, setSubscriptionMaterialDiscountPercentage] = React.useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.discountPercentage);
  const [subscriptionPricingDriver, setSubscriptionPricingDriver] = React.useState<'gm' | 'payback'>(DEFAULT_SUBSCRIPTION_PARAMS.pricingDriver || 'payback');
  const [subscriptionTargetPaybackMonths, setSubscriptionTargetPaybackMonths] = React.useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.targetPaybackPeriodMonths || SUBSCRIPTION_PAYBACK_TARGETS[DEFAULT_SUBSCRIPTION_PARAMS.subscriptionPeriodMonths]);

  const [leasingTargetGM, setLeasingTargetGM] = React.useState<number>(DEFAULT_LEASING_TARGET_GM);
  const [leasingSellingPriceDiscount, setLeasingSellingPriceDiscount] = React.useState<number>(DEFAULT_LEASING_PARAMS.sellingPriceDiscountPercentage);
  const [leasingPeriodMonths, setLeasingPeriodMonths] = React.useState<number>(DEFAULT_LEASING_PARAMS.leasingPeriodMonths);
  const [leasingResidualValuePercentage, setLeasingResidualValuePercentage] = React.useState<number>(DEFAULT_LEASING_PARAMS.residualValuePercentage);
  const [leasingInterestRateAnnual, setLeasingInterestRateAnnual] = React.useState<number>(DEFAULT_LEASING_PARAMS.interestRateAnnual);
  const [leasingTaxPercentage, setLeasingTaxPercentage] = React.useState<number>(DEFAULT_LEASING_PARAMS.taxPercentage);
  const [leasingReferralFeePercentage, setLeasingReferralFeePercentage] = React.useState<number>(DEFAULT_LEASING_PARAMS.referralFeePercentage);
  const [leasingMaterialDiscountPercentage, setLeasingMaterialDiscountPercentage] = React.useState<number>(DEFAULT_LEASING_PARAMS.discountPercentage);
  const [leasingDownPaymentPercentage, setLeasingDownPaymentPercentage] = React.useState<number>(DEFAULT_LEASING_PARAMS.downPaymentPercentage || 0);
  const [bundleAirGuardInLease, setBundleAirGuardInLease] = React.useState<boolean>(DEFAULT_LEASING_PARAMS.bundleAirGuardInLease !== undefined ? DEFAULT_LEASING_PARAMS.bundleAirGuardInLease : true);
  const [useNafasBankFinancing, setUseNafasBankFinancing] = React.useState<boolean>(DEFAULT_LEASING_PARAMS.useNafasBankFinancing || DEFAULT_USE_NAFAS_BANK_FINANCING);
  const [nafasBankInterestRateAnnual, setNafasBankInterestRateAnnual] = React.useState<number>(DEFAULT_LEASING_PARAMS.nafasBankInterestRateAnnual || DEFAULT_NAFAS_BANK_INTEREST_RATE);
  const [includeShippingInNafasBankLoan, setIncludeShippingInNafasBankLoan] = React.useState<boolean>(DEFAULT_LEASING_PARAMS.includeShippingInNafasBankLoan || DEFAULT_INCLUDE_SHIPPING_IN_NAFAS_BANK_LOAN);
  const [leasingBuildingType, setLeasingBuildingType] = React.useState<BuildingType>(DEFAULT_LEASING_PARAMS.buildingType || BuildingType.BalancedUse);
  const [leasingOverrideSellingPrice, setLeasingOverrideSellingPrice] = React.useState<number | null>(null);

  const [useCustomInstallationCost, setUseCustomInstallationCost] = React.useState<boolean>(DEFAULT_USE_CUSTOM_INSTALLATION_COST);
  const [customInstallationCost, setCustomInstallationCost] = React.useState<number>(DEFAULT_CUSTOM_INSTALLATION_COST);
  const [useCustomAirGuardCost, setUseCustomAirGuardCost] = React.useState<boolean>(DEFAULT_USE_CUSTOM_AIRGUARD_COST);
  const [customAirGuardCostAnnual, setCustomAirGuardCostAnnual] = React.useState<number>(DEFAULT_CUSTOM_AIRGUARD_COST_ANNUAL);
  const [useCustomUninstallationCost, setUseCustomUninstallationCost] = React.useState<boolean>(DEFAULT_USE_CUSTOM_UNINSTALLATION_COST);
  const [customUninstallationCost, setCustomUninstallationCost] = React.useState<number>(DEFAULT_CUSTOM_UNINSTALLATION_COST);

  const [optOutInstallationCost, setOptOutInstallationCost] = React.useState<boolean>(DEFAULT_COMMON_PARAMS_BASE.optOutInstallationCost || false);
  const [optOutUninstallationCost, setOptOutUninstallationCost] = React.useState<boolean>(DEFAULT_COMMON_PARAMS_BASE.optOutUninstallationCost || false);
  const [optOutAirGuardCost, setOptOutAirGuardCost] = React.useState<boolean>(DEFAULT_COMMON_PARAMS_BASE.optOutAirGuardCost || false);
  
  const [calculatedInstallationCost, setCalculatedInstallationCost] = React.useState<number>(0);
  const [calculatedAirGuardCostAnnual, setCalculatedAirGuardCostAnnual] = React.useState<number>(0);
  const [calculatedUninstallationCost, setCalculatedUninstallationCost] = React.useState<number>(0);

  const [directPurchaseCosts, setDirectPurchaseCosts] = React.useState<CalculatedCosts | null>(null);
  const [subscriptionCosts, setSubscriptionCosts] = React.useState<CalculatedCosts | null>(null);
  const [leasingCosts, setLeasingCosts] = React.useState<CalculatedCosts | null>(null);

  const [envImpactParams, setEnvImpactParams] = React.useState<EnvironmentalImpactParams>(DEFAULT_ENVIRONMENTAL_IMPACT_PARAMS);
  const [envImpactResults, setEnvImpactResults] = React.useState<EnvironmentalImpactResults | null>(null);
  const [autoSyncEnvFactors, setAutoSyncEnvFactors] = React.useState<boolean>(true);
  const [isLoadingReport, setIsLoadingReport] = React.useState<boolean>(false);

  const handleNumericChange = (setter: (value: number) => void, event: React.ChangeEvent<HTMLInputElement>) => {
    setter(parseFloat(event.target.value) || 0);
  };
  const handleSelectChangeForNumeric = (setter: (value: number) => void, event: React.ChangeEvent<HTMLSelectElement>) => {
    setter(parseInt(event.target.value, 10));
  };

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'р.ق' : '$')) : '$';

  const handleProductQuantityChange = React.useCallback((productId: string, quantity: number) => {
    setProductQuantities(prevQuantities => {
      const existingProduct = prevQuantities.find(pq => pq.productId === productId);
      if (existingProduct) {
        return prevQuantities.map(pq =>
          pq.productId === productId ? { ...pq, quantity: Math.max(0, quantity) } : pq
        );
      } else {
        if (quantity > 0) {
            const productExistsInAll = ALL_PRODUCTS.find(p => p.id === productId);
            if (productExistsInAll) {
                 return [...prevQuantities, { productId, quantity: Math.max(0, quantity) }];
            }
        }
        return prevQuantities;
      }
    });
  }, []);

  const handleAddProductToQuote = React.useCallback((productId: string, quantity: number) => {
    if (!productId || quantity <= 0) return;
    setProductQuantities(prevQuantities => {
        const existing = prevQuantities.find(pq => pq.productId === productId);
        if (existing) {
            return prevQuantities.map(pq => pq.productId === productId ? { ...pq, quantity: pq.quantity + quantity } : pq);
        }
        return [...prevQuantities, { productId, quantity }];
    });
  }, []);

  const handleRemoveProductFromQuote = React.useCallback((productId: string) => {
    setProductQuantities(prevQuantities => prevQuantities.map(pq => pq.productId === productId ? {...pq, quantity: 0} : pq).filter(pq => pq.quantity > 0));
  }, []);

  React.useEffect(() => {
    const totalUnits = productQuantities.reduce((sum, pq) => sum + pq.quantity, 0);

    const convertFromUSD = (amountUSD: number) => {
        if (currency === Currency.USD) return amountUSD;
        const rate = EXCHANGE_RATES_FROM_USD[currency];
        return rate ? amountUSD * rate : amountUSD;
    };

    setCalculatedInstallationCost(convertFromUSD(totalUnits * PER_UNIT_INSTALLATION_COST_USD));
    setCalculatedAirGuardCostAnnual(convertFromUSD(totalUnits * PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD));
    setCalculatedUninstallationCost(convertFromUSD(totalUnits * PER_UNIT_UNINSTALLATION_COST_USD));
  }, [productQuantities, currency]);

  React.useEffect(() => {
    const currentTotalCBM = calculateTotalCBM(productQuantities, ALL_PRODUCTS);
    setTotalCalculatedCBM(currentTotalCBM);

    if (useCustomShippingCost) {
      setFinalShippingCost(customShippingCost);
      const dynamicRateInfo = calculateDynamicShippingCost(currentTotalCBM, shipToDestination, incoterm, currency);
      setSelectedShippingRateUSD(dynamicRateInfo.rateUSD);
    } else {
      const { cost: shippingCostValue, rateUSD } = calculateDynamicShippingCost(currentTotalCBM, shipToDestination, incoterm, currency);
      setFinalShippingCost(shippingCostValue);
      setSelectedShippingRateUSD(rateUSD);
    }
  }, [productQuantities, shipToDestination, incoterm, currency, useCustomShippingCost, customShippingCost]);

  React.useEffect(() => {
    setSubscriptionTargetPaybackMonths(SUBSCRIPTION_PAYBACK_TARGETS[subscriptionPeriodMonths] || 12);
  }, [subscriptionPeriodMonths]);

  React.useEffect(() => {
    const year = Math.ceil(leasingPeriodMonths / 12);
    const schedule = LEASING_RESIDUAL_VALUE_SCHEDULES[leasingBuildingType];
    const residualValue = schedule && schedule[year] !== undefined ? schedule[year] : 0;
    
    const maxYearForSchedule = schedule ? Math.max(...Object.keys(schedule).map(Number)) : 0;
    if (year > maxYearForSchedule) {
      setLeasingResidualValuePercentage(0);
    } else {
      setLeasingResidualValuePercentage(residualValue);
    }
  }, [leasingPeriodMonths, leasingBuildingType]);

  const directPurchaseFullInputs: DirectPurchasePricingParams = React.useMemo(() => ({
      currency, cogsPercentage: DEFAULT_COMMON_PARAMS_BASE.cogsPercentage, discountPercentage: 0, taxPercentage: directPurchaseTaxPercentage, referralFeePercentage: directPurchaseReferralFeePercentage, shipToDestination, incoterm, shippingCost: finalShippingCost, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, sellingPriceDiscountPercentage: directPurchaseSellingPriceDiscount, targetGM: directPurchaseTargetGM, materialDiscountPercentage: directPurchaseMaterialDiscountPercentage, includeShippingInCOGS: directPurchaseIncludeShippingInCOGS, includeInstallationInCOGS: directPurchaseIncludeInstallationInCOGS, includeFirstYearAirGuardInCOGS: directPurchaseIncludeFirstYearAirGuardInCOGS, includeUninstallationInCOGS: directPurchaseIncludeUninstallationInCOGS,
  }), [currency, directPurchaseTaxPercentage, directPurchaseReferralFeePercentage, shipToDestination, incoterm, finalShippingCost, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, directPurchaseSellingPriceDiscount, directPurchaseTargetGM, directPurchaseMaterialDiscountPercentage, directPurchaseIncludeShippingInCOGS, directPurchaseIncludeInstallationInCOGS, directPurchaseIncludeFirstYearAirGuardInCOGS, directPurchaseIncludeUninstallationInCOGS]);

  const subscriptionFullInputs: SubscriptionPricingParams = React.useMemo(() => ({
      currency, cogsPercentage: DEFAULT_COMMON_PARAMS_BASE.cogsPercentage, taxPercentage: subscriptionTaxPercentage, discountPercentage: subscriptionMaterialDiscountPercentage, referralFeePercentage: subscriptionReferralFeePercentage, shippingCost: finalShippingCost, shipToDestination, incoterm, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, sellingPriceDiscountPercentage: subscriptionSellingPriceDiscount, subscriptionPeriodMonths, targetGM: subscriptionTargetGM, pricingDriver: subscriptionPricingDriver, targetPaybackPeriodMonths: subscriptionTargetPaybackMonths,
  }), [currency, subscriptionTaxPercentage, subscriptionMaterialDiscountPercentage, subscriptionReferralFeePercentage, finalShippingCost, shipToDestination, incoterm, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, subscriptionSellingPriceDiscount, subscriptionPeriodMonths, subscriptionTargetGM, subscriptionPricingDriver, subscriptionTargetPaybackMonths]);

  const leasingFullInputs: LeasingPricingParams = React.useMemo(() => ({
      currency, cogsPercentage: DEFAULT_COMMON_PARAMS_BASE.cogsPercentage, discountPercentage: leasingMaterialDiscountPercentage, taxPercentage: leasingTaxPercentage, referralFeePercentage: leasingReferralFeePercentage, shippingCost: finalShippingCost, shipToDestination, incoterm, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, sellingPriceDiscountPercentage: leasingSellingPriceDiscount, leasingPeriodMonths, residualValuePercentage: leasingResidualValuePercentage, interestRateAnnual: leasingInterestRateAnnual, downPaymentPercentage: leasingDownPaymentPercentage, targetGM: leasingTargetGM, bundleAirGuardInLease: bundleAirGuardInLease, useNafasBankFinancing: useNafasBankFinancing, nafasBankInterestRateAnnual: nafasBankInterestRateAnnual, includeShippingInNafasBankLoan: includeShippingInNafasBankLoan, buildingType: leasingBuildingType, overrideSellingPrice: leasingOverrideSellingPrice,
  }), [currency, leasingMaterialDiscountPercentage, leasingTaxPercentage, leasingReferralFeePercentage, finalShippingCost, shipToDestination, incoterm, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, leasingSellingPriceDiscount, leasingPeriodMonths, leasingResidualValuePercentage, leasingInterestRateAnnual, leasingDownPaymentPercentage, leasingTargetGM, bundleAirGuardInLease, useNafasBankFinancing, nafasBankInterestRateAnnual, includeShippingInNafasBankLoan, leasingBuildingType, leasingOverrideSellingPrice]);

  React.useEffect(() => {
    const dpCosts = calculateDirectPurchaseCosts(productQuantities, directPurchaseFullInputs, ALL_PRODUCTS);
    setDirectPurchaseCosts(dpCosts);
    
    const subCosts = calculateSubscriptionCosts(productQuantities, subscriptionFullInputs, ALL_PRODUCTS);
    setSubscriptionCosts(subCosts);
  }, [productQuantities, directPurchaseFullInputs, subscriptionFullInputs]);

  React.useEffect(() => {
    // Leasing calculation depends on direct purchase, so it gets its own effect.
    if (directPurchaseCosts) {
        const leaseCosts = calculateLeasingCosts(productQuantities, leasingFullInputs, ALL_PRODUCTS, directPurchaseCosts);
        setLeasingCosts(leaseCosts);
    } else {
        setLeasingCosts(null); // Clear leasing costs if DP costs are not available
    }
  }, [productQuantities, leasingFullInputs, directPurchaseCosts]);


   React.useEffect(() => {
    setEnvImpactResults(calculateEnvironmentalImpact(envImpactParams));
  }, [envImpactParams]);

  React.useEffect(() => {
    if (autoSyncEnvFactors) {
      const factors = LOCATION_SPECIFIC_ENERGY_FACTORS[shipToDestination];
      if (factors) {
        setEnvImpactParams(prev => ({
          ...prev,
          energyCost_per_kWh: factors.energyCost_per_kWh,
          energyToCarbonFactor_kgCO2e_per_kWh: factors.energyToCarbonFactor_kgCO2e_per_kWh,
        }));
      }
    }
  }, [shipToDestination, autoSyncEnvFactors]);

  const handleEnvImpactParamsChange = React.useCallback(<K extends keyof EnvironmentalImpactParams>(
    paramName: K,
    value: EnvironmentalImpactParams[K]
  ) => {
    setEnvImpactParams(prev => ({ ...prev, [paramName]: value }));
  }, []);

  const handleGenerateReport = React.useCallback(async () => {
    setIsLoadingReport(true);
    const reportData: ReportData = {
      projectName, generationDate: new Date().toLocaleDateString('en-CA'), currency, productQuantities: productQuantities.filter(pq => pq.quantity > 0), allProducts: ALL_PRODUCTS,
      commonFinancialParams: { currency, shipToDestination, incoterm, optOutInstallationCost, optOutUninstallationCost, optOutAirGuardCost },
      calculatedShippingDetails: { totalCBM: totalCalculatedCBM, selectedRateUSD: selectedShippingRateUSD, finalShippingCost, wasCustomShippingCost: useCustomShippingCost },
      directPurchaseInputs: directPurchaseFullInputs,
      subscriptionInputs: { ...subscriptionFullInputs, periodMonths: subscriptionPeriodMonths, targetPaybackPeriod: subscriptionPricingDriver === 'payback' ? subscriptionTargetPaybackMonths : 'N/A' },
      leasingInputs: { ...leasingFullInputs, periodMonths: leasingPeriodMonths },
      directPurchaseResults: directPurchaseCosts, subscriptionResults: subscriptionCosts, leasingResults: leasingCosts,
      aiRecommendationContent: null, aiRecommendationGroundingSources: [], environmentalImpactParams: envImpactParams, environmentalImpactResults: envImpactResults,
    };
    try {
      generatePdfReport(reportData);
    } catch (error) {
      console.error("PDF generation failed:", error);
      alert("Failed to generate PDF. Check the console for details.");
    } finally {
      setIsLoadingReport(false);
    }
  }, [
    projectName, currency, productQuantities, shipToDestination, incoterm, optOutInstallationCost, optOutUninstallationCost, optOutAirGuardCost, totalCalculatedCBM,
    selectedShippingRateUSD, finalShippingCost, useCustomShippingCost, directPurchaseFullInputs, subscriptionFullInputs, leasingFullInputs, directPurchaseCosts,
    subscriptionCosts, leasingCosts, envImpactParams, envImpactResults, subscriptionPeriodMonths, leasingPeriodMonths, subscriptionPricingDriver, subscriptionTargetPaybackMonths
  ]);
  
  const [activeInputTab, setActiveInputTab] = React.useState('directPurchase');

  const renderInputsForModel = (modelId: string) => {
    switch(modelId) {
      case 'directPurchase':
        return (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4 pt-2">
            <Input label="Target GM (%)" type="number" value={directPurchaseTargetGM} onChange={e => handleNumericChange(setDirectPurchaseTargetGM, e)} helperText="Set target gross margin. Use 0 to calculate from standard market price." />
            <Input label="Material Discount (%)" type="number" value={directPurchaseMaterialDiscountPercentage} onChange={e => handleNumericChange(setDirectPurchaseMaterialDiscountPercentage, e)} helperText="Discount from supplier on material costs." />
            <Input label="Selling Price Discount (%)" type="number" value={directPurchaseSellingPriceDiscount} onChange={e => handleNumericChange(setDirectPurchaseSellingPriceDiscount, e)} helperText="Discount for the end customer on the final selling price." />
            <Input label="Tax (%)" type="number" value={directPurchaseTaxPercentage} onChange={e => handleNumericChange(setDirectPurchaseTaxPercentage, e)} helperText="Sales tax or VAT applied to the final price." />
            <Input label="Referral Fee (%)" type="number" value={directPurchaseReferralFeePercentage} onChange={e => handleNumericChange(setDirectPurchaseReferralFeePercentage, e)} helperText="Commission paid to partners, calculated on selling price." />
            <div className="col-span-full grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 mt-4 border-t border-[color:var(--theme-border-secondary)]">
                <Checkbox id="dp-ship-cogs" label="Include Shipping in COGS" checked={directPurchaseIncludeShippingInCOGS} onChange={e => setDirectPurchaseIncludeShippingInCOGS(e.target.checked)} helperText="Adds shipping to cost of goods sold for GM calculation." />
                <Checkbox id="dp-install-cogs" label="Include Installation in COGS" checked={directPurchaseIncludeInstallationInCOGS} onChange={e => setDirectPurchaseIncludeInstallationInCOGS(e.target.checked)} helperText="Adds installation to cost of goods sold for GM calculation." />
                <Checkbox id="dp-airguard-cogs" label="Include 1yr AirGuard in COGS" checked={directPurchaseIncludeFirstYearAirGuardInCOGS} onChange={e => setDirectPurchaseIncludeFirstYearAirGuardInCOGS(e.target.checked)} helperText="Adds 1yr AirGuard service to COGS for GM calculation." />
                <Checkbox id="dp-uninstall-cogs" label="Include Uninstallation in COGS" checked={directPurchaseIncludeUninstallationInCOGS} onChange={e => setDirectPurchaseIncludeUninstallationInCOGS(e.target.checked)} helperText="Adds uninstallation to cost of goods sold for GM calculation." />
            </div>
          </div>
        );
      case 'subscription':
        return (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4 pt-2">
             <Select label="Pricing Driver" options={[{value: 'payback', label: 'Target Payback'}, {value: 'gm', label: 'Target GM'}]} value={subscriptionPricingDriver} onChange={e => setSubscriptionPricingDriver(e.target.value as 'gm' | 'payback')} helperText="Price based on payback period or target gross margin." />
            {subscriptionPricingDriver === 'gm' ? 
              <Input label="Target GM (%)" type="number" value={subscriptionTargetGM} onChange={e => handleNumericChange(setSubscriptionTargetGM, e)} helperText="Desired profit margin over the subscription term." /> :
              <Input label="Target Payback (Months)" type="number" value={subscriptionTargetPaybackMonths} onChange={e => handleNumericChange(setSubscriptionTargetPaybackMonths, e)} helperText="Months to recoup upfront hardware & setup costs." />
            }
            <Select label="Period" options={SUBSCRIPTION_PERIOD_SELECT_OPTIONS} value={subscriptionPeriodMonths} onChange={e => handleSelectChangeForNumeric(setSubscriptionPeriodMonths, e)} helperText="Length of the subscription contract." />
            <Input label="Material Discount (%)" type="number" value={subscriptionMaterialDiscountPercentage} onChange={e => handleNumericChange(setSubscriptionMaterialDiscountPercentage, e)} helperText="Discount from supplier on material costs." />
            <Input label="Selling Price Discount (%)" type="number" value={subscriptionSellingPriceDiscount} onChange={e => handleNumericChange(setSubscriptionSellingPriceDiscount, e)} helperText="Discount on the monthly subscription price." />
            <Input label="Tax (%)" type="number" value={subscriptionTaxPercentage} onChange={e => handleNumericChange(setSubscriptionTaxPercentage, e)} helperText="Tax applied to the monthly subscription price." />
            <Input label="Referral Fee (%)" type="number" value={subscriptionReferralFeePercentage} onChange={e => handleNumericChange(setSubscriptionReferralFeePercentage, e)} helperText="Commission on the subscription price, paid over the term." />
          </div>
        );
      case 'leasing':
        return (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4 pt-2">
            <Select label="Building Type" options={BUILDING_TYPE_OPTIONS} value={leasingBuildingType} onChange={e => setLeasingBuildingType(e.target.value as BuildingType)} helperText="Determines asset depreciation and residual value schedule." />
            <Select label="Period" options={LEASING_PERIOD_SELECT_OPTIONS} value={leasingPeriodMonths} onChange={e => handleSelectChangeForNumeric(setLeasingPeriodMonths, e)} helperText="Length of the lease contract in months." />
            <Select label="Down Payment (%)" options={DOWN_PAYMENT_OPTIONS} value={leasingDownPaymentPercentage} onChange={e => handleSelectChangeForNumeric(setLeasingDownPaymentPercentage, e)} helperText="Client's upfront payment, % of asset value." />
            <Input label="Target GM (%)" type="number" value={leasingTargetGM} onChange={e => handleNumericChange(setLeasingTargetGM, e)} helperText="DEPRECATED: Lease price is now based on DP GM. Kept for reference." disabled />
            <Input label="Nafas Interest to Client (% Ann.)" type="number" value={leasingInterestRateAnnual} onChange={e => handleNumericChange(setLeasingInterestRateAnnual, e)} helperText="Annual interest rate charged to the client on financed amount." />
            <Input label="Residual Value (%)" type="number" value={leasingResidualValuePercentage} onChange={e => handleNumericChange(setLeasingResidualValuePercentage, e)} helperText="Auto-updates on period/type change. Value at lease end."/>
            <Input label="Tax (%)" type="number" value={leasingTaxPercentage} onChange={e => handleNumericChange(setLeasingTaxPercentage, e)} helperText="Tax applied to client's monthly lease payments." />
            <Input label="Referral Fee (%)" type="number" value={leasingReferralFeePercentage} onChange={e => handleNumericChange(setLeasingReferralFeePercentage, e)} helperText="Commission paid on the lease value." />
            <Input label="Material Discount (%)" type="number" value={leasingMaterialDiscountPercentage} onChange={e => handleNumericChange(setLeasingMaterialDiscountPercentage, e)} helperText="Discount from supplier on material costs." />
            <div className="col-span-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 mt-4 border-t border-[color:var(--theme-border-secondary)]">
                <Checkbox label="Bundle AirGuard in Lease" checked={bundleAirGuardInLease} onChange={e => setBundleAirGuardInLease(e.target.checked)} helperText="Include annual AirGuard service in the lease payments." />
                <Checkbox label="Use Nafas Bank Financing" checked={useNafasBankFinancing} onChange={e => setUseNafasBankFinancing(e.target.checked)} helperText="Model assumes Nafas secures a bank loan to cover hardware costs." />
                {useNafasBankFinancing && <>
                    <Input label="Nafas Bank Interest (% Ann.)" type="number" value={nafasBankInterestRateAnnual} onChange={e => handleNumericChange(setNafasBankInterestRateAnnual, e)} helperText="Interest rate Nafas pays to its bank for the loan." />
                    <Checkbox label="Include Shipping in Loan" checked={includeShippingInNafasBankLoan} onChange={e => setIncludeShippingInNafasBankLoan(e.target.checked)} helperText="Include Nafas's shipping cost in the bank loan principal." />
                </>}
            </div>
          </div>
        );
      default: return null;
    }
  };

  return (
    <div className="min-h-screen w-full bg-[color:var(--theme-bg-main)]">
      <main className="page-container">
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8 pb-4 border-b border-[color:var(--theme-border-primary)]">
            <div className="w-full sm:w-auto">
              <h1 className="text-xl font-medium text-[color:var(--theme-text-primary)]">Nafas Pricing & Strategy Hub</h1>
              <input 
                  type="text" 
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Enter Project Name..."
                  className="text-sm bg-transparent focus:outline-none w-full text-[color:var(--theme-text-secondary)] mt-1"
              />
            </div>
            <Button onClick={handleGenerateReport} isLoading={isLoadingReport} variant="primary" size="md" className="flex-shrink-0">
              {isLoadingReport ? 'Generating...' : 'Generate Report'}
            </Button>
        </header>

        <div className="space-y-4">
          <CollapsibleSection title="Product Configuration" isExpanded={openSections.products} onToggle={() => toggleSection('products')}>
              <p className="text-sm text-[color:var(--theme-text-secondary)] mb-6 -mt-2">
                Start by building a quote. Select products from various categories and specify quantities. This list will form the basis for all financial calculations.
              </p>
              <div className="space-y-6">
                <ProductAdder categorizedProducts={PRODUCT_CATEGORIES_DATA} onProductAdd={handleAddProductToQuote} />
                <SelectedProductsTable productQuantities={productQuantities} allProducts={ALL_PRODUCTS} currency={currency} onQuantityChange={handleProductQuantityChange} onRemoveProduct={handleRemoveProductFromQuote} />
              </div>
          </CollapsibleSection>
            
          <CollapsibleSection title="Global Financial & Service Parameters" isExpanded={openSections.financials} onToggle={() => toggleSection('financials')}>
                <p className="text-sm text-[color:var(--theme-text-secondary)] mb-6 -mt-2">
                  Define project-wide financial settings. These parameters, such as currency, shipping, and service costs, apply globally across all pricing models.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <Select label="Currency" id="currency-select" options={CURRENCY_OPTIONS} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}/>
                  <Select label="Ship To" id="ship-to-select" options={SHIP_TO_OPTIONS} value={shipToDestination} onChange={(e) => setShipToDestination(e.target.value as ShipToDestination)}/>
                  <Select label="Incoterm" id="incoterm-select" options={INCOTERM_OPTIONS} value={incoterm} onChange={(e) => setIncoterm(e.target.value as Incoterm)}/>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-[color:var(--theme-text-secondary)]">Calculated Shipping Cost</label>
                    <div className="p-2 border border-[color:var(--theme-border-input)] rounded-md bg-[color:var(--theme-bg-card-secondary)]">
                         <p className="text-sm font-medium">{currencySymbol}{finalShippingCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                    </div>
                  </div>
                </div>
                <div className="pt-4 mt-4 border-t border-[color:var(--theme-border-secondary)]">
                  <Checkbox id="use-custom-shipping" label="Override calculated shipping cost" checked={useCustomShippingCost} onChange={e => setUseCustomShippingCost(e.target.checked)} />
                  {useCustomShippingCost && <div className="mt-2 pl-6"><Input id="custom-shipping-cost" label="Custom Shipping Cost" type="number" value={customShippingCost} onChange={e => handleNumericChange(setCustomShippingCost, e)} helperText="Enter a total fixed shipping cost." /></div>}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 mt-4 border-t border-[color:var(--theme-border-secondary)]">
                    <div>
                        <Checkbox id="opt-out-install" label="Opt-Out Installation" checked={optOutInstallationCost} onChange={e => setOptOutInstallationCost(e.target.checked)} helperText="If unchecked, cost is calculated per unit or set manually below."/>
                        {!optOutInstallationCost && (
                            <div className="pl-6 mt-2 space-y-3">
                                {!useCustomInstallationCost && (
                                <div>
                                    <label className="block text-xs font-medium mb-1 text-[color:var(--theme-text-secondary)]">Calculated Total Cost</label>
                                    <div className="p-2 border border-[color:var(--theme-border-input)] rounded-md bg-[color:var(--theme-bg-card-secondary)]">
                                        <p className="text-sm font-medium">{currencySymbol}{calculatedInstallationCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                                    </div>
                                </div>
                                )}
                                <div>
                                    <Checkbox id="use-custom-install" label="Use Custom Cost" checked={useCustomInstallationCost} onChange={e => setUseCustomInstallationCost(e.target.checked)}/>
                                    {useCustomInstallationCost && (
                                        <div className="mt-2">
                                            <Input label="Custom Total Cost" type="number" value={customInstallationCost} onChange={e => handleNumericChange(setCustomInstallationCost, e)} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                     <div>
                        <Checkbox id="opt-out-airguard" label="Opt-Out AirGuard" checked={optOutAirGuardCost} onChange={e => setOptOutAirGuardCost(e.target.checked)} helperText="If unchecked, cost is calculated per unit or set manually below."/>
                        {!optOutAirGuardCost && (
                             <div className="pl-6 mt-2 space-y-3">
                                {!useCustomAirGuardCost && (
                                <div>
                                    <label className="block text-xs font-medium mb-1 text-[color:var(--theme-text-secondary)]">Calculated Total Annual Cost</label>
                                    <div className="p-2 border border-[color:var(--theme-border-input)] rounded-md bg-[color:var(--theme-bg-card-secondary)]">
                                        <p className="text-sm font-medium">{currencySymbol}{calculatedAirGuardCostAnnual.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                                    </div>
                                </div>
                                )}
                                <div>
                                    <Checkbox id="use-custom-airguard" label="Use Custom Cost" checked={useCustomAirGuardCost} onChange={e => setUseCustomAirGuardCost(e.target.checked)}/>
                                    {useCustomAirGuardCost && (
                                        <div className="mt-2">
                                            <Input label="Custom Total Annual Cost" type="number" value={customAirGuardCostAnnual} onChange={e => handleNumericChange(setCustomAirGuardCostAnnual, e)} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                     <div>
                        <Checkbox id="opt-out-uninstall" label="Opt-Out Uninstallation" checked={optOutUninstallationCost} onChange={e => setOptOutUninstallationCost(e.target.checked)} helperText="If unchecked, cost is calculated per unit or set manually below."/>
                        {!optOutUninstallationCost && (
                            <div className="pl-6 mt-2 space-y-3">
                                {!useCustomUninstallationCost && (
                                <div>
                                    <label className="block text-xs font-medium mb-1 text-[color:var(--theme-text-secondary)]">Calculated Total Cost</label>
                                    <div className="p-2 border border-[color:var(--theme-border-input)] rounded-md bg-[color:var(--theme-bg-card-secondary)]">
                                        <p className="text-sm font-medium">{currencySymbol}{calculatedUninstallationCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                                    </div>
                                </div>
                                )}
                                <div>
                                    <Checkbox id="use-custom-uninstall" label="Use Custom Cost" checked={useCustomUninstallationCost} onChange={e => setUseCustomUninstallationCost(e.target.checked)}/>
                                    {useCustomUninstallationCost && (
                                        <div className="mt-2">
                                            <Input label="Custom Total Cost" type="number" value={customUninstallationCost} onChange={e => handleNumericChange(setCustomUninstallationCost, e)} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
          </CollapsibleSection>

          <CollapsibleSection title="Pricing Model Parameters" isExpanded={openSections.models} onToggle={() => toggleSection('models')}>
            <p className="text-sm text-[color:var(--theme-text-secondary)] mb-6 -mt-2">
                Adjust the specific variables for each pricing model. Select a model tab to fine-tune its parameters, like target margins, discounts, and financing options.
            </p>
            <TabsComponent tabs={pricingModelTabs} activeTab={activeInputTab} onTabClick={setActiveInputTab} className="mb-4"/>
            {renderInputsForModel(activeInputTab)}
          </CollapsibleSection>
        </div>

        <div className="mt-12 pt-8 border-t border-[color:var(--theme-border-primary)]">
            <h2 className="text-2xl font-medium mb-6 text-center">Financial & Impact Analysis</h2>
            <TabsComponent tabs={resultsTabs} activeTab={activeResultsTab} onTabClick={setActiveResultsTab} className="mb-6"/>
            
            <div className="mt-6">
              {activeResultsTab === 'directPurchase' && <DirectPurchaseResultsView costs={directPurchaseCosts} currency={currency} productQuantities={productQuantities} allProducts={ALL_PRODUCTS} modelType='directPurchase' directPurchaseInputs={directPurchaseFullInputs} />}
              {activeResultsTab === 'subscription' && <SubscriptionResultsView costs={subscriptionCosts} currency={currency} productQuantities={productQuantities} allProducts={ALL_PRODUCTS} modelType='subscription' subscriptionPeriodMonths={subscriptionPeriodMonths} pricingDriver={subscriptionPricingDriver} targetGM={subscriptionTargetGM} targetPaybackPeriodMonths={subscriptionTargetPaybackMonths} />}
              {activeResultsTab === 'leasing' && <LeasingResultsView costs={leasingCosts} currency={currency} productQuantities={productQuantities} allProducts={ALL_PRODUCTS} modelType='leasing' leasingParams={leasingFullInputs} leasingOverrideSellingPrice={leasingOverrideSellingPrice} onSetLeasingOverrideSellingPrice={setLeasingOverrideSellingPrice} />}
              {activeResultsTab === 'environmentalImpact' && (
                <EnvironmentalImpactView
                  params={envImpactParams}
                  results={envImpactResults}
                  onParamsChange={handleEnvImpactParamsChange}
                  currency={currency}
                  subscriptionCosts={subscriptionCosts}
                  shipToDestination={shipToDestination}
                  autoSyncEnvFactors={autoSyncEnvFactors}
                  setAutoSyncEnvFactors={setAutoSyncEnvFactors}
                />
              )}
            </div>
        </div>
      </main>
    </div>
  );
};

export default App;
