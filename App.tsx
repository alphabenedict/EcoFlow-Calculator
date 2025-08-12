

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
import { ShippingCostBreakdownView } from './components/views/ShippingCostBreakdownView';
import { Button } from './components/common/Button';
import { Input } from './components/common/Input';
import { Select } from './components/common/Select';
import { Checkbox } from './components/common/Checkbox';
import { ProductAdder } from './components/input/ProductAdder';
import { SelectedProductsTable } from './components/input/SelectedProductsTable';
import { CollapsibleSection } from './components/common/CollapsibleSection';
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
  TAX_PROFILE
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
import { calculateEnvironmentalImpact } from './services/environmentalImpactService';

const App: React.FC = () => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const {
    // Destructure all state properties
    projectName, productQuantities, currency,
    shipToDestination, incoterm, globalTargetGM, useCustomShippingCost, customShippingCost,
    isPalletized, numPallets, totalWeightKg, goodsValueUSD, shipmentProductGroup, shippingCostBreakdown,
    directPurchaseSellingPriceDiscount, directPurchaseReferralFeePercentage, directPurchaseIncludeShippingInCOGS,
    directPurchaseIncludeInstallationInCOGS, directPurchaseIncludeFirstYearAirGuardInCOGS,
    directPurchaseIncludeUninstallationInCOGS, subscriptionSellingPriceDiscount, subscriptionPeriodMonths, subscriptionReferralFeePercentage, subscriptionPricingDriver, subscriptionTargetPaybackMonths,
    leasingSellingPriceDiscount, leasingPeriodMonths, leasingResidualValuePercentage, leasingInterestRateAnnual, leasingReferralFeePercentage,
    leasingDownPaymentPercentage, bundleAirGuardInLease,
    useNafasBankFinancing, nafasBankInterestRateAnnual, nafasBankLoanPeriodMonths, includeShippingInNafasBankLoan,
    leasingBuildingType, leasingUseOverrideSellingPrice, leasingOverrideSellingPrice, airguardOnlyPeriodYears,
    airguardOnlyDiscountPercentage, airguardOnlyReferralFeePercentage,
    useCustomInstallationCost, customInstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual,
    useCustomUninstallationCost, customUninstallationCost, optOutInstallationCost,
    optOutUninstallationCost, optOutAirGuardCost, directPurchaseCosts,
    subscriptionCosts, leasingCosts, airguardOnlyCosts, envImpactParams,
    envImpactResults, autoSyncEnvFactors, isLoadingReport, activeInputTab, activeResultsTab, openSections,
    // Derived costs from state
    finalShippingCost, selectedShippingRateUSD, calculatedInstallationCost,
    calculatedAirGuardCostAnnual, calculatedUninstallationCost,
    // New global discount state
    globalMaterialDiscountPercentage,
  } = state;

  const pricingModelTabs: Tab[] = [
    { id: 'directPurchase', label: 'Direct Purchase' },
    { id: 'leasing', label: 'Financing Lease' },
    { id: 'airguardOnly', label: 'AirGuard Service Only' },
    { id: 'subscription', label: 'Subscription' },
  ];

  const resultsTabs: Tab[] = [
    ...pricingModelTabs,
    { id: 'environmentalImpact', label: 'Environmental Impact' }
  ];

  const taxProfileOptions = useMemo(() => {
      return Object.keys(TAX_PROFILE).map(group => ({ value: group, label: group.replace(/_/g, ' ') }));
  }, []);

  const toggleSection = useCallback((section: keyof typeof openSections) => {
    dispatch({ type: 'TOGGLE_SECTION', payload: section });
  }, []);

  const handleStateChange = useCallback((key: keyof typeof initialState, value: any) => {
    dispatch({ type: 'SET_STATE_VALUE', payload: { key, value } });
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
        shippingBreakdown: state.shippingCostBreakdown, // Keep existing breakdown when using custom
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
      currency, cogsPercentage: DEFAULT_COMMON_PARAMS_BASE.cogsPercentage, materialDiscountPercentage: globalMaterialDiscountPercentage, referralFeePercentage: subscriptionReferralFeePercentage, shippingCost: finalShippingCost, shipToDestination, incoterm, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, sellingPriceDiscountPercentage: subscriptionSellingPriceDiscount, subscriptionPeriodMonths, targetGM: globalTargetGM, pricingDriver: subscriptionPricingDriver, targetPaybackPeriodMonths: subscriptionTargetPaybackMonths,
  }), [currency, globalMaterialDiscountPercentage, subscriptionReferralFeePercentage, finalShippingCost, shipToDestination, incoterm, useCustomInstallationCost, customInstallationCost, optOutInstallationCost, useCustomUninstallationCost, customUninstallationCost, optOutUninstallationCost, useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost, subscriptionSellingPriceDiscount, subscriptionPeriodMonths, globalTargetGM, subscriptionPricingDriver, subscriptionTargetPaybackMonths]);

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
      subscriptionInputs: { ...subscriptionFullInputs, periodMonths: subscriptionPeriodMonths, targetPaybackPeriod: subscriptionPricingDriver === 'payback' ? subscriptionTargetPaybackMonths : 'N/A' },
      leasingInputs: { ...leasingFullInputs, periodMonths: leasingPeriodMonths, useOverrideSellingPrice: leasingUseOverrideSellingPrice, overrideSellingPrice: leasingOverrideSellingPrice, nafasBankLoanPeriodMonths: nafasBankLoanPeriodMonths },
      airguardOnlyInputs: { periodYears: airguardOnlyPeriodYears, sellingPriceDiscountPercentage: airguardOnlyDiscountPercentage, referralFeePercentage: airguardOnlyReferralFeePercentage },
      directPurchaseResults: directPurchaseCosts, 
      subscriptionResults: subscriptionCosts, 
      leasingResults: leasingCosts,
      airguardOnlyResults: airguardOnlyCosts,
      aiRecommendationContent: null, aiRecommendationGroundingSources: [], environmentalImpactParams: envImpactParams, environmentalImpactResults: envImpactResults,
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
      <main className="page-container">
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8 pb-4 border-b border-[color:var(--theme-border-primary)]">
            <div className="w-full sm:w-auto">
              <h1 className="text-xl font-medium text-[color:var(--theme-text-primary)]">Nafas Pricing & Strategy Hub</h1>
              <input 
                  type="text" 
                  value={projectName}
                  onChange={(e) => dispatch({ type: 'SET_PROJECT_NAME', payload: e.target.value })}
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <Select label="Currency" id="currency-select" options={CURRENCY_OPTIONS} value={currency} onChange={(e) => handleStateChange('currency', e.target.value)}/>
                  <Input label="Global Target GM (%)" type="number" value={globalTargetGM} onChange={e => handleStateChange('globalTargetGM', parseFloat(e.target.value) || 0)} helperText="Global target gross margin for all models. Use 0 to calculate from standard market price." />
                  <Input label="Global Material Discount (%)" type="number" value={globalMaterialDiscountPercentage} onChange={e => handleStateChange('globalMaterialDiscountPercentage', parseFloat(e.target.value) || 0)} helperText="Discount from supplier. Treated as additional margin for Nafas." />
                </div>

                <div className="pt-4 mt-4 border-t border-[color:var(--theme-border-secondary)]">
                    <h4 className="text-md font-medium text-[color:var(--theme-text-headline)] mb-4">Shipping & Logistics</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <Select label="Ship To" id="ship-to-select" options={SHIP_TO_OPTIONS} value={shipToDestination} onChange={(e) => handleStateChange('shipToDestination', e.target.value)}/>
                        <Select label="Incoterm" id="incoterm-select" options={INCOTERM_OPTIONS} value={incoterm} onChange={(e) => handleStateChange('incoterm', e.target.value)}/>
                        <div>
                            <label className="block text-sm font-medium mb-1 text-[color:var(--theme-text-secondary)]">Calculated Shipping Cost</label>
                            <div className="p-2 border border-[color:var(--theme-border-input)] rounded-md bg-[color:var(--theme-bg-card-secondary)]">
                                <p className="text-sm font-medium">{currencySymbol}{finalShippingCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                            </div>
                        </div>
                         <div className="flex items-center space-x-4">
                            <Checkbox id="is-palletized" label="Palletized" checked={isPalletized} onChange={e => handleStateChange('isPalletized', e.target.checked)} />
                            <Input label="No. of Pallets" type="number" value={numPallets} onChange={e => handleStateChange('numPallets', parseInt(e.target.value, 10) || 1)} disabled={!isPalletized} min="1" />
                        </div>
                        {incoterm === Incoterm.DDP && (
                            <>
                                <Select label="Product Group for Tax" options={taxProfileOptions} value={shipmentProductGroup} onChange={e => handleStateChange('shipmentProductGroup', e.target.value)} helperText="Determines Duty & VAT rates."/>
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-[color:var(--theme-text-secondary)]">Declared Goods Value</label>
                                    <div className="p-2 border border-[color:var(--theme-border-input)] rounded-md bg-[color:var(--theme-bg-card-secondary)]">
                                        <p className="text-sm font-medium">${goodsValueUSD.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                                    </div>
                                    <p className="mt-1 text-xs text-[color:var(--theme-text-tertiary)]">Derived from quote items. Used for customs.</p>
                                </div>
                            </>
                        )}
                    </div>
                    <div className="pt-4 mt-4 border-t border-[color:var(--theme-border-secondary)]">
                        <Checkbox id="use-custom-shipping" label="Override calculated shipping cost" checked={useCustomShippingCost} onChange={e => handleStateChange('useCustomShippingCost', e.target.checked)} />
                        {useCustomShippingCost && <div className="mt-2 pl-6"><Input id="custom-shipping-cost" label="Custom Shipping Cost" type="number" value={customShippingCost} onChange={e => handleStateChange('customShippingCost', parseFloat(e.target.value) || 0)} helperText="Enter a total fixed shipping cost." /></div>}
                    </div>
                    {!useCustomShippingCost && shippingCostBreakdown && (
                        <div className="mt-4 pt-4 border-t border-dashed border-[color:var(--theme-border-secondary)]">
                             <ShippingCostBreakdownView breakdown={shippingCostBreakdown} currency={currency} />
                        </div>
                    )}
                </div>


                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 mt-4 border-t border-[color:var(--theme-border-secondary)]">
                    <div>
                        <Checkbox id="opt-out-install" label="Opt-Out Installation" checked={optOutInstallationCost} onChange={e => handleStateChange('optOutInstallationCost', e.target.checked)} helperText="If unchecked, cost is calculated per unit or set manually below."/>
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
                                    <Checkbox id="use-custom-install" label="Use Custom Cost" checked={useCustomInstallationCost} onChange={e => handleStateChange('useCustomInstallationCost', e.target.checked)}/>
                                    {useCustomInstallationCost && (
                                        <div className="mt-2">
                                            <Input label="Custom Total Cost" type="number" value={customInstallationCost} onChange={e => handleStateChange('customInstallationCost', parseFloat(e.target.value) || 0)} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                     <div>
                        <Checkbox id="opt-out-airguard" label="Opt-Out AirGuard" checked={optOutAirGuardCost} onChange={e => handleStateChange('optOutAirGuardCost', e.target.checked)} helperText="If unchecked, cost is calculated per unit or set manually below."/>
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
                                    <Checkbox id="use-custom-airguard" label="Use Custom Cost" checked={useCustomAirGuardCost} onChange={e => handleStateChange('useCustomAirGuardCost', e.target.checked)}/>
                                    {useCustomAirGuardCost && (
                                        <div className="mt-2">
                                            <Input label="Custom Total Annual Cost" type="number" value={customAirGuardCostAnnual} onChange={e => handleStateChange('customAirGuardCostAnnual', parseFloat(e.target.value) || 0)} />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                     <div>
                        <Checkbox id="opt-out-uninstall" label="Opt-Out Uninstallation" checked={optOutUninstallationCost} onChange={e => handleStateChange('optOutUninstallationCost', e.target.checked)} helperText="If unchecked, cost is calculated per unit or set manually below."/>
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
                                    <Checkbox id="use-custom-uninstall" label="Use Custom Cost" checked={useCustomUninstallationCost} onChange={e => handleStateChange('useCustomUninstallationCost', e.target.checked)}/>
                                    {useCustomUninstallationCost && (
                                        <div className="mt-2">
                                            <Input label="Custom Total Cost" type="number" value={customUninstallationCost} onChange={e => handleStateChange('customUninstallationCost', parseFloat(e.target.value) || 0)} />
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
            <TabsComponent tabs={pricingModelTabs} activeTab={activeInputTab} onTabClick={(tabId) => handleStateChange('activeInputTab', tabId)} className="mb-4"/>
            {renderInputsForModel(activeInputTab)}
          </CollapsibleSection>
        </div>

        <div className="mt-12 pt-8 border-t border-[color:var(--theme-border-primary)]">
            <h2 className="text-2xl font-medium mb-6 text-center">Financial & Impact Analysis</h2>
            <TabsComponent tabs={resultsTabs} activeTab={activeResultsTab} onTabClick={(tabId) => handleStateChange('activeResultsTab', tabId)} className="mb-6"/>
            
            <div className="mt-6">
              {activeResultsTab === 'directPurchase' && <DirectPurchaseResultsView costs={directPurchaseCosts} currency={currency} productQuantities={productQuantities} allProducts={ALL_PRODUCTS} modelType='directPurchase' directPurchaseInputs={directPurchaseFullInputs} />}
              {activeResultsTab === 'subscription' && <SubscriptionResultsView costs={subscriptionCosts} currency={currency} productQuantities={productQuantities} allProducts={ALL_PRODUCTS} modelType='subscription' subscriptionPeriodMonths={subscriptionPeriodMonths} pricingDriver={subscriptionPricingDriver} targetGM={globalTargetGM} targetPaybackPeriodMonths={subscriptionTargetPaybackMonths} />}
              {activeResultsTab === 'leasing' && <LeasingResultsView costs={leasingCosts} currency={currency} productQuantities={productQuantities} allProducts={ALL_PRODUCTS} modelType='leasing' leasingParams={leasingFullInputs} />}
              {activeResultsTab === 'airguardOnly' && <AirGuardOnlyView costs={airguardOnlyCosts} currency={currency} />}
              {activeResultsTab === 'environmentalImpact' && (
                <EnvironmentalImpactView
                  params={envImpactParams}
                  results={envImpactResults}
                  onParamsChange={handleEnvImpactParamsChange}
                  currency={currency}
                  directPurchaseCosts={directPurchaseCosts}
                  subscriptionCosts={subscriptionCosts}
                  leasingCosts={leasingCosts}
                  shipToDestination={shipToDestination}
                  autoSyncEnvFactors={autoSyncEnvFactors}
                  setAutoSyncEnvFactors={(value) => handleStateChange('autoSyncEnvFactors', value)}
                  leasingPeriodMonths={leasingPeriodMonths}
                />
              )}
            </div>
        </div>
      </main>
    </div>
  );
};

export default App;