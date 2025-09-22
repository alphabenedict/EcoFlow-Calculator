







import { Product, Currency, DirectPurchasePricingParams, SubscriptionPricingParams, LeasingPricingParams, AirGuardOnlyPricingParams, ShipToDestination, Incoterm, ShippingRate, ExistingFilterType, EnvironmentalImpactParams, SDGEquivalencyFactors, SubscriptionPricePoint, ProductCategory, CommonPricingParamsBase, AHUDetail, BuildingType, TcoParamsSet, ExistingFilter, ShippingRules, SurchargeItem, TaxProfileItem } from './types';

// Standard Ecoflow markup percentage used to derive base cost from a retail price
const ECOFLOW_STANDARD_MARKUP_PERCENTAGE = 45;
const IDR_TO_USD_EXCHANGE_RATE = 15500; // Define this for clarity

const calculateCBMFromName = (name: string): number | null => {
  const regex = /(\d+)\s*x\s*(\d+)\s*x\s*(\d+)\s*mm/i; // Matches WxDxHmm
  const match = name.match(regex);

  if (match && match.length === 4) {
    const w = parseInt(match[1], 10); // width in mm
    const d = parseInt(match[2], 10); // depth in mm
    const h = parseInt(match[3], 10); // height in mm

    if (w > 0 && d > 0 && h > 0) {
        // Convert mm to meters and calculate CBM
        const cbm = (w / 1000) * (d / 1000) * (h / 1000);
        return parseFloat(cbm.toFixed(5)); // Round to 5 decimal places for precision
    }
  }
  return null; // Return null if no dimensions found or dimensions are zero
};


export const PRODUCT_CATEGORIES_DATA_RAW: ProductCategory[] = [
  {
    name: "Ecoflow AHU Type",
    products: [
      {
        id: '416-621',
        name: 'Ecoflow AFFP14G AHU 680x290x160mm',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 449.00 },
          { minQty: 5, maxQty: 24, price: 381.65 },
          { minQty: 25, maxQty: 70, price: 359.20 },
          { minQty: 71, maxQty: 99999, price: 336.75 },
        ],
        packingCBM: 0.01, // Placeholder, will be recalculated
        weightKg: 8.5,
        productGroup: 'FILTERS_AHU',
        marketSpecificDirectPurchasePrice: { amount: 9990000, currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceUSD: 21.0, monthlyPriceIDR: 336000 },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceUSD: 23.0, monthlyPriceIDR: 368000 },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceUSD: 27.6, monthlyPriceIDR: 441000 },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceUSD: 34.4, monthlyPriceIDR: 552000 },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceUSD: 45.9, monthlyPriceIDR: 735000 },
        ]
      },
      {
        id: '416-631',
        name: 'Ecoflow AFFP17G AHU 680x360x160mm',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 491.00 },
          { minQty: 5, maxQty: 24, price: 417.35 },
          { minQty: 25, maxQty: 70, price: 392.80 },
          { minQty: 71, maxQty: 99999, price: 368.25 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 9.5,
        productGroup: 'FILTERS_AHU',
        marketSpecificDirectPurchasePrice: { amount: 10990000, currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceUSD: 23.0, monthlyPriceIDR: 368000 },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceUSD: 25.2, monthlyPriceIDR: 403000 },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceUSD: 31.5, monthlyPriceIDR: 504000 },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceUSD: 39.0, monthlyPriceIDR: 624000 },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceUSD: 51.7, monthlyPriceIDR: 827000 },
        ]
      },
      {
        id: '416-651',
        name: 'Ecoflow AFFP26G AHU 680x540x160mm',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 658.00 },
          { minQty: 5, maxQty: 24, price: 559.30 },
          { minQty: 25, maxQty: 70, price: 526.40 },
          { minQty: 71, maxQty: 99999, price: 493.50 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 12,
        productGroup: 'FILTERS_AHU',
        marketSpecificDirectPurchasePrice: { amount: 13990000, currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceUSD: 30.7, monthlyPriceIDR: 492000 },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceUSD: 32.5, monthlyPriceIDR: 520000 },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceUSD: 38.9, monthlyPriceIDR: 624000 },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceUSD: 48.7, monthlyPriceIDR: 780000 },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceUSD: 65.0, monthlyPriceIDR: 1040000 },
        ]
      },
      {
        id: '416-660',
        name: 'Ecoflow AFFP31G AHU 680x610x160mm',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 695.00 },
          { minQty: 5, maxQty: 24, price: 590.75 },
          { minQty: 25, maxQty: 70, price: 556.00 },
          { minQty: 71, maxQty: 99999, price: 521.25 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 13.5,
        productGroup: 'FILTERS_AHU',
        marketSpecificDirectPurchasePrice: { amount: 15990000, currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceUSD: 35.0, monthlyPriceIDR: 560000 },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceUSD: 42.0, monthlyPriceIDR: 672000 },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceUSD: 52.5, monthlyPriceIDR: 840000 },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceUSD: 69.9, monthlyPriceIDR: 1120000 },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceUSD: 78.7, monthlyPriceIDR: 1259000 },
        ]
      },
      {
        id: '416-670',
        name: 'Ecoflow AFFP34G AHU 680x680x160mm',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 749.00 },
          { minQty: 5, maxQty: 24, price: 637.00 },
          { minQty: 25, maxQty: 70, price: 600.00 },
          { minQty: 71, maxQty: 99999, price: 525.00 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 15,
        productGroup: 'FILTERS_AHU',
      },
    ]
  },
  {
    name: "Ecoflow AHU Type with G4 Filter",
    products: [
      {
        id: '416-689',
        name: 'Ecoflow AFFP14G AHU 680x290x210mm + G4 Pre Filter',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 479.00 },
          { minQty: 5, maxQty: 24, price: 407.15 },
          { minQty: 25, maxQty: 70, price: 383.20 },
          { minQty: 71, maxQty: 99999, price: 359.25 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 9.5,
        productGroup: 'FILTERS_AHU_G4',
      },
      {
        id: '416-690',
        name: 'Ecoflow AFFP17G AHU 680x360x210mm + G4 Pre Filter',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 521.00 },
          { minQty: 5, maxQty: 24, price: 442.85 },
          { minQty: 25, maxQty: 70, price: 416.80 },
          { minQty: 71, maxQty: 99999, price: 390.75 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 10.5,
        productGroup: 'FILTERS_AHU_G4',
      },
      {
        id: '416-691',
        name: 'Ecoflow AFFP26G AHU 680x540x210mm + G4 Pre Filter',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 688.00 },
          { minQty: 5, maxQty: 24, price: 584.80 },
          { minQty: 25, maxQty: 70, price: 550.40 },
          { minQty: 71, maxQty: 99999, price: 516.00 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 14,
        productGroup: 'FILTERS_AHU_G4',
      },
      {
        id: '416-692',
        name: 'Ecoflow AFFP31G AHU 680x610x210mm + G4 Pre Filter',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 725.00 },
          { minQty: 5, maxQty: 24, price: 616.25 },
          { minQty: 25, maxQty: 70, price: 580.00 },
          { minQty: 71, maxQty: 99999, price: 543.75 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 15.5,
        productGroup: 'FILTERS_AHU_G4',
      },
      {
        id: '416-693',
        name: 'Ecoflow AFFP34G AHU 680x680x210mm + G4 Pre Filter', // Corrected name to include 'mm'
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 779.00 },
          { minQty: 5, maxQty: 24, price: 662.15 },
          { minQty: 25, maxQty: 70, price: 623.20 },
          { minQty: 71, maxQty: 99999, price: 584.25 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 17,
        productGroup: 'FILTERS_AHU_G4',
        marketSpecificDirectPurchasePrice: { amount: 14990000, currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceUSD: 32.5, monthlyPriceIDR: 520000 },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceUSD: 36.9, monthlyPriceIDR: 591000 },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceUSD: 46.1, monthlyPriceIDR: 738000 },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceUSD: 61.5, monthlyPriceIDR: 984000 },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceUSD: 69.2, monthlyPriceIDR: 1107000 },
        ]
      },
    ]
  },
  {
    name: "Replacement G4-Filter",
    products: [
      {
        id: '411-310-643-252-45',
        name: 'G4 Pre Filter 643x252x45mm (for Ecoflow AFFP14G)',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 55.00 },
          { minQty: 5, maxQty: 24, price: 44.00 },
          { minQty: 25, maxQty: 70, price: 41.25 },
          { minQty: 71, maxQty: 99999, price: 38.50 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 1,
        productGroup: 'REPLACEMENT_G4',
      },
      {
        id: '411-310-643-322-45',
        name: 'G4 Pre Filter 643x322x45mm (for Ecoflow AFFP17G)',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 60.00 },
          { minQty: 5, maxQty: 24, price: 48.00 },
          { minQty: 25, maxQty: 70, price: 45.00 },
          { minQty: 71, maxQty: 99999, price: 42.00 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 1.2,
        productGroup: 'REPLACEMENT_G4',
      },
      {
        id: '411-310-643-501-45',
        name: 'G4 Pre Filter 643x501x45mm (for Ecoflow AFFP26G)',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 65.00 },
          { minQty: 5, maxQty: 24, price: 52.00 },
          { minQty: 25, maxQty: 70, price: 48.75 },
          { minQty: 71, maxQty: 99999, price: 45.50 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 1.5,
        productGroup: 'REPLACEMENT_G4',
      },
      {
        id: '411-310-643-571-45',
        name: 'G4 Pre Filter 643x571x45mm (for Ecoflow AFFP31G)',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 75.00 },
          { minQty: 5, maxQty: 24, price: 60.00 },
          { minQty: 25, maxQty: 70, price: 56.25 },
          { minQty: 71, maxQty: 99999, price: 52.50 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 1.7,
        productGroup: 'REPLACEMENT_G4',
      },
      {
        id: '411-310-643-641-45',
        name: 'G4 Pre Filter 643x641x45mm (for Ecoflow AFFP34G)',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 85.00 },
          { minQty: 5, maxQty: 24, price: 68.00 },
          { minQty: 25, maxQty: 70, price: 63.75 },
          { minQty: 71, maxQty: 99999, price: 59.50 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 2,
        productGroup: 'REPLACEMENT_G4',
      },
    ]
  },
  {
    name: "Ecoflow FCU Type",
    products: [
      {
        id: '414-527',
        name: 'Ecoflow AFFC02A FCU 573x242x72mm',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 304.00 },
          { minQty: 5, maxQty: 24, price: 243.20 },
          { minQty: 25, maxQty: 70, price: 228.00 },
          { minQty: 71, maxQty: 99999, price: 212.80 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 4,
        productGroup: 'FILTERS_FCU',
        marketSpecificDirectPurchasePrice: { amount: 7290000, currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceUSD: 14.2, monthlyPriceIDR: 227000 },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceUSD: 17.0, monthlyPriceIDR: 273000 },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceUSD: 21.3, monthlyPriceIDR: 341000 },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceUSD: 28.4, monthlyPriceIDR: 454000 },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceUSD: 31.9, monthlyPriceIDR: 511000 },
        ]
      },
      {
        id: '414-727',
        name: 'Ecoflow AFFC03A FCU 773x242x72mm',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 366.00 },
          { minQty: 5, maxQty: 24, price: 292.80 },
          { minQty: 25, maxQty: 70, price: 274.50 },
          { minQty: 71, maxQty: 99999, price: 256.20 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 5,
        productGroup: 'FILTERS_FCU',
        marketSpecificDirectPurchasePrice: { amount: 8990000, currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceUSD: 17.1, monthlyPriceIDR: 274000 },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceUSD: 20.5, monthlyPriceIDR: 329000 },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceUSD: 25.7, monthlyPriceIDR: 411000 },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceUSD: 34.2, monthlyPriceIDR: 548000 },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceUSD: 38.5, monthlyPriceIDR: 616000 },
        ]
      },
      {
        id: '414-528',
        name: 'Ecoflow AFFC02B FCU 548x242x72mm',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 266.00 },
          { minQty: 5, maxQty: 24, price: 212.80 },
          { minQty: 25, maxQty: 70, price: 199.50 },
          { minQty: 71, maxQty: 99999, price: 186.20 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 3.8,
        productGroup: 'FILTERS_FCU',
        marketSpecificDirectPurchasePrice: { amount: 6790000, currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceUSD: 12.4, monthlyPriceIDR: 200000 },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceUSD: 14.9, monthlyPriceIDR: 239000 },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceUSD: 18.7, monthlyPriceIDR: 299000 },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceUSD: 24.9, monthlyPriceIDR: 399000 },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceUSD: 28.0, monthlyPriceIDR: 448000 },
        ]
      },
      {
        id: '414-728',
        name: 'Ecoflow AFFC03B FCU 748x242x72mm',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 4, price: 309.00 },
          { minQty: 5, maxQty: 24, price: 247.20 },
          { minQty: 25, maxQty: 70, price: 231.75 },
          { minQty: 71, maxQty: 99999, price: 216.30 },
        ],
        packingCBM: 0.01, // Placeholder
        weightKg: 4.8,
        productGroup: 'FILTERS_FCU',
        marketSpecificDirectPurchasePrice: { amount: 8290000, currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceUSD: 14.4, monthlyPriceIDR: 231000 },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceUSD: 17.3, monthlyPriceIDR: 278000 },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceUSD: 21.7, monthlyPriceIDR: 347000 },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceUSD: 28.9, monthlyPriceIDR: 462000 },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceUSD: 32.5, monthlyPriceIDR: 520000 },
        ]
      },
    ]
  },
  {
    name: "AirTest Series",
    products: [
      {
        id: 'b2-airtest-pm25-wireless-w', name: 'AirTest PM2.5 Wireless (W)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.5, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1296490 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1296490 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 52950, monthlyPriceUSD: 52950 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 58350, monthlyPriceUSD: 58350 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 67350, monthlyPriceUSD: 67350 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 85400, monthlyPriceUSD: 85400 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 139400, monthlyPriceUSD: 139400 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
      {
        id: 'b2-airtest-pm25-co2-wireless-w', name: 'AirTest PM2.5 Wireless + CO₂ (W)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.5, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1616490 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1616490 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 66010, monthlyPriceUSD: 66010 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 72740, monthlyPriceUSD: 72740 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 83970, monthlyPriceUSD: 83970 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 106400, monthlyPriceUSD: 106400 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 173800, monthlyPriceUSD: 173800 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
      {
        id: 'b2-airtest-pm25-directplug-w', name: 'AirTest PM2.5 Direct Plug (W)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.4, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1112066 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1112066 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 45410, monthlyPriceUSD: 45410 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 50040, monthlyPriceUSD: 50040 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 57770, monthlyPriceUSD: 57770 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 73210, monthlyPriceUSD: 73210 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 119550, monthlyPriceUSD: 119550 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
      {
        id: 'b2-airtest-pm25-co2-directplug-w', name: 'AirTest PM2.5 + CO₂ Direct Plug (W)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.4, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1432066 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1432066 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 58480, monthlyPriceUSD: 58480 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 64450, monthlyPriceUSD: 64450 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 74340, monthlyPriceUSD: 74340 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 94280, monthlyPriceUSD: 94280 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 153950, monthlyPriceUSD: 153950 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
      {
        id: 'b2-airtest-pm25-co2-wallmount-w', name: 'AirTest PM2.5 + CO₂ + Wall Mount Direct Plug (W)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.4, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1452066 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1452066 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 59300, monthlyPriceUSD: 59300 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 65340, monthlyPriceUSD: 65340 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 75430, monthlyPriceUSD: 75430 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 95600, monthlyPriceUSD: 95600 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 156100, monthlyPriceUSD: 156100 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
      {
        id: 'b2-airtest-pm25-wireless-mb', name: 'AirTest PM2.5 Wireless (MB)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.5, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1452782 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1452782 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 59320, monthlyPriceUSD: 59320 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 65380, monthlyPriceUSD: 65380 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 75460, monthlyPriceUSD: 75460 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 95640, monthlyPriceUSD: 95640 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 156200, monthlyPriceUSD: 156200 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
      {
        id: 'b2-airtest-pm25-co2-wireless-mb', name: 'AirTest PM2.5 Wireless + CO₂ (MB)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.5, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1772782 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1772782 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 72390, monthlyPriceUSD: 72390 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 79780, monthlyPriceUSD: 79780 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 92090, monthlyPriceUSD: 92090 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 116700, monthlyPriceUSD: 116700 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 190600, monthlyPriceUSD: 190600 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
      {
        id: 'b2-airtest-pm25-directplug-mb', name: 'AirTest PM2.5 Direct Plug (MB)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.4, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1182140 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1182140 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 48270, monthlyPriceUSD: 48270 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 53200, monthlyPriceUSD: 53200 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 61410, monthlyPriceUSD: 61410 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 77820, monthlyPriceUSD: 77820 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 127080, monthlyPriceUSD: 127080 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
      {
        id: 'b2-airtest-pm25-co2-directplug-mb', name: 'AirTest PM2.5 + CO₂ Direct Plug (MB)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.4, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1502140 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1502140 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 61340, monthlyPriceUSD: 61340 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 67600, monthlyPriceUSD: 67600 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 78030, monthlyPriceUSD: 78030 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 98890, monthlyPriceUSD: 98890 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 161480, monthlyPriceUSD: 161480 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
      {
        id: 'b2-airtest-pm25-co2-wallmount-mb', name: 'AirTest PM2.5 + CO₂ + Wall Mount Direct Plug (MB)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 0.4, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1522140 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1522140 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 62150, monthlyPriceUSD: 62150 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 68500, monthlyPriceUSD: 68500 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 79070, monthlyPriceUSD: 79070 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 100210, monthlyPriceUSD: 100210 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 163630, monthlyPriceUSD: 163630 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
      {
        id: 'b2-airtest-pm25-co2-stand-directplug-mb', name: 'AirTest PM2.5 + CO₂ + Stand Direct Plug (MB)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 2.5, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 1877590 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 1877590 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 76670, monthlyPriceUSD: 76670 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 84490, monthlyPriceUSD: 84490 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 97530, monthlyPriceUSD: 97530 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 123610, monthlyPriceUSD: 123610 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 201840, monthlyPriceUSD: 201840 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
      {
        id: 'b2-airtest-pm25-co2-standtablet-mb', name: 'AirTest PM2.5 + CO₂ + Stand Tablet Direct Plug (MB)', unit: 'unit(s)', packingCBM: 0.01, weightKg: 4, productGroup: 'MONITORS',
        tiers: [{ minQty: 0, maxQty: 99999, price: 4188348 / IDR_TO_USD_EXCHANGE_RATE }],
        marketSpecificDirectPurchasePrice: { amount: 4188348 * (1 + ECOFLOW_STANDARD_MARKUP_PERCENTAGE / 100), currency: Currency.IDR },
        subscriptionOptions: [
          { contractLengthYears: 5, paybackPeriodMonths: 22, monthlyPriceIDR: 171070, monthlyPriceUSD: 171070 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 4, paybackPeriodMonths: 20, monthlyPriceIDR: 188560, monthlyPriceUSD: 188560 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 3, paybackPeriodMonths: 17, monthlyPriceIDR: 217600, monthlyPriceUSD: 217600 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 2, paybackPeriodMonths: 13, monthlyPriceIDR: 275770, monthlyPriceUSD: 275770 / IDR_TO_USD_EXCHANGE_RATE },
          { contractLengthYears: 1, paybackPeriodMonths: 11, monthlyPriceIDR: 450290, monthlyPriceUSD: 450290 / IDR_TO_USD_EXCHANGE_RATE },
        ]
      },
    ]
  },
  {
    name: "Control Box for Ecoflow AHU and FCU type",
    products: [
      {
        id: '416-002',
        name: 'Ecoflow AHU Control Box 1',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 30, price: 132.00 },
          { minQty: 31, maxQty: 99999, price: 115.50 },
        ],
        packingCBM: 0.01, // No dimensions in name, kept as 0.01
        weightKg: 1,
        productGroup: 'CONTROLS',
      },
      {
        id: '416-003',
        name: 'Ecoflow AHU Control Box 2',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 30, price: 148.00 },
          { minQty: 31, maxQty: 99999, price: 129.50 },
        ],
        packingCBM: 0.01, // No dimensions in name, kept as 0.01
        weightKg: 1.2,
        productGroup: 'CONTROLS',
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
        packingCBM: 0.008, // 20cm x 20cm x 20cm = 0.2m * 0.2m * 0.2m = 0.008 CBM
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
        tiers: [
          { minQty: 0, maxQty: 50, price: 1121.00 },
          { minQty: 51, maxQty: 100, price: 1027.00 },
          { minQty: 101, maxQty: 99999, price: 934.00 },
        ],
        packingCBM: 0.1, // Placeholder CBM based on 'Large' name
        weightKg: 25,
        productGroup: 'VENTILATION',
      },
      {
        id: '417-212',
        name: 'SkyVent Large with PCCN (Nano Carbon)',
        unit: 'unit(s)',
        tiers: [
          { minQty: 0, maxQty: 50, price: 1240.00 },
          { minQty: 51, maxQty: 100, price: 1137.00 },
          { minQty: 101, maxQty: 99999, price: 1033.00 },
        ],
        packingCBM: 0.1, // Placeholder CBM based on 'Large' name
        weightKg: 28,
        productGroup: 'VENTILATION',
      },
    ]
  }
];

// Process PRODUCT_CATEGORIES_DATA_RAW to calculate CBM and remove specific categories
export const PRODUCT_CATEGORIES_DATA: ProductCategory[] = PRODUCT_CATEGORIES_DATA_RAW
  .filter(category => category.name !== "Nafas Devices") // Remove "Nafas Devices" category
  .map(category => ({
    ...category,
    products: category.products.map(product => {
      const calculatedCbm = calculateCBMFromName(product.name);
      return {
        ...product,
        packingCBM: calculatedCbm !== null ? calculatedCbm : product.packingCBM, // Use calculated or original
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

// FIX: Updated model name to 'gemini-2.5-flash' per guidelines.
export const GEMINI_MODEL_TEXT = 'gemini-2.5-flash';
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