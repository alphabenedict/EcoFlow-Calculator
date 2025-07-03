
export interface PricingTier {
  minQty: number;
  maxQty: number;
  price: number; // This price is always in USD
}

export interface SubscriptionPricePoint { // New
  contractLengthYears: number;
  paybackPeriodMonths: number;
  monthlyPriceUSD: number;
  monthlyPriceIDR: number;
}

export interface Product {
  id: string;
  name: string;
  unit: string; // e.g., 'unit(s)'
  tiers: PricingTier[]; // Represents MESP's cost / Partner price. Used for COGS calculation.
  packingCBM: number; // Cubic meter volume for one unit for shipping
  marketSpecificDirectPurchasePrice?: { amount: number; currency: Currency }; // New: For market-specific DP (e.g., IDR retail)
  subscriptionOptions?: SubscriptionPricePoint[]; // New: For specific subscription prices from sheets
}

export interface ProductCategory {
  name: string;
  products: Product[];
}

export interface ProductQuantity {
  productId: string;
  quantity: number;
}

export enum Currency {
  USD = 'USD',
  IDR = 'IDR',
  QAR = 'QAR',
  SGD = 'SGD',
}

export enum ShipToDestination {
  Indonesia = 'Indonesia',
  Qatar = 'Qatar',
}

export enum Incoterm {
  CIF = 'CIF',
  DDP = 'DDP',
}

// New: Enum for building types to determine residual value schedules
export enum BuildingType {
  HeavyUse = 'HeavyUse',
  BalancedUse = 'BalancedUse',
  LongLifespan = 'LongLifespan',
}

export interface ShippingRate {
  destination: ShipToDestination;
  incoterm: Incoterm;
  ratePerCBM_USD: number;
  notes: string;
}

export interface CommonPricingParamsBase {
  currency: Currency;
  cogsPercentage: number;
  taxPercentage: number;
  discountPercentage: number;
  referralFeePercentage: number;
  shippingCost: number;
  shipToDestination: ShipToDestination;
  incoterm: Incoterm;
  useCustomInstallationCost?: boolean;
  customInstallationCost?: number;
  optOutInstallationCost?: boolean;
  // Maintenance Cost removed
  useCustomUninstallationCost?: boolean;
  customUninstallationCost?: number;
  optOutUninstallationCost?: boolean;
  useCustomAirGuardCost?: boolean; // Renamed from useCustomMaintenanceCost for clarity
  customAirGuardCostAnnual?: number; // Renamed from customMaintenanceCostAnnual
  optOutAirGuardCost?: boolean; // Renamed from optOutMaintenanceCost
}

export interface CommonPricingParams extends CommonPricingParamsBase {}


export interface DirectPurchasePricingParams extends CommonPricingParamsBase {
  sellingPriceDiscountPercentage: number;
  targetGM?: number;
  materialDiscountPercentage?: number;
  includeShippingInCOGS?: boolean;
  includeInstallationInCOGS?: boolean;
  includeFirstYearAirGuardInCOGS?: boolean; // Renamed from includeMaintenanceInCOGS
  includeUninstallationInCOGS?: boolean;
}

export interface SubscriptionPricingParams extends CommonPricingParamsBase {
  sellingPriceDiscountPercentage: number;
  subscriptionPeriodMonths: number;
  // useCustomAirGuardCost, customAirGuardCostAnnual, optOutAirGuardCost inherited from CommonPricingParamsBase
  targetGM?: number;
  pricingDriver?: 'gm' | 'payback';
  targetPaybackPeriodMonths?: number;
}

export interface LeasingPricingParams extends CommonPricingParamsBase {
  sellingPriceDiscountPercentage: number;
  leasingPeriodMonths: number;
  residualValuePercentage: number;
  interestRateAnnual: number; // Interest rate Nafas charges client
  downPaymentPercentage?: number;
  targetGM?: number;
  bundleAirGuardInLease?: boolean;
  // AirGuard cost (annual) will be applied from CommonPricingParamsBase
  useNafasBankFinancing?: boolean; // NEW: If Nafas uses a bank loan
  nafasBankInterestRateAnnual?: number; // NEW: Interest rate Nafas pays to its bank
  includeShippingInNafasBankLoan?: boolean; // NEW: If bank loan covers Nafas's shipping cost
  buildingType: BuildingType; // NEW: To select residual value schedule
}

// BankLeasingPricingParams removed as it's merged conceptually into enhanced In-House Leasing

export interface YearlySubscriptionBreakdownItem {
  year: number;
  annualRevenue: number;
  cumulativeRevenue: number; // Added
  annualHardwareAmortization: number;
  annualAirGuardCost: number; // This now solely represents AirGuard service
  annualReferralFee: number;
  annualUninstallationCostIncurred: number;
  annualProfit: number;
  cumulativeProfit: number;
  cumulativeCashFlow: number;
}

export interface YearlyLeasingClientPaymentItem {
  year: number;
  annualLeasePaymentByClient: number; // This is the hardware lease payment + tax
  cumulativeLeasePaymentByClient: number; // Cumulative of above
  annualSeparateAirGuardFeeClientExTax?: number; // Added for unbundled scenario
  financingCostComponent?: number; // Total financing (interest + referral) on CLIENT'S lease
  principalRepaymentComponent?: number; // Principal repayment from CLIENT on THEIR lease
  nafasAnnualNetRevenue?: number;
  annualInterestComponent?: number; // Interest component from CLIENT'S lease
  annualReferralFeeComponent?: number; // Referral fee component on CLIENT'S lease
  isHwCogsRecovered?: boolean; // New: To indicate if HW COGS (or bank loan principal if financed) is recovered by this year
}


export interface NafasBankLoanAmortizationItem { // NEW: For internal Nafas bank loan amortization
    year: number;
    startLoanPrincipal: number;
    interestPaidToBank: number;
    loanPrincipalPaydownByNafas: number;
    totalPaymentToBankByNafas: number;
    endLoanPrincipal: number;
    remainingLoanPrincipalPercentage?: number;
}


export interface CalculatedCosts {
  totalMaterialCost: number;
  costOfGoodsSold: number; // For DP & Leasing (Nafas's HW COGS), Sub (Nafas's Upfront COGS)
  discountAmount: number;

  originalSellingPrice?: number;
  sellingPriceDiscountAmount?: number;
  finalSellingPrice: number; // For Leasing: Monthly HARDWARE lease component (ex-tax, after discount)

  taxAmount: number; // For Leasing: Tax on *total* hardware lease revenue for the period.
  referralFeeAmount: number;
  finalPrice: number; // For Leasing (if bundled AG): Monthly HW+AG lease payment (To Customer, incl. tax). If unbundled, this might be just HW part.

  grossProfitAmount?: number;
  grossMarginPercentage?: number;

  priceAfterDiscount: number; // Represents total direct MESP outlay before markups

  monthlyUpfrontCostAmortized?: number;
  monthlyAirGuardCost?: number; // This is specifically for AirGuard COST to Nafas
  totalMonthlyCostBase?: number;
  monthlySubscriptionPrice?: number;
  annualRecurringRevenue?: number;
  totalSubscriptionRevenue?: number;
  totalSubscriptionCost?: number;
  subscriptionProfit?: number;
  paybackPeriodMonths?: number;

  calculatedInstallationCost?: number;
  installationCostOptedOut?: boolean;
  installationCostIncludedInCOGS?: boolean;

  firstYearAirGuardCostForDP?: number; // Specific for DP if bundled
  airGuardCostIncludedInCOGS_DP?: boolean; // Renamed from maintenanceCostIncludedInCOGS

  calculatedAirGuardCostAnnual?: number; // Retained for general AirGuard cost calculation
  airGuardCostOptedOut?: boolean; // Retained for general AirGuard opt-out

  calculatedUninstallationCost?: number;
  uninstallationCostOptedOut?: boolean;
  uninstallationCostIncludedInCOGS?: boolean;

  calculatedSubscriptionGM?: number;
  totalUpfrontShippingCost?: number;
  shippingCostIncludedInCOGS?: boolean;

  yearlySubscriptionBreakdown?: YearlySubscriptionBreakdownItem[];

  totalLeasedValue?: number; // Amount financed for hardware by client
  monthlyLeasePayment?: number; // For Leasing: Monthly HARDWARE lease component (inc-tax, after discount) from client
  totalLeaseRevenue?: number; // Total revenue to Nafas (ex-client-tax) from DP, HW Lease Pmts, AG Fees (if separate), RVR. This is what Nafas books as revenue.
  totalLeaseCost?: number; // Total Nafas cost for lease period (incl. its bank interest if financed)
  leaseProfit?: number;
  calculatedLeaseGM?: number;
  realizedResidualValue?: number;
  downPaymentAmount?: number; // Client's down payment to Nafas
  yearlyLeasingClientBreakdown?: YearlyLeasingClientPaymentItem[];
  
  nafasBankLoanAmortizationSchedule?: NafasBankLoanAmortizationItem[]; // NEW
  nafasBankLoanPrincipal?: number; // NEW: Amount Nafas borrowed
  totalInterestPaidToBankByNafas?: number; // NEW: Total interest Nafas pays its bank

  bundleAirGuardInLease?: boolean; // To pass the flag through
  separateMonthlyAirGuardFeeClientExTax?: number; // Monthly AirGuard fee charged to client (EXCLUDING tax)
  totalMonthlyClientOutlayForLease?: number; // (monthlyLeasePayment (HW_inc_tax) + separateMonthlyAirGuardFee_inc_tax). This is the client's total monthly cash out.
  totalClientPaymentInclTax?: number; // NEW: The grand total amount the client pays over the entire lease term, including DP, all payments (with tax), and RVR.


  breakdown: {
    material: number;
    shipping: number;
    installation: number;
    firstYearAirGuard?: number; // For DP
    uninstallation?: number;
    tax: number; // Monthly tax component (based on context, e.g., on monthly sub price or monthly lease price)
    referralFee: number; // Monthly referral fee component
    discount: number;
    cogsForChart?: number; // Monthly COGS for sub/lease pie
    gmForChart?: number; // Monthly GM for sub/lease pie
    airGuard?: number; // Monthly AirGuard cost to Nafas (for sub/lease pie)
  };
}

export interface Tab {
  id: string;
  label: string;
}

export interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
  retrievedContext?: {
    uri?: string;
    title?: string;
  };
}
export interface GroundingMetadata {
  groundingAttributions?: {
    sourceId: string;
    content: {
      mimeType: string;
      parts: {text: string}[];
    };
  }[];
  webSearchQueries?: string[];
  groundingChunks?: GroundingChunk[];
}
export interface Candidate {
  groundingMetadata?: GroundingMetadata;
}

export interface GenerateContentResponseData {
  text: string;
  candidates?: Candidate[];
}


export interface ReportData {
  projectName: string;
  generationDate: string;
  currency: Currency;

  productQuantities: ProductQuantity[];
  allProducts: Product[];

  commonFinancialParams: {
    currency: string;
    shipToDestination: string;
    incoterm: string;
    optOutInstallationCost?: boolean;
    optOutUninstallationCost?: boolean;
    optOutAirGuardCost?: boolean;
  };
  calculatedShippingDetails: {
    totalCBM: number;
    selectedRateUSD: number;
    finalShippingCost: number;
    wasCustomShippingCost: boolean;
  };

  directPurchaseInputs: {
    sellingPriceDiscountPercentage: number;
    taxPercentage: number;
    referralFeePercentage: number;
    targetGM?: number;
    materialDiscountPercentage?: number;
    includeShippingInCOGS?: boolean;
    includeInstallationInCOGS?: boolean;
    includeFirstYearAirGuardInCOGS?: boolean;
    includeUninstallationInCOGS?: boolean;
  };
  subscriptionInputs: {
    sellingPriceDiscountPercentage: number;
    periodMonths: number;
    targetPaybackPeriod?: number | string; 
    taxPercentage: number;
    referralFeePercentage: number;
    targetGM?: number;
    pricingDriver?: 'gm' | 'payback';
  };
  leasingInputs: { // This now includes Nafas bank financing details if used
    sellingPriceDiscountPercentage: number;
    periodMonths: number;
    residualValuePercentage: number;
    interestRateAnnual: number; // Nafas's rate to client
    taxPercentage: number;
    referralFeePercentage: number;
    downPaymentPercentage?: number;
    targetGM?: number;
    bundleAirGuardInLease?: boolean;
    useNafasBankFinancing?: boolean;
    nafasBankInterestRateAnnual?: number;
    includeShippingInNafasBankLoan?: boolean;
    buildingType?: BuildingType; // NEW: For report
  };
  // bankLeasingInputs removed

  directPurchaseResults: CalculatedCosts | null;
  subscriptionResults: CalculatedCosts | null;
  leasingResults: CalculatedCosts | null; 
  // bankLeasingResults removed

  aiProjectDescription?: string; 
  aiRecommendationContent: string | null; 
  aiRecommendationGroundingSources?: GroundingChunk[]; 

  environmentalImpactParams?: EnvironmentalImpactParams;
  environmentalImpactResults?: EnvironmentalImpactResults;
}

export enum ExistingFilterType {
  MERV8 = 'MERV8',
  MERV11 = 'MERV11',
  MERV13 = 'MERV13',
  MERV15 = 'MERV15',
  HEPA = 'HEPA',
  CUSTOM = 'CUSTOM',
}

export interface AHUDetail {
  id: string;
  name: string;
  quantity: number;
  airVolume_m3hr: number;
  existingFilterType: ExistingFilterType;
  existingFilterPressureDrop_Pa: number;
}

export interface EnvironmentalImpactParams {
  ahuDetails: AHUDetail[];
  fanEfficiencyPercentage: number;
  operationHoursPerDay: number;
  operationDaysPerYear: number;
  ecoflowFilterPressureDrop_Pa: number;
  energyCost_per_kWh: number;
  energyToCarbonFactor_kgCO2e_per_kWh: number;
  // New params for disposal calculation
  hepaModulesPerAHU: number;
  hepaModuleWeight_kg: number;
  co2ePerKgMaterial: number;
  replacementsPerYear: number;
}

export interface EnvironmentalImpactResultItem {
  annualEnergyConsumption_kWh: number;
  annualEnergyCost: number;
  annualCO2Emissions_kgCO2e: number;
}

export interface EnvironmentalImpactResults {
  existingFilter: EnvironmentalImpactResultItem;
  ecoflowFilter: EnvironmentalImpactResultItem;
  annualSavings: {
    energy_kWh: number;
    cost: number;
    co2_kgCO2e: number;
  };
  fiveYearSavings: {
    energy_kWh: number;
    cost: number;
    co2_kgCO2e: number;
  };
  equivalencies: SDGEquivalencies;
  disposalImpact?: {
    annualCo2e_kg: number;
  };
}

export interface SDGEquivalencyFactors {
  kgCO2ePerTreeYear: number;
  kgCO2ePerKmDriven: number;
  kgCO2ePerShortHaulFlight: number;
  kgCO2ePerKgBeef: number;
}

export interface SDGEquivalencies {
  treesPlanted: number;
  kmDrivenAvoided: number;
  shortHaulFlightsAvoided: number;
  kgBeefProductionAvoided: number;
}

export interface ProjectState {
  id: string;
  lastUpdated: string;

  projectName: string;
  productQuantities: ProductQuantity[];
  currency: Currency;
  shipToDestination: ShipToDestination;
  incoterm: Incoterm;
  useCustomShippingCost: boolean;
  customShippingCost: number;

  directPurchaseTargetGM: number;
  directPurchaseMaterialDiscountPercentage: number;
  directPurchaseSellingPriceDiscount: number;
  directPurchaseTaxPercentage: number;
  directPurchaseReferralFeePercentage: number;
  directPurchaseIncludeShippingInCOGS: boolean;
  directPurchaseIncludeInstallationInCOGS: boolean;
  directPurchaseIncludeFirstYearAirGuardInCOGS: boolean;
  directPurchaseIncludeUninstallationInCOGS: boolean;

  subscriptionTargetGM: number;
  subscriptionSellingPriceDiscount: number;
  subscriptionPeriodMonths: number;
  subscriptionTaxPercentage: number;
  subscriptionReferralFeePercentage: number;
  subscriptionMaterialDiscountPercentage: number;
  subscriptionPricingDriver: 'gm' | 'payback';
  subscriptionTargetPaybackMonths: number;

  leasingTargetGM: number;
  leasingSellingPriceDiscount: number;
  leasingPeriodMonths: number;
  leasingResidualValuePercentage: number;
  leasingInterestRateAnnual: number;
  leasingTaxPercentage: number;
  leasingReferralFeePercentage: number;
  leasingMaterialDiscountPercentage: number;
  leasingDownPaymentPercentage: number;
  bundleAirGuardInLease: boolean;
  useNafasBankFinancing: boolean;
  nafasBankInterestRateAnnual: number;
  includeShippingInNafasBankLoan: boolean;
  leasingBuildingType: BuildingType;

  useCustomInstallationCost: boolean;
  customInstallationCost: number;
  useCustomAirGuardCost: boolean;
  customAirGuardCostAnnual: number;
  useCustomUninstallationCost: boolean;
  customUninstallationCost: number;
  optOutInstallationCost: boolean;
  optOutUninstallationCost: boolean;
  optOutAirGuardCost: boolean;

  envImpactParams: EnvironmentalImpactParams;
  autoSyncEnvFactors: boolean;
  
  openSections: {
    products: boolean;
    financials: boolean;
    models: boolean;
  };
}
