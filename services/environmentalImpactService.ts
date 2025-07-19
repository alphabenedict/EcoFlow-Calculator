

import {
    EnvironmentalImpactParams,
    EnvironmentalImpactResults,
    EnvironmentalImpactResultItem,
    AHUDetail
} from '../types';
import { FILTER_ARRANGEMENTS } from '../constants';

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
