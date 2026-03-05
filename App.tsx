
import * as React from 'react';
import { useReducer, useEffect, useMemo, useCallback } from 'react';
import { appReducer } from './state/reducer';
import { initialState } from './state/initialState';
import { TabsComponent } from './components/common/TabsComponent';
import { DirectPurchaseResultsView } from './components/views/DirectPurchaseView';
import { SubscriptionResultsView } from './components/views/SubscriptionView';
import { LeasingResultsView } from './components/views/LeasingView';
import { EnvironmentalImpactView } from './components/views/EnvironmentalImpactView';
import { AirGuardOnlyView } from './components/views/AirGuardOnlyView';
import { AHUConfiguratorView } from './components/views/AHUConfiguratorView';
import { FCUConfiguratorView } from './components/views/FCUConfiguratorView';
import { ShippingCostBreakdownView } from './components/views/ShippingCostBreakdownView';
import { Button } from './components/common/Button';
import { Input } from './components/common/Input';
import { Select } from './components/common/Select';
import { Checkbox } from './components/common/Checkbox';
import { ProductAdder } from './components/input/ProductAdder';
import { SelectedProductsTable } from './components/input/SelectedProductsTable';
import { Card } from './components/common/Card';
import { DirectPurchaseInputs } from './components/input/DirectPurchaseInputs';
import { SubscriptionInputs } from './components/input/SubscriptionInputs';
import { LeasingInputs } from './components/input/LeasingInputs';
import { AirGuardOnlyInputs } from './components/input/AirGuardOnlyInputs';

import {
  Tab,
  Currency,
  ReportData,
  EnvironmentalImpactParams,
  DirectPurchasePricingParams,
  SubscriptionPricingParams,
  LeasingPricingParams,
  AirGuardOnlyPricingParams,
  Incoterm
} from './types';
import {
  ALL_PRODUCTS,
  PRODUCT_CATEGORIES_DATA,
  DEFAULT_COMMON_PARAMS_BASE,
  CURRENCY_OPTIONS,
  LOCATION_SPECIFIC_ENERGY_FACTORS,
  SHIP_TO_OPTIONS,
  INCOTERM_OPTIONS,
  SUBSCRIPTION_PAYBACK_TARGETS,
  LEASING_RESIDUAL_VALUE_SCHEDULES,
  EXCHANGE_RATES_FROM_USD,
  PER_UNIT_INSTALLATION_COST_USD,
  PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD,
  PER_UNIT_UNINSTALLATION_COST_USD,
  TAX_PROFILE,
  TCO_PRESETS
} from './constants';
import {
  calculateDirectPurchaseCosts,
  calculateSubscriptionCosts,
  calculateLeasingCosts,
  calculateAirGuardOnlyCosts,
  calculateTotalCBM,
  calculateTotalWeightAndValueUSD,
  calculateAdvancedShippingCost
} from './services/pricingService';
import { generatePdfReport } from './services/pdfReportService';
import { calculateEnvironmentalImpact, calculateTcoAnalysis } from './services/environmentalImpactService';

const App: React.FC = () => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const {
    projectName, productQuantities, currency,
    shipToDestination, incoterm, globalTargetGM, useCustomShippingCost, customShippingCost,
    isPalletized, numPallets, totalWeightKg, goodsValueUSD, shipmentProductGroup, shippingCostBreakdown,
    directPurchaseSellingPriceDiscount, directPurchaseReferralFeePercentage, directPurchaseIncludeShippingInCOGS,
    directPurchaseIncludeInstallationInCOGS, directPurchaseIncludeFirstYearAirGuardInCOGS,
    directPurchaseIncludeUninstallationInCOGS, subscriptionSellingPriceDiscount, subscriptionPeriodMonths, subscriptionReferralFeePercentage, subscriptionPricingDriver, subscriptionTargetPaybackMonths, subscriptionCostOfFundsRate,
    leasingSellingPriceDiscount, leasingPeriodMonths, leasingResidualValuePercentage, leasingInterestRateAnnual, leasingReferralFeePercentage,
    leasingDownPaymentPercentage, bundleAirGuardInLease,
    useNafasBankFinancing, nafasBankInterestRateAnnual, nafasBankLoanPeriodMonths, includeShippingInNafasBankLoan,
    leasingBuildingType, leasingUseOverrideSellingPrice, leasingOverrideSellingPrice, airguardOnlyPeriodYears,
    airguardOnlyDiscountPercentage, airguardOnlyReferralFeePercentage,
    useCustomInstallationCost, customInstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual,
    useCustomUninstallationCost, customUninstallationCost, optOutInstallationCost,
    optOutUninstallationCost, optOutAirGuardCost, directPurchaseCosts,
    subscriptionCosts, leasingCosts, airguardOnlyCosts, envImpactParams,
    envImpactResults, autoSyncEnvFactors, isLoadingReport, activeInputTab, activeResultsTab,
    finalShippingCost, selectedShippingRateUSD, calculatedInstallationCost,
    calculatedAirGuardCostAnnual, calculatedUninstallationCost,
    globalMaterialDiscountPercentage,
    tcoMaintParams, tcoInflationRate, tcoProcurementPrices, tcoUnitOverrides, tcoAutoSync, tcoAnalysisResults
  } = state;

  const pricingModelTabs: Tab[] = [
    { id: 'directPurchase', label: 'Direct Purchase' },
    { id: 'leasing', label: 'Financing Lease' },
    { id: 'airguardOnly', label: 'AirGuard Service Only' },
    { id: 'subscription', label: 'Subscription' },
  ];

  const resultsTabs: Tab[] = [
    ...pricingModelTabs,
    { id: 'environmentalImpact', label: 'Environmental Impact' },
    { id: 'ahuConfigurator', label: 'AHU Configurator' },
    { id: 'fcuConfigurator', label: 'FCU Configurator' }
  ];

  const taxProfileOptions = useMemo(() => {
      return Object.keys(TAX_PROFILE).map(group => ({ value: group, label: group.replace(/_/g, ' ') }));
  }, []);

  const handleStateChange = useCallback((key: keyof typeof initialState, value: any) => {
    dispatch({ type: 'SET_STATE_VALUE', payload: { key, value } });
  }, []);

  const handleOverrideToggle = useCallback((
    overrideKey: 'useCustomInstallationCost' | 'useCustomAirGuardCost' | 'useCustomUninstallationCost',
    optOutKey: 'optOutInstallationCost' | 'optOutAirGuardCost' | 'optOutUninstallationCost',
    isChecked: boolean
  ) => {
    dispatch({ type: 'SET_STATE_VALUE', payload: { key: overrideKey, value: isChecked } });
    if (isChecked) {
      dispatch({ type: 'SET_STATE_VALUE', payload: { key: optOutKey, value: false } });
    }
  }, []);
  
  const getCurrencySymbol = (c: Currency) => {
    switch (c) {
      case 'USD': return '$';
      case 'IDR': return 'Rp';
      case 'QAR': return 'QAR';
      case 'SGD': return 'S$';
      default: return '$';
    }
  };
  const currencySymbol = getCurrencySymbol(currency);

  const handleProductQuantityChange = useCallback((productId: string, quantity: number) => {
    dispatch({ type: 'SET_PRODUCT_QUANTITY', payload: { productId, quantity } });
  }, []);

  const handleAddProductToQuote = useCallback((productId: string, quantity: number) => {
    if (!productId || quantity <= 0) return;
    dispatch({ type: 'ADD_PRODUCT_TO_QUOTE', payload: { productId, quantity } });
  }, []);

  const handleRemoveProductFromQuote = useCallback((productId: string) => {
    dispatch({ type: 'REMOVE_PRODUCT_FROM_QUOTE', payload: productId });
  }, []);

  useEffect(() => {
    const totalUnits = productQuantities.reduce((sum, pq) => sum + pq.quantity, 0);
    const convertFromUSD = (amountUSD: number) => {
        if (currency === Currency.USD) return amountUSD;
        const rate = EXCHANGE_RATES_FROM_USD[currency];
        return rate ? amountUSD * rate : amountUSD;
    };
    dispatch({ type: 'SET_DERIVED_COSTS', payload: {
      calculatedInstallationCost: convertFromUSD(totalUnits * PER_UNIT_INSTALLATION_COST_USD),
      calculatedAirGuardCostAnnual: convertFromUSD(totalUnits * PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD),
      calculatedUninstallationCost: convertFromUSD(totalUnits * PER_UNIT_UNINSTALLATION_COST_USD)
    }});

    const { totalWeightKg, goodsValueUSD } = calculateTotalWeightAndValueUSD(productQuantities, ALL_PRODUCTS);
    dispatch({ type: 'SET_DERIVED_SHIPPING_INPUTS', payload: { totalWeightKg, goodsValueUSD } });

  }, [productQuantities, currency]);

  useEffect(() => {
    const currentTotalCBM = calculateTotalCBM(productQuantities, ALL_PRODUCTS);
    if (useCustomShippingCost) {
      const { rateUSD } = calculateAdvancedShippingCost({
        totalCBM: currentTotalCBM, totalWeightKg, goodsValueUSD, destination: shipToDestination, incoterm, currency, 
        productGroup: shipmentProductGroup, isPalletized, numPallets
      });
      dispatch({ type: 'SET_SHIPPING_COSTS', payload: {
        finalShippingCost: customShippingCost,
        shippingBreakdown: state.shippingCostBreakdown, 
        selectedShippingRateUSD: rateUSD
      }});
    } else {
      const shippingResult = calculateAdvancedShippingCost({
        totalCBM: currentTotalCBM, totalWeightKg, goodsValueUSD, destination: shipToDestination, incoterm, currency, 
        productGroup: shipmentProductGroup, isPalletized, numPallets
      });
      dispatch({ type: 'SET_SHIPPING_COSTS', payload: {
        finalShippingCost: shippingResult.total,
        shippingBreakdown: shippingResult.breakdown,
        selectedShippingRateUSD: shippingResult.rateUSD
      }});
    }
  }, [productQuantities, shipToDestination, incoterm, currency, useCustomShippingCost, customShippingCost, isPalletized, numPallets, shipmentProductGroup, totalWeightKg, goodsValueUSD]);


  useEffect(() => {
    dispatch({ type: 'SET_SUBSCRIPTION_PAYBACK_TARGET', payload: SUBSCRIPTION_PAYBACK_TARGETS[subscriptionPeriodMonths] || 12 });
  }, [subscriptionPeriodMonths]);

  useEffect(() => {
    const year = Math.ceil(leasingPeriodMonths / 12);
    const schedule = LEASING_RESIDUAL_VALUE_SCHEDULES[leasingBuildingType];
    const maxYearForSchedule = schedule ? Math.max(...Object.keys(schedule).map(Number)) : 0;
    const residualValue = (year > maxYearForSchedule || !schedule) ? 0 : (schedule[year] ?? 0);
    dispatch({ type: 'SET_LEASING_RESIDUAL_VALUE', payload: residualValue });
  }, [leasingPeriodMonths, leasingBuildingType]);
  
  const directPurchaseFullInputs: DirectPurchasePricingParams = useMemo(() => ({
      currency, cogsPercentage: DEFAULT_COMMON_PARAMS_BASE.cogsPercentage, materialDiscountPercentage: globalMaterialDiscountPercentage, referralFeePercentage: directPurchaseReferralFeePercentage, shipToDestination, incoterm, shippingCost: finalShippingCost, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, sellingPriceDiscountPercentage: directPurchaseSellingPriceDiscount, targetGM: globalTargetGM, includeShippingInCOGS: directPurchaseIncludeShippingInCOGS, includeInstallationInCOGS: directPurchaseIncludeInstallationInCOGS, includeFirstYearAirGuardInCOGS: directPurchaseIncludeFirstYearAirGuardInCOGS, includeUninstallationInCOGS: directPurchaseIncludeUninstallationInCOGS,
  }), [currency, globalMaterialDiscountPercentage, directPurchaseReferralFeePercentage, shipToDestination, incoterm, finalShippingCost, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, directPurchaseSellingPriceDiscount, globalTargetGM, directPurchaseIncludeShippingInCOGS, directPurchaseIncludeInstallationInCOGS, directPurchaseIncludeFirstYearAirGuardInCOGS, directPurchaseIncludeUninstallationInCOGS]);

  const subscriptionFullInputs: SubscriptionPricingParams = useMemo(() => ({
      currency, cogsPercentage: DEFAULT_COMMON_PARAMS_BASE.cogsPercentage, materialDiscountPercentage: globalMaterialDiscountPercentage, referralFeePercentage: subscriptionReferralFeePercentage, shippingCost: finalShippingCost, shipToDestination, incoterm, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, sellingPriceDiscountPercentage: subscriptionSellingPriceDiscount, subscriptionPeriodMonths, targetGM: globalTargetGM, pricingDriver: subscriptionPricingDriver, targetPaybackPeriodMonths: subscriptionTargetPaybackMonths, costOfFundsAnnualRate: subscriptionCostOfFundsRate,
  }), [currency, globalMaterialDiscountPercentage, subscriptionReferralFeePercentage, finalShippingCost, shipToDestination, incoterm, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, subscriptionSellingPriceDiscount, subscriptionPeriodMonths, globalTargetGM, subscriptionPricingDriver, subscriptionTargetPaybackMonths, subscriptionCostOfFundsRate]);

  const leasingFullInputs: LeasingPricingParams = useMemo(() => ({
      currency, cogsPercentage: DEFAULT_COMMON_PARAMS_BASE.cogsPercentage, materialDiscountPercentage: globalMaterialDiscountPercentage, referralFeePercentage: leasingReferralFeePercentage, shippingCost: finalShippingCost, shipToDestination, incoterm, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, sellingPriceDiscountPercentage: leasingSellingPriceDiscount, leasingPeriodMonths, residualValuePercentage: leasingResidualValuePercentage, interestRateAnnual: leasingInterestRateAnnual, downPaymentPercentage: leasingDownPaymentPercentage, bundleAirGuardInLease: bundleAirGuardInLease, useNafasBankFinancing: useNafasBankFinancing, nafasBankInterestRateAnnual: nafasBankInterestRateAnnual, nafasBankLoanPeriodMonths: nafasBankLoanPeriodMonths, includeShippingInNafasBankLoan: includeShippingInNafasBankLoan, buildingType: leasingBuildingType, useOverrideSellingPrice: leasingUseOverrideSellingPrice, overrideSellingPrice: leasingOverrideSellingPrice,
  }), [currency, globalMaterialDiscountPercentage, leasingReferralFeePercentage, finalShippingCost, shipToDestination, incoterm, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, leasingSellingPriceDiscount, leasingPeriodMonths, leasingResidualValuePercentage, leasingInterestRateAnnual, leasingDownPaymentPercentage, bundleAirGuardInLease, useNafasBankFinancing, nafasBankInterestRateAnnual, nafasBankLoanPeriodMonths, includeShippingInNafasBankLoan, leasingBuildingType, leasingUseOverrideSellingPrice, leasingOverrideSellingPrice]);
  
  const airguardOnlyFullInputs: AirGuardOnlyPricingParams = useMemo(() => ({
    currency, periodYears: airguardOnlyPeriodYears, sellingPriceDiscountPercentage: airguardOnlyDiscountPercentage, referralFeePercentage: airguardOnlyReferralFeePercentage, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost,
  }), [currency, airguardOnlyPeriodYears, airguardOnlyDiscountPercentage, airguardOnlyReferralFeePercentage, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost]);

  useEffect(() => {
    const dpCosts = calculateDirectPurchaseCosts(productQuantities, directPurchaseFullInputs, ALL_PRODUCTS, shippingCostBreakdown);
    dispatch({ type: 'SET_DIRECT_PURCHASE_COSTS', payload: dpCosts });
    
    const subCosts = calculateSubscriptionCosts(productQuantities, subscriptionFullInputs, ALL_PRODUCTS, shippingCostBreakdown);
    dispatch({ type: 'SET_SUBSCRIPTION_COSTS', payload: subCosts });
    
    const agCosts = calculateAirGuardOnlyCosts(productQuantities, airguardOnlyFullInputs, ALL_PRODUCTS);
    dispatch({ type: 'SET_AIRGUARD_ONLY_COSTS', payload: agCosts });

  }, [productQuantities, directPurchaseFullInputs, subscriptionFullInputs, airguardOnlyFullInputs, shippingCostBreakdown]);

  useEffect(() => {
    if (directPurchaseCosts) {
        const leaseCosts = calculateLeasingCosts(productQuantities, leasingFullInputs, ALL_PRODUCTS, directPurchaseCosts, shippingCostBreakdown);
        dispatch({ type: 'SET_LEASING_COSTS', payload: leaseCosts });
    } else {
        dispatch({ type: 'SET_LEASING_COSTS', payload: null });
    }
  }, [productQuantities, leasingFullInputs, directPurchaseCosts, shippingCostBreakdown]);

  useEffect(() => {
    const results = calculateEnvironmentalImpact(envImpactParams);
    dispatch({ type: 'SET_ENV_IMPACT_RESULTS', payload: results });
  }, [envImpactParams]);

  useEffect(() => {
    if (autoSyncEnvFactors) {
      const factors = LOCATION_SPECIFIC_ENERGY_FACTORS[shipToDestination];
      if (factors) {
        dispatch({ type: 'SET_ENV_IMPACT_PARAMS', payload: {
          ...envImpactParams,
          energyCost_per_kWh: factors.energyCost_per_kWh,
          energyToCarbonFactor_kgCO2e_per_kWh: factors.energyToCarbonFactor_kgCO2e_per_kWh,
        }});
      }
    }
  }, [shipToDestination, autoSyncEnvFactors]);

  // TCO Calculations Orchestration
  useEffect(() => {
    if (tcoAutoSync) {
      const preset = TCO_PRESETS[shipToDestination];
      const totalAHUs = envImpactParams.ahuDetails.reduce((sum, detail) => sum + detail.quantity, 0);
      dispatch({
        type: 'SET_TCO_PARAMS',
        payload: {
          maintParams: { ...preset.maintParams, numAHUs: totalAHUs },
          inflationRate: preset.inflationRate,
          replacementsPerYear: preset.disposalReplacementsPerYear,
        }
      });
    }
  }, [shipToDestination, tcoAutoSync, envImpactParams.ahuDetails]);

  useEffect(() => {
    const totalAHUs = envImpactParams.ahuDetails.reduce((sum, detail) => sum + detail.quantity, 0);
    if (tcoMaintParams.numAHUs !== totalAHUs) {
        handleStateChange('tcoMaintParams', {...tcoMaintParams, numAHUs: totalAHUs});
    }
  }, [envImpactParams.ahuDetails, tcoMaintParams]);
  
  useEffect(() => {
    if(envImpactResults) {
        const tcoResults = calculateTcoAnalysis({
            envImpactResults, directPurchaseCosts, subscriptionCosts, leasingCosts,
            envImpactParams, tcoMaintParams, tcoInflationRate, tcoProcurementPrices,
            tcoUnitOverrides, currency, leasingPeriodMonths
        });
        dispatch({ type: 'SET_TCO_ANALYSIS_RESULTS', payload: tcoResults });
    }
  }, [
    envImpactResults, directPurchaseCosts, subscriptionCosts, leasingCosts,
    envImpactParams, tcoMaintParams, tcoInflationRate, tcoProcurementPrices,
    tcoUnitOverrides, currency, leasingPeriodMonths
  ]);


  const handleEnvImpactParamsChange = useCallback(<K extends keyof EnvironmentalImpactParams>(
    paramName: K,
    value: EnvironmentalImpactParams[K]
  ) => {
    dispatch({type: 'SET_ENV_IMPACT_PARAMS', payload: { ...envImpactParams, [paramName]: value }});
  }, [envImpactParams]);

  const handleGenerateReport = useCallback(async () => {
    handleStateChange('isLoadingReport', true);
    const reportData: ReportData = {
      projectName, generationDate: new Date().toLocaleDateString('en-CA'), currency, productQuantities: productQuantities.filter(pq => pq.quantity > 0), allProducts: ALL_PRODUCTS,
      commonFinancialParams: { currency, shipToDestination, incoterm, optOutInstallationCost, optOutUninstallationCost, optOutAirGuardCost },
      calculatedShippingDetails: { totalCBM: calculateTotalCBM(productQuantities, ALL_PRODUCTS), selectedRateUSD: selectedShippingRateUSD, finalShippingCost, wasCustomShippingCost: useCustomShippingCost, breakdown: shippingCostBreakdown },
      directPurchaseInputs: directPurchaseFullInputs,
      subscriptionInputs: { ...subscriptionFullInputs, periodMonths: subscriptionPeriodMonths, targetPaybackPeriod: subscriptionPricingDriver === 'payback' ? subscriptionTargetPaybackMonths : 'N/A', costOfFundsAnnualRate: subscriptionCostOfFundsRate },
      leasingInputs: { ...leasingFullInputs, periodMonths: leasingPeriodMonths, useOverrideSellingPrice: leasingUseOverrideSellingPrice, overrideSellingPrice: leasingOverrideSellingPrice, nafasBankLoanPeriodMonths: nafasBankLoanPeriodMonths },
      airguardOnlyInputs: { periodYears: airguardOnlyPeriodYears, sellingPriceDiscountPercentage: airguardOnlyDiscountPercentage, referralFeePercentage: airguardOnlyReferralFeePercentage },
      directPurchaseResults: directPurchaseCosts, 
      subscriptionResults: subscriptionCosts, 
      leasingResults: leasingCosts,
      airguardOnlyResults: airguardOnlyCosts,
      aiRecommendationContent: null, aiRecommendationGroundingSources: [], 
      environmentalImpactParams: envImpactParams, 
      environmentalImpactResults: envImpactResults,
      tcoAnalysisResults: tcoAnalysisResults,
    };
    try {
      generatePdfReport(reportData);
    } catch (error) {
      console.error("PDF generation failed:", error);
      alert("Failed to generate PDF. Check the console for details.");
    } finally {
      handleStateChange('isLoadingReport', false);
    }
  }, [
    state, finalShippingCost, selectedShippingRateUSD, directPurchaseFullInputs, 
    subscriptionFullInputs, leasingFullInputs, airguardOnlyFullInputs, shippingCostBreakdown
  ]);

  const renderInputsForModel = useCallback((modelId: string) => {
    switch(modelId) {
      case 'directPurchase':
        return <DirectPurchaseInputs state={state} dispatch={dispatch} />;
      case 'subscription':
        return <SubscriptionInputs state={state} dispatch={dispatch} />;
      case 'leasing':
        return <LeasingInputs state={state} dispatch={dispatch} />;
      case 'airguardOnly':
        return <AirGuardOnlyInputs state={state} dispatch={dispatch} />;
      default: return null;
    }
  }, [state]);

  return (
    <div className="min-h-screen w-full bg-[color:var(--theme-bg-main)]">
      <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8 pb-4 border-b border-[color:var(--theme-border-primary)]">
            <div className="flex-grow">
              <h1 className="text-2xl font-bold text-[color:var(--theme-text-headline)]">Nafas Pricing & Strategy Hub</h1>
              <input 
                  type="text" 
                  value={projectName}
                  onChange={(e) => dispatch({ type: 'SET_PROJECT_NAME', payload: e.target.value })}
                  placeholder="Enter Project Name..."
                  className="text-md bg-transparent focus:outline-none w-full text-[color:var(--theme-text-secondary)] mt-1"
              />
            </div>
            <Button onClick={handleGenerateReport} isLoading={isLoadingReport} variant="primary" size="md" className="flex-shrink-0 !px-6 !py-2.5">
              {isLoadingReport ? 'Generating...' : 'Generate Report'}
            </Button>
        </header>
        
        <div className="space-y-6">
            <Card title="1. Product Configuration" description="Start by building a quote. Select products from various categories and specify quantities. This list will form the basis for all financial calculations.">
              <div className="space-y-6 pt-4">
                <ProductAdder categorizedProducts={PRODUCT_CATEGORIES_DATA} onProductAdd={handleAddProductToQuote} />
                <SelectedProductsTable productQuantities={productQuantities} allProducts={ALL_PRODUCTS} currency={currency} onQuantityChange={handleProductQuantityChange} onRemoveProduct={handleRemoveProductFromQuote} />
              </div>
            </Card>
            
            <Card title="2. Global Financial & Service Parameters" description="Define project-wide financial settings. These parameters, such as currency, shipping, and service costs, apply globally across all pricing models.">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                  <Select label="Currency" id="currency-select" options={CURRENCY_OPTIONS} value={currency} onChange={(e) => handleStateChange('currency', e.target.value)}/>
                  <Input label="Global Target GM (%)" type="number" value={globalTargetGM} onChange={e => handleStateChange('globalTargetGM', parseFloat(e.target.value) || 0)} helperText="Global target gross margin for all models." />
                  <Input label="Global Material Discount (%)" type="number" value={globalMaterialDiscountPercentage} onChange={e => handleStateChange('globalMaterialDiscountPercentage', parseFloat(e.target.value) || 0)} helperText="Discount from supplier. Treated as additional margin." />
                </div>

                <div className="pt-4 mt-4">
                    <h4 className="text-md font-semibold text-[color:var(--theme-text-headline)] mb-4">Shipping & Logistics</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <Select label="Ship To" id="ship-to-select" options={SHIP_TO_OPTIONS} value={shipToDestination} onChange={(e) => handleStateChange('shipToDestination', e.target.value)}/>
                        <Select label="Incoterm" id="incoterm-select" options={INCOTERM_OPTIONS} value={incoterm} onChange={(e) => handleStateChange('incoterm', e.target.value)}/>
                        <Input label="Calculated Shipping Cost" type="text" value={`${currencySymbol}${finalShippingCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} readOnly disabled/>
                         <div className="flex items-center space-x-4">
                            <Checkbox id="is-palletized" label="Palletized" checked={isPalletized} onChange={e => handleStateChange('isPalletized', e.target.checked)} />
                            <Input label="No. of Pallets" type="number" value={numPallets} onChange={e => handleStateChange('numPallets', parseInt(e.target.value, 10) || 1)} disabled={!isPalletized} min="1" />
                        </div>
                        {incoterm === Incoterm.DDP && (
                            <>
                                <Select label="Product Group for Tax" options={taxProfileOptions} value={shipmentProductGroup} onChange={e => handleStateChange('shipmentProductGroup', e.target.value)} helperText="Determines Duty & VAT rates."/>
                                <Input label="Declared Goods Value (USD)" type="text" value={`$${goodsValueUSD.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} readOnly disabled helperText="Used for customs."/>
                            </>
                        )}
                    </div>
                    <div className="pt-4 mt-4">
                        <Checkbox id="use-custom-shipping" label="Override calculated shipping cost" checked={useCustomShippingCost} onChange={e => handleStateChange('useCustomShippingCost', e.target.checked)} />
                        {useCustomShippingCost && <div className="mt-2 pl-6"><Input id="custom-shipping-cost" label="Custom Shipping Cost" type="number" value={customShippingCost} onChange={e => handleStateChange('customShippingCost', parseFloat(e.target.value) || 0)} helperText="Enter a total fixed shipping cost." /></div>}
                    </div>
                    {!useCustomShippingCost && shippingCostBreakdown && (
                        <div className="mt-4">
                             <ShippingCostBreakdownView breakdown={shippingCostBreakdown} currency={currency} />
                        </div>
                    )}
                </div>
                
                <div className="pt-4 mt-4 border-t border-[color:var(--theme-border-primary)]">
                    <h4 className="text-md font-semibold text-[color:var(--theme-text-headline)] mb-4">Service Costs</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Installation Cost */}
                        <div className="space-y-2">
                            <Checkbox id="use-custom-installation-cost" label="Override Installation Cost" checked={useCustomInstallationCost} onChange={e => handleOverrideToggle('useCustomInstallationCost', 'optOutInstallationCost', e.target.checked)} />
                            {useCustomInstallationCost ? (
                                <Input id="custom-installation-cost" label="Custom Installation Cost" type="number" value={customInstallationCost} onChange={e => handleStateChange('customInstallationCost', parseFloat(e.target.value) || 0)} />
                            ) : (
                                <p className="text-sm text-[color:var(--theme-text-secondary)] pl-1">Calculated: <span className="font-medium text-[color:var(--theme-text-primary)]">{currencySymbol}{calculatedInstallationCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></p>
                            )}
                            <div className="pt-2">
                                <Checkbox id="opt-out-install" label="Opt-Out Installation" checked={optOutInstallationCost} onChange={e => handleStateChange('optOutInstallationCost', e.target.checked)} disabled={useCustomInstallationCost} />
                            </div>
                        </div>
                        
                        {/* AirGuard Cost */}
                        <div className="space-y-2">
                            <Checkbox id="use-custom-airguard-cost" label="Override AirGuard Cost" checked={useCustomAirGuardCost} onChange={e => handleOverrideToggle('useCustomAirGuardCost', 'optOutAirGuardCost', e.target.checked)} />
                            {useCustomAirGuardCost ? (
                                <Input id="custom-airguard-cost" label="Custom AirGuard Cost (Annual)" type="number" value={customAirGuardCostAnnual} onChange={e => handleStateChange('customAirGuardCostAnnual', parseFloat(e.target.value) || 0)} />
                            ) : (
                                 <p className="text-sm text-[color:var(--theme-text-secondary)] pl-1">Calculated: <span className="font-medium text-[color:var(--theme-text-primary)]">{currencySymbol}{calculatedAirGuardCostAnnual.toLocaleString(undefined, { maximumFractionDigits: 0 })} / year</span></p>
                            )}
                            <div className="pt-2">
                                <Checkbox id="opt-out-airguard" label="Opt-Out AirGuard" checked={optOutAirGuardCost} onChange={e => handleStateChange('optOutAirGuardCost', e.target.checked)} disabled={useCustomAirGuardCost} />
                            </div>
                        </div>

                        {/* Uninstallation Cost */}
                        <div className="space-y-2">
                            <Checkbox id="use-custom-uninstallation-cost" label="Override Uninstallation Cost" checked={useCustomUninstallationCost} onChange={e => handleOverrideToggle('useCustomUninstallationCost', 'optOutUninstallationCost', e.target.checked)} />
                            {useCustomUninstallationCost ? (
                                <Input id="custom-uninstallation-cost" label="Custom Uninstallation Cost" type="number" value={customUninstallationCost} onChange={e => handleStateChange('customUninstallationCost', parseFloat(e.target.value) || 0)} />
                            ) : (
                                <p className="text-sm text-[color:var(--theme-text-secondary)] pl-1">Calculated: <span className="font-medium text-[color:var(--theme-text-primary)]">{currencySymbol}{calculatedUninstallationCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></p>
                            )}
                            <div className="pt-2">
                                <Checkbox id="opt-out-uninstall" label="Opt-Out Uninstallation" checked={optOutUninstallationCost} onChange={e => handleStateChange('optOutUninstallationCost', e.target.checked)} disabled={useCustomUninstallationCost} />
                            </div>
                        </div>
                    </div>
                </div>
            </Card>

            <Card title="3. Pricing Model Parameters" description="Adjust the specific variables for each pricing model. Select a model tab to fine-tune its parameters, like target margins, discounts, and financing options.">
              <TabsComponent tabs={pricingModelTabs} activeTab={activeInputTab} onTabClick={(tabId) => handleStateChange('activeInputTab', tabId)} className="my-4"/>
              {renderInputsForModel(activeInputTab)}
            </Card>

            <div className="mt-12 pt-8 border-t border-[color:var(--theme-border-primary)]">
                <h2 className="text-2xl font-bold mb-6 text-center text-[color:var(--theme-text-headline)]">Financial & Impact Analysis</h2>
                <TabsComponent tabs={resultsTabs} activeTab={activeResultsTab} onTabClick={(tabId) => handleStateChange('activeResultsTab', tabId)} className="mb-6"/>
                
                <div className="mt-6">
                  {activeResultsTab === 'directPurchase' && <DirectPurchaseResultsView costs={directPurchaseCosts} currency={currency} productQuantities={productQuantities} allProducts={ALL_PRODUCTS} modelType='directPurchase' directPurchaseInputs={directPurchaseFullInputs} />}
                  {activeResultsTab === 'subscription' && <SubscriptionResultsView costs={subscriptionCosts} currency={currency} productQuantities={productQuantities} allProducts={ALL_PRODUCTS} modelType='subscription' subscriptionPeriodMonths={subscriptionPeriodMonths} pricingDriver={subscriptionPricingDriver} targetGM={globalTargetGM} targetPaybackPeriodMonths={subscriptionTargetPaybackMonths} />}
                  {activeResultsTab === 'leasing' && <LeasingResultsView costs={leasingCosts} currency={currency} productQuantities={productQuantities} allProducts={ALL_PRODUCTS} modelType='leasing' leasingParams={leasingFullInputs} />}
                  {activeResultsTab === 'airguardOnly' && <AirGuardOnlyView costs={airguardOnlyCosts} currency={currency} />}
                  {activeResultsTab === 'environmentalImpact' && (
                    <EnvironmentalImpactView
                      state={state}
                      dispatch={dispatch}
                      onParamsChange={handleEnvImpactParamsChange}
                    />
                  )}
                  {activeResultsTab === 'ahuConfigurator' && (
                    <AHUConfiguratorView />
                  )}
                  {activeResultsTab === 'fcuConfigurator' && (
                    <FCUConfiguratorView />
                  )}
                </div>
            </div>
        </div>
      </main>
    </div>
  );
};

export default App;
