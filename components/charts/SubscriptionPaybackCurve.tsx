import * as React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, Label, ReferenceDot, TooltipProps } from 'recharts';
import { CalculatedCosts, Currency } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';
import { ValueType, NameType } from 'recharts/types/component/DefaultTooltipContent';

interface SubscriptionPaybackCurveProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  subscriptionPeriodMonths: number;
}

const formatTooltipValue = (value: number, currencySymbol: string) => `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

const CustomTooltip = (props: any) => {
  const { active, payload, label, currencySymbol } = props;
  if (active && payload && payload.length) {
    return (
      <div className="p-2 rounded-md shadow-lg" style={{ backgroundColor: 'var(--theme-bg-card)', border: '1px solid var(--theme-border-primary)', color: 'var(--theme-text-primary)'}}>
        <p className="font-semibold text-sm mb-1">{`Month: ${label}`}</p>
        {payload.map((pld: any, index: number) => (
          <p key={index} style={{ color: pld.color }} className="text-xs">
            {`${pld.name}: ${formatTooltipValue(pld.value as number, currencySymbol)}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const SubscriptionPaybackCurve: React.FC<SubscriptionPaybackCurveProps> = ({ costs, currency, subscriptionPeriodMonths }) => {
  if (!costs || subscriptionPeriodMonths <= 0) {
    return (
      <Card title="Subscription Payback Curve">
        <p style={{ color: 'var(--theme-text-tertiary)' }}>Data unavailable for chart.</p>
      </Card>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'р.ق' : '$')) : '$';

  const initialInvestment = costs.costOfGoodsSold || 0;
  const monthlyRevenue = costs.monthlySubscriptionPrice || 0; // Price to customer, includes tax
  const monthlyAirGuard = costs.monthlyAirGuardCost || 0;
  const monthlyReferral = costs.breakdown.referralFee || 0; // Already monthly
  const monthlyOngoingOperatingCosts = monthlyAirGuard + monthlyReferral;
  const monthlyNetCashInflowBeforeUninstallation = monthlyRevenue - monthlyOngoingOperatingCosts;
  
  const uninstallationCost = costs.calculatedUninstallationCost || 0;

  const chartData = Array.from({ length: subscriptionPeriodMonths + 1 }, (_, i) => {
    const month = i;
    let cumulativeCashFlow = -initialInvestment;
    if (month > 0) {
        cumulativeCashFlow += month * monthlyNetCashInflowBeforeUninstallation;
    }
    // Apply uninstallation cost at the very end of the last month
    if (month === subscriptionPeriodMonths && subscriptionPeriodMonths > 0) {
        cumulativeCashFlow -= uninstallationCost;
    }

    return {
      month,
      cumulativeRevenue: month * monthlyRevenue,
      cumulativeCashFlow: cumulativeCashFlow,
    };
  });
  
  const paybackMonthExact = costs.paybackPeriodMonths; 
  let paybackCostVal: number | undefined = undefined;

  if (paybackMonthExact !== undefined && paybackMonthExact >= 0 && paybackMonthExact <= subscriptionPeriodMonths) {
      const monthFloor = Math.floor(paybackMonthExact);
      const monthCeil = Math.ceil(paybackMonthExact);

      if (monthFloor === paybackMonthExact && chartData[monthFloor]) {
          paybackCostVal = chartData[monthFloor].cumulativeCashFlow;
      } else if (chartData[monthFloor] && chartData[monthCeil]) {
          const prevPoint = chartData[monthFloor];
          const nextPoint = chartData[monthCeil];
          const fraction = paybackMonthExact - monthFloor;
          paybackCostVal = prevPoint.cumulativeCashFlow + fraction * (nextPoint.cumulativeCashFlow - prevPoint.cumulativeCashFlow);
      }
  }


  const allValues = chartData.reduce((acc, data) => {
    acc.push(data.cumulativeRevenue, data.cumulativeCashFlow);
    return acc;
  }, [] as number[]);

  const minY = Math.min(0, ...allValues.filter(v => !isNaN(v))) * 1.1; // Add some padding below zero
  const maxY = Math.max(0, ...allValues.filter(v => !isNaN(v))) * 1.1; // Add some padding above max

  const yAxisDomain: [number | string, number | string] = [
    isNaN(minY) ? 'auto' : Math.floor(minY), 
    isNaN(maxY) ? 'auto' : Math.ceil(maxY)
  ];


  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};
  const paybackLineColor = 'var(--theme-success)';

  const formatCurrencyForAxis = (value: number) => {
     if (Math.abs(value) >= 1000000) return `${currencySymbol}${(value/1000000).toFixed(1)}M`;
     if (Math.abs(value) >= 1000) return `${currencySymbol}${(value/1000).toFixed(0)}K`;
     return `${currencySymbol}${value.toFixed(0)}`;
  };

  return (
    <Card title="Subscription Payback Curve">
      <ResponsiveContainer width="100%" height={350}>
        <LineChart data={chartData} margin={{ top: 5, right: 20, left: 25, bottom: 25 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" />
          <XAxis dataKey="month" type="number" domain={[0, subscriptionPeriodMonths]} style={FONT_SETTINGS_AXIS} tickFormatter={(tick) => tick.toString()}>
             <Label value="Month" offset={-15} position="insideBottom" fill={FONT_SETTINGS_AXIS.fill} fontSize={11} />
          </XAxis>
          <YAxis style={FONT_SETTINGS_AXIS} tickFormatter={formatCurrencyForAxis} domain={yAxisDomain} allowDataOverflow={true}>
            <Label value={`Cumulative Value (${currencySymbol})`} angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: FONT_SETTINGS_AXIS.fill, fontSize: 11 }} offset={-15}/>
          </YAxis>
          <Tooltip content={<CustomTooltip currencySymbol={currencySymbol} />} cursor={{ stroke: 'var(--theme-secondary-blue)', strokeWidth: 1, strokeDasharray: '3 3' }} />
          <Legend wrapperStyle={{ ...FONT_SETTINGS_AXIS, bottom: 0, fontSize:11 }} formatter={(value, entry) => <span style={{color:entry.color}}>{value}</span>}/>
          <Line type="monotone" dataKey="cumulativeRevenue" name="Cumulative Revenue" stroke="var(--theme-accent-teal)" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: 'var(--theme-accent-teal)', stroke: 'var(--theme-bg-card)' }} />
          <Line type="monotone" dataKey="cumulativeCashFlow" name="Cumulative Cash Flow" stroke="var(--theme-primary-blue)" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: 'var(--theme-primary-blue)', stroke: 'var(--theme-bg-card)' }} />
          
          {paybackMonthExact !== undefined && paybackMonthExact >= 0 && paybackMonthExact <= subscriptionPeriodMonths && (
            <ReferenceLine x={paybackMonthExact} stroke={paybackLineColor} strokeDasharray="4 4" strokeWidth={1.5}>
              <Label 
                value={`Payback: M ${paybackMonthExact.toFixed(1)}`} 
                position="top" 
                fill={paybackLineColor} 
                fontSize={10} 
                fontFamily="var(--font-primary)" 
                fontWeight="600"
                dy={-5}
                 />
            </ReferenceLine>
          )}
           {paybackMonthExact !== undefined && paybackCostVal !== undefined && paybackMonthExact >= 0 && paybackMonthExact <= subscriptionPeriodMonths && (
             <ReferenceDot x={paybackMonthExact} y={paybackCostVal} r={4} fill={paybackLineColor} stroke="var(--theme-bg-card)" strokeWidth={1.5} />
           )}
        </LineChart>
      </ResponsiveContainer>
    </Card>
  );
};