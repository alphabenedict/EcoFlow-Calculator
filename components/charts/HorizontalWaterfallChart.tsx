

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell, LabelProps } from 'recharts';
import { CalculatedCosts, Currency } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';

interface HorizontalWaterfallChartProps {
  costs: CalculatedCosts | null;
  currency: Currency;
}

interface WaterfallChartDataItem {
  name: string;
  value: number; // Actual value for bar length (always positive)
  offset: number; // For stacked/floating effect
  labelValue: number; // Actual financial value (can be negative for decreases)
  fill: string;
  percentOfSP: number;
  isTotal?: boolean;
}

const formatCurrencyVal = (value: number | undefined, currencySymbol: string, digits = 0): string => {
  if (value === undefined || isNaN(value)) return 'N/A';
  const valToShow = Math.abs(value);
  let formattedVal = '';
  if (valToShow >= 1000000) {
    formattedVal = `${(valToShow / 1000000).toFixed(1)}M`;
  } else if (valToShow >= 1000) {
    formattedVal = `${(valToShow / 1000).toFixed(0)}K`;
  } else {
    formattedVal = valToShow.toFixed(digits);
  }
  return value < 0 ? `(${currencySymbol}${formattedVal})` : `${currencySymbol}${formattedVal}`;
};

const formatPercentageVal = (value: number | undefined): string => {
  if (value === undefined || isNaN(value)) return 'N/A';
  return `${value.toFixed(0)}%`; // Changed to 0 decimal places for cleaner label
};

interface CustomBarLabelProps extends LabelProps {
    currencySymbol: string;
    finalSellingPrice?: number;
    x?: string | number | undefined;
    y?: string | number | undefined;
    width?: string | number | undefined;
    height?: string | number | undefined;
    value?: string | number | undefined; // This is the dataKey value for the bar
    payload?: WaterfallChartDataItem; // The full data entry for the bar
}

// CustomBarLabel is defined at the file scope
const CustomBarLabel = (props: CustomBarLabelProps) => {
  const { x, y, width, height, currencySymbol, finalSellingPrice, payload } = props;
  // value from props (LabelProps) is the dataKey value, not necessarily dataEntry.labelValue

  const dataEntry = payload;

  if (dataEntry === undefined || dataEntry.labelValue === undefined || dataEntry.percentOfSP === undefined || finalSellingPrice === undefined) {
    return null;
  }

  const numX = Number(x || 0);
  const numY = Number(y || 0);
  const numWidth = Number(width || 0);
  const numHeight = Number(height || 0);

  const labelText = `${formatCurrencyVal(dataEntry.labelValue, currencySymbol, 0)} (${formatPercentageVal(dataEntry.percentOfSP)})`;
  const textX = numX + numWidth / 2;
  const textY = numY + numHeight / 2;

  let positionProps: { x?: number, y?: number, textAnchor?: string, dominantBaseline?: string, fill?: string } = {
    x: textX,
    y: textY,
    textAnchor: "middle",
    dominantBaseline: "middle",
    fill: 'var(--theme-text-on-primary)',
  };

  if (dataEntry.isTotal) {
    if (numWidth < 80 && dataEntry.labelValue >= 0) { // Small positive bar
        positionProps.x = numX + numWidth + 5;
        positionProps.textAnchor = "start";
        positionProps.fill = 'var(--theme-text-secondary)';
    } else if (dataEntry.labelValue < 0 && numWidth < 80 ) { // Small negative bar
        positionProps.x = numX - 5;
        positionProps.textAnchor = "end";
        positionProps.fill = 'var(--theme-text-secondary)';
    } else if (dataEntry.labelValue < 0) { // Regular negative bar
        positionProps.x = numX + numWidth / 2;
        positionProps.textAnchor = "middle";
    }
  } else {
     if (numWidth < 100 ) { // Small floating bar
        positionProps.x = numX + numWidth + 5; // Place outside right
        positionProps.textAnchor = "start";
        positionProps.fill = 'var(--theme-text-secondary)';
     }
  }

  return (
    <text
      {...positionProps}
      fontSize="10"
      fontFamily="var(--font-primary)"
      fontWeight="500"
    >
      {labelText}
    </text>
  );
};


export const HorizontalWaterfallChart: React.FC<HorizontalWaterfallChartProps> = ({ costs, currency }) => {
  if (!costs || costs.finalSellingPrice === undefined || costs.finalSellingPrice === 0) {
    return (
      <Card title="Direct Purchase Financial Flow">
        <p style={{ color: 'var(--theme-text-tertiary)' }}>Insufficient data for chart (e.g., Final Selling Price is zero).</p>
      </Card>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';

  const {
    costOfGoodsSold: cogsVal = 0,
    taxAmount: taxVal = 0,
    referralFeeAmount: referralVal = 0,
    grossProfitAmount: netProfitVal = 0,
    finalSellingPrice
  } = costs;

  const chartData: WaterfallChartDataItem[] = [];
  let currentOffset = 0;

  // 1. Total COGS
  chartData.push({
    name: 'Total COGS',
    value: Math.abs(cogsVal), // Bar length
    offset: cogsVal >= 0 ? 0 : cogsVal, // Offset for negative start
    labelValue: cogsVal,
    fill: 'var(--theme-waterfall-base)',
    percentOfSP: finalSellingPrice !== 0 ? (cogsVal / finalSellingPrice) * 100 : 0,
    isTotal: true,
  });
  currentOffset = cogsVal;

  // 2. Tax Amount (added)
  chartData.push({
    name: '+ Tax Amount',
    value: Math.abs(taxVal),
    offset: taxVal >= 0 ? currentOffset : currentOffset + taxVal, 
    labelValue: taxVal,
    fill: 'var(--theme-waterfall-increase)',
    percentOfSP: finalSellingPrice !== 0 ? (taxVal / finalSellingPrice) * 100 : 0,
  });
  currentOffset += taxVal;

  // 3. Referral Fee (subtracted)
  chartData.push({
    name: '– Referral Fee',
    value: Math.abs(referralVal),
    offset: referralVal >= 0 ? currentOffset - referralVal : currentOffset, 
    labelValue: -referralVal, 
    fill: 'var(--theme-waterfall-decrease)',
    percentOfSP: finalSellingPrice !== 0 ? (referralVal / finalSellingPrice) * 100 : 0,
  });
  // currentOffset -= referralVal; // This running total now represents Net Profit, but we use netProfitVal directly

  // 4. Net Profit (as a total bar)
  chartData.push({
    name: '= Net Profit',
    value: Math.abs(netProfitVal),
    offset: netProfitVal >= 0 ? 0 : netProfitVal,
    labelValue: netProfitVal,
    fill: 'var(--theme-waterfall-total)',
    isTotal: true,
    percentOfSP: finalSellingPrice !== 0 ? (netProfitVal / finalSellingPrice) * 100 : 0,
  });

  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};

  const CustomTooltipContent = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as WaterfallChartDataItem;
      const value = data.labelValue;
      return (
        <div className="p-2 rounded-md shadow-lg" style={{ backgroundColor: 'var(--theme-bg-card)', border: '1px solid var(--theme-border-primary)', color: 'var(--theme-text-primary)'}}>
          <p className="font-semibold text-sm">{data.name}</p>
          <p className="text-xs" style={{color: data.fill}}>
            Value: {formatCurrencyVal(value, currencySymbol, 2)}
          </p>
          <p className="text-xs" style={{color: 'var(--theme-text-secondary)'}}>
            % of Final SP: {formatPercentageVal(data.percentOfSP)}
          </p>
        </div>
      );
    }
    return null;
  };

  let minX = 0, maxX = 0;
  chartData.forEach(item => {
    const barStart = item.offset;
    const barEnd = item.offset + item.value;
    if (item.labelValue >= 0) { 
        minX = Math.min(minX, barStart); 
        maxX = Math.max(maxX, barEnd);   
    } else { 
        minX = Math.min(minX, barEnd); 
        maxX = Math.max(maxX, barStart); 
    }
  });
  const padding = (maxX - minX) * 0.1 || 100; 
  minX = Math.floor(minX - padding);
  maxX = Math.ceil(maxX + padding);

  const chartFinalSellingPrice = costs?.finalSellingPrice;

  // Renderer component defined inside HorizontalWaterfallChart to close over currencySymbol and chartFinalSellingPrice
  const WaterfallLabelRenderer = (labelProps: LabelProps) => {
    // Casting payload to any to access custom properties like `payload` if not directly on LabelProps
    const extendedLabelProps = labelProps as CustomBarLabelProps;
    return <CustomBarLabel {...extendedLabelProps} currencySymbol={currencySymbol} finalSellingPrice={chartFinalSellingPrice} />;
  };

  return (
    <Card title="Direct Purchase Financial Flow">
      <ResponsiveContainer width="100%" height={250}>
        <BarChart
          layout="vertical"
          data={chartData}
          margin={{ top: 10, right: 30, left: 80, bottom: 5 }} 
          barCategoryGap="20%" 
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" horizontal={true} vertical={false}/>
          <XAxis
            type="number"
            tickFormatter={(value) => formatCurrencyVal(value, currencySymbol)}
            style={FONT_SETTINGS_AXIS}
            domain={[minX, maxX]}
            allowDataOverflow={true}
          />
          <YAxis type="category" dataKey="name" style={FONT_SETTINGS_AXIS} width={70} interval={0} />
          <Tooltip content={<CustomTooltipContent />} cursor={{fill: 'rgba(0,0,0,0.03)'}}/>

          <Bar dataKey="offset" stackId="waterfall" fill="transparent" stroke="none" />
          <Bar dataKey="value" stackId="waterfall" radius={[2, 2, 2, 2]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
            <LabelList dataKey="value" content={WaterfallLabelRenderer} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
};
