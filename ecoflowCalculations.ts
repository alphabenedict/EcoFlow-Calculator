import {
  AhuBaseline,
  ComparisonResult,
  ComparisonTemplate,
  DirectPurchaseSummary,
  FcuBaseline,
  ScenarioRecord,
  SkuRecord,
  SubscriptionSummary,
} from './ecoflowTypes';

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const getShippingPerUnit = (sku: SkuRecord, route: ScenarioRecord['route']) => {
  if (route === 'Indonesia') return sku.shipping.chinaToJakarta;
  if (route === 'MENA Direct') return sku.shipping.chinaToDohaDirect;
  return sku.shipping.viaJakarta;
};

const energyPenaltyReduction = (pressureDrop: number) => {
  const ratio = (pressureDrop + 250) / 600;
  return 1 - Math.pow(ratio, 1.5);
};

const countActiveLines = (values: number[]) => values.filter((value) => Number.isFinite(value)).length || 1;

const getInstallPerUnit = (scenario: ScenarioRecord) =>
  scenario.assumptions.commercial.installationDeinstallationPer50Units / 50;

const getSubscriptionSellPricePerUnit = (
  landedCostPerUnit: number,
  targetMetric: ScenarioRecord['subscriptionTargetMetric'],
  targetValue: number,
  months: number,
) => {
  if (targetMetric === 'Gross Margin %') {
    return targetValue >= 1 ? landedCostPerUnit : landedCostPerUnit / Math.max(0.01, 1 - targetValue);
  }
  return (landedCostPerUnit / Math.max(1, targetValue)) * months;
};

export const calculateSubscriptionSummary = (
  scenario: ScenarioRecord,
  skuMap: Map<string, SkuRecord>,
): SubscriptionSummary => {
  const lineItems = scenario.lineItems
    .map((line) => {
      const sku = skuMap.get(line.skuId);
      if (!sku || !sku.active) return null;

      const shippingPerUnit = getShippingPerUnit(sku, scenario.route);
      const warehousingPerUnit =
        scenario.assumptions.commercial.warehousingCostPerUnitMonth * scenario.subscriptionMonths;
      const importTaxPerUnit = sku.unitPriceUSD * scenario.assumptions.commercial.importTaxRate;
      const laborAndMaintenancePerUnit =
        scenario.assumptions.commercial.laborCostPerUnitInstallDeinstall +
        scenario.assumptions.commercial.annualMaintenanceCostPerUnit * (scenario.subscriptionMonths / 12);
      const installPerUnit = getInstallPerUnit(scenario);
      const costOfFundsPerUnit =
        sku.unitPriceUSD *
        (scenario.assumptions.commercial.costOfFundsPerAnnum / 12) *
        scenario.subscriptionMonths;
      const depreciationPerUnit =
        sku.unitPriceUSD *
        (1 - scenario.assumptions.commercial.residualValuePctOfCogs) /
        scenario.assumptions.commercial.assetUsefulLifeYears /
        12 *
        scenario.subscriptionMonths;

      // Workbook mirror: subscription landed cost does not carry full hardware COGS upfront.
      const landedCostPerUnit =
        shippingPerUnit +
        warehousingPerUnit +
        importTaxPerUnit +
        laborAndMaintenancePerUnit +
        installPerUnit +
        costOfFundsPerUnit +
        depreciationPerUnit;

      const sellPricePerUnit = getSubscriptionSellPricePerUnit(
        landedCostPerUnit,
        scenario.subscriptionTargetMetric,
        scenario.subscriptionTargetValue,
        scenario.subscriptionMonths,
      );
      const grossMarginPct = (sellPricePerUnit - landedCostPerUnit) / Math.max(1, sellPricePerUnit);
      const paybackMonths = landedCostPerUnit / Math.max(0.0001, sellPricePerUnit / scenario.subscriptionMonths);
      const monthlySubscriptionPerUnit = sellPricePerUnit / Math.max(1, scenario.subscriptionMonths);
      const totalDealValue = monthlySubscriptionPerUnit * line.quantity * scenario.subscriptionMonths;

      return {
        lineId: line.id,
        skuId: line.skuId,
        category: sku.category,
        quantity: line.quantity,
        unitPriceUSD: sku.unitPriceUSD,
        shippingPerUnit,
        warehousingPerUnit,
        importTaxPerUnit,
        laborAndMaintenancePerUnit,
        installPerUnit,
        costOfFundsPerUnit,
        depreciationPerUnit,
        landedCostPerUnit,
        sellPricePerUnit,
        grossMarginPct,
        paybackMonths,
        monthlySubscriptionPerUnit,
        totalDealValue,
      };
    })
    .filter(Boolean);

  const safeLineItems = lineItems as SubscriptionSummary['lineItems'];
  const totalUnits = sum(safeLineItems.map((item) => item.quantity));
  const activeCount = countActiveLines(safeLineItems.map((item) => item.landedCostPerUnit));
  const totalMonthlySubscription = sum(safeLineItems.map((item) => item.monthlySubscriptionPerUnit * item.quantity));
  const totalSellValue = sum(safeLineItems.map((item) => item.sellPricePerUnit * item.quantity));
  const totalLandedValue = sum(safeLineItems.map((item) => item.landedCostPerUnit * item.quantity));

  return {
    lineItems: safeLineItems,
    totalUnits,
    weightedMonthlySubscriptionPerUnit:
      totalUnits === 0 ? 0 : totalMonthlySubscription / totalUnits,
    totalMonthlySubscription,
    totalDealValue: sum(safeLineItems.map((item) => item.totalDealValue)),
    weightedLandedCostPerUnit: sum(safeLineItems.map((item) => item.landedCostPerUnit)) / activeCount,
    weightedSellPricePerUnit: sum(safeLineItems.map((item) => item.sellPricePerUnit)) / activeCount,
    weightedGrossMarginPct: totalSellValue === 0 ? 0 : (totalSellValue - totalLandedValue) / totalSellValue,
    weightedPaybackMonths: totalMonthlySubscription === 0 ? 0 : totalLandedValue / totalMonthlySubscription,
    breakdown: {
      cogs: sum(safeLineItems.map((item) => item.unitPriceUSD * item.quantity)),
      shipping: sum(safeLineItems.map((item) => item.shippingPerUnit * item.quantity)),
      warehousing: sum(safeLineItems.map((item) => item.warehousingPerUnit * item.quantity)),
      tax: sum(safeLineItems.map((item) => item.importTaxPerUnit * item.quantity)),
      laborAndMaintenance: sum(safeLineItems.map((item) => item.laborAndMaintenancePerUnit * item.quantity)),
      installation: sum(safeLineItems.map((item) => item.installPerUnit * item.quantity)),
      costOfFunds: sum(safeLineItems.map((item) => item.costOfFundsPerUnit * item.quantity)),
      depreciation: sum(safeLineItems.map((item) => item.depreciationPerUnit * item.quantity)),
    },
    formulas: [
      'Workbook mirror: Subscription Landed Cost / unit = Shipping + Warehousing + Import Tax + Labor & Maintenance + Installation + Cost of Funds + Depreciation over contract',
      'Depreciation / unit = Unit Price x (1 - Residual %) / Useful Life (years) / 12 x Contract Months',
      'Gross Margin mode: Sell Price / unit = Landed Cost / (1 - GM%)',
      'Payback mode: Sell Price / unit = Landed Cost / Payback Months x Contract Months',
      'Monthly Subscription / unit = Sell Price / Contract Months',
      'Workbook summary mirrors active-SKU averaging for Landed Cost and Sell Price, but quantity weighting for monthly revenue.',
    ],
  };
};

export const calculateDirectPurchaseSummary = (
  scenario: ScenarioRecord,
  skuMap: Map<string, SkuRecord>,
): DirectPurchaseSummary => {
  const lineItems = scenario.lineItems
    .map((line) => {
      const sku = skuMap.get(line.skuId);
      if (!sku || !sku.active) return null;
      const shippingPerUnit = getShippingPerUnit(sku, scenario.route);
      const importTaxPerUnit = sku.unitPriceUSD * scenario.assumptions.commercial.importTaxRate;
      const installationPerUnit = getInstallPerUnit(scenario);

      // Workbook mirror: direct purchase landed cost formula currently excludes install/labor even though the note says otherwise.
      const landedCostPerUnit = sku.unitPriceUSD + shippingPerUnit + importTaxPerUnit;
      const sellPricePerUnit =
        scenario.directPurchaseTargetMetric === 'Gross Margin %'
          ? landedCostPerUnit / Math.max(0.01, 1 - scenario.directPurchaseTargetValue)
          : landedCostPerUnit * (1 + scenario.directPurchaseTargetValue);
      const grossMarginPct = (sellPricePerUnit - landedCostPerUnit) / Math.max(1, sellPricePerUnit);
      const markupPct = (sellPricePerUnit - landedCostPerUnit) / Math.max(1, landedCostPerUnit);
      const totalRevenue = sellPricePerUnit * line.quantity;
      const totalGrossProfit = (sellPricePerUnit - landedCostPerUnit) * line.quantity;

      return {
        lineId: line.id,
        skuId: line.skuId,
        category: sku.category,
        quantity: line.quantity,
        unitPriceUSD: sku.unitPriceUSD,
        shippingPerUnit,
        importTaxPerUnit,
        installationPerUnit,
        landedCostPerUnit,
        sellPricePerUnit,
        grossMarginPct,
        markupPct,
        totalRevenue,
        totalGrossProfit,
      };
    })
    .filter(Boolean);

  const safeLineItems = lineItems as DirectPurchaseSummary['lineItems'];
  const totalUnits = sum(safeLineItems.map((item) => item.quantity));
  const activeCount = countActiveLines(safeLineItems.map((item) => item.landedCostPerUnit));
  const totalRevenue = sum(safeLineItems.map((item) => item.totalRevenue));
  const totalLanded = sum(safeLineItems.map((item) => item.landedCostPerUnit * item.quantity));
  const totalGrossProfit = sum(safeLineItems.map((item) => item.totalGrossProfit));

  return {
    lineItems: safeLineItems,
    totalUnits,
    totalRevenue,
    totalGrossProfit,
    weightedSellPricePerUnit: sum(safeLineItems.map((item) => item.sellPricePerUnit)) / activeCount,
    weightedLandedCostPerUnit: sum(safeLineItems.map((item) => item.landedCostPerUnit)) / activeCount,
    weightedGrossMarginPct: totalRevenue === 0 ? 0 : totalGrossProfit / totalRevenue,
    weightedMarkupPct: totalLanded === 0 ? 0 : totalGrossProfit / totalLanded,
    formulas: [
      'Workbook mirror: Direct Purchase Landed Cost / unit = Unit Price + Shipping + Import Tax',
      'Workbook note mentions labor and installation, but the current sheet formula excludes them. The app mirrors the formula and flags the mismatch.',
      'Gross Margin mode: Sell Price / unit = Landed Cost / (1 - GM%)',
      'Markup mode: Sell Price / unit = Landed Cost x (1 + Markup %)',
    ],
  };
};

const ahuTemplates: Record<AhuBaseline, ComparisonTemplate> = {
  HEPA: {
    label: 'HEPA + G4',
    pressureDrop: 300,
    primaryFilterChangesPerYear: 3,
    primaryFilterCostPerChange: 315,
    prefilterChangesPerYear: 4,
    prefilterCostPerChange: 35,
    laborVisitsPerYear: 12,
    laborHoursPerVisit: 2,
    laborRatePerHour: 10,
    disposalPerUnitYear: 10,
    filterProductionFactorKg: 0.5,
  },
  MERV13: {
    label: 'MERV13 + G4',
    pressureDrop: 150,
    primaryFilterChangesPerYear: 3,
    primaryFilterCostPerChange: 115,
    prefilterChangesPerYear: 4,
    prefilterCostPerChange: 35,
    laborVisitsPerYear: 12,
    laborHoursPerVisit: 2,
    laborRatePerHour: 10,
    disposalPerUnitYear: 10,
    filterProductionFactorKg: 0.5,
  },
  MERV15: {
    label: 'MERV15 + G4',
    pressureDrop: 220,
    primaryFilterChangesPerYear: 3,
    primaryFilterCostPerChange: 165,
    prefilterChangesPerYear: 4,
    prefilterCostPerChange: 35,
    laborVisitsPerYear: 12,
    laborHoursPerVisit: 2,
    laborRatePerHour: 10,
    disposalPerUnitYear: 10,
    filterProductionFactorKg: 0.5,
  },
};

const fcuTemplates: Record<FcuBaseline, ComparisonTemplate> = {
  'Dyson / Portable Purifier': {
    label: 'Dyson / Portable Purifier',
    pressureDrop: 300,
    primaryFilterChangesPerYear: 2,
    primaryFilterCostPerChange: 0,
    prefilterChangesPerYear: 0,
    prefilterCostPerChange: 0,
    laborVisitsPerYear: 12,
    laborHoursPerVisit: 2,
    laborRatePerHour: 10,
    disposalPerUnitYear: 10,
    portablePowerWatts: 40,
    capitalCostPerUnit: 647.2459543,
    capitalLifeYears: 5,
    filterProductionFactorKg: 5,
  },
  'Existing Filters': {
    label: 'Existing Filters',
    pressureDrop: 150,
    primaryFilterChangesPerYear: 3,
    primaryFilterCostPerChange: 115,
    prefilterChangesPerYear: 4,
    prefilterCostPerChange: 35,
    laborVisitsPerYear: 12,
    laborHoursPerVisit: 2,
    laborRatePerHour: 10,
    disposalPerUnitYear: 10,
    filterProductionFactorKg: 0.5,
  },
};

const getAnnualSubscriptionPrice = (scenario: ScenarioRecord, subscriptionSummary: SubscriptionSummary) =>
  scenario.comparisonInputs.annualSubscriptionPriceOverride ?? subscriptionSummary.totalMonthlySubscription * 12;

export const calculateAhuComparison = (
  scenario: ScenarioRecord,
  subscriptionSummary: SubscriptionSummary,
): ComparisonResult => {
  const baseline = ahuTemplates[scenario.comparisonBaselineAHU];
  const market = scenario.assumptions.market;
  const totalQuantity = scenario.comparisonInputs.totalQuantity || subscriptionSummary.totalUnits;
  const totalFilterCount = scenario.comparisonInputs.totalFilterCount || totalQuantity;
  const annualSubscriptionPrice = getAnnualSubscriptionPrice(scenario, subscriptionSummary);
  const ecoPressureDrop = 50;

  const baselineEnergyCostPerUnit =
    (market.fanPowerWatts * market.annualActiveHours / 1000) *
    market.energyCostPerKwh *
    (1 - energyPenaltyReduction(baseline.pressureDrop));
  const ecoEnergyCostPerUnit =
    (market.fanPowerWatts * market.annualActiveHours / 1000) *
    market.energyCostPerKwh *
    (1 - energyPenaltyReduction(ecoPressureDrop));

  const baselineEnergy = baselineEnergyCostPerUnit * totalQuantity;
  const ecoflowEnergy = ecoEnergyCostPerUnit * totalQuantity;
  const baselineFilters =
    (baseline.primaryFilterChangesPerYear * baseline.primaryFilterCostPerChange +
      baseline.prefilterChangesPerYear * baseline.prefilterCostPerChange) *
    totalQuantity;
  const baselineLabor =
    (baseline.laborVisitsPerYear * baseline.laborHoursPerVisit * baseline.laborRatePerHour) *
      totalQuantity +
    baselineFilters * 0.1;
  const baselineDisposal = baseline.disposalPerUnitYear * totalQuantity;
  const baselineAnnualCost =
    baselineEnergy + baselineFilters + baselineLabor + baselineDisposal;
  const ecoflowAnnualCost = ecoflowEnergy + annualSubscriptionPrice;

  const baselineEnergyCarbonPerUnit =
    (market.fanPowerWatts * market.annualActiveHours / 1000) *
    (1 - energyPenaltyReduction(baseline.pressureDrop)) *
    market.carbonFactorKgPerKwh;
  const ecoEnergyCarbonPerUnit =
    (market.fanPowerWatts * market.annualActiveHours / 1000) *
    (1 - energyPenaltyReduction(ecoPressureDrop)) *
    market.carbonFactorKgPerKwh;
  const baselineFilterCarbonPerUnit =
    (baseline.primaryFilterChangesPerYear + baseline.prefilterChangesPerYear) *
    (baseline.filterProductionFactorKg ?? 0.5);

  const baselineAnnualCarbon = (baselineEnergyCarbonPerUnit + baselineFilterCarbonPerUnit) * totalFilterCount;
  const ecoflowAnnualCarbon = ecoEnergyCarbonPerUnit * totalFilterCount;

  return {
    baselineAnnualCost,
    ecoflowAnnualCost,
    annualCostSaving: baselineAnnualCost - ecoflowAnnualCost,
    annualCostSavingPct: baselineAnnualCost === 0 ? 0 : (baselineAnnualCost - ecoflowAnnualCost) / baselineAnnualCost,
    baselineFiveYearCost: baselineAnnualCost * 5,
    ecoflowFiveYearCost: ecoflowAnnualCost * 5,
    fiveYearCostSaving: (baselineAnnualCost - ecoflowAnnualCost) * 5,
    baselineAnnualCarbon,
    ecoflowAnnualCarbon,
    annualCarbonSaving: baselineAnnualCarbon - ecoflowAnnualCarbon,
    annualCarbonSavingPct:
      baselineAnnualCarbon === 0 ? 0 : (baselineAnnualCarbon - ecoflowAnnualCarbon) / baselineAnnualCarbon,
    baselineFiveYearCarbon: baselineAnnualCarbon * 5,
    ecoflowFiveYearCarbon: ecoflowAnnualCarbon * 5,
    fiveYearCarbonSaving: (baselineAnnualCarbon - ecoflowAnnualCarbon) * 5,
    breakdown: {
      baselineEnergy,
      ecoflowEnergy,
      baselineFilters,
      baselineLabor,
      baselineDisposal,
      baselineCapital: 0,
      ecoflowSubscription: annualSubscriptionPrice,
    },
    warnings: [
      totalFilterCount === totalQuantity
        ? 'Total Filter Count is defaulting to Total Quantity. Update it if your workbook case uses a different filter multiplier.'
        : 'Total Filter Count is manually set to mirror workbook-style emissions.',
      'This comparison mirrors the AHU comparison sheet, including its use of Total Filter Count for total CO2.',
    ],
    formulas: [
      'Baseline Energy Cost = Energy Cost x Active Hours x Fan Power x (1 - Energy Penalty Reduction)',
      'Energy Penalty Reduction = 1 - ((Pressure Drop + 250) / 600)^1.5',
      'Baseline Labor = Labor Visits x Labor Hours x Labor Rate + 10% filter overhead',
      'EcoFlow Annual Cost = EcoFlow Energy Cost + Annual Subscription Price',
      'Workbook mirror: Total CO2 multiplies per-unit emissions by Total Filter Count, not Total Quantity.',
    ],
  };
};

export const calculateFcuComparison = (
  scenario: ScenarioRecord,
  subscriptionSummary: SubscriptionSummary,
): ComparisonResult => {
  const baseline = fcuTemplates[scenario.comparisonBaselineFCU];
  const market = scenario.assumptions.market;
  const systemQuantity = scenario.comparisonInputs.totalQuantity || subscriptionSummary.totalUnits;
  const ecoflowQuantity = scenario.comparisonInputs.ecoflowQuantity || systemQuantity;
  const baselineQuantity = scenario.comparisonInputs.baselineQuantity || systemQuantity;
  const annualSubscriptionPrice = getAnnualSubscriptionPrice(scenario, subscriptionSummary);
  const ecoPressureDrop = 50;

  const baselineEnergy =
    ((market.energyCostPerKwh *
      market.annualActiveHours *
      market.fanPowerWatts *
      (1 - energyPenaltyReduction(baseline.pressureDrop))) /
      1000) *
      systemQuantity +
    (((market.energyCostPerKwh * market.annualActiveHours * (baseline.portablePowerWatts ?? 0)) / 1000) *
      baselineQuantity);

  const ecoflowEnergy =
    ((market.energyCostPerKwh *
      market.annualActiveHours *
      market.fanPowerWatts *
      (1 - energyPenaltyReduction(ecoPressureDrop))) /
      1000) *
    ecoflowQuantity;

  const baselineFilters =
    (baseline.primaryFilterChangesPerYear * baseline.primaryFilterCostPerChange +
      baseline.prefilterChangesPerYear * baseline.primaryFilterCostPerChange +
      market.dysonFilterChangesPerYear * market.dysonFilterCostPerChange) *
    baselineQuantity;

  // Workbook mirror: FCU Dyson labor formula currently references the disposal field.
  const baselineLabor =
    (baseline.laborHoursPerVisit * baseline.laborRatePerHour * baseline.disposalPerUnitYear +
      (baseline.primaryFilterChangesPerYear * baseline.primaryFilterCostPerChange +
        baseline.prefilterChangesPerYear * market.dysonFilterChangesPerYear) *
        0.1) *
    baselineQuantity;

  const baselineDisposal = baseline.disposalPerUnitYear * baselineQuantity;
  const baselineCapital =
    ((baseline.capitalCostPerUnit ?? market.dysonPurchasePricePerUnit) /
      (baseline.capitalLifeYears ?? market.dysonAssetLifeYears)) *
    baselineQuantity;

  const baselineAnnualCost =
    baselineEnergy + baselineFilters + baselineLabor + baselineDisposal + baselineCapital;
  const ecoflowAnnualCost = ecoflowEnergy + annualSubscriptionPrice;

  const baselineAnnualCarbon =
    ((market.annualActiveHours *
      market.fanPowerWatts /
      1000 *
      (1 - energyPenaltyReduction(baseline.pressureDrop)) *
      market.carbonFactorKgPerKwh) *
      systemQuantity) +
    (((market.annualActiveHours * (baseline.portablePowerWatts ?? 0)) / 1000) * baselineQuantity) +
    (baseline.filterProductionFactorKg ?? 5) * baselineQuantity;

  const ecoflowAnnualCarbon =
    ((market.annualActiveHours *
      market.fanPowerWatts /
      1000 *
      (1 - energyPenaltyReduction(ecoPressureDrop)) *
      market.carbonFactorKgPerKwh) *
      ecoflowQuantity);

  const baselineFiveYearCost =
    (baseline.capitalCostPerUnit ?? market.dysonPurchasePricePerUnit) * baselineQuantity +
    (baselineEnergy + baselineFilters + baselineLabor + baselineDisposal) * 5;
  const ecoflowFiveYearCost = annualSubscriptionPrice * 5 + ecoflowEnergy * 5;

  return {
    baselineAnnualCost,
    ecoflowAnnualCost,
    annualCostSaving: baselineAnnualCost - ecoflowAnnualCost,
    annualCostSavingPct: baselineAnnualCost === 0 ? 0 : (baselineAnnualCost - ecoflowAnnualCost) / baselineAnnualCost,
    baselineFiveYearCost,
    ecoflowFiveYearCost,
    fiveYearCostSaving: baselineFiveYearCost - ecoflowFiveYearCost,
    baselineAnnualCarbon,
    ecoflowAnnualCarbon,
    annualCarbonSaving: baselineAnnualCarbon - ecoflowAnnualCarbon,
    annualCarbonSavingPct:
      baselineAnnualCarbon === 0 ? 0 : (baselineAnnualCarbon - ecoflowAnnualCarbon) / baselineAnnualCarbon,
    baselineFiveYearCarbon: baselineAnnualCarbon * 5,
    ecoflowFiveYearCarbon: ecoflowAnnualCarbon * 5,
    fiveYearCarbonSaving: (baselineAnnualCarbon - ecoflowAnnualCarbon) * 5,
    breakdown: {
      baselineEnergy,
      ecoflowEnergy,
      baselineFilters,
      baselineLabor,
      baselineDisposal,
      baselineCapital,
      ecoflowSubscription: annualSubscriptionPrice,
    },
    warnings: [
      'This FCU comparison mirrors the Dyson / portable sheet, including the original labor-formula quirk that references disposal cost.',
      baselineQuantity === systemQuantity
        ? 'Baseline Quantity currently defaults to System Quantity. Update it if the portable purifier quantity should differ.'
        : 'Baseline Quantity is manually set to mirror workbook-style FCU comparison.',
    ],
    formulas: [
      'Baseline Energy = System Fan Energy + Portable Purifier Energy',
      'Workbook mirror: Dyson Annualised Depreciation = Dyson Purchase Price / Asset Life x Baseline Quantity',
      'Workbook mirror: 5-year FCU comparison uses Year-1 purchase + recurring annual spend, not annualised depreciation x 5.',
      'EcoFlow Annual Cost = EcoFlow Energy + Annual Subscription Price',
    ],
  };
};

export const calculateSensitivityMatrix = (
  scenario: ScenarioRecord,
  skuMap: Map<string, SkuRecord>,
) => {
  const gmValues = [0.4, 0.45, 0.5, 0.56, 0.6, 0.65, 0.7];
  const contractMonths = [24, 36, 48, 60];
  const paybackTargets = [14, 16, 19, 21, 24, 26, 28];

  const monthlyByGrossMargin = gmValues.map((gm) => ({
    gm,
    values: contractMonths.map((months) => {
      const summary = calculateSubscriptionSummary(
        {
          ...scenario,
          subscriptionMonths: months,
          subscriptionTargetMetric: 'Gross Margin %',
          subscriptionTargetValue: gm,
        },
        skuMap,
      );
      return summary.totalMonthlySubscription;
    }),
  }));

  const monthlyByPayback = paybackTargets.map((payback) => ({
    payback,
    values: contractMonths.map((months) => {
      const summary = calculateSubscriptionSummary(
        {
          ...scenario,
          subscriptionMonths: months,
          subscriptionTargetMetric: 'Payback (months)',
          subscriptionTargetValue: payback,
        },
        skuMap,
      );
      return summary.totalMonthlySubscription;
    }),
  }));

  return { gmValues, contractMonths, paybackTargets, monthlyByGrossMargin, monthlyByPayback };
};
