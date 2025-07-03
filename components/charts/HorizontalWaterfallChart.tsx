import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell, LabelProps } from 'recharts';
import { CalculatedCosts, Currency } from '../../types';
import { CURRENCY_OPTIONS } from '../../constants';

interface HorizontalWaterfallChartProps {
  costs: CalculatedCosts | null;
  currency: Currency;
}

interface WaterfallChartDataItem {
  name: string;
  value: number;
  offset: number;
  labelValue: number;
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
  return `${value.toFixed(0)}%`;
};

interface CustomBarLabelProps extends LabelProps {
    currencySymbol: string;
    finalSellingPrice?: number;
    x?: string | number | undefined;
    y?: string | number | undefined;
    width?: string | number | undefined;
    height?: string | number | undefined;
    value?: string | number | undefined;
    payload?: WaterfallChartDataItem;
}

const CustomBarLabel = (props: CustomBarLabelProps) => {
  const { x, y, width, height, currencySymbol, finalSellingPrice, payload } = props;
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
    if (numWidth < 80 && dataEntry.labelValue >= 0) {
        positionProps.x = numX + numWidth + 5;
        positionProps.textAnchor = "start";
        positionProps.fill = 'var(--theme-text-secondary)';
    } else if (dataEntry.labelValue < 0 && numWidth < 80 ) {
        positionProps.x = numX - 5;
        positionProps.textAnchor = "end";
        positionProps.fill = 'var(--theme-text-secondary)';
    } else if (dataEntry.labelValue < 0) {
        positionProps.x = numX + numWidth / 2;
        positionProps.textAnchor = "middle";
        positionProps.fill = 'var(--theme-text-on-primary)';
    }
  } else {
     if (numWidth < 100 ) {
        positionProps.x = numX + numWidth + 5;
        positionProps.textAnchor = "start";
        positionProps.fill = 'var(--theme-text-secondary)';
     }
  }

  return (
    <text
      {...positionProps}
      fontSize="10"
      fontFamily="var(--font-body)"
      fontWeight="500"
    >
      {labelText}
    </text>
  );
};


export const HorizontalWaterfallChart: React.FC<HorizontalWaterfallChartProps> = ({ costs, currency }) => {
  if (!costs || costs.finalSellingPrice === undefined || costs.finalSellingPrice === 0) {
    return (
      <div>
        <h4 className="text-lg font-bold mb-2" style={{ fontFamily: 'var(--font-headline)'}}>Direct Purchase Financial Flow</h4>
        <div className="flex items-center justify-center h-[250px] border border-dashed border-[color:var(--theme-border-primary)]">
            <p className="text-[color:var(--theme-text-tertiary)] italic">Insufficient data for chart.</p>
        </div>
      </div>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'р.ق' : '$')) : '$';

  const {
    costOfGoodsSold: cogsVal = 0,
    taxAmount: taxVal = 0,
    referralFeeAmount: referralVal = 0,
    grossProfitAmount: netProfitVal = 0,
    finalSellingPrice
  } = costs;

  const chartData: WaterfallChartDataItem[] = [];
  let currentOffset = 0;

  chartData.push({
    name: 'Total COGS',
    value: Math.abs(cogsVal),
    offset: cogsVal >= 0 ? 0 : cogsVal,
    labelValue: cogsVal,
    fill: 'var(--theme-waterfall-base)',
    percentOfSP: finalSellingPrice !== 0 ? (cogsVal / finalSellingPrice) * 100 : 0,
    isTotal: true,
  });
  currentOffset = cogsVal;

  chartData.push({
    name: '+ Tax Amount',
    value: Math.abs(taxVal),
    offset: taxVal >= 0 ? currentOffset : currentOffset + taxVal, 
    labelValue: taxVal,
    fill: 'url(#pattern-stripe-light)',
    percentOfSP: finalSellingPrice !== 0 ? (taxVal / finalSellingPrice) * 100 : 0,
  });
  currentOffset += taxVal;

  chartData.push({
    name: '– Referral Fee',
    value: Math.abs(referralVal),
    offset: referralVal >= 0 ? currentOffset - referralVal : currentOffset, 
    labelValue: -referralVal, 
    fill: 'url(#pattern-dot-dark)',
    percentOfSP: finalSellingPrice !== 0 ? (referralVal / finalSellingPrice) * 100 : 0,
  });

  chartData.push({
    name: '= Net Profit',
    value: Math.abs(netProfitVal),
    offset: netProfitVal >= 0 ? 0 : netProfitVal,
    labelValue: netProfitVal,
    fill: netProfitVal >= 0 ? 'var(--theme-success)' : 'var(--theme-danger)',
    isTotal: true,
    percentOfSP: finalSellingPrice !== 0 ? (netProfitVal / finalSellingPrice) * 100 : 0,
  });

  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-body)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};

  const CustomTooltipContent = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as WaterfallChartDataItem;
      const value = data.labelValue;
      return (
        <div className="p-2 rounded-none shadow-lg bg-[color:var(--theme-bg-card)] border border-[color:var(--theme-border-primary)] text-[color:var(--theme-text-primary)]">
          <p className="font-semibold text-sm font-headline">{data.name}</p>
          <p className="text-xs" style={{color: 'var(--theme-text-primary)'}}>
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

  const WaterfallLabelRenderer = React.useCallback((labelProps: LabelProps) => {
    const extendedLabelProps = labelProps as CustomBarLabelProps;
    return <CustomBarLabel {...extendedLabelProps} currencySymbol={currencySymbol} finalSellingPrice={chartFinalSellingPrice} />;
  }, [currencySymbol, chartFinalSellingPrice]);

  return (
    <div>
        <h4 className="text-lg font-bold mb-2" style={{fontFamily: 'var(--font-headline)'}}>Direct Purchase Financial Flow</h4>
        <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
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
                    domain={[minX, maxX]}
                    allowDataOverflow={true}
                />
                <YAxis type="category" dataKey="name" style={FONT_SETTINGS_AXIS} width={80} interval={0} />
                <Tooltip content={<CustomTooltipContent />} cursor={{fill: 'rgba(0,0,0,0.03)'}}/>

                <Bar dataKey="offset" stackId="waterfall" fill="transparent" stroke="none" />
                <Bar dataKey="value" stackId="waterfall" radius={[0, 0, 0, 0]}>
                    {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                    <LabelList dataKey="value" content={WaterfallLabelRenderer} />
                </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    </div>
  );
};