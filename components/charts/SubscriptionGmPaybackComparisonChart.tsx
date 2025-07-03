
import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, LabelList, LabelProps, TooltipProps } from 'recharts';
import { CalculatedCosts } from '../../types';
import { Card } from '../common/Card';
import { ValueType, NameType } from 'recharts/types/component/DefaultTooltipContent';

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
  const { x, y, width, height, value, formatter } = props;
  if (value === undefined) return null;

  const numericValue = Number(value);
  const formattedText = formatter(numericValue);
  
  const numX = Number(x || 0);
  const numY = Number(y || 0);
  const numWidth = Number(width || 0);
  const numHeight = Number(height || 0);

  const textX = numX + numWidth / 2;
  const textY = numY + numHeight / 2;
  
  // This logic is for horizontal bars (layout="vertical") where width is the bar length
  if (numWidth < 40) {
     return (
        <text x={numX + numWidth + 5} y={textY} fill={'var(--theme-text-primary)'} fontSize={9} fontFamily={'var(--font-primary)'} dominantBaseline="middle" textAnchor="start">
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

  const isGmTarget = pricingDriver === 'gm';
  
  const gmData = [{ 
      name: 'GM (%)', 
      Actual: actualGmValue, 
      "Target / Resulting": targetGM 
  }];

  const paybackData = [{ 
      name: 'Payback (mo)', 
      Actual: actualPaybackValue, 
      "Target / Resulting": targetPaybackPeriodMonths 
  }];

  const GmLabelWithFormatter = (props: LabelProps) => <SimpleBarLabel {...props} formatter={formatPercent} />;
  const PaybackLabelWithFormatter = (props: LabelProps) => <SimpleBarLabel {...props} formatter={formatMonths} />;

  const GmTooltip = (props: TooltipProps<ValueType, NameType>) => {
      if (props.active && props.payload && props.payload.length) {
          return (
              <div className="p-2 rounded-md shadow-lg" style={{ backgroundColor: 'var(--theme-bg-card)', border: '1px solid var(--theme-border-primary)'}}>
                  <p className="font-semibold text-sm mb-1">{props.label}</p>
                  {props.payload.map((pld: any) => (
                      <p key={pld.dataKey} style={{color: pld.fill}} className="text-xs">{`${pld.name}: ${formatPercent(pld.value)}`}</p>
                  ))}
              </div>
          );
      }
      return null;
  };
  
  const PaybackTooltip = (props: TooltipProps<ValueType, NameType>) => {
      if (props.active && props.payload && props.payload.length) {
          return (
              <div className="p-2 rounded-md shadow-lg" style={{ backgroundColor: 'var(--theme-bg-card)', border: '1px solid var(--theme-border-primary)'}}>
                  <p className="font-semibold text-sm mb-1">{props.label}</p>
                  {props.payload.map((pld: any) => (
                      <p key={pld.dataKey} style={{color: pld.fill}} className="text-xs">{`${pld.name}: ${formatMonths(pld.value)}`}</p>
                  ))}
              </div>
          );
      }
      return null;
  };

  return (
    <Card title="GM & Payback Comparison">
      <div className="grid grid-cols-2 gap-4 h-[180px]">
        <div>
          <h5 className="text-center text-xs font-semibold mb-1" style={{color: 'var(--theme-text-secondary)'}}>{isGmTarget ? "Target GM" : "Resulting GM"}</h5>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={gmData} layout="vertical" margin={{ top: 5, right: 35, left: 5, bottom: 5 }} barSize={25}>
              <XAxis type="number" hide domain={['dataMin - 5', 'dataMax + 5']} />
              <YAxis type="category" dataKey="name" hide />
              <Tooltip content={GmTooltip} cursor={false} />
              <Bar dataKey="Actual" fill={ACTUAL_COLOR}>
                <LabelList dataKey="Actual" content={GmLabelWithFormatter} />
              </Bar>
              <Bar dataKey="Target / Resulting" fill={TARGET_COLOR}>
                 <LabelList dataKey="Target / Resulting" content={GmLabelWithFormatter} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div>
          <h5 className="text-center text-xs font-semibold mb-1" style={{color: 'var(--theme-text-secondary)'}}>{!isGmTarget ? "Target Payback" : "Resulting Payback"}</h5>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={paybackData} layout="vertical" margin={{ top: 5, right: 35, left: 5, bottom: 5 }} barSize={25}>
              <XAxis type="number" hide domain={['dataMin - 2', 'dataMax + 2']} />
              <YAxis type="category" dataKey="name" hide />
              <Tooltip content={PaybackTooltip} cursor={false} />
              <Bar dataKey="Actual" fill={ACTUAL_COLOR}>
                <LabelList dataKey="Actual" content={PaybackLabelWithFormatter} />
              </Bar>
              <Bar dataKey="Target / Resulting" fill={TARGET_COLOR}>
                <LabelList dataKey="Target / Resulting" content={PaybackLabelWithFormatter} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
       <div className="flex justify-center items-center mt-2 text-xs">
            <div className="flex items-center mr-4">
                <div className="w-3 h-3 mr-1.5" style={{backgroundColor: ACTUAL_COLOR}}></div>
                <span style={{color: 'var(--theme-text-secondary)'}}>Actual Value</span>
            </div>
            <div className="flex items-center">
                <div className="w-3 h-3 mr-1.5" style={{backgroundColor: TARGET_COLOR}}></div>
                <span style={{color: 'var(--theme-text-secondary)'}}>Target/Resulting Value</span>
            </div>
        </div>
    </Card>
  );
};