
import React, { useCallback } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell, LabelProps } from 'recharts';
import { CalculatedCosts, Currency, LeasingPricingParams } from '../../types';
import { CURRENCY_OPTIONS } from '../../constants';

interface LeaseFinancialFlowChartProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  leasingParams: LeasingPricingParams;
}

interface WaterfallDataItem {
  name: string;
  value: number; 
  offset: number;
  labelValue: number;
  fill: string;
  percentOfTotalRevenue?: number;
  isTotal?: boolean;
  isCostComponent?: boolean;
}


const formatCurrencyVal = (value: number | undefined, currencySymbol: string, digits = 0): string => {
  if (value === undefined || isNaN(value)) return 'N/A';
  const valToShow = Math.abs(value);
  let formattedVal = '';
  if (valToShow >= 1000000) formattedVal = `${(valToShow / 1000000).toFixed(1)}M`;
  else if (valToShow >= 1000) formattedVal = `${(valToShow / 1000).toFixed(0)}K`;
  else formattedVal = valToShow.toFixed(digits);
  return value < 0 ? `(${currencySymbol}${formattedVal})` : `${currencySymbol}${formattedVal}`;
};

const formatPercentageVal = (value: number | undefined): string => {
  if (value === undefined || isNaN(value)) return 'N/A';
  return `${value.toFixed(0)}%`;
};

interface CustomLabelProps extends LabelProps {
    currencySymbol: string;
    totalRevenueForPercentage?: number;
    x?: string | number | undefined; 
    y?: string | number | undefined; 
    width?: string | number | undefined; 
    height?: string | number | undefined;
    value?: string | number | undefined;
    payload?: WaterfallDataItem;
}

const WaterfallCustomBarLabel = (props: CustomLabelProps) => {
  const { x, y, width, height, currencySymbol, totalRevenueForPercentage, payload } = props;
  const dataEntry = payload;

  if (dataEntry === undefined || dataEntry.labelValue === undefined || totalRevenueForPercentage === undefined) {
    return null;
  }
  
  const percentageText = dataEntry.percentOfTotalRevenue !== undefined ? ` (${formatPercentageVal(dataEntry.percentOfTotalRevenue)})` : '';
  const labelText = `${formatCurrencyVal(dataEntry.labelValue, currencySymbol, 0)}${percentageText}`;
  
  const numX = Number(x || 0);
  const numY = Number(y || 0);
  const numWidth = Number(width || 0);
  const numHeight = Number(height || 0);

  let positionProps: { x?: number, y?: number, textAnchor?: string, dominantBaseline?: string, fill?: string } = {
    x: numX + numWidth / 2,
    y: numY + numHeight / 2,
    textAnchor: "middle",
    dominantBaseline: "middle",
    fill: 'var(--theme-text-on-primary)',
  };
  
  if (dataEntry.isCostComponent && dataEntry.labelValue < 0 && numWidth > 50) {
     positionProps.fill = 'var(--theme-text-on-primary)';
  } else if (dataEntry.isTotal && dataEntry.labelValue < 0 && numWidth > 50) {
     positionProps.fill = 'var(--theme-text-on-primary)';
  } else if (numWidth < 100 ) { 
    positionProps.x = numX + numWidth + 5;
    positionProps.textAnchor = "start";
    positionProps.fill = 'var(--theme-text-secondary)';
  }


  return (
    <text {...positionProps} fontSize="9" fontFamily="var(--font-primary)" fontWeight="500">
      {labelText}
    </text>
  );
};

export const LeaseFinancialFlowChart: React.FC<LeaseFinancialFlowChartProps> = ({ costs, currency, leasingParams }) => {
  if (!costs || !leasingParams || costs.totalLeaseRevenue === undefined) {
    return (
      <div>
        <h4 className="text-lg font-semibold mb-2">Lease Financial Flow (Nafas Perspective)</h4>
        <div className="flex items-center justify-center h-[400px] bg-[color:var(--theme-bg-card-secondary)] rounded-lg">
            <p className="text-[color:var(--theme-text-tertiary)]">Data unavailable for chart.</p>
        </div>
      </div>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';

  const N = leasingParams.leasingPeriodMonths;
  const bundleAirGuard = costs.bundleAirGuardInLease;
  
  const dp = costs.downPaymentAmount || 0;
  const totalHardwareLeaseRevenueExTax = (costs.finalSellingPrice || 0) * N;
  const totalSeparateAGRevenue = (costs.separateMonthlyAirGuardFeeClientExTax || 0) * N;
  const rvr = costs.realizedResidualValue || 0;
  
  const nafasTotalGrossRevenue = costs.totalLeaseRevenue || 0;

  const cogsHw = costs.costOfGoodsSold || 0;
  const totalAirGuardOpExForNafas = (costs.calculatedAirGuardCostAnnual || 0) * (N / 12);
  const totalReferralNafas = costs.referralFeeAmount || 0;
  const totalUninstallNafas = costs.calculatedUninstallationCost || 0;
  const totalInterestPaidToBankByNafas = (leasingParams.useNafasBankFinancing ? costs.totalInterestPaidToBankByNafas : 0) || 0;

  const netLeaseProfit = costs.leaseProfit || 0;

  const chartData: WaterfallDataItem[] = [];
  let currentRevenueOffset = 0;

  chartData.push({ name: 'Down Pmt', value: dp, offset: currentRevenueOffset, labelValue: dp, fill: 'var(--theme-waterfall-base)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (dp / nafasTotalGrossRevenue) * 100 : 0 });
  currentRevenueOffset += dp;

  chartData.push({ name: '+ HW Lease Pmts (Ex-Tax)', value: totalHardwareLeaseRevenueExTax, offset: currentRevenueOffset, labelValue: totalHardwareLeaseRevenueExTax, fill: 'var(--theme-waterfall-increase)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (totalHardwareLeaseRevenueExTax / nafasTotalGrossRevenue) * 100 : 0 });
  currentRevenueOffset += totalHardwareLeaseRevenueExTax;
  
  if (!bundleAirGuard && totalSeparateAGRevenue > 0) {
    chartData.push({ name: '+ AirGuard Fees (Ex-Tax)', value: totalSeparateAGRevenue, offset: currentRevenueOffset, labelValue: totalSeparateAGRevenue, fill: 'var(--theme-info)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (totalSeparateAGRevenue / nafasTotalGrossRevenue) * 100 : 0 });
    currentRevenueOffset += totalSeparateAGRevenue;
  }

  chartData.push({ name: '+ Residual Value', value: rvr, offset: currentRevenueOffset, labelValue: rvr, fill: 'var(--theme-warning)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (rvr / nafasTotalGrossRevenue) * 100 : 0 });

  chartData.push({ name: '= Gross Revenue (Nafas)', value: nafasTotalGrossRevenue, offset: 0, labelValue: nafasTotalGrossRevenue, fill: 'var(--theme-secondary-blue)', percentOfTotalRevenue: 100, isTotal: true });

  let runningTotalAfterCosts = nafasTotalGrossRevenue;

  chartData.push({ name: '- HW COGS', value: cogsHw, offset: runningTotalAfterCosts - cogsHw, labelValue: -cogsHw, fill: 'var(--theme-waterfall-cost-cogs)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (cogsHw / nafasTotalGrossRevenue) * 100 : 0, isCostComponent: true });
  runningTotalAfterCosts -= cogsHw;

  chartData.push({ name: '- AirGuard OpEx', value: totalAirGuardOpExForNafas, offset: runningTotalAfterCosts - totalAirGuardOpExForNafas, labelValue: -totalAirGuardOpExForNafas, fill: 'var(--theme-waterfall-cost-ag)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (totalAirGuardOpExForNafas / nafasTotalGrossRevenue) * 100 : 0, isCostComponent: true });
  runningTotalAfterCosts -= totalAirGuardOpExForNafas;
  
  chartData.push({ name: '- Referral Fee', value: totalReferralNafas, offset: runningTotalAfterCosts - totalReferralNafas, labelValue: -totalReferralNafas, fill: 'var(--theme-waterfall-cost-referral)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (totalReferralNafas / nafasTotalGrossRevenue) * 100 : 0, isCostComponent: true });
  runningTotalAfterCosts -= totalReferralNafas;

  chartData.push({ name: '- Uninstallation', value: totalUninstallNafas, offset: runningTotalAfterCosts - totalUninstallNafas, labelValue: -totalUninstallNafas, fill: 'var(--theme-waterfall-cost-uninstall)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (totalUninstallNafas / nafasTotalGrossRevenue) * 100 : 0, isCostComponent: true });
  runningTotalAfterCosts -= totalUninstallNafas;

  if (leasingParams.useNafasBankFinancing && totalInterestPaidToBankByNafas > 0) {
    chartData.push({ name: '- Bank Interest', value: totalInterestPaidToBankByNafas, offset: runningTotalAfterCosts - totalInterestPaidToBankByNafas, labelValue: -totalInterestPaidToBankByNafas, fill: 'var(--theme-waterfall-cost-bankint)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (totalInterestPaidToBankByNafas / nafasTotalGrossRevenue) * 100 : 0, isCostComponent: true });
  }
  
  chartData.push({ name: '= Net Lease Profit', value: Math.abs(netLeaseProfit), offset: netLeaseProfit >= 0 ? 0 : netLeaseProfit, labelValue: netLeaseProfit, fill: netLeaseProfit >=0 ? 'var(--theme-success)' : 'var(--theme-danger)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (netLeaseProfit / nafasTotalGrossRevenue) * 100 : 0, isTotal: true });

  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};
  
  let minX = 0, maxX = 0;
  chartData.forEach(item => {
    const barStart = item.offset;
    let barEnd;
    if (item.isCostComponent) {
        barEnd = item.offset + item.value; 
        minX = Math.min(minX, barStart); 
        maxX = Math.max(maxX, barEnd);   
    } else if (item.isTotal && item.labelValue < 0) {
        barEnd = item.offset + item.value; 
        minX = Math.min(minX, item.offset); 
        maxX = Math.max(maxX, barEnd);
    } else {
        barEnd = item.offset + item.value;
        minX = Math.min(minX, barStart); 
        maxX = Math.max(maxX, barEnd);   
    }
  });

  const padding = (maxX - minX) * 0.1 || Math.max(100, Math.abs(minX)*0.2, Math.abs(maxX)*0.2); 
  minX = Math.floor(minX - padding / (minX < 0 ? 1 : 2) ); 
  maxX = Math.ceil(maxX + padding / 2);
  
  const CustomTooltipContent = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as WaterfallDataItem;
      return (
        <div className="p-2 rounded-md shadow-lg bg-white border border-gray-200 text-gray-800">
          <p className="font-semibold text-sm">{data.name.replace(/^(\+|–|=)\s*/, '')}</p>
          <p className="text-xs" style={{color: data.fill}}>Value: {formatCurrencyVal(data.labelValue, currencySymbol, 2)}</p>
          {data.percentOfTotalRevenue !== undefined && <p className="text-xs text-gray-500">% of Gross Revenue: {formatPercentageVal(data.percentOfTotalRevenue)}</p>}
        </div>
      );
    }
    return null;
  };

  const WaterfallLabelWithProps = useCallback((labelProps: LabelProps) => {
    const extendedLabelProps = labelProps as CustomLabelProps;
    return <WaterfallCustomBarLabel {...extendedLabelProps} currencySymbol={currencySymbol} totalRevenueForPercentage={nafasTotalGrossRevenue} />;
  }, [currencySymbol, nafasTotalGrossRevenue]);

  return (
    <div>
        <h4 className="text-lg font-semibold mb-2">Lease Financial Flow (Nafas Perspective)</h4>
        <div className="h-[450px]">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart layout="vertical" data={chartData} margin={{ top: 10, right: 30, left: 30, bottom: 5 }} barCategoryGap="12%">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" horizontal={true} vertical={false}/>
                <XAxis type="number" tickFormatter={(value) => formatCurrencyVal(value, currencySymbol)} style={FONT_SETTINGS_AXIS} domain={[minX, maxX]} allowDataOverflow={true}/>
                <YAxis type="category" dataKey="name" style={FONT_SETTINGS_AXIS} width={125} interval={0} />
                <Tooltip content={<CustomTooltipContent />} cursor={{fill: 'rgba(0,0,0,0.03)'}}/>
                <Bar dataKey="offset" stackId="a" fill="transparent" stroke="none" />
                <Bar dataKey="value" stackId="a" radius={[2, 2, 2, 2]}>
                    {chartData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.fill} />))}
                    <LabelList dataKey="value" content={WaterfallLabelWithProps} />
                </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    </div>
  );
};