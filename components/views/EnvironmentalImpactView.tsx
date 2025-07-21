

import * as React from 'react';
import { EnvironmentalImpactParams, EnvironmentalImpactResults, ExistingFilterType, Currency, CalculatedCosts, ShipToDestination, AHUDetail, ExistingFilter, SDGEquivalencies } from '../../types';
import { Input } from '../common/Input';
import { Select } from '../common/Select';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Checkbox } from '../common/Checkbox';
import { 
    EXISTING_FILTER_OPTIONS, 
    DEFAULT_ECOFLOW_PRESSURE_DROP_PA, 
    CURRENCY_OPTIONS, 
    DEFAULT_AHU_DETAIL,
    EXCHANGE_RATES_FROM_USD,
    TCO_PRESETS,
    FILTER_ARRANGEMENTS,
    EFFECTIVE_SDG_EQUIVALENCY_FACTORS
} from '../../constants';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { CollapsibleSection } from '../common/CollapsibleSection';

interface EnvironmentalImpactViewProps {
  params: EnvironmentalImpactParams;
  results: EnvironmentalImpactResults | null;
  onParamsChange: <K extends keyof EnvironmentalImpactParams>(
    paramName: K,
    value: EnvironmentalImpactParams[K]
  ) => void;
  currency: Currency;
  directPurchaseCosts: CalculatedCosts | null;
  subscriptionCosts: CalculatedCosts | null; 
  leasingCosts: CalculatedCosts | null;
  shipToDestination: ShipToDestination;
  autoSyncEnvFactors: boolean;
  setAutoSyncEnvFactors: (value: boolean) => void;
  leasingPeriodMonths?: number;
}

const KPICard: React.FC<{ title: string; value: string; unit?: string; subValue?: string; className?: string; icon?: React.ReactNode }> = ({ title, value, unit, subValue, className, icon }) => (
  <div 
    style={{ backgroundColor: 'var(--theme-bg-card)', borderColor: 'var(--theme-border-primary)'}} 
    className={`p-4 rounded-lg border shadow-sm flex flex-col ${className}`}
  >
    <div className="flex items-center mb-1 text-[color:var(--theme-text-secondary)]">
      {icon && <span className="mr-2 text-[color:var(--theme-primary-accent)]">{icon}</span>}
      <h4 className="text-sm font-medium">{title}</h4>
    </div>
    <p className="text-2xl font-bold text-[color:var(--theme-primary-accent)] mt-auto">
      {value} <span className="text-lg font-normal text-[color:var(--theme-text-tertiary)]">{unit}</span>
    </p>
    {subValue && <p className="text-xs mt-1 text-[color:var(--theme-text-tertiary)]">{subValue}</p>}
  </div>
);

const SectionHeader: React.FC<{ title: string, className?: string }> = ({ title, className }) => (
    <h3 className={`text-md font-medium text-[color:var(--theme-text-primary)] pb-2 mb-4 border-b border-[color:var(--theme-border-secondary)] ${className}`}>
        {title}
    </h3>
);

const TreeIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} fill="currentColor" viewBox="0 0 20 20"><path d="M10 18a.999.999 0 01-.707-.293l-4-4a.999.999 0 111.414-1.414L9 14.586V3a1 1 0 112 0v11.586l2.293-2.293a.999.999 0 111.414 1.414l-4 4A.999.999 0 0110 18z"></path><path d="M3 16a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"></path></svg>
);

const KmDrivenIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 2a.75.75 0 01.75.75v.255a.75.75 0 01-1.5 0V2.75A.75.75 0 0110 2zm-3.5 2.25a.75.75 0 00-1.5 0v.155a.75.75 0 001.5 0v-.155zM14.25 4.25a.75.75 0 000-1.5h-.155a.75.75 0 000 1.5h.155zM15 10a.75.75 0 01-.75.75H5.75a.75.75 0 010-1.5h8.5a.75.75 0 01.75.75zM10 18a.75.75 0 01-.75-.75v-.255a.75.75 0 011.5 0v.255A.75.75 0 0110 18zm3.5-2.25a.75.75 0 001.5 0v-.155a.75.75 0 00-1.5 0v.155zM5.75 15.75a.75.75 0 000 1.5h.155a.75.75 0 000-1.5H5.75z" clipRule="evenodd" /><path d="M3 10a7 7 0 1114 0 7 7 0 01-14 0zm7-9a9 9 0 100 18 9 9 0 000-18z" /></svg>
);

const FlightIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.789 0l-2 4A1 1 0 008 8h4a1 1 0 00.894-1.447l-2-4zM10 15a1 1 0 100-2 1 1 0 000 2z"/><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 9.586V7z" clipRule="evenodd" /></svg>
);

const BeefIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 2a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 2zM5.038 4.282a.75.75 0 01.923.447l.158.473a.75.75 0 01-1.381.461l-.158-.473a.75.75 0 01.458-.908zM14.962 4.282a.75.75 0 00-.458.908l.158.473a.75.75 0 101.38-.461l-.158-.473a.75.75 0 00-.923-.447zM3 10a.75.75 0 01.75-.75h12.5a.75.75 0 010 1.5H3.75A.75.75 0 013 10zm1.75 3.25a.75.75 0 01.75-.75h.5a.75.75 0 010 1.5h-.5a.75.75 0 01-.75-.75zm12.5 0a.75.75 0 01.75-.75h.5a.75.75 0 010 1.5h-.5a.75.75 0 01-.75-.75z" clipRule="evenodd" /><path d="M10 5.5a4.5 4.5 0 00-4.475 4.21l-1.925.31A.75.75 0 003 10.75v3.5c0 .414.336.75.75.75h12.5a.75.75 0 00.75-.75v-3.5a.75.75 0 00-.598-.73l-1.927-.31A4.5 4.5 0 0010 5.5z" /></svg>
);

const EquivalencyCard: React.FC<{ icon: React.ReactNode; label: string; value: string; unit: string; }> = ({ icon, label, value, unit }) => (
    <div className="p-4 rounded-lg border border-[color:var(--theme-border-primary)] shadow-sm bg-white text-left">
        <div className="flex items-center text-sm font-medium text-[color:var(--theme-text-secondary)]">
            {icon}
            <span className="ml-2">{label}</span>
        </div>
        <p className="text-3xl font-bold text-[color:var(--theme-primary-accent)] mt-2">
            {value}
            {unit && <span className="text-base font-normal text-[color:var(--theme-text-tertiary)] ml-1">{unit}</span>}
        </p>
    </div>
);

const calculateSDGEquivalencies = (
    totalCO2Savings_kgCO2e: number
): SDGEquivalencies => {
    const factors = EFFECTIVE_SDG_EQUIVALENCY_FACTORS;
    return {
        treesPlanted: factors.kgCO2ePerTreeYear > 0 ? totalCO2Savings_kgCO2e / factors.kgCO2ePerTreeYear : 0,
        kmDrivenAvoided: factors.kgCO2ePerKmDriven > 0 ? totalCO2Savings_kgCO2e / factors.kgCO2ePerKmDriven : 0,
        shortHaulFlightsAvoided: factors.kgCO2ePerShortHaulFlight > 0 ? totalCO2Savings_kgCO2e / factors.kgCO2ePerShortHaulFlight : 0,
        kgBeefProductionAvoided: factors.kgCO2ePerKgBeef > 0 ? totalCO2Savings_kgCO2e / factors.kgCO2ePerKgBeef : 0,
    };
};


export const EnvironmentalImpactView: React.FC<EnvironmentalImpactViewProps> = React.memo(({
    params,
    results,
    onParamsChange,
    currency,
    directPurchaseCosts,
    subscriptionCosts, 
    leasingCosts,
    shipToDestination,
    autoSyncEnvFactors,
    setAutoSyncEnvFactors,
    leasingPeriodMonths
}) => {
  const [isConfigExpanded, setIsConfigExpanded] = React.useState(true);
  const [isResultsExpanded, setIsResultsExpanded] = React.useState(true);
  const [equivalencyYears, setEquivalencyYears] = React.useState(5);
  
  const totalAHUsFromParams = React.useMemo(() => params.ahuDetails.reduce((sum, detail) => sum + detail.quantity, 0), [params.ahuDetails]);

  const [autoSyncTcoParams, setAutoSyncTcoParams] = React.useState<boolean>(true);
  
  const [maintParams, setMaintParams] = React.useState({
    ...TCO_PRESETS[shipToDestination].maintParams,
    numAHUs: totalAHUsFromParams,
  });
  
  const [inflationRate, setInflationRate] = React.useState(TCO_PRESETS[shipToDestination].inflationRate);

  // Sync maintenance AHU count with operational params AHU count
  React.useEffect(() => {
    setMaintParams(prev => ({...prev, numAHUs: totalAHUsFromParams}));
  }, [totalAHUsFromParams]);

  // Sync TCO presets with ship to destination
  React.useEffect(() => {
    if (autoSyncTcoParams) {
      const preset = TCO_PRESETS[shipToDestination];
      setMaintParams(prev => ({
        ...preset.maintParams,
        numAHUs: prev.numAHUs, // Keep the dynamic numAHUs
      }));
      setInflationRate(preset.inflationRate);
      onParamsChange('replacementsPerYear', preset.disposalReplacementsPerYear);
    }
  }, [shipToDestination, autoSyncTcoParams, onParamsChange]);

  const aggregatedFilters = React.useMemo(() => {
    const filtersMap = new Map<number, { filter: ExistingFilter, totalUnits: number }>();
    if (!params.ahuDetails) return [];
    
    params.ahuDetails.forEach(ahu => {
        const arrangement = FILTER_ARRANGEMENTS[ahu.existingFilterType];
        if (arrangement) {
            arrangement.filters.forEach(f => {
                const existing = filtersMap.get(f.id);
                if (existing) {
                    existing.totalUnits += f.unitsPerAHU * ahu.quantity;
                } else {
                    filtersMap.set(f.id, {
                        filter: f,
                        totalUnits: f.unitsPerAHU * ahu.quantity
                    });
                }
            });
        }
    });
    return Array.from(filtersMap.values());
  }, [params.ahuDetails]);

  const [procurementPrices, setProcurementPrices] = React.useState<Record<number, number>>({});

  React.useEffect(() => {
    const newPrices: Record<number, number> = {};
    aggregatedFilters.forEach(({ filter }) => {
        if (procurementPrices[filter.id] === undefined) {
             newPrices[filter.id] = filter.unitPrice;
        }
    });
    if(Object.keys(newPrices).length > 0) {
        setProcurementPrices(prev => ({...prev, ...newPrices}));
    }
  }, [aggregatedFilters]);
  
  const handleProcurementPriceChange = (id: number, value: string) => {
      setProcurementPrices(prev => ({...prev, [id]: parseFloat(value) || 0 }));
  }


  const handleGlobalNumericParamChange = (paramName: keyof EnvironmentalImpactParams, event: React.ChangeEvent<HTMLInputElement>) => {
    onParamsChange(paramName, parseFloat(event.target.value) || 0 as any);
  };

  const handleAddAhuDetail = React.useCallback(() => {
    const newAhuId = `ahu_${Date.now()}`;
    const newAhu: AHUDetail = { ...DEFAULT_AHU_DETAIL, id: newAhuId, name: `AHU Group ${params.ahuDetails.length + 1}` };
    onParamsChange('ahuDetails', [...params.ahuDetails, newAhu]);
  }, [params.ahuDetails, onParamsChange]);

  const handleRemoveAhuDetail = React.useCallback((id: string) => {
    onParamsChange('ahuDetails', params.ahuDetails.filter(detail => detail.id !== id));
  }, [params.ahuDetails, onParamsChange]);

  const handleAhuDetailChange = React.useCallback((id: string, field: keyof AHUDetail, value: string | number | ExistingFilterType) => {
    const newAhuDetails = params.ahuDetails.map(detail => {
      if (detail.id === id) {
        const updatedDetail = { ...detail, [field]: value };
        if (field === 'existingFilterType' && value !== ExistingFilterType.CUSTOM) {
          updatedDetail.existingFilterPressureDrop_Pa = EXISTING_FILTER_OPTIONS.find(opt => opt.value === value)?.pressureDrop_Pa || 0;
        }
        if (['quantity', 'airVolume_m3hr', 'existingFilterPressureDrop_Pa'].includes(field)) {
            updatedDetail[field as 'quantity'] = Number(value) || 0;
        }
        return updatedDetail;
      }
      return detail;
    });
    onParamsChange('ahuDetails', newAhuDetails);
  }, [params.ahuDetails, onParamsChange]);
  
  const getCurrencySymbol = (c: Currency) => {
    switch (c) {
      case 'USD': return '$';
      case 'IDR': return 'Rp';
      case 'QAR': return 'QAR';
      case 'SGD': return 'S$';
      default: return '$';
    }
  };
  const currencySymbol = getCurrencySymbol(currency);
  const usdToCurrentRate = EXCHANGE_RATES_FROM_USD[currency] || 1;

  const formatCurrencyVal = (value: number | undefined, fracDigits = 0) => {
    if (value === undefined || isNaN(value)) return 'N/A';
     if (value < 0) {
        return `(${currencySymbol}${Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: fracDigits, maximumFractionDigits: fracDigits })})`;
    }
    return `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: fracDigits, maximumFractionDigits: fracDigits })}`;
  };
  
  const formatNumber = (num: number | undefined, digits = 0) => {
    if (num === undefined || isNaN(num)) return 'N/A';
    return num.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  };
  
  const tcoAnalysis = React.useMemo(() => {
    if (!results) return null;

    // 1. Calculate Year 1 Base Costs
    const existingAnnualFilterCost_base = aggregatedFilters.reduce((sum, { filter, totalUnits }) => {
        const unitPrice = procurementPrices[filter.id] !== undefined ? procurementPrices[filter.id] : filter.unitPrice;
        const priceInCurrentCurrency = unitPrice * usdToCurrentRate;
        return sum + (priceInCurrentCurrency * totalUnits * maintParams.changeVisits);
    }, 0);

    const totalMaintHours = (maintParams.cleaningVisits * maintParams.cleaningHours) + (maintParams.changeVisits * maintParams.changeHours);
    const existingAnnualLaborCost_base = totalMaintHours * maintParams.hvacRate * maintParams.numAHUs * usdToCurrentRate;
    const existingAnnualEnergyCost_base = results.existingFilter.annualEnergyCost;
    
    const nafasAnnualEnergyCost_base = results.ecoflowFilter.annualEnergyCost;
    
    // 2. Project costs over 10 years with detailed breakdown
    const projectionData = Array.from({ length: 10 }, (_, i) => {
      const year = i + 1;
      const inflationMultiplier = Math.pow(1 + (inflationRate / 100), year - 1);
      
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
          service: (subscriptionCosts?.annualRecurringRevenue || 0) * inflationMultiplier,
          energy: nafas_energy,
          get total() { return this.service + this.energy; }
      };

      const lease = {
          downPayment: (year === 1) ? (leasingCosts?.downPaymentAmount || 0) : 0,
          leasePayment: leasingPeriodMonths !== undefined && year <= (leasingPeriodMonths/12) ? (leasingCosts?.totalMonthlyClientOutlayForLease || 0) * 12 : 0,
          energy: nafas_energy,
          get total() { return this.downPayment + this.leasePayment + this.energy; }
      };

      return { year, existing, dp, sub, lease };
    });

    // 3. Calculate Totals and Savings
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
  }, [aggregatedFilters, procurementPrices, maintParams, inflationRate, results, directPurchaseCosts, subscriptionCosts, leasingCosts, currency, usdToCurrentRate, leasingPeriodMonths]);


  const EnergyIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M11 3a1 1 0 10-2 0v1.586l-3.293-3.293a1 1 0 10-1.414 1.414L6.586 5H5a1 1 0 100 2h1.586l-3.293 3.293a1 1 0 101.414 1.414L8 8.414V10a1 1 0 102 0v-1.586l3.293 3.293a1 1 0 101.414-1.414L11.414 8H13a1 1 0 100 2h-1.586l3.293-3.293a1 1 0 10-1.414-1.414L12 3.586V3z" /></svg>;
  const CostIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.5 2.5 0 00-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.5 2.5 0 00-.567.267z" /><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092C7.126 5.563 5 7.904 5 10.5 5 13.433 7.412 16 10 16s5-2.567 5-5.5C15 7.904 12.874 5.563 11.001 5.092V5zM10 12C8.588 12 7.5 11.088 7.5 10c0-1.088 1.088-2 2.5-2s2.5 1.088 2.5 2c0 1.088-1.088 2-2.5 2z" clipRule="evenodd" /></svg>;
  const CO2Icon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M5.5 16a3.5 3.5 0 01-.369-6.98 4 4 0 117.753-1.977A4.5 4.5 0 1113.5 16h-8z" /></svg>;
  const DisposalIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>;
  const BreakdownRow: React.FC<{ label: string; value: string; helper?: string, isEmphasized?: boolean }> = ({ label, value, helper, isEmphasized }) => (
    <div>
        <div className="flex justify-between items-center text-sm">
            <span className={`${isEmphasized ? 'font-semibold text-[color:var(--theme-text-primary)]' : 'text-[color:var(--theme-text-secondary)]'}`}>{label}</span>
            <span className={`${isEmphasized ? 'font-semibold text-[color:var(--theme-text-primary)]' : 'text-[color:var(--theme-text-secondary)]'}`}>{value}</span>
        </div>
        {helper && <p className="text-xs text-right text-[color:var(--theme-text-tertiary)] -mt-1">{helper}</p>}
    </div>
);

    const yearOptions = Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: `${i + 1} Year${i > 0 ? 's' : ''}` }));
    const totalCO2Savings = results ? results.annualSavings.co2_kgCO2e * equivalencyYears : 0;
    const equivalencies = results ? calculateSDGEquivalencies(totalCO2Savings) : null;


  return (
    <div className="space-y-6">
      <CollapsibleSection title="Configuration & Inputs" isExpanded={isConfigExpanded} onToggle={() => setIsConfigExpanded(!isConfigExpanded)}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Site & Operational Parameters">
            <div className="space-y-4">
              <SectionHeader title="AHU Specifications" />
              {params.ahuDetails.map((detail, index) => (
                <div key={detail.id} className="p-3 rounded-lg border border-dashed border-[color:var(--theme-border-secondary)]">
                  <div className="flex justify-between items-center mb-3">
                    <p className="font-semibold text-[color:var(--theme-text-primary)]">AHU Group {index + 1}</p>
                    <Button onClick={() => handleRemoveAhuDetail(detail.id)} variant="danger" size="sm">Remove</Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input label="Group Name / Identifier" type="text" value={detail.name} onChange={(e) => handleAhuDetailChange(detail.id, 'name', e.target.value)} id={`ahu-name-${detail.id}`} />
                    <Input label="Quantity" type="number" value={detail.quantity} onChange={(e) => handleAhuDetailChange(detail.id, 'quantity', e.target.value)} id={`ahu-qty-${detail.id}`} min="0"/>
                    <Input label="Air Volume (m³/hr)" type="number" value={detail.airVolume_m3hr} onChange={(e) => handleAhuDetailChange(detail.id, 'airVolume_m3hr', e.target.value)} id={`ahu-airflow-${detail.id}`} min="0"/>
                    <Select label="Existing Filter Type" options={EXISTING_FILTER_OPTIONS.map(opt => ({ value: opt.value, label: `${opt.label}` }))} value={detail.existingFilterType} onChange={(e) => handleAhuDetailChange(detail.id, 'existingFilterType', e.target.value as ExistingFilterType)} id={`ahu-filter-type-${detail.id}`}/>
                    <Input label="Existing Filter ΔP (Pa)" type="number" value={detail.existingFilterPressureDrop_Pa} onChange={(e) => handleAhuDetailChange(detail.id, 'existingFilterPressureDrop_Pa', e.target.value)} id={`ahu-filter-pd-${detail.id}`} min="0" helperText="Auto-updates on type change"/>
                  </div>
                </div>
              ))}
              <Button onClick={handleAddAhuDetail} variant="secondary" size="sm">+ Add AHU Group</Button>
              <div className="mt-4 pt-3 border-t text-sm border-[color:var(--theme-border-secondary)]">
                <p><strong>Total AHUs Entered:</strong> {totalAHUsFromParams}</p>
              </div>

              <SectionHeader title="General Parameters" className="mt-6" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input id="fanEfficiencyPercentage" label="Average Fan Efficiency (%)" type="number" value={params.fanEfficiencyPercentage} onChange={(e) => handleGlobalNumericParamChange('fanEfficiencyPercentage', e)} min="1" max="100" />
                <Input id="operationHoursPerDay" label="Operation Hours per Day" type="number" value={params.operationHoursPerDay} onChange={(e) => handleGlobalNumericParamChange('operationHoursPerDay', e)} min="0" max="24" />
                <Input id="operationDaysPerYear" label="Operation Days per Year" type="number" value={params.operationDaysPerYear} onChange={(e) => handleGlobalNumericParamChange('operationDaysPerYear', e)} min="0" max="365" />
                <Input id="ecoflowFilterPressureDrop_Pa" label="Nafas Solutions Filter ΔP (Pa)" type="number" value={params.ecoflowFilterPressureDrop_Pa} onChange={(e) => handleGlobalNumericParamChange('ecoflowFilterPressureDrop_Pa', e)} helperText={`Default: ${DEFAULT_ECOFLOW_PRESSURE_DROP_PA} Pa`}/>
              </div>
            </div>
          </Card>
          
          <Card title="TCO Financial Parameters">
            <div className="space-y-4">
              <SectionHeader title="Energy & Carbon" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input id="energyCost_per_kWh" label={`Energy Cost (${currencySymbol}/kWh)`} type="number" value={params.energyCost_per_kWh} onChange={(e) => handleGlobalNumericParamChange('energyCost_per_kWh', e)} step="0.001" disabled={autoSyncEnvFactors} helperText={autoSyncEnvFactors ? `Auto-set for ${shipToDestination}` : 'Manual input'}/>
                <Input id="energyToCarbonFactor_kgCO2e_per_kWh" label="Carbon Factor (kgCO₂e/kWh)" type="number" value={params.energyToCarbonFactor_kgCO2e_per_kWh} onChange={(e) => handleGlobalNumericParamChange('energyToCarbonFactor_kgCO2e_per_kWh', e)} step="0.001" disabled={autoSyncEnvFactors} helperText={autoSyncEnvFactors ? `Auto-set for ${shipToDestination}` : 'Manual input'}/>
              </div>
              <Checkbox id="auto-sync-factors" label={`Auto-update energy/carbon factors based on project location (${shipToDestination})`} checked={autoSyncEnvFactors} onChange={(e) => setAutoSyncEnvFactors(e.target.checked)} />
              <Checkbox id="auto-sync-tco-params" label={`Auto-update maintenance & inflation based on project location (${shipToDestination})`} checked={autoSyncTcoParams} onChange={(e) => setAutoSyncTcoParams(e.target.checked)} />

              <SectionHeader title="Existing System: Maintenance Costs" className="mt-6" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                 <Input label="HVAC Technician Rate (USD/hr)" type="number" value={maintParams.hvacRate} onChange={e => setMaintParams({...maintParams, hvacRate: Number(e.target.value)})} disabled={autoSyncTcoParams} helperText={autoSyncTcoParams ? `Auto-set for ${shipToDestination}` : ''} />
                 <Input label="Cleaning Visits/Yr (per AHU)" type="number" value={maintParams.cleaningVisits} onChange={e => setMaintParams({...maintParams, cleaningVisits: Number(e.target.value)})} disabled={autoSyncTcoParams} helperText={autoSyncTcoParams ? `Auto-set for ${shipToDestination}` : ''} />
                 <Input label="Cleaning Hours/Visit" type="number" value={maintParams.cleaningHours} onChange={e => setMaintParams({...maintParams, cleaningHours: Number(e.target.value)})} disabled={autoSyncTcoParams} helperText={autoSyncTcoParams ? `Auto-set for ${shipToDestination}` : ''} />
                 <Input label="Filter Change Visits/Yr" type="number" value={maintParams.changeVisits} onChange={e => setMaintParams({...maintParams, changeVisits: Number(e.target.value)})} disabled={autoSyncTcoParams} helperText={autoSyncTcoParams ? `Auto-set for ${shipToDestination}` : ''} />
                 <Input label="Change Hours/Visit" type="number" value={maintParams.changeHours} onChange={e => setMaintParams({...maintParams, changeHours: Number(e.target.value)})} disabled={autoSyncTcoParams} helperText={autoSyncTcoParams ? `Auto-set for ${shipToDestination}` : ''} />
              </div>

              <SectionHeader title="Existing System: Filter Procurement Costs" className="mt-6" />
                {aggregatedFilters.length > 0 ? aggregatedFilters.map(({ filter, totalUnits }) => (
                 <div key={filter.id} className="grid grid-cols-1 sm:grid-cols-3 gap-x-3 gap-y-2 items-end">
                    <div className="text-sm text-[color:var(--theme-text-secondary)] sm:col-span-3">{filter.type} {filter.dimensions}</div>
                    <Input type="number" value={procurementPrices[filter.id] || ''} onChange={e => handleProcurementPriceChange(filter.id, e.target.value)} aria-label={`Unit price for ${filter.type}`} helperText="Unit Price (USD)" />
                    <div>
                         <label className="block text-xs font-medium mb-1 text-[color:var(--theme-text-secondary)]">Total Units / Change</label>
                        <div className="p-2 border border-[color:var(--theme-border-input)] rounded-md bg-[color:var(--theme-bg-card-secondary)]">
                            <p className="text-sm font-medium">{formatNumber(totalUnits)}</p>
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-medium mb-1 text-[color:var(--theme-text-secondary)]">Total Cost / Change</label>
                         <div className="p-2 border border-[color:var(--theme-border-input)] rounded-md bg-[color:var(--theme-bg-card-secondary)]">
                            <p className="text-sm font-medium">{formatCurrencyVal((procurementPrices[filter.id] || filter.unitPrice) * totalUnits * usdToCurrentRate)}</p>
                        </div>
                    </div>
                 </div>
              )) : (
                <p className="text-sm text-center text-[color:var(--theme-text-tertiary)] bg-gray-50 py-4 rounded-md">Select an "Existing Filter Type" for an AHU to see predicted procurement costs.</p>
              )}


               <SectionHeader title="Existing System: Filter Disposal Impact" className="mt-6" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input id="co2ePerKgMaterial" label="Manufacturing CO₂e per kg Material" type="number" value={params.co2ePerKgMaterial} onChange={(e) => handleGlobalNumericParamChange('co2ePerKgMaterial', e)} helperText="CO₂e emissions for production of 1kg of filter material."/>
                    <Input id="co2ePerKgDisposal" label="Disposal CO₂e per kg Material" type="number" value={params.co2ePerKgDisposal} onChange={(e) => handleGlobalNumericParamChange('co2ePerKgDisposal', e)} helperText="CO₂e from landfill/incineration of 1kg of filter material."/>
                    <Input id="replacementsPerYear" label="Replacements per Year" type="number" value={params.replacementsPerYear} onChange={(e) => handleGlobalNumericParamChange('replacementsPerYear', e)} helperText={autoSyncTcoParams ? `Auto-set for ${shipToDestination}` : "How many times a year filters are replaced."} disabled={autoSyncTcoParams}/>
                </div>


              <SectionHeader title="Projections" className="mt-6" />
              <Input label="Annual Inflation Rate (%)" type="number" value={inflationRate} onChange={e => setInflationRate(Number(e.target.value))} disabled={autoSyncTcoParams} helperText={autoSyncTcoParams ? `Auto-set for ${shipToDestination}` : ''} />
            </div>
          </Card>
        </div>
      </CollapsibleSection>

      <CollapsibleSection title="Analysis & Results" isExpanded={isResultsExpanded} onToggle={() => setIsResultsExpanded(!isResultsExpanded)}>
        {!results || !tcoAnalysis || !equivalencies ? (
            <div className="flex justify-center items-center h-40">
                <LoadingSpinner text="Calculating... Ensure products are selected and parameters are set." />
            </div>
        ) : (
          <div className="space-y-8">
            <Card title="Nafas Solution: Environmental & Cost Savings">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <KPICard title="Energy Saved" value={formatNumber(results.annualSavings.energy_kWh)} unit="kWh/year" icon={<EnergyIcon />} />
                <KPICard title="Cost Saved" value={formatCurrencyVal(results.annualSavings.cost, 0)} unit="/year" icon={<CostIcon />} />
                <KPICard title="Energy CO₂e Reduced" value={formatNumber(results.annualSavings.co2_kgCO2e)} unit="kg CO₂e/year" icon={<CO2Icon />} />
                <KPICard title="Hidden Emissions Avoided" value={formatNumber(results.disposalImpact?.totalAnnualCo2e_kg)} unit="kg CO₂e/year" subValue="From filter manufacturing & disposal" icon={<DisposalIcon />} />
              </div>
            </Card>

            <Card title={`CO2 Savings Equivalencies (Over ${equivalencyYears} Year${equivalencyYears > 1 ? 's' : ''})`}>
                <div className="sm:col-span-2 mb-4">
                    <Select 
                        label="Select Projection Period"
                        options={yearOptions}
                        value={equivalencyYears}
                        onChange={e => setEquivalencyYears(Number(e.target.value))}
                    />
                </div>
                <p className="mb-4 text-sm text-[color:var(--theme-text-secondary)]">
                    Total CO2 emissions reduced over {equivalencyYears} year{equivalencyYears > 1 ? 's' : ''}: <strong className="text-[color:var(--theme-text-primary)]">{formatNumber(totalCO2Savings, 0)} kg CO2e</strong>. This is equivalent to:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <EquivalencyCard
                        icon={<TreeIcon className="w-5 h-5 text-[color:var(--theme-primary-accent)]" />}
                        label="Trees Planted"
                        value={formatNumber(equivalencies.treesPlanted, 0)}
                        unit=""
                    />
                    <EquivalencyCard
                        icon={<KmDrivenIcon className="w-5 h-5 text-[color:var(--theme-primary-accent)]" />}
                        label="Km Driven Avoided"
                        value={formatNumber(equivalencies.kmDrivenAvoided, 0)}
                        unit="km"
                    />
                    <EquivalencyCard
                        icon={<FlightIcon className="w-5 h-5 text-[color:var(--theme-primary-accent)]" />}
                        label="Short-Haul Flights Avoided"
                        value={formatNumber(equivalencies.shortHaulFlightsAvoided, 0)}
                        unit=""
                    />
                    <EquivalencyCard
                        icon={<BeefIcon className="w-5 h-5 text-[color:var(--theme-primary-accent)]" />}
                        label="Beef Production Avoided"
                        value={formatNumber(equivalencies.kgBeefProductionAvoided, 0)}
                        unit="kg"
                    />
                </div>
            </Card>

            {results.disposalImpact && (
            <Card title="Hidden Emissions from Traditional Filters">
                <div className="space-y-3">
                    <p className="text-sm text-[color:var(--theme-text-secondary)] mb-4">
                        Beyond electricity use, disposable filters create significant carbon emissions from production, transportation, and end-of-life waste. Nafas Solutions eliminates most of this impact by using reusable, low-waste alternatives.
                    </p>
                    <BreakdownRow 
                        label="Annual Filter Waste (Weight)" 
                        value={`${formatNumber(results.disposalImpact.annualDisposedWeight_kg, 2)} kg`}
                        helper="Total weight of filters disposed of annually."
                        isEmphasized
                    />
                    <BreakdownRow 
                        label="Emissions from Producing Filters" 
                        value={`${formatNumber(results.disposalImpact.annualManufacturingCo2e_kg, 2)} kg CO₂e`}
                        helper="Emissions from producing the disposed filters."
                        isEmphasized
                    />
                    <BreakdownRow 
                        label="Emissions from Disposal/Waste" 
                        value={`${formatNumber(results.disposalImpact.annualDisposalCo2e_kg, 2)} kg CO₂e`}
                        helper="Emissions from end-of-life disposal."
                        isEmphasized
                    />
                    <div className="pt-3 mt-3 border-t border-[color:var(--theme-border-secondary)]">
                        <BreakdownRow 
                            label="Total Annual Carbon Emissions from Filters" 
                            value={`${formatNumber(results.disposalImpact.totalAnnualCo2e_kg, 2)} kg CO₂e`}
                            isEmphasized={true} 
                        />
                    </div>
                </div>
            </Card>
            )}

            {[
                { model: 'dp', title: 'Existing System vs. Nafas - Direct Purchase', data: tcoAnalysis.projection, savings: tcoAnalysis.projection.savings.dp },
                { model: 'lease', title: 'Existing System vs. Nafas - Financing Lease', data: tcoAnalysis.projection, savings: tcoAnalysis.projection.savings.lease },
                { model: 'sub', title: 'Existing System vs. Nafas - Subscription', data: tcoAnalysis.projection, savings: tcoAnalysis.projection.savings.sub },
            ].map(comparison => (
            <Card key={comparison.model} title={comparison.title}>
                 <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="bg-[color:var(--theme-bg-card-secondary)]">
                            <tr>
                                <th className="py-2 px-3 text-center font-semibold text-[color:var(--theme-text-secondary)]">Year</th>
                                <th className="py-2 px-3 text-left font-semibold text-[color:var(--theme-text-secondary)]">Cost Component</th>
                                <th className="py-2 px-3 text-right font-semibold text-[color:var(--theme-text-secondary)]">Existing System</th>
                                <th className="py-2 px-3 text-right font-semibold text-[color:var(--theme-text-secondary)]">Nafas Solution</th>
                            </tr>
                        </thead>
                        <tbody>
                            {comparison.data.data.map(yearData => {
                                const nafasCost = yearData[comparison.model as 'dp' | 'sub' | 'lease'];
                                return (
                                <React.Fragment key={`${comparison.model}-year-${yearData.year}`}>
                                    <tr className="border-t-2 border-gray-200">
                                        <td className="py-2 px-3 text-center align-top font-semibold">{yearData.year}</td>
                                        <td className="py-1.5 px-3">Filter Procurement</td>
                                        <td className="py-1.5 px-3 text-right">{formatCurrencyVal(yearData.existing.filter)}</td>
                                        <td className="py-1.5 px-3 text-right text-[color:var(--theme-text-tertiary)] italic">
                                            {comparison.model === 'dp' ? 'N/A' : 'Incl. in Service'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td></td>
                                        <td className="py-1.5 px-3">Maintenance Labor</td>
                                        <td className="py-1.5 px-3 text-right">{formatCurrencyVal(yearData.existing.labor)}</td>
                                        <td className="py-1.5 px-3 text-right text-[color:var(--theme-text-tertiary)] italic">
                                            {comparison.model === 'dp' ? 'N/A' : 'Incl. in Service'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td></td>
                                        <td className="py-1.5 px-3">Energy</td>
                                        <td className="py-1.5 px-3 text-right">{formatCurrencyVal(yearData.existing.energy)}</td>
                                        <td className="py-1.5 px-3 text-right">{formatCurrencyVal(nafasCost.energy)}</td>
                                    </tr>

                                    {comparison.model === 'lease' && leasingCosts ? (
                                        <React.Fragment>
                                            <tr className="font-semibold text-[color:var(--theme-text-primary)]">
                                                <td></td>
                                                <td className="py-1.5 px-3">{yearData.year === 1 ? 'Upfront Outlay' : 'Annual Service Fee'}</td>
                                                <td className="py-1.5 px-3 text-right text-[color:var(--theme-text-tertiary)] italic">N/A</td>
                                                <td className="py-2 px-3 text-right">{formatCurrencyVal(yearData.lease.downPayment + yearData.lease.leasePayment)}</td>
                                            </tr>
                                            {yearData.year === 1 && leasingCosts.downPaymentAmount > 0 && (
                                                <tr className="text-xs text-[color:var(--theme-text-secondary)]">
                                                    <td></td>
                                                    <td className="py-0.5 px-3 pl-8 italic">↳ Down Payment</td>
                                                    <td></td>
                                                    <td className="py-0.5 px-3 text-right">{formatCurrencyVal(leasingCosts.downPaymentAmount)}</td>
                                                </tr>
                                            )}
                                            {(leasingCosts.monthlyLeasePayment || 0) > 0 && yearData.year <= (leasingPeriodMonths || 0) / 12 && (
                                                <tr className="text-xs text-[color:var(--theme-text-secondary)]">
                                                    <td></td>
                                                    <td className="py-0.5 px-3 pl-8 italic">↳ Annual Lease Installments</td>
                                                    <td></td>
                                                    <td className="py-0.5 px-3 text-right">{formatCurrencyVal((leasingCosts.monthlyLeasePayment || 0) * 12)}</td>
                                                </tr>
                                            )}
                                            {!(leasingCosts.bundleAirGuardInLease) && (leasingCosts.separateMonthlyAirGuardFeeClientExTax || 0) > 0 && yearData.year <= (leasingPeriodMonths || 0) / 12 && (
                                                <tr className="text-xs text-[color:var(--theme-text-secondary)]">
                                                    <td></td>
                                                    <td className="py-0.5 px-3 pl-8 italic">↳ Annual AirGuard Fee</td>
                                                    <td></td>
                                                    <td className="py-0.5 px-3 text-right">{formatCurrencyVal((leasingCosts.separateMonthlyAirGuardFeeClientExTax || 0) * 12)}</td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    ) : (
                                        <tr className="font-semibold text-[color:var(--theme-text-primary)]">
                                            <td></td>
                                            <td className="py-1.5 px-3">
                                                {comparison.model === 'dp' && (yearData.year === 1 ? 'Upfront Cost (Capex)' : 'AirGuard Service Fee')}
                                                {comparison.model === 'sub' && 'Subscription Fee'}
                                            </td>
                                            <td className="py-1.5 px-3 text-right text-[color:var(--theme-text-tertiary)] italic">N/A</td>
                                            <td className="py-2 px-3 text-right">
                                                {comparison.model === 'dp' && formatCurrencyVal(yearData.dp.capex + yearData.dp.airguard)}
                                                {comparison.model === 'sub' && formatCurrencyVal(yearData.sub.service)}
                                            </td>
                                        </tr>
                                    )}
                                    <tr className="bg-gray-100 font-bold border-b-2 border-gray-300">
                                        <td colSpan={2} className="py-2 px-3 text-right">Year Total</td>
                                        <td className="py-2 px-3 text-right">{formatCurrencyVal(yearData.existing.total)}</td>
                                        <td className="py-2 px-3 text-right">{formatCurrencyVal(nafasCost.total)}</td>
                                    </tr>
                                </React.Fragment>
                            )})}
                        </tbody>
                        <tfoot className="border-t-2 border-[color:var(--theme-primary-accent)] bg-[color:var(--theme-bg-card-secondary)] font-bold">
                            <tr className="text-[color:var(--theme-text-primary)]">
                                <td colSpan={2} className="py-2 px-3 text-right">Total 10-Year Cost</td>
                                <td className="py-2 px-3 text-right">{formatCurrencyVal(comparison.data.totals.existing)}</td>
                                <td className="py-2 px-3 text-right">{formatCurrencyVal(comparison.data.totals[comparison.model as 'dp' | 'sub' | 'lease'])}</td>
                            </tr>
                            <tr className="text-[color:var(--theme-success)]">
                                <td colSpan={3} className="py-2 px-3 text-right">Total 10-Year Savings vs Existing</td>
                                <td className="py-2 px-3 text-right">{formatCurrencyVal(comparison.savings)}</td>
                            </tr>
                        </tfoot>
                    </table>
                 </div>
            </Card>
            ))}
          </div>
        )}
      </CollapsibleSection>
    </div>
  );
});