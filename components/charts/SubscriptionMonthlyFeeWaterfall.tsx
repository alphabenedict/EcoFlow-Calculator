

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell, LabelProps } from 'recharts';
import { CalculatedCosts, Currency } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';

interface SubscriptionMonthlyFeeWaterfallProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  subscriptionPeriodMonths: number;
}

interface WaterfallDataItem {
  name: string;
  value: number; // Actual value for bar length (always positive)
  offset: number; // For stacked/floating effect
  labelValue: number; // Actual financial value (can be negative for decreases)
  fill: string;
  percentOfFinalPrice: number;
  isTotal?: boolean;
}

const formatCurrencyVal = (value: number | undefined, currencySymbol: string, digits = 0): string => {
  if (value === undefined || isNaN(value)) return 'N/A';
  const valToShow = Math.abs(value);
  let formattedVal = '';
  if (valToShow >= 1000) { // Simpler formatting for smaller monthly values
    formattedVal = `${(valToShow / 1000).toFixed(1)}K`;
  } else {
    formattedVal = valToShow.toFixed(digits);
  }
  return value < 0 ? `(${currencySymbol}${formattedVal})` : `${currencySymbol}${formattedVal}`;
};

const formatPercentageVal = (value: number | undefined): string => {
  if (value === undefined || isNaN(value)) return 'N/A';
  return `${value.toFixed(0)}%`;
};

interface CustomLabelProps extends LabelProps {
    currencySymbol: string;
    finalMonthlyPrice?: number;
    x?: string | number | undefined;
    y?: string | number | undefined;
    width?: string | number | undefined;
    height?: string | number | undefined;
    value?: string | number | undefined; // This is the dataKey value for the bar
    payload?: WaterfallDataItem; // The full data entry for the bar
}

const WaterfallCustomBarLabel = (props: CustomLabelProps) => {
  const { x, y, width, height, currencySymbol, finalMonthlyPrice, payload } = props;
  const dataEntry = payload;


  if (dataEntry === undefined || dataEntry.labelValue === undefined || dataEntry.percentOfFinalPrice === undefined || finalMonthlyPrice === undefined) {
    return null;
  }

  const numX = Number(x || 0);
  const numY = Number(y || 0);
  const numWidth = Number(width || 0);
  const numHeight = Number(height || 0);

  const labelText = `${formatCurrencyVal(dataEntry.labelValue, currencySymbol, (dataEntry.labelValue < 10 ? 2:0) )} (${formatPercentageVal(dataEntry.percentOfFinalPrice)})`;
  const textX = numX + numWidth / 2;
  const textY = numY + numHeight / 2;

  let positionProps: { x?: number, y?: number, textAnchor?: string, dominantBaseline?: string, fill?: string } = {
    x: textX,
    y: textY,
    textAnchor: "middle",
    dominantBaseline: "middle",
    fill: 'var(--theme-text-on-primary)',
  };
  
  // Adjust label position for small bars
  if (numWidth < 80 ) { 
      positionProps.x = numX + numWidth + 5; // Place outside right
      positionProps.textAnchor = "start";
      positionProps.fill = 'var(--theme-text-secondary)';
  }


  return (
    <text {...positionProps} fontSize="9" fontFamily="var(--font-primary)" fontWeight="500">
      {labelText}
    </text>
  );
};


export const SubscriptionMonthlyFeeWaterfall: React.FC<SubscriptionMonthlyFeeWaterfallProps> = ({ costs, currency, subscriptionPeriodMonths }) => {
  if (!costs || !costs.finalSellingPrice || subscriptionPeriodMonths <= 0) {
    return (
      <Card title="Monthly Fee Waterfall">
        <p style={{ color: 'var(--theme-text-tertiary)' }}>Data unavailable for chart.</p>
      </Card>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';

  const finalMonthlyPrice = costs.finalSellingPrice; // This is monthly price excl. tax

  const amortizedHwCost = (costs.costOfGoodsSold || 0) / subscriptionPeriodMonths;
  const monthlyAirGuard = costs.monthlyAirGuardCost || 0;
  const monthlyReferral = costs.breakdown.referralFee || 0; // Already monthly
  const monthlyMargin = costs.breakdown.gmForChart || 0; // Already monthly profit

  const chartData: WaterfallDataItem[] = [];
  let currentOffset = 0;

  // 1. Amortized HW Cost
  chartData.push({
    name: 'Amort. HW',
    value: amortizedHwCost,
    offset: 0,
    labelValue: amortizedHwCost,
    fill: 'var(--theme-waterfall-base)', // Primary Blue
    percentOfFinalPrice: finalMonthlyPrice !== 0 ? (amortizedHwCost / finalMonthlyPrice) * 100 : 0,
  });
  currentOffset += amortizedHwCost;

  // 2. Monthly AirGuard
  chartData.push({
    name: '+ AirGuard',
    value: monthlyAirGuard,
    offset: currentOffset,
    labelValue: monthlyAirGuard,
    fill: 'var(--theme-secondary-blue)', // Lighter Blue
    percentOfFinalPrice: finalMonthlyPrice !== 0 ? (monthlyAirGuard / finalMonthlyPrice) * 100 : 0,
  });
  currentOffset += monthlyAirGuard;

  // 3. Monthly Referral Fee
  chartData.push({
    name: '+ Referral',
    value: monthlyReferral,
    offset: currentOffset,
    labelValue: monthlyReferral,
    fill: 'var(--theme-accent-light-blue)', // Light Blue Accent
    percentOfFinalPrice: finalMonthlyPrice !== 0 ? (monthlyReferral / finalMonthlyPrice) * 100 : 0,
  });
  currentOffset += monthlyReferral;
  
  // 4. Monthly Net Margin
  chartData.push({
    name: '+ Margin',
    value: monthlyMargin,
    offset: currentOffset,
    labelValue: monthlyMargin,
    fill: 'var(--theme-accent-teal)', // Teal for margin
    percentOfFinalPrice: finalMonthlyPrice !== 0 ? (monthlyMargin / finalMonthlyPrice) * 100 : 0,
  });

  // 5. Total Bar: Final Monthly Price (excl. Tax)
   chartData.push({
    name: '= Final Mthly Price',
    value: finalMonthlyPrice,
    offset: 0, 
    labelValue: finalMonthlyPrice,
    fill: 'var(--theme-success)', // Success green for total
    percentOfFinalPrice: 100,
    isTotal: true,
  });


  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};
  
  let maxX = Math.max(...chartData.map(d => d.offset + d.value), finalMonthlyPrice) * 1.1; // Ensure total bar is visible
  if (maxX === 0) maxX = 100; // Default max if all values are zero
  
  const CustomTooltipContent = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as WaterfallDataItem;
      return (
        <div className="p-2 rounded-md shadow-lg" style={{ backgroundColor: 'var(--theme-bg-card)', border: '1px solid var(--theme-border-primary)', color: 'var(--theme-text-primary)'}}>
          <p className="font-semibold text-sm">{data.name.replace(/^(\+|–|=)\s*/, '')}</p>
          <p className="text-xs" style={{color: data.fill}}>
            Value: {formatCurrencyVal(data.labelValue, currencySymbol, 2)}
          </p>
          <p className="text-xs" style={{color: 'var(--theme-text-secondary)'}}>
            % of Final Price: {formatPercentageVal(data.percentOfFinalPrice)}
          </p>
        </div>
      );
    }
    return null;
  };
  
  const WaterfallLabelWithProps = (labelProps: LabelProps) => {
    // Casting payload to any to access custom properties like `payload` if not directly on LabelProps
    const extendedLabelProps = labelProps as CustomLabelProps;
    return <WaterfallCustomBarLabel {...extendedLabelProps} currencySymbol={currencySymbol} finalMonthlyPrice={finalMonthlyPrice} />;
  };

  return (
    <Card title="Monthly Fee Composition (Excl. Tax)">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart
          layout="vertical"
          data={chartData}
          margin={{ top: 10, right: 30, left: 20, bottom: 5 }}
          barCategoryGap="20%"
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" horizontal={true} vertical={false}/>
          <XAxis
            type="number"
            tickFormatter={(value) => formatCurrencyVal(value, currencySymbol)}
            style={FONT_SETTINGS_AXIS}
            domain={[0, maxX]}
          />
          <YAxis type="category" dataKey="name" style={FONT_SETTINGS_AXIS} width={85} interval={0} />
          <Tooltip content={<CustomTooltipContent />} cursor={{fill: 'rgba(0,0,0,0.03)'}}/>

          <Bar dataKey="offset" stackId="a" fill="transparent" stroke="none" />
          <Bar dataKey="value" stackId="a" radius={[2, 2, 2, 2]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
            <LabelList dataKey="value" content={WaterfallLabelWithProps} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
};
