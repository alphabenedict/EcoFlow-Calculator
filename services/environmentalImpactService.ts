

import {
    EnvironmentalImpactParams,
    EnvironmentalImpactResults,
    EnvironmentalImpactResultItem,
    SDGEquivalencies,
    AHUDetail
} from '../types';
import { EFFECTIVE_SDG_EQUIVALENCY_FACTORS } from '../constants';

// Calculates energy and emissions for a specific set of AHUs (one AHUDetail entry)
const calculateEnergyAndEmissionsForAHUGroup = (
    ahuDetail: AHUDetail,
    fanEfficiencyPercentage: number,
    operationHoursPerDay: number,
    operationDaysPerYear: number,
    energyCost_per_kWh: number,
    energyToCarbonFactor_kgCO2e_per_kWh: number,
    pressureDrop_Pa: number // This will be either existing PD or Ecoflow PD
): EnvironmentalImpactResultItem => {
    if (fanEfficiencyPercentage <= 0 || ahuDetail.airVolume_m3hr <=0 || operationHoursPerDay <=0 || operationDaysPerYear <=0 || ahuDetail.quantity <= 0) {
        return { annualEnergyConsumption_kWh: 0, annualEnergyCost: 0, annualCO2Emissions_kgCO2e: 0 };
    }

    const airVolume_m3s = ahuDetail.airVolume_m3hr / 3600;
    const fanEfficiency = fanEfficiencyPercentage / 100;
    const totalOperationHoursYear = operationHoursPerDay * operationDaysPerYear;

    // Energy per ONE AHU of this type
    const annualEnergyPerUnit_kWh = (airVolume_m3s * pressureDrop_Pa * totalOperationHoursYear) / (fanEfficiency * 1000);
    // Total energy for all AHUs of this type
    const totalAnnualEnergyForGroup_kWh = annualEnergyPerUnit_kWh * ahuDetail.quantity;

    const totalAnnualEnergyCostForGroup = totalAnnualEnergyForGroup_kWh * energyCost_per_kWh;
    const totalAnnualCO2EmissionsForGroup_kgCO2e = totalAnnualEnergyForGroup_kWh * energyToCarbonFactor_kgCO2e_per_kWh;

    return {
        annualEnergyConsumption_kWh: totalAnnualEnergyForGroup_kWh,
        annualEnergyCost: totalAnnualEnergyCostForGroup,
        annualCO2Emissions_kgCO2e: totalAnnualCO2EmissionsForGroup_kgCO2e,
    };
};

const calculateSDGEquivalencies = (
    fiveYearCO2Savings_kgCO2e: number
): SDGEquivalencies => {
    const factors = EFFECTIVE_SDG_EQUIVALENCY_FACTORS;
    return {
        treesPlanted: factors.kgCO2ePerTreeYear > 0 ? fiveYearCO2Savings_kgCO2e / factors.kgCO2ePerTreeYear : 0,
        kmDrivenAvoided: factors.kgCO2ePerKmDriven > 0 ? fiveYearCO2Savings_kgCO2e / factors.kgCO2ePerKmDriven : 0,
        shortHaulFlightsAvoided: factors.kgCO2ePerShortHaulFlight > 0 ? fiveYearCO2Savings_kgCO2e / factors.kgCO2ePerShortHaulFlight : 0,
        kgBeefProductionAvoided: factors.kgCO2ePerKgBeef > 0 ? fiveYearCO2Savings_kgCO2e / factors.kgCO2ePerKgBeef : 0,
    };
};

export const calculateEnvironmentalImpact = (
    params: EnvironmentalImpactParams
): EnvironmentalImpactResults => {
    let totalExisting_annualEnergyConsumption_kWh = 0;
    let totalExisting_annualEnergyCost = 0;
    let totalExisting_annualCO2Emissions_kgCO2e = 0;

    let totalEcoflow_annualEnergyConsumption_kWh = 0;
    let totalEcoflow_annualEnergyCost = 0;
    let totalEcoflow_annualCO2Emissions_kgCO2e = 0;

    params.ahuDetails.forEach(detail => {
        const existingResult = calculateEnergyAndEmissionsForAHUGroup(
            detail,
            params.fanEfficiencyPercentage,
            params.operationHoursPerDay,
            params.operationDaysPerYear,
            params.energyCost_per_kWh,
            params.energyToCarbonFactor_kgCO2e_per_kWh,
            detail.existingFilterPressureDrop_Pa
        );
        totalExisting_annualEnergyConsumption_kWh += existingResult.annualEnergyConsumption_kWh;
        totalExisting_annualEnergyCost += existingResult.annualEnergyCost;
        totalExisting_annualCO2Emissions_kgCO2e += existingResult.annualCO2Emissions_kgCO2e;

        const ecoflowResult = calculateEnergyAndEmissionsForAHUGroup(
            detail,
            params.fanEfficiencyPercentage,
            params.operationHoursPerDay,
            params.operationDaysPerYear,
            params.energyCost_per_kWh,
            params.energyToCarbonFactor_kgCO2e_per_kWh,
            params.ecoflowFilterPressureDrop_Pa // Global Ecoflow PD
        );
        totalEcoflow_annualEnergyConsumption_kWh += ecoflowResult.annualEnergyConsumption_kWh;
        totalEcoflow_annualEnergyCost += ecoflowResult.annualEnergyCost;
        totalEcoflow_annualCO2Emissions_kgCO2e += ecoflowResult.annualCO2Emissions_kgCO2e;
    });
    
    const finalExistingFilterResults: EnvironmentalImpactResultItem = {
        annualEnergyConsumption_kWh: totalExisting_annualEnergyConsumption_kWh,
        annualEnergyCost: totalExisting_annualEnergyCost,
        annualCO2Emissions_kgCO2e: totalExisting_annualCO2Emissions_kgCO2e,
    };

    const finalEcoflowFilterResults: EnvironmentalImpactResultItem = {
        annualEnergyConsumption_kWh: totalEcoflow_annualEnergyConsumption_kWh,
        annualEnergyCost: totalEcoflow_annualEnergyCost,
        annualCO2Emissions_kgCO2e: totalEcoflow_annualCO2Emissions_kgCO2e,
    };


    const annualEnergySavings_kWh = finalExistingFilterResults.annualEnergyConsumption_kWh - finalEcoflowFilterResults.annualEnergyConsumption_kWh;
    const annualCostSavings = finalExistingFilterResults.annualEnergyCost - finalEcoflowFilterResults.annualEnergyCost;
    const annualCO2Savings_kgCO2e = finalExistingFilterResults.annualCO2Emissions_kgCO2e - finalEcoflowFilterResults.annualCO2Emissions_kgCO2e;

    const fiveYearCO2Savings_kgCO2e = annualCO2Savings_kgCO2e * 5;
    const equivalencies = calculateSDGEquivalencies(fiveYearCO2Savings_kgCO2e);

    // New Disposal Impact Calculation
    const totalAHUs = params.ahuDetails.reduce((sum, detail) => sum + detail.quantity, 0);
    const disposalAnnualCo2e_kg = totalAHUs * params.hepaModulesPerAHU * params.hepaModuleWeight_kg * params.replacementsPerYear * params.co2ePerKgMaterial;

    const disposalImpact = {
        annualCo2e_kg: disposalAnnualCo2e_kg,
    };

    return {
        existingFilter: finalExistingFilterResults,
        ecoflowFilter: finalEcoflowFilterResults,
        annualSavings: {
            energy_kWh: annualEnergySavings_kWh,
            cost: annualCostSavings,
            co2_kgCO2e: annualCO2Savings_kgCO2e,
        },
        fiveYearSavings: {
            energy_kWh: annualEnergySavings_kWh * 5,
            cost: annualCostSavings * 5,
            co2_kgCO2e: fiveYearCO2Savings_kgCO2e,
        },
        equivalencies,
        disposalImpact,
    };
};