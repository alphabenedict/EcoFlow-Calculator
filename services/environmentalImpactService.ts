

import {
    EnvironmentalImpactParams,
    EnvironmentalImpactResults,
    EnvironmentalImpactResultItem,
    AHUDetail,
    TcoAnalysisResults,
    CalculatedCosts,
    Currency,
    MaintParams,
    ExistingFilter
} from '../types';
import { FILTER_ARRANGEMENTS, EXCHANGE_RATES_FROM_USD } from '../constants';

// Internal helper to calculate the energy consumption for a single group of AHUs
const calculateEnergyForAHUGroup = (
    ahuDetail: AHUDetail,
    fanEfficiencyPercentage: number,
    operationHoursPerDay: number,
    operationDaysPerYear: number,
    pressureDrop_Pa: number
): number => {
    if (fanEfficiencyPercentage <= 0 || ahuDetail.airVolume_m3hr <= 0 || operationHoursPerDay <= 0 || operationDaysPerYear <= 0 || ahuDetail.quantity <= 0) {
        return 0;
    }

    const airVolume_m3s = ahuDetail.airVolume_m3hr / 3600;
    const fanEfficiency = fanEfficiencyPercentage / 100;
    const totalOperationHoursYear = operationHoursPerDay * operationDaysPerYear;

    // Energy per ONE AHU of this type
    const annualEnergyPerUnit_kWh = (airVolume_m3s * pressureDrop_Pa * totalOperationHoursYear) / (fanEfficiency * 1000);
    // Total energy for all AHUs in this group
    return annualEnergyPerUnit_kWh * ahuDetail.quantity;
};

// New helper to aggregate a full energy profile for a given set of pressure drops
const calculateTotalEnergyProfile = (
    params: EnvironmentalImpactParams,
    getPressureDrop: (detail: AHUDetail) => number
): EnvironmentalImpactResultItem => {
    const totalAnnualEnergy_kWh = params.ahuDetails.reduce((total, detail) => {
        const pressureDrop = getPressureDrop(detail);
        return total + calculateEnergyForAHUGroup(
            detail,
            params.fanEfficiencyPercentage,
            params.operationHoursPerDay,
            params.operationDaysPerYear,
            pressureDrop
        );
    }, 0);

    const totalAnnualEnergyCost = totalAnnualEnergy_kWh * params.energyCost_per_kWh;
    const totalAnnualCO2Emissions = totalAnnualEnergy_kWh * params.energyToCarbonFactor_kgCO2e_per_kWh;

    return {
        annualEnergyConsumption_kWh: totalAnnualEnergy_kWh,
        annualEnergyCost: totalAnnualEnergyCost,
        annualCO2Emissions_kgCO2e: totalAnnualCO2Emissions,
    };
};

// New helper for calculating the full disposal impact
const calculateDisposalImpactProfile = (params: EnvironmentalImpactParams): EnvironmentalImpactResults['disposalImpact'] => {
    const totalDisposedWeightPerChange = params.ahuDetails.reduce((totalWeight, ahu) => {
        const arrangement = FILTER_ARRANGEMENTS[ahu.existingFilterType];
        if (!arrangement) return totalWeight;

        const weightPerAHU = arrangement.filters.reduce((ahuWeight, filter) => {
            return ahuWeight + (filter.unitsPerAHU || 0) * (filter.weight_kg || 0);
        }, 0);
        
        return totalWeight + (weightPerAHU * ahu.quantity);
    }, 0);

    const annualDisposedWeight_kg = totalDisposedWeightPerChange * params.replacementsPerYear;
    const annualManufacturingCo2e_kg = annualDisposedWeight_kg * params.co2ePerKgMaterial;
    const annualDisposalCo2e_kg = annualDisposedWeight_kg * params.co2ePerKgDisposal;

    return {
        annualDisposedWeight_kg,
        annualManufacturingCo2e_kg,
        annualDisposalCo2e_kg,
        totalAnnualCo2e_kg: annualManufacturingCo2e_kg + annualDisposalCo2e_kg,
    };
};

/**
 * Orchestrates the calculation of the full environmental impact analysis.
 * @param params The input parameters for the environmental impact calculation.
 * @returns The complete environmental impact results.
 */
export const calculateEnvironmentalImpact = (
    params: EnvironmentalImpactParams
): EnvironmentalImpactResults => {
    // Calculate the complete energy profile for the existing filter system
    const existingFilterResults = calculateTotalEnergyProfile(
        params,
        (detail) => detail.existingFilterPressureDrop_Pa
    );

    // Calculate the complete energy profile for the Nafas/Ecoflow solution
    const ecoflowFilterResults = calculateTotalEnergyProfile(
        params,
        () => params.ecoflowFilterPressureDrop_Pa
    );

    // Determine the savings by comparing the two profiles
    const annualEnergySavings_kWh = existingFilterResults.annualEnergyConsumption_kWh - ecoflowFilterResults.annualEnergyConsumption_kWh;
    const annualCostSavings = existingFilterResults.annualEnergyCost - ecoflowFilterResults.annualEnergyCost;
    const annualCO2Savings_kgCO2e = existingFilterResults.annualCO2Emissions_kgCO2e - ecoflowFilterResults.annualCO2Emissions_kgCO2e;

    // Calculate the disposal impact of the existing system
    const disposalImpact = calculateDisposalImpactProfile(params);

    return {
        existingFilter: existingFilterResults,
        ecoflowFilter: ecoflowFilterResults,
        annualSavings: {
            energy_kWh: annualEnergySavings_kWh,
            cost: annualCostSavings,
            co2_kgCO2e: annualCO2Savings_kgCO2e,
        },
        disposalImpact,
    };
};

interface TcoCalculationInputs {
  envImpactResults: EnvironmentalImpactResults;
  directPurchaseCosts: CalculatedCosts | null;
  subscriptionCosts: CalculatedCosts | null;
  leasingCosts: CalculatedCosts | null;
  envImpactParams: EnvironmentalImpactParams;
  tcoMaintParams: MaintParams;
  tcoInflationRate: number;
  tcoProcurementPrices: Record<number, number>;
  tcoUnitOverrides: Record<number, string>;
  currency: Currency;
  leasingPeriodMonths: number;
}

export const calculateTcoAnalysis = (inputs: TcoCalculationInputs): TcoAnalysisResults | null => {
  const {
    envImpactResults, directPurchaseCosts, subscriptionCosts, leasingCosts,
    envImpactParams, tcoMaintParams, tcoInflationRate, tcoProcurementPrices,
    tcoUnitOverrides, currency, leasingPeriodMonths
  } = inputs;

  if (!envImpactResults) return null;

  const usdToCurrentRate = EXCHANGE_RATES_FROM_USD[currency] || 1;

  const aggregatedFilters = envImpactParams.ahuDetails.reduce((acc, ahu) => {
    const arrangement = FILTER_ARRANGEMENTS[ahu.existingFilterType];
    if (arrangement) {
      arrangement.filters.forEach(f => {
        const existing = acc.get(f.id);
        if (existing) {
          existing.totalUnits += f.unitsPerAHU * ahu.quantity;
        } else {
          acc.set(f.id, { filter: f, totalUnits: f.unitsPerAHU * ahu.quantity });
        }
      });
    }
    return acc;
  }, new Map<number, { filter: ExistingFilter; totalUnits: number }>());

  const aggregatedFiltersArray = Array.from(aggregatedFilters.values());

  const existingAnnualFilterCost_base = aggregatedFiltersArray.reduce((sum, { filter, totalUnits }) => {
    const unitsString = tcoUnitOverrides[filter.id];
    const unitsToUse = unitsString !== undefined ? (parseInt(unitsString, 10) || 0) : totalUnits;
    const unitPrice = tcoProcurementPrices[filter.id] !== undefined ? tcoProcurementPrices[filter.id] : filter.unitPrice;
    const priceInCurrentCurrency = unitPrice * usdToCurrentRate;
    return sum + (priceInCurrentCurrency * unitsToUse * tcoMaintParams.changeVisits);
  }, 0);

  const totalMaintHours = (tcoMaintParams.cleaningVisits * tcoMaintParams.cleaningHours) + (tcoMaintParams.changeVisits * tcoMaintParams.changeHours);
  const existingAnnualLaborCost_base = totalMaintHours * tcoMaintParams.hvacRate * tcoMaintParams.numAHUs * usdToCurrentRate;
  const existingAnnualEnergyCost_base = envImpactResults.existingFilter.annualEnergyCost * usdToCurrentRate;
  
  const nafasAnnualEnergyCost_base = envImpactResults.ecoflowFilter.annualEnergyCost * usdToCurrentRate;

  const projectionData = Array.from({ length: 10 }, (_, i) => {
    const year = i + 1;
    const inflationMultiplier = Math.pow(1 + (tcoInflationRate / 100), year - 1);
    
    const existing = {
      filter: existingAnnualFilterCost_base * inflationMultiplier,
      labor: existingAnnualLaborCost_base * inflationMultiplier,
      energy: existingAnnualEnergyCost_base * inflationMultiplier,
      get total() { return this.filter + this.labor + this.energy; }
    };

    const nafas_energy = nafasAnnualEnergyCost_base * inflationMultiplier;

    const dp = {
      capex: (year === 1) ? (directPurchaseCosts?.finalPrice || 0) : 0,
      airguard: (year > 1 && directPurchaseCosts) ? (directPurchaseCosts.calculatedAirGuardCostAnnual || 0) * inflationMultiplier : 0,
      energy: nafas_energy,
      get total() { return this.capex + this.airguard + this.energy; }
    };

    const sub = {
      service: (subscriptionCosts?.annualRecurringRevenue || 0), // Assuming ARR is fixed and doesn't inflate
      energy: nafas_energy,
      get total() { return this.service + this.energy; }
    };

    const lease = {
      downPayment: (year === 1) ? (leasingCosts?.downPaymentAmount || 0) : 0,
      leasePayment: year <= (leasingPeriodMonths / 12) ? (leasingCosts?.totalMonthlyClientOutlayForLease || 0) * 12 : 0,
      energy: nafas_energy,
      get total() { return this.downPayment + this.leasePayment + this.energy; }
    };

    return { year, existing, dp, sub, lease };
  });

  const totals = {
    existing: projectionData.reduce((s, p) => s + p.existing.total, 0),
    dp: projectionData.reduce((s, p) => s + p.dp.total, 0),
    sub: projectionData.reduce((s, p) => s + p.sub.total, 0),
    lease: projectionData.reduce((s, p) => s + p.lease.total, 0)
  };
  
  return {
    projection: {
      data: projectionData,
      totals,
      savings: {
        dp: totals.existing - totals.dp,
        sub: totals.existing - totals.sub,
        lease: totals.existing - totals.lease,
      }
    }
  };
};