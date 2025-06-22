
import React, { useState, useEffect, useCallback } from 'react';
import { TabsComponent } from './components/common/TabsComponent';
// import { RiskProfileView } from './components/views/RiskProfileView'; // Removed
import { DirectPurchaseResultsView } from './components/views/DirectPurchaseView';
import { SubscriptionResultsView } from './components/views/SubscriptionView';
import { LeasingResultsView } from './components/views/LeasingView';
import { BankLeasingResultsView } from './components/views/BankLeasingView';
import { EnvironmentalImpactView } from './components/views/EnvironmentalImpactView';
import { Button } from './components/common/Button';
import { Card } from './components/common/Card';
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
  CommonPricingParamsBase,
  DirectPurchasePricingParams,
  SubscriptionPricingParams,
  LeasingPricingParams,
  BankLeasingPricingParams,
  ShipToDestination,
  Incoterm,
  ReportData,
  EnvironmentalImpactParams,
  EnvironmentalImpactResults,
  ExistingFilterType,
  AHUDetail,
  GenerateContentResponseData, // Added for AI response type
} from './types';
import {
  ALL_PRODUCTS,
  PRODUCT_CATEGORIES_DATA,
  DEFAULT_COMMON_PARAMS_BASE,
  DEFAULT_DIRECT_PURCHASE_PARAMS,
  DEFAULT_SUBSCRIPTION_PARAMS,
  DEFAULT_LEASING_PARAMS,
  DEFAULT_BANK_LEASING_PARAMS,
  CURRENCY_OPTIONS,
  DEFAULT_ENVIRONMENTAL_IMPACT_PARAMS,
  EXISTING_FILTER_OPTIONS,
  LOCATION_SPECIFIC_ENERGY_FACTORS,
  DEFAULT_DIRECT_PURCHASE_TARGET_GM,
  DEFAULT_DIRECT_PURCHASE_MATERIAL_DISCOUNT_PERCENTAGE,
  DEFAULT_SUBSCRIPTION_TARGET_GM,
  DEFAULT_LEASING_TARGET_GM,
  DEFAULT_BANK_LEASING_TARGET_GM,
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
  SHIPPING_RATES,
  SUBSCRIPTION_PERIOD_SELECT_OPTIONS,
  LEASING_PERIOD_SELECT_OPTIONS,
  DOWN_PAYMENT_OPTIONS,
  PER_UNIT_INSTALLATION_COST_USD,
  PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD,
  PER_UNIT_UNINSTALLATION_COST_USD,
  EXCHANGE_RATES_FROM_USD,
  SUBSCRIPTION_PAYBACK_TARGETS,
  LEASING_RESIDUAL_VALUE_MAP, 
} from './constants';
import {
  calculateDirectPurchaseCosts,
  calculateSubscriptionCosts,
  calculateLeasingCosts,
  calculateBankLeasingCosts,
  calculateTotalCBM,
  calculateDynamicShippingCost
} from './services/pricingService';
import { generatePdfReport } from './services/pdfReportService';
import { calculateEnvironmentalImpact } from './services/environmentalImpactService';
import { generateRiskProfile } from './services/geminiService'; // Added for AI generation

const App: React.FC = () => {
  const pricingModelTabs: Tab[] = [ 
    { id: 'directPurchase', label: 'Direct Purchase' },
    { id: 'subscription', label: 'Subscription' },
    { id: 'leasing', label: 'In-House Leasing' },
    { id: 'bankLeasing', label: 'Bank/3rd Party Leasing' },
  ];

  const mainTabs: Tab[] = [
    { id: 'pricingModels', label: 'Pricing Models & Configuration' },
    { id: 'environmentalImpact', label: 'Environmental Impact' },
    // { id: 'riskProfile', label: 'Risk Profile (AI)' }, // Removed
  ];
  const [activeMainTab, setActiveMainTab] = useState<string>(mainTabs[0].id);
  const [expandedModelId, setExpandedModelId] = useState<string>(pricingModelTabs[0].id);


  const [projectName, setProjectName] = useState<string>("Untitled Nafas Project");
  const [productQuantities, setProductQuantities] = useState<ProductQuantity[]>(
    ALL_PRODUCTS.map(p => ({ productId: p.id, quantity: 0 }))
  );

  const [currency, setCurrency] = useState<Currency>(DEFAULT_COMMON_PARAMS_BASE.currency);
  const [shipToDestination, setShipToDestination] = useState<ShipToDestination>(DEFAULT_COMMON_PARAMS_BASE.shipToDestination);
  const [incoterm, setIncoterm] = useState<Incoterm>(DEFAULT_COMMON_PARAMS_BASE.incoterm);

  const [totalCalculatedCBM, setTotalCalculatedCBM] = useState<number>(0);
  const [finalShippingCost, setFinalShippingCost] = useState<number>(0);
  const [selectedShippingRateUSD, setSelectedShippingRateUSD] = useState<number>(0);
  const [useCustomShippingCost, setUseCustomShippingCost] = useState<boolean>(DEFAULT_USE_CUSTOM_SHIPPING_COST);
  const [customShippingCost, setCustomShippingCost] = useState<number>(DEFAULT_CUSTOM_SHIPPING_COST);


  // Direct Purchase
  const [directPurchaseTargetGM, setDirectPurchaseTargetGM] = useState<number>(DEFAULT_DIRECT_PURCHASE_TARGET_GM);
  const [directPurchaseMaterialDiscountPercentage, setDirectPurchaseMaterialDiscountPercentage] = useState<number>(DEFAULT_DIRECT_PURCHASE_MATERIAL_DISCOUNT_PERCENTAGE);
  const [directPurchaseSellingPriceDiscount, setDirectPurchaseSellingPriceDiscount] = useState<number>(DEFAULT_DIRECT_PURCHASE_PARAMS.sellingPriceDiscountPercentage);
  const [directPurchaseTaxPercentage, setDirectPurchaseTaxPercentage] = useState<number>(DEFAULT_DIRECT_PURCHASE_PARAMS.taxPercentage);
  const [directPurchaseReferralFeePercentage, setDirectPurchaseReferralFeePercentage] = useState<number>(DEFAULT_DIRECT_PURCHASE_PARAMS.referralFeePercentage);
  const [directPurchaseIncludeShippingInCOGS, setDirectPurchaseIncludeShippingInCOGS] = useState<boolean>(DEFAULT_DIRECT_PURCHASE_PARAMS.includeShippingInCOGS || false);
  const [directPurchaseIncludeInstallationInCOGS, setDirectPurchaseIncludeInstallationInCOGS] = useState<boolean>(DEFAULT_DIRECT_PURCHASE_PARAMS.includeInstallationInCOGS || true);
  const [directPurchaseIncludeFirstYearAirGuardInCOGS, setDirectPurchaseIncludeFirstYearAirGuardInCOGS] = useState<boolean>(DEFAULT_DIRECT_PURCHASE_PARAMS.includeFirstYearAirGuardInCOGS || false);
  const [directPurchaseIncludeUninstallationInCOGS, setDirectPurchaseIncludeUninstallationInCOGS] = useState<boolean>(DEFAULT_DIRECT_PURCHASE_PARAMS.includeUninstallationInCOGS || true);


  // Subscription
  const [subscriptionTargetGM, setSubscriptionTargetGM] = useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.targetGM || 0);
  const [subscriptionSellingPriceDiscount, setSubscriptionSellingPriceDiscount] = useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.sellingPriceDiscountPercentage);
  const [subscriptionPeriodMonths, setSubscriptionPeriodMonths] = useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.subscriptionPeriodMonths);
  const [subscriptionTaxPercentage, setSubscriptionTaxPercentage] = useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.taxPercentage);
  const [subscriptionReferralFeePercentage, setSubscriptionReferralFeePercentage] = useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.referralFeePercentage);
  const [subscriptionMaterialDiscountPercentage, setSubscriptionMaterialDiscountPercentage] = useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.discountPercentage);
  const [subscriptionPricingDriver, setSubscriptionPricingDriver] = useState<'gm' | 'payback'>(DEFAULT_SUBSCRIPTION_PARAMS.pricingDriver || 'payback');
  const [subscriptionTargetPaybackMonths, setSubscriptionTargetPaybackMonths] = useState<number>(DEFAULT_SUBSCRIPTION_PARAMS.targetPaybackPeriodMonths || SUBSCRIPTION_PAYBACK_TARGETS[DEFAULT_SUBSCRIPTION_PARAMS.subscriptionPeriodMonths]);


  // In-House Leasing
  const [leasingTargetGM, setLeasingTargetGM] = useState<number>(DEFAULT_LEASING_TARGET_GM);
  const [leasingSellingPriceDiscount, setLeasingSellingPriceDiscount] = useState<number>(DEFAULT_LEASING_PARAMS.sellingPriceDiscountPercentage);
  const [leasingPeriodMonths, setLeasingPeriodMonths] = useState<number>(DEFAULT_LEASING_PARAMS.leasingPeriodMonths);
  const [leasingResidualValuePercentage, setLeasingResidualValuePercentage] = useState<number>(DEFAULT_LEASING_PARAMS.residualValuePercentage);
  const [leasingInterestRateAnnual, setLeasingInterestRateAnnual] = useState<number>(DEFAULT_LEASING_PARAMS.interestRateAnnual);
  const [leasingTaxPercentage, setLeasingTaxPercentage] = useState<number>(DEFAULT_LEASING_PARAMS.taxPercentage);
  const [leasingReferralFeePercentage, setLeasingReferralFeePercentage] = useState<number>(DEFAULT_LEASING_PARAMS.referralFeePercentage);
  const [leasingMaterialDiscountPercentage, setLeasingMaterialDiscountPercentage] = useState<number>(DEFAULT_LEASING_PARAMS.discountPercentage);
  const [leasingDownPaymentPercentage, setLeasingDownPaymentPercentage] = useState<number>(DEFAULT_LEASING_PARAMS.downPaymentPercentage || 0);
  const [bundleAirGuardInLease, setBundleAirGuardInLease] = useState<boolean>(DEFAULT_LEASING_PARAMS.bundleAirGuardInLease !== undefined ? DEFAULT_LEASING_PARAMS.bundleAirGuardInLease : true);


  // Bank/Third Party Leasing
  const [bankLeasingTargetGM, setBankLeasingTargetGM] = useState<number>(DEFAULT_BANK_LEASING_TARGET_GM);
  const [bankLeasingTaxPercentage, setBankLeasingTaxPercentage] = useState<number>(DEFAULT_BANK_LEASING_PARAMS.taxPercentage);
  const [bankLeasingReferralFeePercentage, setBankLeasingReferralFeePercentage] = useState<number>(DEFAULT_BANK_LEASING_PARAMS.referralFeePercentage);
  const [bankLeasingMaterialDiscountPercentage, setBankLeasingMaterialDiscountPercentage] = useState<number>(DEFAULT_BANK_LEASING_PARAMS.discountPercentage);
  const [bankLeasingDownPaymentPercentage, setBankLeasingDownPaymentPercentage] = useState<number>(DEFAULT_BANK_LEASING_PARAMS.downPaymentPercentage || 0);

  // Custom Costs States
  const [useCustomInstallationCost, setUseCustomInstallationCost] = useState<boolean>(DEFAULT_USE_CUSTOM_INSTALLATION_COST);
  const [customInstallationCost, setCustomInstallationCost] = useState<number>(DEFAULT_CUSTOM_INSTALLATION_COST);
  // useCustomMaintenanceCost and customMaintenanceCost removed
  const [useCustomAirGuardCost, setUseCustomAirGuardCost] = useState<boolean>(DEFAULT_USE_CUSTOM_AIRGUARD_COST);
  const [customAirGuardCostAnnual, setCustomAirGuardCostAnnual] = useState<number>(DEFAULT_CUSTOM_AIRGUARD_COST_ANNUAL);
  const [useCustomUninstallationCost, setUseCustomUninstallationCost] = useState<boolean>(DEFAULT_USE_CUSTOM_UNINSTALLATION_COST);
  const [customUninstallationCost, setCustomUninstallationCost] = useState<number>(DEFAULT_CUSTOM_UNINSTALLATION_COST);

  // Opt-out states
  const [optOutInstallationCost, setOptOutInstallationCost] = useState<boolean>(DEFAULT_COMMON_PARAMS_BASE.optOutInstallationCost || false);
  // optOutMaintenanceCost removed
  const [optOutUninstallationCost, setOptOutUninstallationCost] = useState<boolean>(DEFAULT_COMMON_PARAMS_BASE.optOutUninstallationCost || false);
  const [optOutAirGuardCost, setOptOutAirGuardCost] = useState<boolean>(DEFAULT_COMMON_PARAMS_BASE.optOutAirGuardCost || false);


  const [directPurchaseCosts, setDirectPurchaseCosts] = useState<CalculatedCosts | null>(null);
  const [subscriptionCosts, setSubscriptionCosts] = useState<CalculatedCosts | null>(null);
  const [leasingCosts, setLeasingCosts] = useState<CalculatedCosts | null>(null);
  const [bankLeasingCosts, setBankLeasingCosts] = useState<CalculatedCosts | null>(null);

  // const [aiGeneratedRiskProfile, setAiGeneratedRiskProfile] = useState<string | null>(null); // Removed

  const [envImpactParams, setEnvImpactParams] = useState<EnvironmentalImpactParams>(DEFAULT_ENVIRONMENTAL_IMPACT_PARAMS);
  const [envImpactResults, setEnvImpactResults] = useState<EnvironmentalImpactResults | null>(null);
  const [autoSyncEnvFactors, setAutoSyncEnvFactors] = useState<boolean>(true);
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(false); // Added for PDF report loading

  const handleNumericChange = (setter: (value: number) => void, event: React.ChangeEvent<HTMLInputElement>) => {
    setter(parseFloat(event.target.value) || 0);
  };
  const handleSelectChangeForNumeric = (setter: (value: number) => void, event: React.ChangeEvent<HTMLSelectElement>) => {
    setter(parseInt(event.target.value, 10));
  };
  const handleCheckboxChange = (setter: (value: boolean) => void, event: React.ChangeEvent<HTMLInputElement>) => {
    setter(event.target.checked);
  };
  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';
  const exchangeRate = EXCHANGE_RATES_FROM_USD[currency] || 1;
  const totalUnits = productQuantities.reduce((sum, pq) => sum + pq.quantity, 0);


  const handleProductQuantityChange = useCallback((productId: string, quantity: number) => {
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

  const handleAddProductToQuote = useCallback((productId: string, quantity: number) => {
    if (!productId || quantity <= 0) return;
    setProductQuantities(prevQuantities => {
        const existing = prevQuantities.find(pq => pq.productId === productId);
        if (existing) {
            return prevQuantities.map(pq => pq.productId === productId ? { ...pq, quantity: pq.quantity + quantity } : pq);
        }
        return [...prevQuantities, { productId, quantity }];
    });
  }, []);

  const handleRemoveProductFromQuote = useCallback((productId: string) => {
    setProductQuantities(prevQuantities => prevQuantities.map(pq => pq.productId === productId ? {...pq, quantity: 0} : pq).filter(pq => pq.quantity > 0));
  }, []);


  useEffect(() => {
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

  useEffect(() => {
    // Update default target payback period when subscription period changes
    setSubscriptionTargetPaybackMonths(SUBSCRIPTION_PAYBACK_TARGETS[subscriptionPeriodMonths] || 12);
  }, [subscriptionPeriodMonths]);

  // Auto-calculate leasing residual value based on period
  useEffect(() => {
    setLeasingResidualValuePercentage(LEASING_RESIDUAL_VALUE_MAP[leasingPeriodMonths] !== undefined ? LEASING_RESIDUAL_VALUE_MAP[leasingPeriodMonths] : 0);
  }, [leasingPeriodMonths]);


  const directPurchaseFullInputs: DirectPurchasePricingParams = {
      currency,
      cogsPercentage: DEFAULT_COMMON_PARAMS_BASE.cogsPercentage, 
      discountPercentage: 0, 
      taxPercentage: directPurchaseTaxPercentage,
      referralFeePercentage: directPurchaseReferralFeePercentage,
      shipToDestination,
      incoterm,
      shippingCost: finalShippingCost,
      useCustomInstallationCost,
      customInstallationCost,
      optOutInstallationCost,
      useCustomUninstallationCost,
      customUninstallationCost,
      optOutUninstallationCost,
      useCustomAirGuardCost, 
      customAirGuardCostAnnual, 
      optOutAirGuardCost, 
      sellingPriceDiscountPercentage: directPurchaseSellingPriceDiscount,
      targetGM: directPurchaseTargetGM,
      materialDiscountPercentage: directPurchaseMaterialDiscountPercentage,
      includeShippingInCOGS: directPurchaseIncludeShippingInCOGS,
      includeInstallationInCOGS: directPurchaseIncludeInstallationInCOGS,
      includeFirstYearAirGuardInCOGS: directPurchaseIncludeFirstYearAirGuardInCOGS, 
      includeUninstallationInCOGS: directPurchaseIncludeUninstallationInCOGS,
  };

  const leasingFullInputs: LeasingPricingParams = {
      currency,
      cogsPercentage: DEFAULT_COMMON_PARAMS_BASE.cogsPercentage,
      discountPercentage: leasingMaterialDiscountPercentage,
      taxPercentage: leasingTaxPercentage,
      referralFeePercentage: leasingReferralFeePercentage,
      shippingCost: finalShippingCost,
      shipToDestination,
      incoterm,
      useCustomInstallationCost,
      customInstallationCost,
      optOutInstallationCost,
      useCustomUninstallationCost,
      customUninstallationCost,
      optOutUninstallationCost,
      useCustomAirGuardCost,
      customAirGuardCostAnnual,
      optOutAirGuardCost,
      sellingPriceDiscountPercentage: leasingSellingPriceDiscount,
      leasingPeriodMonths,
      residualValuePercentage: leasingResidualValuePercentage, // Now auto-calculated
      interestRateAnnual: leasingInterestRateAnnual,
      downPaymentPercentage: leasingDownPaymentPercentage,
      targetGM: leasingTargetGM,
      bundleAirGuardInLease: bundleAirGuardInLease,
  };


  useEffect(() => {
    const commonBaseParams: CommonPricingParamsBase = {
        currency,
        cogsPercentage: DEFAULT_COMMON_PARAMS_BASE.cogsPercentage,
        discountPercentage: 0, 
        taxPercentage: 0, 
        referralFeePercentage: 0, 
        shipToDestination,
        incoterm,
        shippingCost: finalShippingCost,
        useCustomInstallationCost,
        customInstallationCost,
        optOutInstallationCost,
        useCustomUninstallationCost,
        customUninstallationCost,
        optOutUninstallationCost,
        useCustomAirGuardCost,
        customAirGuardCostAnnual,
        optOutAirGuardCost,
    };

    setDirectPurchaseCosts(calculateDirectPurchaseCosts(productQuantities, directPurchaseFullInputs, ALL_PRODUCTS));

    setSubscriptionCosts(calculateSubscriptionCosts(productQuantities, {
      ...commonBaseParams,
      discountPercentage: subscriptionMaterialDiscountPercentage,
      sellingPriceDiscountPercentage: subscriptionSellingPriceDiscount,
      taxPercentage: subscriptionTaxPercentage,
      referralFeePercentage: subscriptionReferralFeePercentage,
      subscriptionPeriodMonths,
      targetGM: subscriptionTargetGM,
      pricingDriver: subscriptionPricingDriver,
      targetPaybackPeriodMonths: subscriptionTargetPaybackMonths,
    }, ALL_PRODUCTS));

    setLeasingCosts(calculateLeasingCosts(productQuantities, leasingFullInputs, ALL_PRODUCTS));

    setBankLeasingCosts(calculateBankLeasingCosts(productQuantities, {
        ...commonBaseParams,
        discountPercentage: bankLeasingMaterialDiscountPercentage,
        targetGM: bankLeasingTargetGM,
        taxPercentage: bankLeasingTaxPercentage,
        referralFeePercentage: bankLeasingReferralFeePercentage,
        downPaymentPercentage: bankLeasingDownPaymentPercentage,
    }, ALL_PRODUCTS));

  }, [
    productQuantities, currency, shipToDestination, incoterm, finalShippingCost, 
    directPurchaseFullInputs, 
    subscriptionTargetGM, subscriptionSellingPriceDiscount, subscriptionPeriodMonths, subscriptionTaxPercentage, subscriptionReferralFeePercentage, subscriptionMaterialDiscountPercentage, subscriptionPricingDriver, subscriptionTargetPaybackMonths,
    leasingFullInputs, 
    bankLeasingTargetGM, bankLeasingTaxPercentage, bankLeasingReferralFeePercentage, bankLeasingMaterialDiscountPercentage, bankLeasingDownPaymentPercentage,
    useCustomInstallationCost, customInstallationCost, optOutInstallationCost,
    useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost,
    useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost
  ]);

   useEffect(() => {
    setEnvImpactResults(calculateEnvironmentalImpact(envImpactParams));
  }, [envImpactParams]);

  useEffect(() => {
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


  const handleEnvImpactParamsChange = useCallback(<K extends keyof EnvironmentalImpactParams>(
    paramName: K,
    value: EnvironmentalImpactParams[K]
  ) => {
    setEnvImpactParams(prev => {
      const newParams = { ...prev, [paramName]: value };
      // If updating ahuDetails, the logic for pre-filling pressure drop is handled within EnvironmentalImpactView
      return newParams;
    });
  }, []);

  const handleDownloadReport = async () => {
    setIsLoadingReport(true);
    let aiContent: GenerateContentResponseData | null = null;
    try {
        const financialDataForAI: Record<string, any> = {}; 
        // Simplified data structure for AI prompt for brevity here
        if(directPurchaseCosts) financialDataForAI.directPurchase = { modelName: "Direct Purchase", ...directPurchaseCosts };
        if(subscriptionCosts) financialDataForAI.subscription = { modelName: "Subscription", ...subscriptionCosts, subscriptionPeriodMonths };
        if(leasingCosts) financialDataForAI.inHouseLeasing = { modelName: "In-House Leasing", ...leasingCosts, leasingPeriodMonths, leasingDownPaymentPercentage };
        if(bankLeasingCosts) financialDataForAI.bankThirdPartyLeasing = { modelName: "Bank/3rd Party Leasing", ...bankLeasingCosts, bankLeasingDownPaymentPercentage };
        
        aiContent = await generateRiskProfile(financialDataForAI);
    } catch (error) {
        console.error("AI content generation failed for PDF:", error);
        // Optionally set an error state to show in UI if PDF generation is blocked by this
    } finally {
        const currencyLabel = CURRENCY_OPTIONS.find(c => c.value === currency)?.label || currency;
        const reportData: ReportData = {
          projectName,
          generationDate: new Date().toLocaleString(),
          currency,
          productQuantities: productQuantities.filter(pq => pq.quantity > 0),
          allProducts: ALL_PRODUCTS,
          commonFinancialParams: {
            currency: currencyLabel,
            shipToDestination: shipToDestination,
            incoterm: incoterm,
            optOutInstallationCost,
            optOutUninstallationCost,
            optOutAirGuardCost,
          },
          calculatedShippingDetails: {
            totalCBM: totalCalculatedCBM,
            selectedRateUSD: selectedShippingRateUSD,
            finalShippingCost: finalShippingCost,
            wasCustomShippingCost: useCustomShippingCost,
          },
          directPurchaseInputs: {
            sellingPriceDiscountPercentage: directPurchaseSellingPriceDiscount,
            taxPercentage: directPurchaseTaxPercentage,
            referralFeePercentage: directPurchaseReferralFeePercentage,
            targetGM: directPurchaseTargetGM,
            materialDiscountPercentage: directPurchaseMaterialDiscountPercentage,
            includeShippingInCOGS: directPurchaseIncludeShippingInCOGS,
            includeInstallationInCOGS: directPurchaseIncludeInstallationInCOGS,
            includeFirstYearAirGuardInCOGS: directPurchaseIncludeFirstYearAirGuardInCOGS, 
            includeUninstallationInCOGS: directPurchaseIncludeUninstallationInCOGS,
          },
          subscriptionInputs: {
            sellingPriceDiscountPercentage: subscriptionSellingPriceDiscount,
            periodMonths: subscriptionPeriodMonths,
            pricingDriver: subscriptionPricingDriver,
            targetGM: subscriptionPricingDriver === 'gm' ? subscriptionTargetGM : undefined,
            targetPaybackPeriod: subscriptionPricingDriver === 'payback' ? subscriptionTargetPaybackMonths : (subscriptionCosts?.paybackPeriodMonths || 'N/A'),
            taxPercentage: subscriptionTaxPercentage,
            referralFeePercentage: subscriptionReferralFeePercentage,
          },
          leasingInputs: { 
            sellingPriceDiscountPercentage: leasingSellingPriceDiscount,
            periodMonths: leasingPeriodMonths,
            residualValuePercentage: leasingResidualValuePercentage,
            interestRateAnnual: leasingInterestRateAnnual,
            taxPercentage: leasingTaxPercentage,
            referralFeePercentage: leasingReferralFeePercentage,
            downPaymentPercentage: leasingDownPaymentPercentage,
            targetGM: leasingTargetGM,
            bundleAirGuardInLease: bundleAirGuardInLease,
          },
          bankLeasingInputs: {
            targetGM: bankLeasingTargetGM,
            taxPercentage: bankLeasingTaxPercentage,
            referralFeePercentage: bankLeasingReferralFeePercentage,
            downPaymentPercentage: bankLeasingDownPaymentPercentage,
          },
          directPurchaseResults: directPurchaseCosts,
          subscriptionResults: subscriptionCosts,
          leasingResults: leasingCosts, 
          bankLeasingResults: bankLeasingCosts,
          aiRecommendationContent: aiContent ? aiContent.text : "AI recommendation could not be generated.", // Use fetched AI content
          aiRecommendationGroundingSources: aiContent?.candidates?.[0]?.groundingMetadata?.groundingChunks, // Pass grounding sources

          environmentalImpactParams: envImpactParams,
          environmentalImpactResults: envImpactResults,

          directPurchasePieChartSvg: undefined,
          directPurchaseBarChartSvg: undefined,
          subscriptionPieChartSvg: undefined,
          subscriptionBarChartSvg: undefined,
          leasingPieChartSvg: undefined,
          leasingBarChartSvg: undefined,
          bankLeasingPieChartSvg: undefined,
          bankLeasingBarChartSvg: undefined,
          envImpactEnergyChartSvg: undefined,
          envImpactCO2ChartSvg: undefined,
          cumulativeCostChartSvg: undefined,
        };
        generatePdfReport(reportData);
        setIsLoadingReport(false);
    }
  };

  const selectedRateDetails = SHIPPING_RATES.find(r => r.destination === shipToDestination && r.incoterm === incoterm);
  
  const defaultInstallationCostPerUnit = (PER_UNIT_INSTALLATION_COST_USD * exchangeRate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const calculatedTotalInstallationCostValue = totalUnits * PER_UNIT_INSTALLATION_COST_USD * exchangeRate;
  
  const defaultAirGuardCostPerUnitAnnual = (PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD * exchangeRate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const calculatedTotalAirGuardCostAnnualValue = totalUnits * PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD * exchangeRate;

  const defaultUninstallationCostPerUnit = (PER_UNIT_UNINSTALLATION_COST_USD * exchangeRate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const calculatedTotalUninstallationCostValue = totalUnits * PER_UNIT_UNINSTALLATION_COST_USD * exchangeRate;


  const renderPricingModelsAccordion = () => (
    <div className="space-y-3">
      {pricingModelTabs.map(modelTab => (
        <CollapsibleSection
          key={modelTab.id}
          title={`${modelTab.label} Specifics & Results`}
          isExpanded={expandedModelId === modelTab.id}
          onToggle={() => setExpandedModelId(expandedModelId === modelTab.id ? '' : modelTab.id)}
        >
          {modelTab.id === 'directPurchase' && (
            <>
              <Card title="Direct Purchase Specifics" className="mb-4">
                <div className="space-y-4">
                  <Input label="Supplier Material Discount (%)" type="number" value={directPurchaseMaterialDiscountPercentage} onChange={(e) => handleNumericChange(setDirectPurchaseMaterialDiscountPercentage, e)} id="dp-material-discount" min="0" max="100" helperText="Discount Nafas receives from supplier for this DP deal." />
                  <Input label="Target Gross Margin (%)" type="number" value={directPurchaseTargetGM} onChange={(e) => handleNumericChange(setDirectPurchaseTargetGM, e)} id="dp-target-gm" min="0" max="99" helperText="If > 0, selling price derived from this GM." />
                  <Input label="Selling Price Discount (%)" type="number" value={directPurchaseSellingPriceDiscount} onChange={(e) => handleNumericChange(setDirectPurchaseSellingPriceDiscount, e)} id="dp-selling-price-discount" min="0" max="100" helperText="Discount offered to the customer." />
                  <Input label="Tax (%)" type="number" value={directPurchaseTaxPercentage} onChange={(e) => handleNumericChange(setDirectPurchaseTaxPercentage, e)} id="dp-tax" />
                  <Input label="Referral Fee (%)" type="number" value={directPurchaseReferralFeePercentage} onChange={(e) => handleNumericChange(setDirectPurchaseReferralFeePercentage, e)} id="dp-referral" />
                  <div className="pt-2 mt-2 border-t" style={{borderColor: 'var(--theme-border-secondary)'}}>
                    <h5 className="text-sm font-medium mb-2" style={{color: 'var(--theme-text-secondary)'}}>COGS Configuration:</h5>
                    <Checkbox
                      label="Include Shipping Cost in COGS"
                      checked={directPurchaseIncludeShippingInCOGS}
                      onChange={(e) => handleCheckboxChange(setDirectPurchaseIncludeShippingInCOGS, e)}
                      id="dp-include-shipping-in-cogs"
                      helperText="If checked, this cost is part of COGS for Target GM. Otherwise, it's a separate Nafas expense."
                    />
                    <Checkbox
                      label="Include Installation Cost in COGS"
                      checked={directPurchaseIncludeInstallationInCOGS}
                      onChange={(e) => handleCheckboxChange(setDirectPurchaseIncludeInstallationInCOGS, e)}
                      id="dp-include-installation-in-cogs"
                      helperText="If checked, this cost is part of COGS for Target GM. Otherwise, it's a separate Nafas expense."
                    />
                    <Checkbox
                      label="Include 1st Year AirGuard Service in COGS" 
                      checked={directPurchaseIncludeFirstYearAirGuardInCOGS}
                      onChange={(e) => handleCheckboxChange(setDirectPurchaseIncludeFirstYearAirGuardInCOGS, e)}
                      id="dp-include-first-year-airguard-in-cogs"
                      helperText="If checked, 1st year AirGuard cost is part of COGS for Target GM. Otherwise, it's a separate Nafas expense."
                    />
                    <Checkbox
                      label="Include Uninstallation Cost in COGS"
                      checked={directPurchaseIncludeUninstallationInCOGS}
                      onChange={(e) => handleCheckboxChange(setDirectPurchaseIncludeUninstallationInCOGS, e)}
                      id="dp-include-uninstallation-in-cogs"
                      helperText="If checked, this cost is part of COGS for Target GM. Otherwise, it's a separate Nafas expense."
                    />
                  </div>
                </div>
              </Card>
              <DirectPurchaseResultsView
                costs={directPurchaseCosts}
                currency={currency}
                productQuantities={productQuantities}
                allProducts={ALL_PRODUCTS}
                modelType="directPurchase"
                directPurchaseInputs={directPurchaseFullInputs}
              />
            </>
          )}
          {modelTab.id === 'subscription' && (
            <>
              <Card title="Subscription Model Specifics" className="mb-4">
                <div className="space-y-4">
                    <Input label="Supplier Material Discount (%)" type="number" value={subscriptionMaterialDiscountPercentage} onChange={(e) => handleNumericChange(setSubscriptionMaterialDiscountPercentage, e)} id="sub-material-discount" min="0" max="100" title={`Default: ${DEFAULT_SUBSCRIPTION_PARAMS.discountPercentage}%`} />
                    <Select 
                        label="Price Calculation Driver"
                        options={[
                            {value: 'payback', label: 'Target Payback Period'},
                            {value: 'gm', label: 'Target Gross Margin'}
                        ]}
                        value={subscriptionPricingDriver}
                        onChange={(e) => setSubscriptionPricingDriver(e.target.value as 'gm' | 'payback')}
                        id="sub-pricing-driver"
                    />
                    <Input 
                        label="Target Payback Period (Months)" 
                        type="number" 
                        value={subscriptionTargetPaybackMonths} 
                        onChange={(e) => handleNumericChange(setSubscriptionTargetPaybackMonths, e)} 
                        id="sub-target-payback" 
                        min="1"
                        helperText={subscriptionPricingDriver === 'payback' ? "Price derived from this payback period." : "This is a resulting value if GM is driver."}
                        disabled={subscriptionPricingDriver === 'gm'}
                    />
                    <Input 
                        label="Target Gross Margin (%)" 
                        type="number" 
                        value={subscriptionTargetGM} 
                        onChange={(e) => handleNumericChange(setSubscriptionTargetGM, e)} 
                        id="sub-target-gm" 
                        min="0" max="99" 
                        helperText={subscriptionPricingDriver === 'gm' ? "Price derived from this GM." : "This is a resulting value if Payback is driver."}
                        disabled={subscriptionPricingDriver === 'payback'}
                    />
                    <Input label="Selling Price Discount (%)" type="number" value={subscriptionSellingPriceDiscount} onChange={(e) => handleNumericChange(setSubscriptionSellingPriceDiscount, e)} id="sub-selling-price-discount" min="0" max="100" />
                    <Select label="Subscription Period (Months)" options={SUBSCRIPTION_PERIOD_SELECT_OPTIONS} value={subscriptionPeriodMonths} onChange={(e) => handleSelectChangeForNumeric(setSubscriptionPeriodMonths, e)} id="sub-period" />
                    <Input label="Subscription Tax (%)" type="number" value={subscriptionTaxPercentage} onChange={(e) => handleNumericChange(setSubscriptionTaxPercentage, e)} id="sub-tax" />
                    <Input label="Subscription Referral Fee (%)" type="number" value={subscriptionReferralFeePercentage} onChange={(e) => handleNumericChange(setSubscriptionReferralFeePercentage, e)} id="sub-referral" />
                </div>
              </Card>
              <SubscriptionResultsView 
                costs={subscriptionCosts} 
                currency={currency} 
                productQuantities={productQuantities} 
                allProducts={ALL_PRODUCTS} 
                modelType="subscription"
                pricingDriver={subscriptionPricingDriver}
                targetGM={subscriptionTargetGM}
                targetPaybackPeriodMonths={subscriptionTargetPaybackMonths}
                subscriptionPeriodMonths={subscriptionPeriodMonths}
               />
            </>
          )}
          {modelTab.id === 'leasing' && (
            <>
              <Card title="In-House Leasing Model Specifics" className="mb-4">
                <div className="space-y-4">
                    <Input label="Supplier Material Discount (%)" type="number" value={leasingMaterialDiscountPercentage} onChange={(e) => handleNumericChange(setLeasingMaterialDiscountPercentage, e)} id="lease-material-discount" min="0" max="100" title={`Default: ${DEFAULT_LEASING_PARAMS.discountPercentage}%`} />
                    <Input label="Target Gross Margin (%)" type="number" value={leasingTargetGM} onChange={(e) => handleNumericChange(setLeasingTargetGM, e)} id="lease-target-gm" min="0" max="99" helperText="If > 0, monthly payment derived from this GM." />
                    <Input label="Selling Price Discount (%)" type="number" value={leasingSellingPriceDiscount} onChange={(e) => handleNumericChange(setLeasingSellingPriceDiscount, e)} id="lease-selling-price-discount" min="0" max="100" />
                    <Select label="Period (Months)" options={LEASING_PERIOD_SELECT_OPTIONS} value={leasingPeriodMonths} onChange={(e) => handleSelectChangeForNumeric(setLeasingPeriodMonths, e)} id="lease-period" />
                    <Input 
                        label="Residual Value (%)" 
                        type="number" 
                        value={leasingResidualValuePercentage} 
                        id="lease-residual-display" 
                        disabled 
                        helperText="Auto-calculated based on Period." 
                    />
                    <Select label="Down Payment (%)" options={DOWN_PAYMENT_OPTIONS} value={leasingDownPaymentPercentage} onChange={(e) => handleSelectChangeForNumeric(setLeasingDownPaymentPercentage, e)} id="lease-down-payment" />
                    <Input label="Annual Interest Rate (%)" type="number" value={leasingInterestRateAnnual} onChange={(e) => handleNumericChange(setLeasingInterestRateAnnual, e)} id="lease-interest" />
                    <Input label="Lease Tax (%)" type="number" value={leasingTaxPercentage} onChange={(e) => handleNumericChange(setLeasingTaxPercentage, e)} id="lease-tax" />
                    <Input label="Lease Referral Fee (%)" type="number" value={leasingReferralFeePercentage} onChange={(e) => handleNumericChange(setLeasingReferralFeePercentage, e)} id="lease-referral" />
                    <Checkbox
                        label="Bundle AirGuard Cost in Lease Rate"
                        id="bundle-airguard-lease"
                        checked={bundleAirGuardInLease}
                        onChange={(e) => handleCheckboxChange(setBundleAirGuardInLease, e)}
                        helperText="If checked, AirGuard cost is part of the calculated lease rate. If unchecked, it's a separate fee."
                    />
                </div>
              </Card>
              <LeasingResultsView 
                costs={leasingCosts} 
                currency={currency} 
                productQuantities={productQuantities} 
                allProducts={ALL_PRODUCTS} 
                modelType="leasing" 
                leasingParams={leasingFullInputs}
              />
            </>
          )}
          {modelTab.id === 'bankLeasing' && (
            <>
              <Card title="Bank/3rd Party Leasing Specifics" className="mb-4">
                 <div className="space-y-4">
                    <Input label="Supplier Material Discount (%)" type="number" value={bankLeasingMaterialDiscountPercentage} onChange={(e) => handleNumericChange(setBankLeasingMaterialDiscountPercentage, e)} id="bank-lease-material-discount" min="0" max="100" title={`Default: ${DEFAULT_BANK_LEASING_PARAMS.discountPercentage}%`} />
                    <Input label="Target Gross Margin on Sale to Bank (%)" type="number" value={bankLeasingTargetGM} onChange={(e) => handleNumericChange(setBankLeasingTargetGM, e)} id="bank-lease-target-gm" min="0" max="99" helperText="Nafas's target GM for the sale to bank." />
                    <Select label="Customer Down Payment to Bank/Lessor (%)" options={DOWN_PAYMENT_OPTIONS} value={bankLeasingDownPaymentPercentage} onChange={(e) => handleSelectChangeForNumeric(setBankLeasingDownPaymentPercentage, e)} id="bank-lease-customer-down-payment" />
                    <Input label="Tax on Sale to Bank (%)" type="number" value={bankLeasingTaxPercentage} onChange={(e) => handleNumericChange(setBankLeasingTaxPercentage, e)} id="bank-lease-tax" />
                    <Input label="Nafas Referral Fee on Sale to Bank (%)" type="number" value={bankLeasingReferralFeePercentage} onChange={(e) => handleNumericChange(setBankLeasingReferralFeePercentage, e)} id="bank-lease-referral" min="0" max="100" />
                </div>
              </Card>
              <BankLeasingResultsView costs={bankLeasingCosts} currency={currency} productQuantities={productQuantities} allProducts={ALL_PRODUCTS} targetGMOnSaleToBank={bankLeasingTargetGM} modelType="bankLeasing" />
            </>
          )}
        </CollapsibleSection>
      ))}
    </div>
  );


  const renderActiveTabContent = () => {
    switch (activeMainTab) {
      case 'pricingModels':
        return (
          <>
            <Card title="Project Setup" className="mb-6">
              <Input label="Project Name" type="text" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g., Downtown Office Tower HVAC Upgrade" id="project-name" />
            </Card>

            <ProductAdder categorizedProducts={PRODUCT_CATEGORIES_DATA} onProductAdd={handleAddProductToQuote} />

            <SelectedProductsTable productQuantities={productQuantities} allProducts={ALL_PRODUCTS} currency={currency} onQuantityChange={handleProductQuantityChange} onRemoveProduct={handleRemoveProductFromQuote} />

            <Card title="Common Financial, Shipping & Service Cost Parameters" className="mt-6 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <Select label="Currency" options={CURRENCY_OPTIONS} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} id="unified-currency" />
                <Select label="Ship To Destination" options={SHIP_TO_OPTIONS} value={shipToDestination} onChange={(e) => setShipToDestination(e.target.value as ShipToDestination)} id="unified-ship-to" />
                <Select label="Incoterm" options={INCOTERM_OPTIONS} value={incoterm} onChange={(e) => setIncoterm(e.target.value as Incoterm)} id="unified-incoterm" />
              </div>
              <div className="mt-6 pt-4 border-t" style={{ borderColor: 'var(--theme-border-primary)'}}>
                  <h4 className="text-lg font-semibold mb-3" style={{ color: 'var(--theme-primary-blue)'}}>Shipping Cost Configuration:</h4>
                  <div>
                      <Checkbox
                        label="Use Custom Total Shipping Cost"
                        id="use-custom-shipping-cost"
                        checked={useCustomShippingCost}
                        onChange={(e) => handleCheckboxChange(setUseCustomShippingCost, e)}
                      />
                      {useCustomShippingCost && (<Input label={`Total Custom Shipping Cost (${currencySymbol})`} type="number" value={customShippingCost} onChange={(e) => handleNumericChange(setCustomShippingCost, e)} id="custom-shipping-cost" min="0" helperText={`Enter the total shipping cost in ${currency}.`} className="max-w-xs ml-6 mt-2" /> )}
                  </div>
              </div>
              <div className="mt-4 pt-4 border-t text-sm" style={{ borderColor: 'var(--theme-border-primary)'}}>
                  <h4 className="text-lg font-semibold mb-2" style={{ color: 'var(--theme-primary-blue)'}}>Shipping Details:</h4>
                  {!useCustomShippingCost && (<><div className="flex justify-between mb-1"><span style={{ color: 'var(--theme-text-secondary)'}}>Total Calculated CBM:</span><span className="font-medium" style={{color: 'var(--theme-text-primary)'}}>{totalCalculatedCBM.toFixed(4)} m³</span></div><div className="flex justify-between mb-1"><span style={{ color: 'var(--theme-text-secondary)'}}>Selected Shipping Rate:</span><span className="font-medium" style={{color: 'var(--theme-text-primary)'}}>{selectedShippingRateUSD > 0 ? `$${selectedShippingRateUSD.toFixed(2)} USD/CBM` : 'N/A'}{selectedRateDetails?.notes && <span className="text-xs block" style={{ color: 'var(--theme-text-tertiary)'}}>({selectedRateDetails.notes})</span>}</span></div></>)}
                  <div className="flex justify-between"><span style={{ color: 'var(--theme-text-secondary)'}}>{useCustomShippingCost ? "Custom Shipping Cost:" : "Calculated Shipping Cost:"}</span><span className="font-semibold" style={{ color: 'var(--theme-primary-blue)'}}>{currencySymbol}{finalShippingCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
              </div>

              <div className="mt-6 pt-4 border-t" style={{ borderColor: 'var(--theme-border-primary)'}}>
                  <h4 className="text-lg font-semibold mb-3" style={{ color: 'var(--theme-primary-blue)'}}>Service Costs Configuration:</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Installation Cost Section */}
                    <div className="p-3 border rounded-md" style={{ borderColor: 'var(--theme-border-secondary)', backgroundColor: 'var(--theme-bg-card-secondary)'}}>
                        <Checkbox
                            label="Opt-out Installation Cost"
                            id="opt-out-installation-cost"
                            checked={optOutInstallationCost}
                            onChange={(e) => { setOptOutInstallationCost(e.target.checked); if (e.target.checked) setUseCustomInstallationCost(false); }}
                        />
                        {!optOutInstallationCost && (
                            <div className="ml-6 mt-2 space-y-2">
                                <Checkbox
                                    label="Use Custom Total Installation Cost"
                                    id="use-custom-installation-cost"
                                    checked={useCustomInstallationCost}
                                    onChange={(e) => handleCheckboxChange(setUseCustomInstallationCost, e)}
                                />
                                {useCustomInstallationCost ? (
                                    <Input label={`Total Custom Installation Cost (${currencySymbol})`} type="number" value={customInstallationCost} onChange={(e) => handleNumericChange(setCustomInstallationCost, e)} id="custom-installation-cost" min="0" className="max-w-xs" />
                                ) : (
                                    <div className="text-xs space-y-1" style={{color: 'var(--theme-text-tertiary)'}}>
                                        <p>Default: {currencySymbol}{defaultInstallationCostPerUnit} per unit.</p>
                                        <div className="flex justify-between text-sm"><span style={{ color: 'var(--theme-text-secondary)'}}>Calculated Total Installation Cost:</span><span className="font-semibold" style={{ color: 'var(--theme-primary-blue)'}}>{currencySymbol}{calculatedTotalInstallationCostValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                                    </div>
                                )}
                            </div>
                        )}
                        {optOutInstallationCost && <p className="text-xs font-medium italic ml-6 mt-1" style={{color: 'var(--theme-warning)'}}>Installation Cost: Opted Out</p>}
                    </div>

                    {/* AirGuard Service Cost Section - Unified from previous Maintenance */}
                    <div className="p-3 border rounded-md" style={{ borderColor: 'var(--theme-border-secondary)', backgroundColor: 'var(--theme-bg-card-secondary)'}}>
                        <Checkbox
                            label="Opt-out AirGuard Service Cost (Annual)"
                            id="opt-out-airguard-cost"
                            checked={optOutAirGuardCost}
                            onChange={(e) => { setOptOutAirGuardCost(e.target.checked); if (e.target.checked) setUseCustomAirGuardCost(false);}}
                            helperText="Annual cost for AirGuard service. Used for Subscription, Leasing, and optionally 1st year in Direct Purchase."
                        />
                        {!optOutAirGuardCost && (
                            <div className="ml-6 mt-2 space-y-2">
                                <Checkbox
                                    label="Use Custom Total AirGuard Service Cost (Annual)"
                                    id="use-custom-airguard-cost"
                                    checked={useCustomAirGuardCost}
                                    onChange={(e) => handleCheckboxChange(setUseCustomAirGuardCost, e)}
                                />
                                {useCustomAirGuardCost ? (
                                    <Input label={`Total Custom AirGuard Cost (Annual, ${currencySymbol})`} type="number" value={customAirGuardCostAnnual} onChange={(e) => handleNumericChange(setCustomAirGuardCostAnnual, e)} id="custom-airguard-cost-annual" min="0" className="max-w-xs" />
                                ) : (
                                    <div className="text-xs space-y-1" style={{color: 'var(--theme-text-tertiary)'}}>
                                        <p>Default: {currencySymbol}{defaultAirGuardCostPerUnitAnnual} per unit, annually.</p>
                                        <div className="flex justify-between text-sm"><span style={{ color: 'var(--theme-text-secondary)'}}>Calculated Total AirGuard Cost (Annual):</span><span className="font-semibold" style={{ color: 'var(--theme-primary-blue)'}}>{currencySymbol}{calculatedTotalAirGuardCostAnnualValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                                    </div>
                                )}
                            </div>
                        )}
                        {optOutAirGuardCost && <p className="text-xs font-medium italic ml-6 mt-1" style={{color: 'var(--theme-warning)'}}>AirGuard Service Cost: Opted Out</p>}
                    </div>

                    {/* Uninstallation Cost Section */}
                     <div className="p-3 border rounded-md" style={{ borderColor: 'var(--theme-border-secondary)', backgroundColor: 'var(--theme-bg-card-secondary)'}}>
                        <Checkbox
                            label="Opt-out Uninstallation Cost"
                            id="opt-out-uninstallation-cost"
                            checked={optOutUninstallationCost}
                            onChange={(e) => { setOptOutUninstallationCost(e.target.checked); if (e.target.checked) setUseCustomUninstallationCost(false);}}
                        />
                        {!optOutUninstallationCost && (
                            <div className="ml-6 mt-2 space-y-2">
                                <Checkbox
                                    label="Use Custom Total Uninstallation Cost"
                                    id="use-custom-uninstallation-cost"
                                    checked={useCustomUninstallationCost}
                                    onChange={(e) => handleCheckboxChange(setUseCustomUninstallationCost, e)}
                                />
                                {useCustomUninstallationCost ? (
                                    <Input label={`Total Custom Uninstallation Cost (${currencySymbol})`} type="number" value={customUninstallationCost} onChange={(e) => handleNumericChange(setCustomUninstallationCost, e)} id="custom-uninstallation-cost" min="0" className="max-w-xs" />
                                ) : (
                                    <div className="text-xs space-y-1" style={{color: 'var(--theme-text-tertiary)'}}>
                                        <p>Default: {currencySymbol}{defaultUninstallationCostPerUnit} per unit.</p>
                                        <div className="flex justify-between text-sm"><span style={{ color: 'var(--theme-text-secondary)'}}>Calculated Total Uninstallation Cost:</span><span className="font-semibold" style={{ color: 'var(--theme-primary-blue)'}}>{currencySymbol}{calculatedTotalUninstallationCostValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
                                    </div>
                                )}
                            </div>
                        )}
                        {optOutUninstallationCost && <p className="text-xs font-medium italic ml-6 mt-1" style={{color: 'var(--theme-warning)'}}>Uninstallation Cost: Opted Out</p>}
                    </div>
                  </div>
              </div>
            </Card>
            {renderPricingModelsAccordion()}
          </>
        );
      case 'environmentalImpact':
        return <EnvironmentalImpactView params={envImpactParams} results={envImpactResults} onParamsChange={handleEnvImpactParamsChange} currency={currency} subscriptionCosts={subscriptionCosts} shipToDestination={shipToDestination} autoSyncEnvFactors={autoSyncEnvFactors} setAutoSyncEnvFactors={setAutoSyncEnvFactors} />;
      // Removed 'riskProfile' case
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--theme-bg-main)', color: 'var(--theme-text-secondary)', fontFamily: 'var(--font-primary)'}}>
      <header style={{ backgroundColor: 'var(--theme-primary-blue)', color: 'var(--theme-text-on-primary)' }} className="shadow-md p-4 sm:p-6">
        <div className="container mx-auto flex flex-wrap justify-between items-center">
          <div className="flex items-center">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold" style={{ color: 'var(--theme-text-on-primary)' }}>Nafas Pricing & Strategy Hub</h1>
              <p className="text-sm mt-1" style={{ color: 'var(--theme-text-on-primary)', opacity: 0.9 }}>Strategic Analysis Platform for Building Level Solutions (Layer1)</p>
            </div>
          </div>
          <div className="flex items-center mt-2 sm:mt-0">
            <Button onClick={handleDownloadReport} variant="secondary" size="md" className="mr-4" isLoading={isLoadingReport}>
              {isLoadingReport ? 'Generating PDF...' : 'Download PDF Report'}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-grow container mx-auto p-4 sm:p-6 space-y-6">
        <div style={{ backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-secondary)'}} className="shadow-lg rounded-lg p-4 sm:p-6 border">
            <TabsComponent tabs={mainTabs} activeTab={activeMainTab} onTabClick={setActiveMainTab} className="mb-6" />
            <div className="mt-4">
              {renderActiveTabContent()}
            </div>
        </div>
      </main>

      <footer style={{ backgroundColor: 'var(--theme-bg-card-secondary)', color: 'var(--theme-text-tertiary)' }} className="text-center p-4 text-xs border-t" >
        &copy; {new Date().getFullYear()} Nafas. All rights reserved. Strategic Analysis Platform.
      </footer>
    </div>
  );
};

export default App;
