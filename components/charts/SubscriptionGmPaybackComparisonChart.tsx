
import React, { useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, LabelList, LabelProps } from 'recharts';
import { CalculatedCosts } from '../../types';
import { Card } from '../common/Card';

interface SubscriptionGmPaybackComparisonChartProps {
  costs: CalculatedCosts | null;
  pricingDriver?: 'gm' | 'payback';
  targetGM?: number;
  targetPaybackPeriodMonths?: number;
}

const ACTUAL_COLOR = 'var(--theme-primary-blue)';
const TARGET_COLOR = 'var(--theme-waterfall-target)'; // Muted Gray for target/resulting

const formatPercent = (value?: number | string): string => {
  if (value === undefined || value === null || isNaN(Number(value))) return 'N/A';
  return `${Number(value).toFixed(1)}%`;
};

const formatMonths = (value?: number | string): string => {
  if (value === undefined || value === null || isNaN(Number(value))) return 'N/A';
  return `${Number(value).toFixed(1)} mo`;
};

const SimpleBarLabel = (props: LabelProps & {formatter: (val?: number | string) => string}) => {
  const { x, y, width, height, value, formatter } = props; // value from LabelProps is string | number | undefined
  if (value === undefined) return null;

  const numericValue = Number(value); // Convert for formatter, or use as is if formatter handles string
  const formattedText = formatter(numericValue);
  
  const numX = Number(x || 0);
  const numY = Number(y || 0);
  const numWidth = Number(width || 0);
  const numHeight = Number(height || 0);

  const textX = numX + numWidth / 2;
  const textY = numY + numHeight / 2;
  
  // Check if bar is too small for inside label
  if (numWidth < 40 && numHeight > 10) { // Vertical bars, check height
     return (
        <text x={numX + numWidth/2} y={numY - 5} fill={'var(--theme-text-primary)'} fontSize={9} fontFamily={'var(--font-primary)'} textAnchor="middle">
          {formattedText}
        </text>
      );
  }

  return (
    <text x={textX} y={textY} fill={'var(--theme-text-on-primary)'} fontSize={10} fontFamily={'var(--font-primary)'} dominantBaseline="middle" textAnchor="middle">
      {formattedText}
    </text>
  );
};

export const SubscriptionGmPaybackComparisonChart: React.FC<SubscriptionGmPaybackComparisonChartProps> = ({
  costs,
  pricingDriver,
  targetGM,
  targetPaybackPeriodMonths,
}) => {
  if (!costs) {
    return (
      <Card title="GM & Payback Comparison">
        <p style={{ color: 'var(--theme-text-tertiary)' }}>Data unavailable.</p>
      </Card>
    );
  }

  const actualGmValue = costs.calculatedSubscriptionGM;
  const actualPaybackValue = costs.paybackPeriodMonths;

  let targetGmLabel = "Target GM";
  let targetPaybackLabel = "Target Payback";
  let targetGmDisplayValue = targetGM;
  let targetPaybackDisplayValue = targetPaybackPeriodMonths;

  if (pricingDriver === 'gm') {
    targetPaybackLabel = "Resulting Payback";
  } else if (pricingDriver === 'payback') {
    targetGmLabel = "Resulting GM";
  }
  

  const gmData = [
    { name: 'Actual GM', value: actualGmValue, fill: ACTUAL_COLOR },
    { name: targetGmLabel, value: targetGmDisplayValue, fill: TARGET_COLOR },
  ];

  const paybackData = [
    { name: 'Actual Payback', value: actualPaybackValue, fill: ACTUAL_COLOR },
    { name: targetPaybackLabel, value: targetPaybackDisplayValue, fill: TARGET_COLOR },
  ];
  
  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};

  const GmLabelRenderer = useCallback((props: LabelProps) => <SimpleBarLabel {...props} formatter={formatPercent} />, []);
  const PaybackLabelRenderer = useCallback((props: LabelProps) => <SimpleBarLabel {...props} formatter={formatMonths} />, []);


  return (
    <Card title="GM & Payback Comparison">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
        <div>
          <p className="text-center text-xs font-medium mb-1" style={{color: 'var(--theme-text-secondary)'}}>Gross Margin</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={gmData} layout="vertical" margin={{ top: 5, right: 25, left: 5, bottom: 5 }} barSize={30}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" horizontal={false}/>
              <XAxis type="number" tickFormatter={(val) => formatPercent(val)} domain={[0, dataMax => Math.max(10, Math.ceil(dataMax / 5) * 5 + 5)]} style={FONT_SETTINGS_AXIS} />
              <YAxis type="category" dataKey="name" width={90} style={{...FONT_SETTINGS_AXIS, fontSize: 9}} />
              <Tooltip formatter={(value: number) => formatPercent(value)} cursor={{fill: 'rgba(0,0,0,0.03)'}} contentStyle={{...FONT_SETTINGS_AXIS, backgroundColor: 'var(--theme-bg-card)', border: '1px solid var(--theme-border-secondary)', borderRadius:'4px', padding:'5px 10px'}}/>
              <Bar dataKey="value" radius={[0,3,3,0]} label={GmLabelRenderer}>
                {gmData.map((entry, index) => (
                  <Cell key={`cell-gm-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div>
          <p className="text-center text-xs font-medium mb-1" style={{color: 'var(--theme-text-secondary)'}}>Payback Period</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={paybackData} layout="vertical" margin={{ top: 5, right: 25, left: 5, bottom: 5 }} barSize={30}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" horizontal={false}/>
              <XAxis type="number" tickFormatter={(val) => formatMonths(val)} domain={[0, dataMax => Math.max(6, Math.ceil(dataMax / 2) * 2 + 2)]} style={FONT_SETTINGS_AXIS} />
              <YAxis type="category" dataKey="name" width={90} style={{...FONT_SETTINGS_AXIS, fontSize: 9}}/>
              <Tooltip formatter={(value: number) => formatMonths(value)} cursor={{fill: 'rgba(0,0,0,0.03)'}} contentStyle={{...FONT_SETTINGS_AXIS, backgroundColor: 'var(--theme-bg-card)', border: '1px solid var(--theme-border-secondary)', borderRadius:'4px', padding:'5px 10px'}}/>
              <Bar dataKey="value" radius={[0,3,3,0]} label={PaybackLabelRenderer}>
                {paybackData.map((entry, index) => (
                  <Cell key={`cell-payback-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
};
