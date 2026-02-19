import { Product, Currency, DirectPurchasePricingParams, SubscriptionPricingParams, LeasingPricingParams, AirGuardOnlyPricingParams, ShipToDestination, Incoterm, ShippingRate, ExistingFilterType, EnvironmentalImpactParams, SDGEquivalencyFactors, SubscriptionPricePoint, ProductCategory, CommonPricingParamsBase, AHUDetail, BuildingType, TcoParamsSet, ExistingFilter, ShippingRules, SurchargeItem, TaxProfileItem } from './types';

// Standard Ecoflow markup percentage used to derive base cost from a retail price
const ECOFLOW_STANDARD_MARKUP_PERCENTAGE = 45;
const IDR_TO_USD_EXCHANGE_RATE = 15500; // Define this for clarity

const calculateCBMFromName = (name: string): number | null => {
  const regex = /(\d+(?:\.\d+)?)\s*[x\*]\s*(\d+(?:\.\d+)?)\s*[x\*]\s*(\d+(?:\.\d+)?)\s*mm/i; // Matches WxDxHmm or W*D*Hmm
  const match = name.match(regex);

  if (match && match.length === 4) {
    const w = parseFloat(match[1]); // width in mm
    const d = parseFloat(match[2]); // depth in mm
    const h = parseFloat(match[3]); // height in mm

    if (w > 0 && d > 0 && h > 0) {
        // Convert mm to meters and calculate CBM
        const cbm = (w / 1000) * (d / 1000) * (h / 1000);
        return parseFloat(cbm.toFixed(6)); // Round to 6 decimal places
    }
  }
  return null;
};


export const PRODUCT_CATEGORIES_DATA_RAW: ProductCategory[] = [
  {
    name: "EcoFlow AHU Type with G4 Filter",
    products: [
      {
        id: 'ahu-box',
        name: 'AHU Box 200x200x120mm',
        unit: 'unit(s)',
        remarks: 'Run (green), Stop (red), timer, air switch and dry contact point',
        tiers: [{ minQty: 0, maxQty: 99999, price: 150.00 }],
        packingCBM: 0.0048,
        weightKg: 1.5,
        productGroup: 'CONTROLS',
      },
      {
        id: 'au1600g',
        name: 'EcoFlow AU1600G AHU 680x290x210mm',
        unit: 'unit(s)',
        remarks: 'G4 Aluminum Frame 45mm, Collection Board 80mm',
        tiers: [{ minQty: 0, maxQty: 99999, price: 440.00 }],
        packingCBM: 0.041,
        weightKg: 9.5,
        productGroup: 'FILTERS_AHU_G4',
      },
      {
        id: 'au2000g',
        name: 'EcoFlow AU2000G AHU 680x360x210mm',
        unit: 'unit(s)',
        remarks: 'G4 Aluminum Frame 45mm, Collection Board 80mm',
        tiers: [{ minQty: 0, maxQty: 99999, price: 480.00 }],
        packingCBM: 0.051,
        weightKg: 10.5,
        productGroup: 'FILTERS_AHU_G4',
      },
      {
        id: 'au3000g',
        name: 'EcoFlow AU3000G AHU 680x540x210mm',
        unit: 'unit(s)',
        remarks: 'G4 Aluminum Frame 45mm, Collection Board 80mm',
        tiers: [{ minQty: 0, maxQty: 99999, price: 620.00 }],
        packingCBM: 0.077,
        weightKg: 14.0,
        productGroup: 'FILTERS_AHU_G4',
      },
      {
        id: 'au3400g',
        name: 'EcoFlow AU3400G AHU 680x610x210mm',
        unit: 'unit(s)',
        remarks: 'G4 Aluminum Frame 45mm, Collection Board 80mm',
        tiers: [{ minQty: 0, maxQty: 99999, price: 660.00 }],
        packingCBM: 0.087,
        weightKg: 15.5,
        productGroup: 'FILTERS_AHU_G4',
      },
      {
        id: 'au3800g',
        name: 'EcoFlow AU3800G AHU 680x680x210mm',
        unit: 'unit(s)',
        remarks: 'G4 Aluminum Frame 45mm, Collection Board 80mm',
        tiers: [{ minQty: 0, maxQty: 99999, price: 700.00 }],
        packingCBM: 0.097,
        weightKg: 17.0,
        productGroup: 'FILTERS_AHU_G4',
      },
      {
        id: 'au2800g',
        name: 'EcoFlow AU2800G AHU 610x595x220mm',
        unit: 'unit(s)',
        remarks: 'Customized - G4 Aluminum Frame 45mm, Collection Board 80mm',
        tiers: [{ minQty: 0, maxQty: 99999, price: 650.00 }],
        packingCBM: 0.079,
        weightKg: 14.5,
        productGroup: 'FILTERS_AHU_G4',
      },
    ]
  },
  {
    name: "EcoFlow FCU Type",
    products: [
      {
        id: 'fc02a',
        name: 'EcoFlow FC02A FCU 573x242x72mm',
        unit: 'unit(s)',
        remarks: 'with Charge Module of 450x200mm',
        tiers: [{ minQty: 0, maxQty: 99999, price: 225.00 }],
        packingCBM: 0.01,
        weightKg: 4,
        productGroup: 'FILTERS_FCU',
      },
      {
        id: 'fc03a',
        name: 'EcoFlow FC03A FCU 773x242x72mm',
        unit: 'unit(s)',
        remarks: 'with Charge Module of 650x200mm',
        tiers: [{ minQty: 0, maxQty: 99999, price: 265.00 }],
        packingCBM: 0.013,
        weightKg: 5,
        productGroup: 'FILTERS_FCU',
      },
      {
        id: 'fc04a',
        name: 'EcoFlow FC04A FCU 573x448x72mm',
        unit: 'unit(s)',
        remarks: 'with Charge Module of 450x200mm and Collection Board 450x200mm (2 sets)',
        tiers: [{ minQty: 0, maxQty: 99999, price: 405.00 }],
        packingCBM: 0.018,
        weightKg: 7.5,
        productGroup: 'FILTERS_FCU',
      },
      {
        id: 'fc04al',
        name: 'EcoFlow FC04AL FCU 1058x242x72mm',
        unit: 'unit(s)',
        remarks: 'with Charge Module of 450x200mm and Collection Board 450x200mm (2 sets)',
        tiers: [{ minQty: 0, maxQty: 99999, price: 410.00 }],
        packingCBM: 0.018,
        weightKg: 8.0,
        productGroup: 'FILTERS_FCU',
      },
      {
        id: 'fc05al',
        name: 'EcoFlow FC05AL FCU 1258x242x72mm',
        unit: 'unit(s)',
        remarks: 'Charge Module 450x200mm (1 set) & 650x200mm (1 set)',
        tiers: [{ minQty: 0, maxQty: 99999, price: 445.00 }],
        packingCBM: 0.022,
        weightKg: 9.0,
        productGroup: 'FILTERS_FCU',
      },
      {
        id: 'fc06al',
        name: 'EcoFlow FC06AL FCU 1485x242x72mm',
        unit: 'unit(s)',
        remarks: 'with Charge Module of 650x200mm and Collection Board 650x200mm (2 sets)',
        tiers: [{ minQty: 0, maxQty: 99999, price: 485.00 }],
        packingCBM: 0.026,
        weightKg: 10.0,
        productGroup: 'FILTERS_FCU',
      },
    ]
  },
  {
    name: "Spare Parts: Collection Board (FCU)",
    products: [
      { id: 'cb-fc02a', name: 'CB-FC02A 450x200x30mm', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 95.00 }], packingCBM: 0.0027, weightKg: 1, productGroup: 'REPLACEMENT_G4' },
      { id: 'cb-fc03a', name: 'CB-FC03A 650x200x30mm', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 125.00 }], packingCBM: 0.0039, weightKg: 1.5, productGroup: 'REPLACEMENT_G4' },
      { id: 'cb-fc04a', name: 'CB-FC04A 450x200x30mm (2 sets)', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 190.00 }], packingCBM: 0.0054, weightKg: 2, productGroup: 'REPLACEMENT_G4' },
      { id: 'cb-fc04al', name: 'CB-FC04AL 450x200x30mm (2 sets)', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 190.00 }], packingCBM: 0.0054, weightKg: 2, productGroup: 'REPLACEMENT_G4' },
      { id: 'cb-fc05al', name: 'CB-FC05AL 450x200x30mm & 650x200x30mm', unit: 'unit(s)', remarks: '1+1 sets', tiers: [{ minQty: 0, maxQty: 99999, price: 220.00 }], packingCBM: 0.0066, weightKg: 2.5, productGroup: 'REPLACEMENT_G4' },
      { id: 'cb-fc06al', name: 'CB-FC06AL 650x200x30mm (2 sets)', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 250.00 }], packingCBM: 0.0078, weightKg: 3, productGroup: 'REPLACEMENT_G4' },
    ]
  },
  {
    name: "Spare Parts: Pre-filters (FCU)",
    products: [
      { id: 'pf-fc02a', name: 'PF-FC02A 468x201x23.4mm', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 15.00 }], packingCBM: 0.0022, weightKg: 0.5, productGroup: 'REPLACEMENT_G4' },
      { id: 'pf-fc03a', name: 'PF-FC03A 668x201x23.4mm', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 18.00 }], packingCBM: 0.0031, weightKg: 0.6, productGroup: 'REPLACEMENT_G4' },
      { id: 'pf-fc04a', name: 'PF-FC04A 468x201x23.4mm (2 sets)', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 30.00 }], packingCBM: 0.0044, weightKg: 1, productGroup: 'REPLACEMENT_G4' },
      { id: 'pf-fc04al', name: 'PF-FC04AL 468x201x23.4mm (2 sets)', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 30.00 }], packingCBM: 0.0044, weightKg: 1, productGroup: 'REPLACEMENT_G4' },
      { id: 'pf-fc05al', name: 'PF-FC05AL 468x201x23.4mm & 668x201x23.4mm', unit: 'unit(s)', remarks: '1+1 sets', tiers: [{ minQty: 0, maxQty: 99999, price: 33.00 }], packingCBM: 0.0053, weightKg: 1.1, productGroup: 'REPLACEMENT_G4' },
      { id: 'pf-fc06al', name: 'PF-FC06AL 668x201x23.4mm (2 sets)', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 36.00 }], packingCBM: 0.0062, weightKg: 1.2, productGroup: 'REPLACEMENT_G4' },
    ]
  },
  {
    name: "Spare Parts: Collection Board (AHU)",
    products: [
      { id: 'cb-au1600g', name: 'CB-AU1600G 610x250x80mm', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 180.00 }], packingCBM: 0.0122, weightKg: 4, productGroup: 'REPLACEMENT_G4' },
      { id: 'cb-au2000g', name: 'CB-AU2000G 610x320x80mm', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 220.00 }], packingCBM: 0.0156, weightKg: 5, productGroup: 'REPLACEMENT_G4' },
      { id: 'cb-au3000g', name: 'CB-AU3000G 610x250x80mm (2 sets)', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 360.00 }], packingCBM: 0.0244, weightKg: 8, productGroup: 'REPLACEMENT_G4' },
      { id: 'cb-au3400g', name: 'CB-AU3400G 610x250x80mm & 610x320x80mm', unit: 'unit(s)', remarks: '1+1 sets', tiers: [{ minQty: 0, maxQty: 99999, price: 400.00 }], packingCBM: 0.0278, weightKg: 9, productGroup: 'REPLACEMENT_G4' },
      { id: 'cb-au3800g', name: 'CB-AU3800G 610x320x80mm (2 sets)', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 440.00 }], packingCBM: 0.0312, weightKg: 10, productGroup: 'REPLACEMENT_G4' },
      { id: 'cb-au2800g', name: 'CB-AU2800G 570x525x80mm', unit: 'unit(s)', remarks: 'Customized', tiers: [{ minQty: 0, maxQty: 99999, price: 300.00 }], packingCBM: 0.0239, weightKg: 8, productGroup: 'REPLACEMENT_G4' },
    ]
  },
  {
    name: "Spare Parts: Pre-filters (AHU)",
    products: [
      { id: 'pf-au1600g', name: 'PF-AU1600G G4 643x251x45mm', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 30.00 }], packingCBM: 0.0073, weightKg: 1, productGroup: 'REPLACEMENT_G4' },
      { id: 'pf-au2000g', name: 'PF-AU2000G G4 643x321x45mm', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 35.00 }], packingCBM: 0.0093, weightKg: 1.2, productGroup: 'REPLACEMENT_G4' },
      { id: 'pf-au3000g', name: 'PF-AU3000G G4 643x541x45mm', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 40.00 }], packingCBM: 0.0156, weightKg: 1.5, productGroup: 'REPLACEMENT_G4' },
      { id: 'pf-au3400g', name: 'PF-AU3400G G4 643x571x45mm', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 45.00 }], packingCBM: 0.0165, weightKg: 1.7, productGroup: 'REPLACEMENT_G4' },
      { id: 'pf-au3800g', name: 'PF-AU3800G G4 643x641x45mm', unit: 'unit(s)', tiers: [{ minQty: 0, maxQty: 99999, price: 50.00 }], packingCBM: 0.0185, weightKg: 2, productGroup: 'REPLACEMENT_G4' },
      { id: 'pf-au2800g', name: 'PF-AU2800G G4 571x557x45mm', unit: 'unit(s)', remarks: 'Customized', tiers: [{ minQty: 0, maxQty: 99999, price: 50.00 }], packingCBM: 0.0143, weightKg: 1.6, productGroup: 'REPLACEMENT_G4' },
    ]
  },
  {
    name: "AirTest Series",
    products: [
      {
        id: 'b2-airtest-pm25-wireless-w', name: 'AirTest PM2.5 Wireless (W)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.5, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1296490 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1296490 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
      },
      {
        id: 'b2-airtest-pm25-co2-wireless-w', name: 'AirTest PM2.5 Wireless + CO₂ (W)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.5, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1616490 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1616490 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
      },
      {
        id: 'b2-airtest-pm25-directplug-w', name: 'AirTest PM2.5 Direct Plug (W)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.4, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1112066 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1112066 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
      },
      {
        id: 'b2-airtest-pm25-co2-directplug-w', name: 'AirTest PM2.5 + CO₂ Direct Plug (W)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.4, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1432066 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1432066 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
      },
    ]
  },
  {
    name: "Outdoor Air Quality Monitor",
    products: [
      {
        id: 'ag-wifi-pst-pm25',
        name: 'AirGradient wifi PST Pm2.5',
        unit: 'unit(s)',
        tiers: [{ minQty: 0, maxQty: 99999, price: 190.00 }],
        packingCBM: 0.008, 
        weightKg: 0.8,
        productGroup: 'OUTDOOR_MONITOR',
      }
    ]
  },
  {
    name: "Nafas SkyVent",
    products: [
      {
        id: '417-112',
        name: 'SkyVent Large',
        unit: 'unit(s)',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1121.00 }],
        packingCBM: 0.1, 
        weightKg: 25,
        productGroup: 'VENTILATION',
      },
      {
        id: '417-212',
        name: 'SkyVent Large with PCCN (Nano Carbon)',
        unit: 'unit(s)',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1240.00 }],
        packingCBM: 0.1, 
        weightKg: 28,
        productGroup: 'VENTILATION',
      },
    ]
  }
];

// Process PRODUCT_CATEGORIES_DATA_RAW to calculate CBM and remove specific categories
export const PRODUCT_CATEGORIES_DATA: ProductCategory[] = PRODUCT_CATEGORIES_DATA_RAW
  .filter(category => category.name !== "Nafas Devices") 
  .map(category => ({
    ...category,
    products: category.products.map(product => {
      const calculatedCbm = calculateCBMFromName(product.name);
      return {
        ...product,
        packingCBM: calculatedCbm !== null ? calculatedCbm : product.packingCBM, 
      };
    }),
  }));


export const ALL_PRODUCTS: Product[] = PRODUCT_CATEGORIES_DATA.reduce((acc, category) => acc.concat(category.products), [] as Product[]);
export const PRODUCT_CATEGORIES: string[] = PRODUCT_CATEGORIES_DATA.map(cat => cat.name);


export const PER_UNIT_INSTALLATION_COST_USD = 150;
export const PER_UNIT_AIRGUARD_SERVICE_COST_ANNUAL_USD = 120; 
export const PER_UNIT_UNINSTALLATION_COST_USD = 100;

// Costs for existing MERV systems for TCO comparison
export const EXISTING_FILTER_SET_REPLACEMENT_COST_PER_AHU_USD = 325; // Cost of one set of typical MERV-13/15 grade filters
export const EXISTING_FILTER_CHANGES_PER_YEAR = 4;
export const EXISTING_FILTER_LABOR_COST_PER_CHANGE_PER_AHU_USD = 60;
export const EXISTING_SYSTEM_ANNUAL_FIXED_MAINTENANCE_PER_AHU_USD = 300;


export const DEFAULT_USE_CUSTOM_INSTALLATION_COST = false;
export const DEFAULT_CUSTOM_INSTALLATION_COST = 0;
export const DEFAULT_USE_CUSTOM_AIRGUARD_COST = false;
export const DEFAULT_CUSTOM_AIRGUARD_COST_ANNUAL = 0;
export const DEFAULT_USE_CUSTOM_UNINSTALLATION_COST = false;
export const DEFAULT_CUSTOM_UNINSTALLATION_COST = 0;
export const DEFAULT_USE_CUSTOM_SHIPPING_COST = false;
export const DEFAULT_CUSTOM_SHIPPING_COST = 0;

export const DEFAULT_USE_NAFAS_BANK_FINANCING = false;
export const DEFAULT_NAFAS_BANK_INTEREST_RATE = 7; // Example default
export const DEFAULT_INCLUDE_SHIPPING_IN_NAFAS_BANK_LOAN = false;


export const DEFAULT_COMMON_PARAMS_BASE: CommonPricingParamsBase = {
  currency: Currency.USD,
  cogsPercentage: 40,
  materialDiscountPercentage: 0,
  referralFeePercentage: 0,
  shippingCost: 0,
  shipToDestination: ShipToDestination.Indonesia,
  incoterm: Incoterm.CIF,
  useCustomInstallationCost: DEFAULT_USE_CUSTOM_INSTALLATION_COST,
  customInstallationCost: DEFAULT_CUSTOM_INSTALLATION_COST,
  optOutInstallationCost: false,
  useCustomUninstallationCost: DEFAULT_USE_CUSTOM_UNINSTALLATION_COST,
  customUninstallationCost: DEFAULT_CUSTOM_UNINSTALLATION_COST,
  optOutUninstallationCost: false,
  useCustomAirGuardCost: DEFAULT_USE_CUSTOM_AIRGUARD_COST,
  customAirGuardCostAnnual: DEFAULT_CUSTOM_AIRGUARD_COST_ANNUAL,
  optOutAirGuardCost: false,
};

export const DEFAULT_DIRECT_PURCHASE_PARAMS: Omit<DirectPurchasePricingParams, 'targetGM'> = {
  ...DEFAULT_COMMON_PARAMS_BASE,
  sellingPriceDiscountPercentage: 0,
  includeShippingInCOGS: true, 
  includeInstallationInCOGS: true,
  includeFirstYearAirGuardInCOGS: true,
  includeUninstallationInCOGS: true,
};

export const SUBSCRIPTION_PAYBACK_TARGETS: { [key: number]: number } = {
  12: 11,
  24: 13,
  36: 17,
  48: 20,
  60: 22,
  72: 24,
  84: 26,
  96: 28,
  108: 30,
  120: 32,
};

export const DEFAULT_SUBSCRIPTION_PARAMS: Omit<SubscriptionPricingParams, 'targetGM'> = {
  ...DEFAULT_COMMON_PARAMS_BASE,
  sellingPriceDiscountPercentage: 0,
  subscriptionPeriodMonths: 12,
  pricingDriver: 'payback',
  targetPaybackPeriodMonths: SUBSCRIPTION_PAYBACK_TARGETS[12],
};

export const DEFAULT_LEASING_DOWN_PAYMENT_PERCENTAGE = 0;

export const BUILDING_TYPE_OPTIONS = [
  { value: BuildingType.HeavyUse, label: 'Heavy Use Industrial (5yr)' },
  { value: BuildingType.BalancedUse, label: 'Balanced Use Commercial (8yr)' },
  { value: BuildingType.LongLifespan, label: 'Long Lifespan / Green Building (10yr)' },
];

export const LEASING_RESIDUAL_VALUE_SCHEDULES: { [key in BuildingType]: { [year: number]: number } } = {
  [BuildingType.HeavyUse]: { 1: 65, 2: 45, 3: 30, 4: 15, 5: 0 },
  [BuildingType.BalancedUse]: { 1: 70, 2: 55, 3: 42, 4: 30, 5: 20, 6: 12, 7: 6, 8: 0 },
  [BuildingType.LongLifespan]: { 1: 75, 2: 62, 3: 50, 4: 39, 5: 29, 6: 20, 7: 13, 8: 7, 9: 3, 10: 0 },
};

export const DEFAULT_LEASING_PARAMS: Omit<LeasingPricingParams, 'targetGM'> = {
  ...DEFAULT_COMMON_PARAMS_BASE,
  sellingPriceDiscountPercentage: 0,
  leasingPeriodMonths: 24, 
  residualValuePercentage: LEASING_RESIDUAL_VALUE_SCHEDULES[BuildingType.BalancedUse][2], 
  interestRateAnnual: 6.5, // This is Nafas's rate to client
  downPaymentPercentage: DEFAULT_LEASING_DOWN_PAYMENT_PERCENTAGE,
  bundleAirGuardInLease: true, 
  useNafasBankFinancing: DEFAULT_USE_NAFAS_BANK_FINANCING,
  nafasBankInterestRateAnnual: DEFAULT_NAFAS_BANK_INTEREST_RATE,
  includeShippingInNafasBankLoan: DEFAULT_INCLUDE_SHIPPING_IN_NAFAS_BANK_LOAN,
  buildingType: BuildingType.BalancedUse,
};

export const DEFAULT_AIRGUARD_ONLY_PARAMS: AirGuardOnlyPricingParams = {
  currency: DEFAULT_COMMON_PARAMS_BASE.currency,
  referralFeePercentage: DEFAULT_COMMON_PARAMS_BASE.referralFeePercentage,
  periodYears: 1,
  sellingPriceDiscountPercentage: 0,
};


export const CURRENCY_OPTIONS = [
  { value: Currency.USD, label: 'USD ($)' },
  { value: Currency.IDR, label: 'IDR (Rp)' },
  { value: Currency.QAR, label: 'QAR' },
  { value: Currency.SGD, label: 'SGD (S$)' },
];

export const EXCHANGE_RATES_FROM_USD: { [key in Currency]: number } = {
  [Currency.USD]: 1,
  [Currency.IDR]: IDR_TO_USD_EXCHANGE_RATE,
  [Currency.QAR]: 3.64,
  [Currency.SGD]: 1.35,
};

// FIX: Updated model name to 'gemini-3-pro-preview' for complex text reasoning tasks.
export const GEMINI_MODEL_TEXT = 'gemini-3-pro-preview';
export const DIRECT_PURCHASE_SELLING_PRICE_MARKUP_PERCENTAGE = ECOFLOW_STANDARD_MARKUP_PERCENTAGE;

export const SHIPPING_RATES: ShippingRate[] = [
  { destination: ShipToDestination.Indonesia, incoterm: Incoterm.CIF, ratePerCBM_USD: 160, notes: 'Includes ocean freight, customs, docs, etc. Likely higher than FOB' },
  { destination: ShipToDestination.Qatar, incoterm: Incoterm.CIF, ratePerCBM_USD: 170, notes: 'Similar to Indonesia but port + fees may differ' },
  { destination: ShipToDestination.Indonesia, incoterm: Incoterm.DDP, ratePerCBM_USD: 200, notes: 'Delivered Duty Paid — includes all customs, delivery, duties' },
  { destination: ShipToDestination.Qatar, incoterm: Incoterm.DDP, ratePerCBM_USD: 220, notes: 'Same but for Qatar' },
];

export const SHIPPING_RULES: ShippingRules = {
  minChargeableCBM: 1.0,
  palletCBMAdder: 0.10,
  baseFeeUSD: 75,
  wmDivisorKgPerTon: 1000,
};

export const SURCHARGES_LOCAL: { [key in ShipToDestination]?: SurchargeItem } = {
  [ShipToDestination.Indonesia]: { brokerageUSD: 50, terminalUSD: 70, lastMileUSD: 20 },
  [ShipToDestination.Qatar]: { brokerageUSD: 60, terminalUSD: 80, lastMileUSD: 30 },
};

export const TAX_PROFILE: { [productGroup: string]: { [key in ShipToDestination]?: TaxProfileItem } } = {
  'FILTERS_AHU': {
    [ShipToDestination.Indonesia]: { dutyPct: 0.075, vatPct: 0.11, vatBase: 'CIF+duty' },
    [ShipToDestination.Qatar]: { dutyPct: 0.05, vatPct: 0, vatBase: 'CIF' },
  },
  'FILTERS_AHU_G4': {
    [ShipToDestination.Indonesia]: { dutyPct: 0.075, vatPct: 0.11, vatBase: 'CIF+duty' },
    [ShipToDestination.Qatar]: { dutyPct: 0.05, vatPct: 0, vatBase: 'CIF' },
  },
  'REPLACEMENT_G4': {
    [ShipToDestination.Indonesia]: { dutyPct: 0.05, vatPct: 0.11, vatBase: 'CIF+duty' },
    [ShipToDestination.Qatar]: { dutyPct: 0.05, vatPct: 0, vatBase: 'CIF' },
  },
  'FILTERS_FCU': {
    [ShipToDestination.Indonesia]: { dutyPct: 0.08, vatPct: 0.11, vatBase: 'CIF+duty' },
    [ShipToDestination.Qatar]: { dutyPct: 0.05, vatPct: 0, vatBase: 'CIF' },
  },
  'MONITORS': {
    [ShipToDestination.Indonesia]: { dutyPct: 0.0, vatPct: 0.11, vatBase: 'CIF+duty+local' },
    [ShipToDestination.Qatar]: { dutyPct: 0.0, vatPct: 0, vatBase: 'CIF' },
  },
   'CONTROLS': {
    [ShipToDestination.Indonesia]: { dutyPct: 0.025, vatPct: 0.11, vatBase: 'CIF+duty+local' },
    [ShipToDestination.Qatar]: { dutyPct: 0.0, vatPct: 0, vatBase: 'CIF' },
  },
  'OUTDOOR_MONITOR': {
    [ShipToDestination.Indonesia]: { dutyPct: 0.0, vatPct: 0.11, vatBase: 'CIF+duty+local' },
    [ShipToDestination.Qatar]: { dutyPct: 0.0, vatPct: 0, vatBase: 'CIF' },
  },
  'VENTILATION': {
    [ShipToDestination.Indonesia]: { dutyPct: 0.10, vatPct: 0.11, vatBase: 'CIF+duty' },
    [ShipToDestination.Qatar]: { dutyPct: 0.05, vatPct: 0, vatBase: 'CIF' },
  },
};


export const SHIP_TO_OPTIONS = [
    { value: ShipToDestination.Indonesia, label: 'Indonesia' },
    { value: ShipToDestination.Qatar, label: 'Qatar' },
];

export const INCOTERM_OPTIONS = [
    { value: Incoterm.CIF, label: 'CIF (Cost, Insurance, Freight)' },
    { value: Incoterm.DDP, label: 'DDP (Delivered Duty Paid)' },
];

export const SUBSCRIPTION_PERIOD_SELECT_OPTIONS = [
  { value: 12, label: '12 Months (1 Year)' },
  { value: 24, label: '24 Months (2 Years)' },
  { value: 36, label: '36 Months (3 Years)' },
  { value: 48, label: '48 Months (4 Years)' },
  { value: 60, label: '60 Months (5 Years)' },
  { value: 72, label: '72 Months (6 Years)' },
  { value: 84, label: '84 Months (7 Years)' },
  { value: 96, label: '96 Months (8 Years)' },
  { value: 108, label: '108 Months (9 Years)' },
  { value: 120, label: '120 Months (10 Years)' },
];

export const LEASING_PERIOD_SELECT_OPTIONS = [
  { value: 12, label: '12 Months (1 Year)' },
  { value: 24, label: '24 Months (2 Years)' },
  { value: 36, label: '36 Months (3 Years)' },
  { value: 48, label: '48 Months (4 Years)' },
  { value: 60, label: '60 Months (5 Years)' },
  { value: 72, label: '72 Months (6 Years)' },
  { value: 84, label: '84 Months (7 Years)' },
  { value: 96, label: '96 Months (8 Years)' },
  { value: 108, label: '108 Months (9 Years)' },
  { value: 120, label: '120 Months (10 Years)' },
];

export const AIRGUARD_PERIOD_SELECT_OPTIONS = Array.from({ length: 10 }, (_, i) => ({
  value: i + 1,
  label: `${i + 1} Year${i > 0 ? 's' : ''}`,
}));

export const DOWN_PAYMENT_OPTIONS = [
  { value: 0, label: '0% (None)'},
  { value: 10, label: '10%' },
  { value: 20, label: '20%' },
  { value: 30, label: '30%' },
  { value: 40, label: '40%' },
  { value: 50, label: '50%' },
];


export const EXISTING_FILTER_OPTIONS: { value: ExistingFilterType; label: string; pressureDrop_Pa: number }[] = [
  { value: ExistingFilterType.MERV8, label: 'MERV 8', pressureDrop_Pa: 75 },
  { value: ExistingFilterType.MERV11, label: 'MERV 11', pressureDrop_Pa: 125 },
  { value: ExistingFilterType.MERV13, label: 'MERV 13', pressureDrop_Pa: 175 },
  { value: ExistingFilterType.MERV15, label: 'MERV 15', pressureDrop_Pa: 200 },
  { value: ExistingFilterType.HEPA, label: 'HEPA', pressureDrop_Pa: 300 },
  { value: ExistingFilterType.CUSTOM, label: 'Custom Existing Filter', pressureDrop_Pa: 150 }, // Default for custom, user should edit
];

export const DEFAULT_ECOFLOW_PRESSURE_DROP_PA = 80;

export const LOCATION_SPECIFIC_ENERGY_FACTORS: {
  [key in ShipToDestination]: { energyCost_per_kWh: number; energyToCarbonFactor_kgCO2e_per_kWh: number };
} = {
  [ShipToDestination.Indonesia]: { energyCost_per_kWh: 0.11, energyToCarbonFactor_kgCO2e_per_kWh: 0.85 },
  [ShipToDestination.Qatar]: { energyCost_per_kWh: 0.04, energyToCarbonFactor_kgCO2e_per_kWh: 0.65 },
};

export const DEFAULT_AHU_DETAIL: AHUDetail = {
  id: `ahu_${Date.now()}`,
  name: 'Default AHU Group 1',
  quantity: 10,
  airVolume_m3hr: 5000,
  existingFilterType: ExistingFilterType.MERV13,
  existingFilterPressureDrop_Pa: EXISTING_FILTER_OPTIONS.find(f => f.value === ExistingFilterType.MERV13)?.pressureDrop_Pa || 175,
};

export const DEFAULT_ENVIRONMENTAL_IMPACT_PARAMS: EnvironmentalImpactParams = {
  ahuDetails: [DEFAULT_AHU_DETAIL],
  fanEfficiencyPercentage: 70,
  operationHoursPerDay: 24,
  operationDaysPerYear: 365,
  ecoflowFilterPressureDrop_Pa: DEFAULT_ECOFLOW_PRESSURE_DROP_PA,
  energyCost_per_kWh: LOCATION_SPECIFIC_ENERGY_FACTORS[ShipToDestination.Indonesia].energyCost_per_kWh,
  energyToCarbonFactor_kgCO2e_per_kWh: LOCATION_SPECIFIC_ENERGY_FACTORS[ShipToDestination.Indonesia].energyToCarbonFactor_kgCO2e_per_kWh,
  co2ePerKgMaterial: 7.0,
  co2ePerKgDisposal: 1.5,
  replacementsPerYear: 2,
};

export const EFFECTIVE_SDG_EQUIVALENCY_FACTORS: SDGEquivalencyFactors = {
  kgCO2ePerTreeYear: 22,
  kgCO2ePerKmDriven: (2.3 * 7) / 100, // Assuming 7L/100km, 2.3kgCO2/L petrol
  kgCO2ePerShortHaulFlight: 1000, // Placeholder for a ~1000km event
  kgCO2ePerKgBeef: 17, // Global average, can vary widely
};

export const FILTER_COST_COMPARISON_DATA: { name: string; filterType?: ExistingFilterType | 'Nafas_Solutions'; upfrontCost: number; annualCost: number }[] = [
  { name: 'MERV 8', filterType: ExistingFilterType.MERV8, upfrontCost: 2062, annualCost: 5584 },
  { name: 'MERV 11', filterType: ExistingFilterType.MERV11, upfrontCost: 2314, annualCost: 5626 },
  { name: 'MERV 13', filterType: ExistingFilterType.MERV13, upfrontCost: 2525, annualCost: 4926 },
  { name: 'MERV 15', filterType: ExistingFilterType.MERV15, upfrontCost: 2609, annualCost: 4387 },
  { name: 'HEPA', filterType: ExistingFilterType.HEPA, upfrontCost: 4208, annualCost: 3384 },
  { name: 'Nafas Solutions', filterType: 'Nafas_Solutions', upfrontCost: 7711, annualCost: 1200 }, // Note: This represents the fixed values for chart
];


export const PRODUCTS = ALL_PRODUCTS; // For backward compatibility if any component still uses this.


export const FILTER_ARRANGEMENTS: { [key in ExistingFilterType]?: { name: string; filters: ExistingFilter[] } } = {
  [ExistingFilterType.MERV8]: {
    name: 'Standard MERV 8 Arrangement',
    filters: [
      { id: 101, type: 'G4', dimensions: '592x592x48mm', unitPrice: 12.00, unitsPerAHU: 1, weight_kg: 1.5 },
    ]
  },
  [ExistingFilterType.MERV11]: {
    name: 'Standard MERV 11 Arrangement',
    filters: [
      { id: 101, type: 'G4', dimensions: '592x592x48mm', unitPrice: 12.00, unitsPerAHU: 1, weight_kg: 1.5 },
      { id: 102, type: 'F5', dimensions: '592x592x300mm', unitPrice: 25.00, unitsPerAHU: 1, weight_kg: 2.5 },
    ]
  },
  [ExistingFilterType.MERV13]: {
    name: 'Standard MERV 13 Arrangement',
    filters: [
      { id: 101, type: 'G4', dimensions: '592x592x48mm', unitPrice: 12.00, unitsPerAHU: 1, weight_kg: 1.5 },
      { id: 103, type: 'F7', dimensions: '592x592x534mm', unitPrice: 45.00, unitsPerAHU: 1, weight_kg: 3.0 },
    ]
  },
  [ExistingFilterType.MERV15]: {
    name: 'Standard MERV 15 Arrangement',
    filters: [
      { id: 101, type: 'G4', dimensions: '592x592x48mm', unitPrice: 12.00, unitsPerAHU: 1, weight_kg: 1.5 },
      { id: 104, type: 'F9', dimensions: '592x592x534mm', unitPrice: 78.00, unitsPerAHU: 1, weight_kg: 3.5 },
    ]
  },
  [ExistingFilterType.HEPA]: {
    name: 'Standard HEPA Arrangement',
    filters: [
      { id: 103, type: 'F7', dimensions: '592x592x534mm', unitPrice: 45.00, unitsPerAHU: 1, weight_kg: 3.0 },
      { id: 105, type: 'H13', dimensions: '592x592x292mm', unitPrice: 150.00, unitsPerAHU: 1, weight_kg: 5.0 },
    ]
  }
};


export const TCO_PRESETS: { [key in ShipToDestination]: TcoParamsSet } = {
  [ShipToDestination.Qatar]: {
    maintParams: {
      cleaningVisits: 10,
      cleaningHours: 0.75,
      changeVisits: 4, 
      changeHours: 1.5,
      hvacRate: 20.60,
    },
    disposalReplacementsPerYear: 4,
    inflationRate: 2,
  },
  [ShipToDestination.Indonesia]: {
    maintParams: {
      cleaningVisits: 12,
      cleaningHours: 0.75,
      changeVisits: 6, 
      changeHours: 1,
      hvacRate: 10.00,
    },
    disposalReplacementsPerYear: 6,
    inflationRate: 5,
  }
};