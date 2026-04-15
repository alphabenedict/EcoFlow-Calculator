export type PageId =
  | 'home'
  | 'projects'
  | 'subscription'
  | 'directPurchase'
  | 'fcuComparison'
  | 'ahuComparison'
  | 'sensitivity'
  | 'skuData'
  | 'assumptions';

export type PricingMode = 'subscription' | 'directPurchase' | 'leaseToOwn';
export type ScenarioCategory = 'FCU' | 'AHU';
export type ProjectStatus = 'Draft' | 'Shared Internally' | 'Final';
export type SkuCategory = 'FCU' | 'AHU' | 'Board' | 'Pre-filter' | 'Accessory';
export type RouteName = 'Indonesia' | 'MENA Direct' | 'MENA via Jakarta';
export type MarketName = 'Indonesia' | 'UAE' | 'Qatar' | 'Singapore' | 'MENA Direct';
export type SubscriptionTargetMetric = 'Gross Margin %' | 'Payback (months)';
export type DirectPurchaseTargetMetric = 'Gross Margin %' | 'Markup %';
export type AhuBaseline = 'HEPA' | 'MERV13' | 'MERV15';
export type FcuBaseline = 'Dyson / Portable Purifier' | 'Existing Filters';

export interface ShippingRates {
  chinaToJakarta: number;
  chinaToDohaDirect: number;
  viaJakarta: number;
  freightBasis: string;
}

export interface SkuRecord {
  id: string;
  description: string;
  category: SkuCategory;
  unitPriceUSD: number;
  remarks: string;
  cbmPerUnit: number;
  shipping: ShippingRates;
  active: boolean;
}

export interface CommercialAssumptions {
  warehousingCostPerUnitMonth: number;
  importTaxRate: number;
  laborCostPerUnitInstallDeinstall: number;
  installationDeinstallationPer50Units: number;
  maintenanceVisitsPerYear: number;
  maintenanceLaborCostPerVisitUnit: number;
  filterConsumablesCostPerVisitUnit: number;
  annualMaintenanceCostPerUnit: number;
  costOfFundsPerAnnum: number;
  assetUsefulLifeYears: number;
  residualValuePctOfCogs: number;
}

export interface MarketAssumptions {
  energyCostPerKwh: number;
  annualActiveHours: number;
  fanPowerWatts: number;
  carbonFactorKgPerKwh: number;
  hepaMervChangesPerYear: number;
  hepaMervCostPerChange: number;
  f7ChangesPerYear: number;
  f7CostPerChange: number;
  g4ChangesPerYear: number;
  g4CostPerChange: number;
  laborVisitsPerYear: number;
  laborHoursPerVisit: number;
  laborRatePerHour: number;
  filterDisposalPerUnitYear: number;
  dysonFilterChangesPerYear: number;
  dysonFilterCostPerChange: number;
  dysonPurchasePricePerUnit: number;
  dysonAssetLifeYears: number;
  dysonPortablePowerWatts: number;
}

export interface AssumptionProfile {
  routeDefaults: Record<RouteName, CommercialAssumptions>;
  marketDefaults: Record<string, MarketAssumptions>;
}

export interface QuoteLineItem {
  id: string;
  skuId: string;
  quantity: number;
}

export interface ScenarioChangeLog {
  id: string;
  editorName: string;
  timestamp: string;
  action: string;
}

export interface ComparisonInputs {
  totalQuantity: number;
  ecoflowQuantity: number;
  baselineQuantity: number;
  totalFilterCount: number;
  annualSubscriptionPriceOverride: number | null;
}

export interface ScenarioRecord {
  id: string;
  name: string;
  category: ScenarioCategory;
  pricingMode: PricingMode;
  market: string;
  route: RouteName;
  subscriptionMonths: number;
  subscriptionTargetMetric: SubscriptionTargetMetric;
  subscriptionTargetValue: number;
  directPurchaseTargetMetric: DirectPurchaseTargetMetric;
  directPurchaseTargetValue: number;
  comparisonBaselineAHU: AhuBaseline;
  comparisonBaselineFCU: FcuBaseline;
  comparisonInputs: ComparisonInputs;
  lineItems: QuoteLineItem[];
  assumptions: {
    commercial: CommercialAssumptions;
    market: MarketAssumptions;
  };
  notes: string;
  updatedAt: string;
  changeLog: ScenarioChangeLog[];
}

export interface ProjectRecord {
  id: string;
  name: string;
  clientName: string;
  site: string;
  buildingType: string;
  salesOwner: string;
  status: ProjectStatus;
  notes: string;
  scenarios: ScenarioRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface AppDatabase {
  skus: SkuRecord[];
  assumptions: AssumptionProfile;
  projects: ProjectRecord[];
}

export interface SubscriptionLineSummary {
  lineId: string;
  skuId: string;
  category: SkuCategory;
  quantity: number;
  unitPriceUSD: number;
  shippingPerUnit: number;
  warehousingPerUnit: number;
  importTaxPerUnit: number;
  laborAndMaintenancePerUnit: number;
  installPerUnit: number;
  costOfFundsPerUnit: number;
  depreciationPerUnit: number;
  landedCostPerUnit: number;
  sellPricePerUnit: number;
  grossMarginPct: number;
  paybackMonths: number;
  monthlySubscriptionPerUnit: number;
  totalDealValue: number;
}

export interface SubscriptionSummary {
  lineItems: SubscriptionLineSummary[];
  totalUnits: number;
  weightedMonthlySubscriptionPerUnit: number;
  totalMonthlySubscription: number;
  totalDealValue: number;
  weightedLandedCostPerUnit: number;
  weightedSellPricePerUnit: number;
  weightedGrossMarginPct: number;
  weightedPaybackMonths: number;
  breakdown: {
    cogs: number;
    shipping: number;
    warehousing: number;
    tax: number;
    laborAndMaintenance: number;
    installation: number;
    costOfFunds: number;
    depreciation: number;
  };
  formulas: string[];
}

export interface DirectPurchaseLineSummary {
  lineId: string;
  skuId: string;
  category: SkuCategory;
  quantity: number;
  unitPriceUSD: number;
  shippingPerUnit: number;
  importTaxPerUnit: number;
  installationPerUnit: number;
  landedCostPerUnit: number;
  sellPricePerUnit: number;
  grossMarginPct: number;
  markupPct: number;
  totalRevenue: number;
  totalGrossProfit: number;
}

export interface DirectPurchaseSummary {
  lineItems: DirectPurchaseLineSummary[];
  totalUnits: number;
  totalRevenue: number;
  totalGrossProfit: number;
  weightedSellPricePerUnit: number;
  weightedLandedCostPerUnit: number;
  weightedGrossMarginPct: number;
  weightedMarkupPct: number;
  formulas: string[];
}

export interface ComparisonTemplate {
  label: string;
  pressureDrop: number;
  primaryFilterChangesPerYear: number;
  primaryFilterCostPerChange: number;
  prefilterChangesPerYear: number;
  prefilterCostPerChange: number;
  laborVisitsPerYear: number;
  laborHoursPerVisit: number;
  laborRatePerHour: number;
  disposalPerUnitYear: number;
  portablePowerWatts?: number;
  capitalCostPerUnit?: number;
  capitalLifeYears?: number;
  filterProductionFactorKg?: number;
}

export interface ComparisonResult {
  baselineAnnualCost: number;
  ecoflowAnnualCost: number;
  annualCostSaving: number;
  annualCostSavingPct: number;
  baselineFiveYearCost: number;
  ecoflowFiveYearCost: number;
  fiveYearCostSaving: number;
  baselineAnnualCarbon: number;
  ecoflowAnnualCarbon: number;
  annualCarbonSaving: number;
  annualCarbonSavingPct: number;
  baselineFiveYearCarbon: number;
  ecoflowFiveYearCarbon: number;
  fiveYearCarbonSaving: number;
  breakdown: {
    baselineEnergy: number;
    ecoflowEnergy: number;
    baselineFilters: number;
    baselineLabor: number;
    baselineDisposal: number;
    baselineCapital: number;
    ecoflowSubscription: number;
  };
  warnings: string[];
  formulas: string[];
}
