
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
  interestRateAnnual: number;
  downPaymentPercentage?: number;
  targetGM?: number;
  bundleAirGuardInLease?: boolean; // New: To control AirGuard bundling
  // AirGuard cost (annual) will be applied from CommonPricingParamsBase
}

export interface BankLeasingPricingParams extends CommonPricingParamsBase {
  targetGM?: number;
  downPaymentPercentage?: number;
  // 1st Year AirGuard cost for sale to bank will be applied from CommonPricingParamsBase
}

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
  financingCostComponent?: number;
  principalRepaymentComponent?: number;
  nafasAnnualNetRevenue?: number;

}

export interface CalculatedCosts {
  totalMaterialCost: number;
  costOfGoodsSold: number;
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

  // Maintenance Cost removed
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

  totalLeasedValue?: number; // Amount financed for hardware
  monthlyLeasePayment?: number; // For Leasing: Monthly HARDWARE lease component (inc-tax, after discount)
  totalLeaseRevenue?: number; // Total revenue to Nafas (ex-client-tax) from DP, HW Lease Pmts, AG Fees (if separate), RVR
  totalLeaseCost?: number; // Total Nafas cost for lease period
  leaseProfit?: number;
  calculatedLeaseGM?: number;
  realizedResidualValue?: number;
  downPaymentAmount?: number;
  yearlyLeasingClientBreakdown?: YearlyLeasingClientPaymentItem[];
  
  // Leasing specific for unbundled AirGuard
  bundleAirGuardInLease?: boolean; // To pass the flag through
  separateMonthlyAirGuardFeeClientExTax?: number; // Monthly AirGuard fee charged to client (EXCLUDING tax)
  totalMonthlyClientOutlayForLease?: number; // (monthlyLeasePayment (HW_inc_tax) + separateMonthlyAirGuardFeeClientExTax + tax_on_AG_if_any)


  breakdown: {
    material: number;
    shipping: number;
    installation: number;
    // maintenance removed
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
    // optOutMaintenanceCost removed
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
    includeFirstYearAirGuardInCOGS?: boolean; // Renamed
    includeUninstallationInCOGS?: boolean;
  };
  subscriptionInputs: {
    sellingPriceDiscountPercentage: number;
    periodMonths: number;
    targetPaybackPeriod?: number | string; // Made optional as it depends on driver
    taxPercentage: number;
    referralFeePercentage: number;
    targetGM?: number;
    pricingDriver?: 'gm' | 'payback';
  };
  leasingInputs: {
    sellingPriceDiscountPercentage: number;
    periodMonths: number;
    residualValuePercentage: number;
    interestRateAnnual: number;
    taxPercentage: number;
    referralFeePercentage: number;
    downPaymentPercentage?: number;
    targetGM?: number;
    bundleAirGuardInLease?: boolean;
  };
  bankLeasingInputs?: {
    targetGM?: number;
    taxPercentage: number;
    referralFeePercentage: number;
    downPaymentPercentage?: number;
  };

  directPurchaseResults: CalculatedCosts | null;
  subscriptionResults: CalculatedCosts | null;
  leasingResults: CalculatedCosts | null;
  bankLeasingResults?: CalculatedCosts | null;

  aiProjectDescription?: string; // Retained if used for prompt context elsewhere
  aiRecommendationContent: string | null; // Updated from aiRiskProfile
  aiRecommendationGroundingSources?: GroundingChunk[]; // Updated from aiGroundingSources

  directPurchasePieChartSvg?: string;
  directPurchaseBarChartSvg?: string;
  subscriptionPieChartSvg?: string;
  subscriptionBarChartSvg?: string;
  leasingPieChartSvg?: string;
  leasingBarChartSvg?: string;
  bankLeasingPieChartSvg?: string;
  bankLeasingBarChartSvg?: string;
  envImpactEnergyChartSvg?: string;
  envImpactCO2ChartSvg?: string;
  cumulativeCostChartSvg?: string;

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
