
import React, { useCallback } from 'react';
import { EnvironmentalImpactParams, EnvironmentalImpactResults, ExistingFilterType, Currency, CalculatedCosts, ShipToDestination, AHUDetail } from '../../types';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { 
    EXISTING_FILTER_OPTIONS, 
    DEFAULT_ECOFLOW_PRESSURE_DROP_PA, 
    CURRENCY_OPTIONS, 
    LOCATION_SPECIFIC_ENERGY_FACTORS, 
    DEFAULT_AHU_DETAIL, 
    EXCHANGE_RATES_FROM_USD,
    FILTER_COST_COMPARISON_DATA // Import the new constant
} from '../../constants';
import { ImpactComparisonBarChart } from '../charts/ImpactComparisonBarChart';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { CumulativeCostComparisonChart } from '../charts/CumulativeCostComparisonChart';
import { FilterCostComparisonChart } from '../charts/FilterCostComparisonChart'; 

interface EnvironmentalImpactViewProps {
  params: EnvironmentalImpactParams;
  results: EnvironmentalImpactResults | null;
  onParamsChange: <K extends keyof EnvironmentalImpactParams>(
    paramName: K,
    value: EnvironmentalImpactParams[K]
  ) => void;
  currency: Currency;
  subscriptionCosts: CalculatedCosts | null; 
  shipToDestination: ShipToDestination;
  autoSyncEnvFactors: boolean;
  setAutoSyncEnvFactors: (value: boolean) => void;
}

const KPICard: React.FC<{ title: string; value: string; unit?: string; subValue?: string; className?: string; icon?: React.ReactNode }> = ({ title, value, unit, subValue, className, icon }) => (
  <div 
    style={{ backgroundColor: 'var(--theme-bg-card-secondary)', borderColor: 'var(--theme-border-secondary)'}} 
    className={`p-4 rounded-lg shadow-sm border ${className}`}
  >
    <div className="flex items-center mb-1" style={{ color: 'var(--theme-text-tertiary)'}}>
      {icon && <span className="mr-2 text-[color:var(--theme-primary-blue)]">{icon}</span>}
      <h4 className="text-sm font-medium" style={{ fontFamily: 'var(--font-primary)' }}>{title}</h4>
    </div>
    <p className="text-2xl font-semibold" style={{ color: 'var(--theme-primary-blue)', fontFamily: 'var(--font-primary)' }}>
      {value} <span className="text-lg font-normal" style={{ color: 'var(--theme-text-tertiary)', fontFamily: 'var(--font-primary)' }}>{unit}</span>
    </p>
    {subValue && <p className="text-xs mt-1" style={{ color: 'var(--theme-text-tertiary)', fontFamily: 'var(--font-primary)' }}>{subValue}</p>}
  </div>
);


export const EnvironmentalImpactView: React.FC<EnvironmentalImpactViewProps> = ({
    params,
    results,
    onParamsChange,
    currency,
    subscriptionCosts, 
    shipToDestination,
    autoSyncEnvFactors,
    setAutoSyncEnvFactors
}) => {

  const handleGlobalNumericParamChange = (
    paramName: keyof EnvironmentalImpactParams,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    onParamsChange(paramName, parseFloat(event.target.value) || 0 as any);
  };

  const handleAddAhuDetail = useCallback(() => {
    const newAhuId = `ahu_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const newAhu: AHUDetail = {
      ...DEFAULT_AHU_DETAIL,
      id: newAhuId,
      name: `AHU Group ${params.ahuDetails.length + 1}`,
    };
    onParamsChange('ahuDetails', [...params.ahuDetails, newAhu]);
  }, [params.ahuDetails, onParamsChange]);

  const handleRemoveAhuDetail = useCallback((id: string) => {
    onParamsChange('ahuDetails', params.ahuDetails.filter(detail => detail.id !== id));
  }, [params.ahuDetails, onParamsChange]);

  const handleAhuDetailChange = useCallback((id: string, field: keyof AHUDetail, value: string | number | ExistingFilterType) => {
    const newAhuDetails = params.ahuDetails.map(detail => {
      if (detail.id === id) {
        const updatedDetail = { ...detail, [field]: value };
        if (field === 'existingFilterType' && value !== ExistingFilterType.CUSTOM) {
          const selectedOption = EXISTING_FILTER_OPTIONS.find(opt => opt.value === value);
          if (selectedOption) {
            updatedDetail.existingFilterPressureDrop_Pa = selectedOption.pressureDrop_Pa;
          }
        }
        if (field === 'quantity' || field === 'airVolume_m3hr' || field === 'existingFilterPressureDrop_Pa') {
            updatedDetail[field as 'quantity' | 'airVolume_m3hr' | 'existingFilterPressureDrop_Pa'] = Number(value) || 0;
        }
        return updatedDetail;
      }
      return detail;
    });
    onParamsChange('ahuDetails', newAhuDetails);
  }, [params.ahuDetails, onParamsChange]);


  const locationFactors = LOCATION_SPECIFIC_ENERGY_FACTORS[shipToDestination];

  const formatNumber = (num: number | undefined, digits = 2) => {
    if (num === undefined || isNaN(num)) return 'N/A';
    return num.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  };
  
  const totalAhus = params.ahuDetails.reduce((sum, detail) => sum + detail.quantity, 0);
  const weightedAvgAirflow = totalAhus > 0 
    ? params.ahuDetails.reduce((sum, detail) => sum + (detail.airVolume_m3hr * detail.quantity), 0) / totalAhus
    : 0;

  // Prepare props for the CumulativeCostComparisonChart
  const chartYears = 5;
  const exchangeRateToSelectedCurrency = EXCHANGE_RATES_FROM_USD[currency] || 1;

  // --- Existing System Costs for Chart (Single Unit, based on first AHU detail) ---
  let existingSystemInitialCostForChart = 0;
  let existingSystemAnnualMaintenanceCostForChart = 0;
  let existingSystemLabelForChart = "Existing Filter (TCO)";

  if (params.ahuDetails.length > 0) {
    const firstAhuFilterType = params.ahuDetails[0].existingFilterType;
    const filterData = FILTER_COST_COMPARISON_DATA.find(f => f.filterType === firstAhuFilterType);
    if (filterData) {
      existingSystemInitialCostForChart = filterData.upfrontCost * exchangeRateToSelectedCurrency;
      existingSystemAnnualMaintenanceCostForChart = filterData.annualCost * exchangeRateToSelectedCurrency;
      existingSystemLabelForChart = `${filterData.name} (Existing TCO)`;
    } else { // Fallback if filter type not in static data (e.g., CUSTOM)
        const defaultMerv15Data = FILTER_COST_COMPARISON_DATA.find(f => f.filterType === ExistingFilterType.MERV15);
        if (defaultMerv15Data) {
            existingSystemInitialCostForChart = defaultMerv15Data.upfrontCost * exchangeRateToSelectedCurrency;
            existingSystemAnnualMaintenanceCostForChart = defaultMerv15Data.annualCost * exchangeRateToSelectedCurrency;
            existingSystemLabelForChart = `${firstAhuFilterType} (TCO, using MERV15 cost basis)`;
        }
    }
  }
  // Energy cost for existing system (can be passed if needed, but chart accumulates only maintenance for Y2-N)
  const existingSystemAnnualOperatingCostValue = results?.existingFilter.annualEnergyCost || 0;


  // --- Nafas AirGuard Costs for Chart (Fixed Values) ---
  const newSystemLabelForChart = "Nafas AirGuard (TCO)";
  const newSystemInitialCostForChart = 7711 * exchangeRateToSelectedCurrency;
  const newSystemAnnualMaintenanceCostForChart = 1200 * exchangeRateToSelectedCurrency;
  // Energy cost for new system (can be passed if needed, but chart accumulates only maintenance for Y2-N)
  const newSystemAnnualOperatingCostValue = results?.ecoflowFilter.annualEnergyCost || 0;


  const EnergyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" /></svg>;
  const CostIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.5 2.5 0 00-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.5 2.5 0 00-.567.267z" /><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092C7.126 5.563 5 7.904 5 10.5 5 13.433 7.412 16 10 16s5-2.567 5-5.5C15 7.904 12.874 5.563 11.001 5.092V5zM10 12C8.588 12 7.5 11.088 7.5 10c0-1.088 1.088-2 2.5-2s2.5 1.088 2.5 2c0 1.088-1.088 2-2.5 2z" clipRule="evenodd" /></svg>;
  const CO2Icon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M5.5 16a3.5 3.5 0 01-.369-6.98 4 4 0 117.753-1.977A4.5 4.5 0 1113.5 16h-8z" /></svg>;
  const TreeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 00-.894.553l-2 4A1 1 0 008 9h4a1 1 0 00.894-1.447l-2-4A1 1 0 0010 3zM13.5 10H10v5.5a2.5 2.5 0 105 0V10h-1.5zM6.5 10H10v5.5a2.5 2.5 0 11-5 0V10h1.5z" clipRule="evenodd" /></svg>;
  const CarIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 2a1 1 0 00-1 .767l-2 5A1 1 0 008 9h4a1 1 0 001-.233l-2-5A1 1 0 0010 2zm0 10a2 2 0 100-4 2 2 0 000 4zM3 10a2 2 0 114 0 2 2 0 01-4 0zm10 0a2 2 0 114 0 2 2 0 01-4 0zM3 16a1 1 0 001 1h12a1 1 0 100-2H4a1 1 0 00-1 1z" clipRule="evenodd" /></svg>;
  const FlightIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 16.571V11a1 1 0 112 0v5.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>;
  const BeefIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M6.5 2a.5.5 0 00-.5.5v1a.5.5 0 00.5.5h1a.5.5 0 00.5-.5v-1a.5.5 0 00-.5-.5h-1zM4.5 4a.5.5 0 00-.5.5v1a.5.5 0 00.5.5h1a.5.5 0 00.5-.5v-1a.5.5 0 00-.5-.5h-1zM13.5 2a.5.5 0 00-.5.5v1a.5.5 0 00.5.5h1a.5.5 0 00.5-.5v-1a.5.5 0 00-.5-.5h-1zM11.5 4a.5.5 0 00-.5.5v1a.5.5 0 00.5.5h1a.5.5 0 00.5-.5v-1a.5.5 0 00-.5-.5h-1zM9 2.5a.5.5 0 01.5-.5h1a.5.5 0 01.5.5v1a.5.5 0 01-.5.5h-1a.5.5 0 01-.5-.5v-1zM10 18a8 8 0 100-16 8 8 0 000 12zM10 6a1 1 0 011 1v2.586l1.707 1.707a1 1 0 01-1.414 1.414L9 11.414V7a1 1 0 011-1z" clipRule="evenodd" /></svg>;


  return (
    <div className="space-y-6">
      <Card title="Environmental Impact Parameters">
        <div className="mb-4">
          <h4 className="text-md font-semibold mb-3" style={{ color: 'var(--theme-primary-blue)'}}>AHU Specifications:</h4>
          {params.ahuDetails.map((detail, index) => (
            <Card key={detail.id} title={`AHU Group ${index + 1}: ${detail.name || '(Unnamed)'}`} className="mb-4 border-dashed">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-3">
                <Input
                  label="Group Name / Identifier"
                  type="text"
                  value={detail.name}
                  onChange={(e) => handleAhuDetailChange(detail.id, 'name', e.target.value)}
                  id={`ahu-name-${detail.id}`}
                />
                <Input
                  label="Quantity of these AHUs"
                  type="number"
                  value={detail.quantity}
                  onChange={(e) => handleAhuDetailChange(detail.id, 'quantity', Number(e.target.value))}
                  id={`ahu-qty-${detail.id}`}
                  min="0"
                />
                <Input
                  label="Air Volume per AHU (m³/hr)"
                  type="number"
                  value={detail.airVolume_m3hr}
                  onChange={(e) => handleAhuDetailChange(detail.id, 'airVolume_m3hr', Number(e.target.value))}
                  id={`ahu-airflow-${detail.id}`}
                  min="0"
                />
                <Select
                  label="Existing Filter Type"
                  options={EXISTING_FILTER_OPTIONS.map(opt => ({ value: opt.value, label: `${opt.label}` }))}
                  value={detail.existingFilterType}
                  onChange={(e) => handleAhuDetailChange(detail.id, 'existingFilterType', e.target.value as ExistingFilterType)}
                  id={`ahu-filter-type-${detail.id}`}
                />
                <Input
                  label="Existing Filter ΔP (Pa)"
                  type="number"
                  value={detail.existingFilterPressureDrop_Pa}
                  onChange={(e) => handleAhuDetailChange(detail.id, 'existingFilterPressureDrop_Pa', Number(e.target.value))}
                  id={`ahu-filter-pd-${detail.id}`}
                  min="0"
                  helperText={`Default for ${detail.existingFilterType}: ${EXISTING_FILTER_OPTIONS.find(f=>f.value === detail.existingFilterType)?.pressureDrop_Pa || 'N/A'} Pa. Edit if actual is different.`}
                />
                <div className="flex items-end">
                    <Button onClick={() => handleRemoveAhuDetail(detail.id)} variant="danger" size="sm" className="w-full">
                        Remove Group {index + 1}
                    </Button>
                </div>
              </div>
            </Card>
          ))}
          <Button onClick={handleAddAhuDetail} variant="secondary" size="sm">Add AHU Specification Group</Button>
           <div className="mt-4 pt-3 border-t text-sm" style={{borderColor: 'var(--theme-border-secondary)'}}>
              <p><strong>Total AHUs Entered:</strong> {totalAhus}</p>
              <p><strong>Weighted Avg. Airflow:</strong> {formatNumber(weightedAvgAirflow, 0)} m³/hr per AHU</p>
           </div>
        </div>

        <div className="mt-6 pt-4 border-t" style={{borderColor: 'var(--theme-border-secondary)'}}>
          <h4 className="text-md font-semibold mb-3" style={{ color: 'var(--theme-primary-blue)'}}>General Operational Parameters:</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Input id="fanEfficiencyPercentage" label="Average Fan Efficiency (%)" type="number" value={params.fanEfficiencyPercentage} onChange={(e) => handleGlobalNumericParamChange('fanEfficiencyPercentage', e)} min="1" max="100" />
            <Input id="operationHoursPerDay" label="Operation Hours per Day" type="number" value={params.operationHoursPerDay} onChange={(e) => handleGlobalNumericParamChange('operationHoursPerDay', e)} min="0" max="24" />
            <Input id="operationDaysPerYear" label="Operation Days per Year" type="number" value={params.operationDaysPerYear} onChange={(e) => handleGlobalNumericParamChange('operationDaysPerYear', e)} min="0" max="365" />
            <Input
              id="ecoflowFilterPressureDrop_Pa"
              label="Nafas AirGuard Filter ΔP (Pa)"
              type="number"
              value={params.ecoflowFilterPressureDrop_Pa}
              onChange={(e) => handleGlobalNumericParamChange('ecoflowFilterPressureDrop_Pa', e)}
              helperText={`Default: ${DEFAULT_ECOFLOW_PRESSURE_DROP_PA} Pa`}
            />
             <Input
                id="energyCost_per_kWh"
                label={`Energy Cost (${CURRENCY_OPTIONS.find(c => c.value === currency)?.label.split(' ')[1] || '$'}/kWh)`}
                type="number"
                value={params.energyCost_per_kWh}
                onChange={(e) => handleGlobalNumericParamChange('energyCost_per_kWh', e)}
                step="0.001"
                disabled={autoSyncEnvFactors}
                helperText={autoSyncEnvFactors && locationFactors ? `Auto-set for ${shipToDestination}: ${locationFactors.energyCost_per_kWh.toFixed(3)}` : (autoSyncEnvFactors ? 'Auto-syncing...' : 'Manual input enabled')}
            />
            <Input
                id="energyToCarbonFactor_kgCO2e_per_kWh"
                label="Carbon Factor (kgCO2e/kWh)"
                type="number"
                value={params.energyToCarbonFactor_kgCO2e_per_kWh}
                onChange={(e) => handleGlobalNumericParamChange('energyToCarbonFactor_kgCO2e_per_kWh', e)}
                step="0.001"
                disabled={autoSyncEnvFactors}
                helperText={autoSyncEnvFactors && locationFactors ? `Auto-set for ${shipToDestination}: ${locationFactors.energyToCarbonFactor_kgCO2e_per_kWh.toFixed(3)}` : (autoSyncEnvFactors ? 'Auto-syncing...' : 'Manual input enabled')}
            />
          </div>
           <div className="mt-4">
                <label className="flex items-center text-sm" style={{color: 'var(--theme-text-secondary)'}}>
                    <input
                    type="checkbox"
                    checked={autoSyncEnvFactors}
                    onChange={(e) => setAutoSyncEnvFactors(e.target.checked)}
                    className="form-checkbox h-4 w-4 rounded mr-2" style={{ borderColor: 'var(--theme-border-primary)', color: 'var(--theme-primary-blue)' }}
                    />
                    Auto-update energy/carbon factors based on project location ({shipToDestination})
                </label>
            </div>
        </div>
      </Card>

      {!results && (
         <Card title="Results">
            <div className="flex justify-center items-center h-40">
                 <LoadingSpinner text="Calculating environmental impact..." />
            </div>
        </Card>
      )}

      {results && (
        <>
          <Card title="Annual Savings Overview">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <KPICard title="Energy Saved" value={formatNumber(results.annualSavings.energy_kWh, 0)} unit="kWh/year" icon={<EnergyIcon />} />
              <KPICard title="Cost Saved" value={`${CURRENCY_OPTIONS.find(c => c.value === currency)?.label.split(' ')[1] || '$'}${formatNumber(results.annualSavings.cost)}`} unit="/year" icon={<CostIcon />} />
              <KPICard title="CO2 Emissions Reduced" value={formatNumber(results.annualSavings.co2_kgCO2e, 0)} unit="kg CO2e/year" icon={<CO2Icon />} />
            </div>
          </Card>

          <Card title="Comparative Analysis (Annual)">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y" style={{borderColor: 'var(--theme-border-secondary)', fontFamily: 'var(--font-primary)'}}>
                <thead style={{backgroundColor: 'var(--theme-bg-card-secondary)'}}>
                  <tr>
                    <th className="py-2.5 px-3 text-left text-xs font-semibold uppercase tracking-wider" style={{color: 'var(--theme-text-tertiary)'}}>Metric</th>
                    <th className="py-2.5 px-3 text-right text-xs font-semibold uppercase tracking-wider" style={{color: 'var(--theme-text-tertiary)'}}>Existing Filter</th>
                    <th className="py-2.5 px-3 text-right text-xs font-semibold uppercase tracking-wider" style={{color: 'var(--theme-text-tertiary)'}}>Nafas AirGuard</th>
                    <th className="py-2.5 px-3 text-right text-xs font-semibold uppercase tracking-wider" style={{color: 'var(--theme-text-tertiary)'}}>Savings with Nafas AirGuard</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-secondary)'}}>
                  <tr>
                    <td className="py-2.5 px-3 text-sm" style={{color: 'var(--theme-text-secondary)'}}>Energy Consumption (kWh)</td>
                    <td className="py-2.5 px-3 text-sm text-right" style={{color: 'var(--theme-text-secondary)'}}>{formatNumber(results.existingFilter.annualEnergyConsumption_kWh, 0)}</td>
                    <td className="py-2.5 px-3 text-sm text-right" style={{color: 'var(--theme-text-secondary)'}}>{formatNumber(results.ecoflowFilter.annualEnergyConsumption_kWh, 0)}</td>
                    <td className="py-2.5 px-3 text-sm text-right font-semibold" style={{color: 'var(--theme-success)'}}>{formatNumber(results.annualSavings.energy_kWh, 0)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 text-sm" style={{color: 'var(--theme-text-secondary)'}}>Energy Cost ({CURRENCY_OPTIONS.find(c => c.value === currency)?.label.split(' ')[1] || '$'})</td>
                    <td className="py-2.5 px-3 text-sm text-right" style={{color: 'var(--theme-text-secondary)'}}>{formatNumber(results.existingFilter.annualEnergyCost)}</td>
                    <td className="py-2.5 px-3 text-sm text-right" style={{color: 'var(--theme-text-secondary)'}}>{formatNumber(results.ecoflowFilter.annualEnergyCost)}</td>
                    <td className="py-2.5 px-3 text-sm text-right font-semibold" style={{color: 'var(--theme-success)'}}>{formatNumber(results.annualSavings.cost)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 text-sm" style={{color: 'var(--theme-text-secondary)'}}>CO2 Emissions (kg CO2e)</td>
                    <td className="py-2.5 px-3 text-sm text-right" style={{color: 'var(--theme-text-secondary)'}}>{formatNumber(results.existingFilter.annualCO2Emissions_kgCO2e, 0)}</td>
                    <td className="py-2.5 px-3 text-sm text-right" style={{color: 'var(--theme-text-secondary)'}}>{formatNumber(results.ecoflowFilter.annualCO2Emissions_kgCO2e, 0)}</td>
                    <td className="py-2.5 px-3 text-sm text-right font-semibold" style={{color: 'var(--theme-success)'}}>{formatNumber(results.annualSavings.co2_kgCO2e, 0)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ImpactComparisonBarChart
              title="Annual Energy Consumption (kWh)"
              dataKey="annualEnergyConsumption_kWh"
              existingValue={results.existingFilter.annualEnergyConsumption_kWh}
              ecoflowValue={results.ecoflowFilter.annualEnergyConsumption_kWh} 
              unit="kWh"
            />
            <ImpactComparisonBarChart
              title="Annual CO2 Emissions (kg CO2e)"
              dataKey="annualCO2Emissions_kgCO2e"
              existingValue={results.existingFilter.annualCO2Emissions_kgCO2e}
              ecoflowValue={results.ecoflowFilter.annualCO2Emissions_kgCO2e} 
              unit="kg CO2e"
            />
          </div>

          <Card title="CO2 Savings Equivalencies (Over 5 Years)">
             <p className="text-sm mb-4" style={{color: 'var(--theme-text-secondary)', fontFamily: 'var(--font-primary)'}}>
                Total CO2 emissions reduced over 5 years:
                <span className="font-semibold" style={{color: 'var(--theme-primary-blue)'}}> {formatNumber(results.fiveYearSavings.co2_kgCO2e, 0)} kg CO2e</span>.
                This is equivalent to:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KPICard title="Trees Planted" value={formatNumber(results.equivalencies.treesPlanted, 0)} icon={<TreeIcon />} />
                <KPICard title="Km Driven Avoided (Petrol Car)" value={formatNumber(results.equivalencies.kmDrivenAvoided, 0)} unit="km" icon={<CarIcon />} />
                <KPICard title="Short-Haul Flights Avoided" value={formatNumber(results.equivalencies.shortHaulFlightsAvoided, 0)} icon={<FlightIcon />} />
                <KPICard title="Beef Production Avoided" value={formatNumber(results.equivalencies.kgBeefProductionAvoided, 0)} unit="kg" icon={<BeefIcon />} />
            </div>
             <p className="text-xs mt-4" style={{color: 'var(--theme-text-tertiary)', fontFamily: 'var(--font-primary)'}}>
                Equivalency factors used:
                Tree: {params.energyToCarbonFactor_kgCO2e_per_kWh} kgCO2/year.
                Car: {formatNumber(0.161,3)} kgCO2/km.
                Flight (short-haul event): {formatNumber(1000,0)} kgCO2.
                Beef: {formatNumber(17,0)} kgCO2/kg.
                (Factors are estimates and can vary).
            </p>
          </Card>

          <CumulativeCostComparisonChart
            currency={currency}
            chartYears={chartYears}
            existingSystemLabel={existingSystemLabelForChart}
            existingSystemInitialCost={existingSystemInitialCostForChart}
            existingSystemAnnualMaintenanceCost={existingSystemAnnualMaintenanceCostForChart}
            existingSystemAnnualOperatingCost={existingSystemAnnualOperatingCostValue} 
            newSystemLabel={newSystemLabelForChart}
            newSystemInitialCost={newSystemInitialCostForChart}
            newSystemAnnualMaintenanceCost={newSystemAnnualMaintenanceCostForChart}
            newSystemAnnualOperatingCost={newSystemAnnualOperatingCostValue}
          />
          <FilterCostComparisonChart /> 
        </>
      )}
    </div>
  );
};
