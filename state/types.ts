import {
  Currency,
  ShipToDestination,
  Incoterm,
  BuildingType,
  ProductQuantity,
  CalculatedCosts,
  EnvironmentalImpactParams,
  EnvironmentalImpactResults,
  ShippingCostBreakdown,
  MaintParams,
  TcoAnalysisResults
} from '../types';

export interface AppState {
  projectName: string;
  productQuantities: ProductQuantity[];
  currency: Currency;
  shipToDestination: ShipToDestination;
  incoterm: Incoterm;
  globalTargetGM: number;
  globalMaterialDiscountPercentage: number;
  useCustomShippingCost: boolean;
  customShippingCost: number;
  
  // New Shipping Params
  isPalletized: boolean;
  numPallets: number;
  totalWeightKg: number; // derived from quote
  goodsValueUSD: number; // derived from quote, for customs
  shipmentProductGroup: string; // for DDP tax
  shippingCostBreakdown?: ShippingCostBreakdown;

  directPurchaseSellingPriceDiscount: number;
  directPurchaseReferralFeePercentage: number;
  directPurchaseIncludeShippingInCOGS: boolean;
  directPurchaseIncludeInstallationInCOGS: boolean;
  directPurchaseIncludeFirstYearAirGuardInCOGS: boolean;
  directPurchaseIncludeUninstallationInCOGS: boolean;
  subscriptionSellingPriceDiscount: number;
  subscriptionPeriodMonths: number;
  subscriptionReferralFeePercentage: number;
  subscriptionPricingDriver: 'gm' | 'payback';
  subscriptionTargetPaybackMonths: number;
  subscriptionCostOfFundsRate: number; // NEW
  leasingSellingPriceDiscount: number;
  leasingPeriodMonths: number;
  leasingResidualValuePercentage: number;
  leasingInterestRateAnnual: number;
  leasingReferralFeePercentage: number;
  leasingDownPaymentPercentage: number;
  bundleAirGuardInLease: boolean;
  useNafasBankFinancing: boolean;
  nafasBankInterestRateAnnual: number;
  nafasBankLoanPeriodMonths: number;
  includeShippingInNafasBankLoan: boolean;
  leasingBuildingType: BuildingType;
  leasingUseOverrideSellingPrice: boolean;
  leasingOverrideSellingPrice: number | null;
  airguardOnlyPeriodYears: number;
  airguardOnlyDiscountPercentage: number;
  airguardOnlyReferralFeePercentage: number;
  useCustomInstallationCost: boolean;
  customInstallationCost: number;
  useCustomAirGuardCost: boolean;
  customAirGuardCostAnnual: number;
  useCustomUninstallationCost: boolean;
  customUninstallationCost: number;
  optOutInstallationCost: boolean;
  optOutUninstallationCost: boolean;
  optOutAirGuardCost: boolean;
  directPurchaseCosts: CalculatedCosts | null;
  subscriptionCosts: CalculatedCosts | null;
  leasingCosts: CalculatedCosts | null;
  airguardOnlyCosts: CalculatedCosts | null;
  envImpactParams: EnvironmentalImpactParams;
  envImpactResults: EnvironmentalImpactResults | null;
  autoSyncEnvFactors: boolean;
  isLoadingReport: boolean;
  activeInputTab: string;
  activeResultsTab: string;
  // Derived costs moved from component state to global state
  finalShippingCost: number;
  selectedShippingRateUSD: number;
  calculatedInstallationCost: number;
  calculatedAirGuardCostAnnual: number;
  calculatedUninstallationCost: number;

  // TCO params
  tcoMaintParams: MaintParams;
  tcoInflationRate: number;
  tcoProcurementPrices: Record<number, number>;
  tcoUnitOverrides: Record<number, string>;
  tcoAutoSync: boolean;
  tcoAnalysisResults: TcoAnalysisResults | null;

  operatingSavingsPerspective: 'directPurchase' | 'leasing' | 'subscription';
}

export type AppAction =
  | { type: 'SET_PROJECT_NAME'; payload: string }
  | { type: 'SET_PRODUCT_QUANTITY'; payload: { productId: string; quantity: number } }
  | { type: 'ADD_PRODUCT_TO_QUOTE'; payload: { productId: string; quantity: number } }
  | { type: 'REMOVE_PRODUCT_FROM_QUOTE'; payload: string }
  | { type: 'SET_STATE_VALUE'; payload: { key: keyof AppState; value: any } }
  | { type: 'SET_LEASING_RESIDUAL_VALUE'; payload: number }
  | { type: 'SET_SUBSCRIPTION_PAYBACK_TARGET'; payload: number }
  | { type: 'SET_ENV_IMPACT_PARAMS'; payload: EnvironmentalImpactParams }
  | { type: 'SET_DIRECT_PURCHASE_COSTS', payload: CalculatedCosts | null }
  | { type: 'SET_SUBSCRIPTION_COSTS', payload: CalculatedCosts | null }
  | { type: 'SET_LEASING_COSTS', payload: CalculatedCosts | null }
  | { type: 'SET_AIRGUARD_ONLY_COSTS', payload: CalculatedCosts | null }
  | { type: 'SET_ENV_IMPACT_RESULTS', payload: EnvironmentalImpactResults | null }
  | { type: 'SET_DERIVED_COSTS'; payload: { 
      calculatedInstallationCost?: number;
      calculatedAirGuardCostAnnual?: number;
      calculatedUninstallationCost?: number;
    }
  }
  | { type: 'SET_DERIVED_SHIPPING_INPUTS'; payload: { 
      totalWeightKg: number;
      goodsValueUSD: number;
    }
  }
  | { type: 'SET_SHIPPING_COSTS'; payload: { 
      finalShippingCost: number;
      shippingBreakdown: ShippingCostBreakdown;
      selectedShippingRateUSD: number;
    }
  }
  | { type: 'SET_TCO_PARAMS'; payload: { maintParams: MaintParams; inflationRate: number; replacementsPerYear: number } }
  | { type: 'SET_TCO_ANALYSIS_RESULTS', payload: TcoAnalysisResults | null };