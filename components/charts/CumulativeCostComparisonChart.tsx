
import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Label, ReferenceDot, TooltipProps } from 'recharts';
import { Card } from '../common/Card';
import { Currency } from '../../types';
import { CURRENCY_OPTIONS } from '../../constants';

interface CumulativeCostComparisonChartProps {
  currency: Currency;
  chartYears: number;
  existingSystemLabel: string; 
  existingSystemInitialCost: number;
  existingSystemAnnualMaintenanceCost: number;
  existingSystemAnnualOperatingCost: number; 
  newSystemLabel: string; 
  newSystemInitialCost: number;
  newSystemAnnualMaintenanceCost: number; 
  newSystemAnnualOperatingCost: number; 
  // paybackPeriodYears, savingsAtChartEnd, roiAtChartEnd are no longer used for annotations
}

export const CumulativeCostComparisonChart: React.FC<CumulativeCostComparisonChartProps> = ({ 
    currency, 
    chartYears,
    existingSystemLabel,
    existingSystemInitialCost,
    existingSystemAnnualMaintenanceCost,
    // existingSystemAnnualOperatingCost, // Not used for line accumulation beyond year 1
    newSystemLabel, 
    newSystemInitialCost,
    newSystemAnnualMaintenanceCost,
    // newSystemAnnualOperatingCost, // Not used for line accumulation beyond year 1
}) => {

  const currentCurrencyInfo = CURRENCY_OPTIONS.find(c => c.value === currency) || CURRENCY_OPTIONS[0];
  const currencySymbol = currentCurrencyInfo.label.split(' ')[1] || (currentCurrencyInfo.value === 'QAR' ? 'ر.ق' : '$');

  const chartData = Array.from({ length: chartYears + 1 }, (_, i) => {
    const year = i;
    let cumulativeExistingCost = 0;
    let cumulativeNewSystemCost = 0;

    if (year === 0) {
        cumulativeExistingCost = existingSystemInitialCost;
        cumulativeNewSystemCost = newSystemInitialCost;
    } else {
        // Year 1 cost = Initial + 1st Annual Maintenance
        // Year N cost = Year N-1 cost + Nth Annual Maintenance
        cumulativeExistingCost = existingSystemInitialCost + (year * existingSystemAnnualMaintenanceCost);
        cumulativeNewSystemCost = newSystemInitialCost + (year * newSystemAnnualMaintenanceCost);
    }
    
    return {
      year,
      [existingSystemLabel]: cumulativeExistingCost,
      [newSystemLabel]: cumulativeNewSystemCost,
    };
  });
  
  const dataIsMeaningful = chartData.some(d => 
    (d[existingSystemLabel] !== undefined && Math.abs(d[existingSystemLabel]) > 0.01) || 
    (d[newSystemLabel] !== undefined && Math.abs(d[newSystemLabel]) > 0.01)
  );

  let paybackPeriodYearsValue: number | undefined = undefined;
  if (chartData.length > 1) {
      for (let i = 1; i <= chartYears; i++) {
        const prevYearData = chartData[i-1];
        const currentYearData = chartData[i];
        if (prevYearData[newSystemLabel] > prevYearData[existingSystemLabel] && currentYearData[newSystemLabel] <= currentYearData[existingSystemLabel]) {
          const costDiffStart = prevYearData[newSystemLabel] - prevYearData[existingSystemLabel];
          const costDiffEnd = currentYearData[newSystemLabel] - currentYearData[existingSystemLabel];
          if (costDiffStart - costDiffEnd !== 0) { 
            paybackPeriodYearsValue = (i - 1) + (costDiffStart / (costDiffStart - costDiffEnd));
          } else if (costDiffStart === 0) {
            paybackPeriodYearsValue = i -1;
          }
          break;
        } else if (currentYearData[newSystemLabel] <= currentYearData[existingSystemLabel] && paybackPeriodYearsValue === undefined) {
            paybackPeriodYearsValue = i; 
        }
      }
       if (paybackPeriodYearsValue === undefined && chartData[0][newSystemLabel] <= chartData[0][existingSystemLabel]) {
        paybackPeriodYearsValue = 0; 
      }
  }

  let paybackMarkerX: number | undefined = undefined;
  let paybackLabelText: string | undefined = undefined;
  let paybackCostValue: number | undefined = undefined;

  if (paybackPeriodYearsValue !== undefined && paybackPeriodYearsValue >= 0 && paybackPeriodYearsValue <= chartYears) {
    paybackMarkerX = paybackPeriodYearsValue;
    paybackLabelText = `Payback: ~${paybackPeriodYearsValue.toFixed(1)} yrs`;
    
    const yearFloor = Math.floor(paybackPeriodYearsValue);
    const yearCeil = Math.ceil(paybackPeriodYearsValue);
    if (yearFloor >=0 && yearCeil <= chartYears && chartData[yearFloor] && chartData[yearCeil]) {
        const prevPointNew = chartData[yearFloor][newSystemLabel];
        const nextPointNew = chartData[yearCeil][newSystemLabel];
        if (prevPointNew !== undefined && nextPointNew !== undefined) {
            const fraction = paybackPeriodYearsValue - yearFloor;
            paybackCostValue = prevPointNew + fraction * (nextPointNew - prevPointNew);
        }
    } else if (yearFloor >=0 && chartData[yearFloor]) {
        paybackCostValue = chartData[yearFloor][newSystemLabel];
    }
  }

  const allValues = chartData.reduce((acc, data) => {
    if(data[existingSystemLabel] !== undefined) acc.push(data[existingSystemLabel]);
    if(data[newSystemLabel] !== undefined) acc.push(data[newSystemLabel]);
    return acc;
  }, [] as number[]);

  const minYValue = Math.min(0, ...allValues.filter(v => !isNaN(v)));
  const maxYValue = Math.max(...allValues.filter(v => !isNaN(v)));
  
  const yAxisPadding = Math.max(Math.abs(maxYValue) * 0.15, Math.abs(minYValue) * 0.15, 100); 
  const yAxisDomain: [number, number] = [
    isNaN(minYValue) ? 0 : Math.floor(minYValue - yAxisPadding),
    isNaN(maxYValue) ? 1000 : Math.ceil(maxYValue + yAxisPadding)
  ];

  const axisTickColor = 'var(--theme-text-tertiary)';
  const gridStrokeColor = 'var(--theme-border-secondary)';
  const legendColor = 'var(--theme-text-tertiary)';
  const labelColor = 'var(--theme-text-tertiary)';
  
  const existingColor = 'var(--theme-warning)'; 
  const newColor = 'var(--theme-primary-blue)'; 


  const formatYAxisValue = (value: number) => {
     if (value === 0 && minYValue >= 0 && yAxisDomain[0] >= 0) return `${currencySymbol}0`; 
     if (Math.abs(value) >= 1000000) return `${currencySymbol}${(value/1000000).toFixed(value >= 100000000 ? 0 : 1)}M`;
     if (Math.abs(value) >= 1000) return `${currencySymbol}${(value/1000).toFixed(0)}K`;
     return `${currencySymbol}${value.toFixed(0)}`;
  };

  const CustomTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-3 rounded-md shadow-lg" style={{ backgroundColor: 'var(--theme-bg-card)', border: `1px solid var(--theme-border-primary)`, color: 'var(--theme-text-primary)', fontFamily: 'var(--font-primary)'}}>
          <p className="font-semibold mb-1">{`Year: ${label}`}</p>
          {payload.map((pld, index) => (
            <p key={index} style={{ color: pld.stroke }} className="text-sm">
              {`${pld.name}: ${currencySymbol}${(pld.value as number).toLocaleString(undefined, { maximumFractionDigits: 0})}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <Card title={`Cumulative Cost Comparison: ${existingSystemLabel} vs. ${newSystemLabel} - ${chartYears} Years`} className="mt-6">
      {!dataIsMeaningful && (
        <div className="p-3 mb-4 text-sm rounded-md border" style={{color: 'var(--theme-warning)', backgroundColor: 'rgba(255,193,7,0.1)', borderColor: 'var(--theme-warning)'}}>
          <strong>Note:</strong> Input costs are zero or very low. Chart may not be meaningful.
        </div>
      )}
      <ResponsiveContainer width="100%" height={400}>
        <LineChart
          data={chartData}
          margin={{ top: 20, right: 30, left: 25, bottom: 25 }} 
        >
          <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} />
          <XAxis dataKey="year" type="number" domain={[0, chartYears]} tickFormatter={(tick) => `${tick}`} tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'var(--font-primary)' }} allowDuplicatedCategory={false} >
            <Label value="Year" offset={-15} position="insideBottom" fill={labelColor} fontSize={12} fontFamily="var(--font-primary)"/>
          </XAxis>
          <YAxis 
            domain={yAxisDomain} 
            tickFormatter={formatYAxisValue} 
            tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'var(--font-primary)' }} 
            allowDataOverflow={true}
          >
            <Label value={`Cumulative Cost (${currencySymbol})`} angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: labelColor, fontSize: 12, fontFamily: 'var(--font-primary)' }} offset={-15} />
          </YAxis>
          <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'var(--theme-secondary-blue)', strokeWidth: 1, strokeDasharray: '3 3' }} />
          <Legend verticalAlign="top" align="left" wrapperStyle={{ color: legendColor, top: -10, left: 20, fontSize: 11, fontFamily: 'var(--font-primary)' }} 
            formatter={(value, entry) => <span style={{ color: entry.color }}>{value}</span>}
          />

          <Line type="monotone" dataKey={existingSystemLabel} stroke={existingColor} strokeWidth={2.5} dot={{ r: 3, fill: existingColor, strokeWidth:1, stroke: 'var(--theme-bg-card)' }} activeDot={{ r: 5, strokeWidth:1, fill: existingColor, stroke: 'var(--theme-bg-card)' }} />
          <Line type="monotone" dataKey={newSystemLabel} stroke={newColor} strokeWidth={2.5} dot={{ r: 3, fill: newColor, strokeWidth:1, stroke: 'var(--theme-bg-card)' }} activeDot={{ r: 5, strokeWidth:1, fill: newColor, stroke: 'var(--theme-bg-card)' }} />

          {paybackMarkerX !== undefined && paybackCostValue !== undefined && (
            <>
              <ReferenceLine x={paybackMarkerX} stroke="var(--theme-accent-light-blue)" strokeDasharray="5 5" strokeWidth={1.5}>
                <Label 
                    value={paybackLabelText} 
                    position="insideTopLeft"
                    fill="var(--theme-accent-light-blue)" 
                    fontSize={10} 
                    fontFamily="var(--font-primary)" 
                    fontWeight="600"
                    dy={-5}
                    dx={5}
                />
              </ReferenceLine>
              <ReferenceDot x={paybackMarkerX} y={paybackCostValue} r={4} fill="var(--theme-accent-light-blue)" stroke="var(--theme-bg-card)" strokeWidth={1.5} isFront={true} />
            </>
          )}
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
};
