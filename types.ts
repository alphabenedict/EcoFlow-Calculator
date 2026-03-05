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
  weightKg: number; // Physical weight for W/M shipping calculations
  productGroup: string; // For HS code / tax category lookup
  marketSpecificDirectPurchasePrice?: { amount: number; currency: Currency }; // New: For market-specific DP (e.g., IDR retail)
  subscriptionOptions?: SubscriptionPricePoint[]; // New: For specific subscription prices from sheets
  remarks?: string; // New: For specific product details or configuration info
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

export interface ShippingRules {
  minChargeableCBM: number;
  palletCBMAdder: number;
  baseFeeUSD: number;
  wmDivisorKgPerTon: number;
}

export interface SurchargeItem {
  brokerageUSD: number;
  terminalUSD: number;
  lastMileUSD: number;
}

export interface TaxProfileItem {
  dutyPct: number;
  vatPct: number;
  vatBase: 'CIF' | 'CIF+duty' | 'CIF+duty+local';
}

export interface CommonPricingParamsBase {
  currency: Currency;
  cogsPercentage: number;
  materialDiscountPercentage: number;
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
  costOfFundsAnnualRate?: number; // NEW: Annual rate for internal cost of capital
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
  nafasBankLoanPeriodMonths?: number; // NEW: Separate loan period for Nafas's internal financing
  includeShippingInNafasBankLoan?: boolean; // NEW: If bank loan covers Nafas's shipping cost
  buildingType: BuildingType; // NEW: To select residual value schedule
  useOverrideSellingPrice?: boolean;
  overrideSellingPrice?: number | null;
}

export interface AirGuardOnlyPricingParams extends Pick<CommonPricingParamsBase, 'currency' | 'referralFeePercentage' | 'useCustomAirGuardCost' | 'customAirGuardCostAnnual' | 'optOutAirGuardCost'> {
  periodYears: number;
  sellingPriceDiscountPercentage: number;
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
  annualLeasePaymentByClient: number; // This is the hardware lease payment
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

export interface ShippingCostBreakdown {
  // Chargeable basis
  actualCBM: number;
  weightTons: number;
  chargeableCBM: number;
  // Cost components in USD
  freightUSD: number;
  baseUSD: number;
  localUSD: number;
  dutyUSD: number;
  vatUSD: number;
  // For reference
  rateUSD: number;
}

export interface CalculatedCosts {
  totalMaterialCost: number;
  costOfGoodsSold: number; // For DP & Leasing (Nafas's HW COGS), Sub (Nafas's Upfront COGS)
  discountAmount: number;

  originalSellingPrice?: number;
  sellingPriceDiscountAmount?: number;
  finalSellingPrice: number; // For Leasing: Monthly HARDWARE lease component (ex-tax, after discount)

  referralFeeAmount: number;
  finalPrice: number;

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
  subscriptionCostOfFundsAmount?: number; // NEW: Capital carry cost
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
  shippingBreakdown?: ShippingCostBreakdown; // New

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
  leasingPeriodMonths?: number; // NEW: Pass the period through for TCO calcs
  separateMonthlyAirGuardFeeClientExTax?: number; // Monthly AirGuard fee charged to client (EXCLUDING tax)
  totalMonthlyClientOutlayForLease?: number; // (monthlyLeasePayment + separateMonthlyAirGuardFee). This is the client's total monthly cash out.
  totalClientPaymentInclTax?: number; // NEW: The grand total amount the client pays over the entire lease term, including DP, all payments, and RVR.

  // New fields for revised leasing breakdown display
  nafasBankInterestOnCost?: number;
  nafasCostWithBankInterest?: number;
  grossMarginForLeasePricing?: number;
  directPurchaseSellingPriceForLease?: number;
  totalAirGuardCostForLease?: number;

  // New fields for simple interest leasing structure
  clientAmountToPayNoInterest?: number;
  monthlyPaymentNoInterest?: number;
  totalClientInterest?: number;
  amountFinancedWithInterest?: number;
  monthlyPaymentWithInterest?: number;
  totalRevenueWithInterest?: number;
  gmDifference?: number;

  // Airguard Only fields
  annualServicePrice?: number;
  totalTermPrice?: number;
  monthlyServicePrice?: number;

  breakdown: {
    material: number;
    shipping: number;
    installation: number;
    firstYearAirGuard?: number; // For DP
    uninstallation?: number;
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
    breakdown?: ShippingCostBreakdown;
  };

  directPurchaseInputs: {
    sellingPriceDiscountPercentage: number;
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
    referralFeePercentage: number;
    targetGM?: number;
    pricingDriver?: 'gm' | 'payback';
    costOfFundsAnnualRate?: number;
  };
  leasingInputs: { // This now includes Nafas bank financing details if used
    sellingPriceDiscountPercentage: number;
    periodMonths: number;
    residualValuePercentage: number;
    interestRateAnnual: number; // Nafas's rate to client
    referralFeePercentage: number;
    downPaymentPercentage?: number;
    targetGM?: number;
    bundleAirGuardInLease?: boolean;
    useNafasBankFinancing?: boolean;
    nafasBankInterestRateAnnual?: number;
    nafasBankLoanPeriodMonths?: number;
    includeShippingInNafasBankLoan?: boolean;
    buildingType?: BuildingType; // NEW: For report
    useOverrideSellingPrice?: boolean;
    overrideSellingPrice?: number | null;
  };
  airguardOnlyInputs?: {
    periodYears: number;
    sellingPriceDiscountPercentage: number;
    referralFeePercentage: number;
  };

  directPurchaseResults: CalculatedCosts | null;
  subscriptionResults: CalculatedCosts | null;
  leasingResults: CalculatedCosts | null; 
  airguardOnlyResults: CalculatedCosts | null;

  aiProjectDescription?: string; 
  aiRecommendationContent: string | null; 
  aiRecommendationGroundingSources?: GroundingChunk[]; 

  environmentalImpactParams?: EnvironmentalImpactParams;
  environmentalImpactResults?: EnvironmentalImpactResults;
  tcoAnalysisResults?: TcoAnalysisResults | null;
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
  co2ePerKgMaterial: number;
  co2ePerKgDisposal: number;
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
  disposalImpact?: {
    annualDisposedWeight_kg: number;
    annualManufacturingCo2e_kg: number;
    annualDisposalCo2e_kg: number;
    totalAnnualCo2e_kg: number;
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

// TCO Analysis Types
export interface ExistingFilter {
  id: number;
  type: string;
  dimensions: string;
  unitPrice: number; // in USD
  unitsPerAHU: number;
  weight_kg?: number;
}

export interface MaintParams {
  numAHUs: number;
  cleaningVisits: number;
  cleaningHours: number;
  changeVisits: number;
  changeHours: number;
  hvacRate: number; // in USD per hour
}

export interface TcoParamsSet {
  maintParams: Omit<MaintParams, 'numAHUs'>; // numAHUs is dynamic
  disposalReplacementsPerYear: number;
  inflationRate: number;
}

export interface TcoYearlyProjection {
    year: number;
    existing: { filter: number; labor: number; energy: number; total: number; };
    dp: { capex: number; airguard: number; energy: number; total: number; };
    sub: { service: number; energy: number; total: number; };
    lease: { downPayment: number; leasePayment: number; energy: number; total: number; };
}

export interface TcoAnalysisResults {
    projection: {
        data: TcoYearlyProjection[];
        totals: { existing: number; dp: number; sub: number; lease: number; };
        savings: { dp: number; sub: number; lease: number; };
    };
}