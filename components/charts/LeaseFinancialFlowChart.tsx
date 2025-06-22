

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell, LabelProps } from 'recharts';
import { CalculatedCosts, Currency, LeasingPricingParams } from '../../types';
import { Card } from '../common/Card';
import { CURRENCY_OPTIONS } from '../../constants';

interface LeaseFinancialFlowChartProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  leasingParams: LeasingPricingParams;
}

interface WaterfallDataItem {
  name: string;
  value: number; // Actual value for bar length (always positive)
  offset: number; // For stacked/floating effect
  labelValue: number; // Actual financial value (can be negative for decreases)
  fill: string;
  percentOfTotalRevenue?: number;
  isTotal?: boolean;
  isCost?: boolean;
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
  // value from props (LabelProps) is the dataKey value, not necessarily dataEntry.labelValue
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
    fill: (dataEntry.isCost || dataEntry.labelValue < 0) && numWidth > 50 ? 'var(--theme-text-on-primary)' : 'var(--theme-text-primary)',
  };
  
  if (numWidth < 100) { 
    positionProps.x = numX + numWidth + 5;
    positionProps.textAnchor = "start";
    positionProps.fill = 'var(--theme-text-secondary)';
  }
  if (dataEntry.isTotal && dataEntry.labelValue < 0 && numWidth > 50) {
    positionProps.fill = 'var(--theme-text-on-primary)'; // Ensure profit label is visible if negative
  }


  return (
    <text {...positionProps} fontSize="9" fontFamily="var(--font-primary)" fontWeight="500">
      {labelText}
    </text>
  );
};

export const LeaseFinancialFlowChart: React.FC<LeaseFinancialFlowChartProps> = ({ costs, currency, leasingParams }) => {
  if (!costs || !leasingParams) {
    return (
      <Card title="Lease Financial Flow">
        <p style={{ color: 'var(--theme-text-tertiary)' }}>Data unavailable for chart.</p>
      </Card>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';

  const N = leasingParams.leasingPeriodMonths;
  const bundleAirGuard = costs.bundleAirGuardInLease;
  const separateMonthlyAGFeeExTax = costs.separateMonthlyAirGuardFeeClientExTax || 0;
  const totalSeparateAGRevenue = separateMonthlyAGFeeExTax * N;

  const monthlyInterestRate = leasingParams.interestRateAnnual / 100 / 12;
  // Use amountToFinance (totalLeasedValue) for hardware principal/interest calculation
  let remainingPrincipalForCalc = costs.totalLeasedValue || 0; 
  // finalSellingPrice is the monthly HW lease payment ex-tax
  const monthlyHardwareLeasePaymentExTax = costs.finalSellingPrice || 0; 

  let totalPrincipalRepaid = 0;
  let totalInterestPaid = 0;

  for (let i = 0; i < N; i++) {
    const interestForMonth = remainingPrincipalForCalc * monthlyInterestRate;
    const principalForMonth = monthlyHardwareLeasePaymentExTax - interestForMonth;
    totalInterestPaid += interestForMonth;
    totalPrincipalRepaid += principalForMonth;
    remainingPrincipalForCalc -= principalForMonth;
  }
  totalPrincipalRepaid = costs.totalLeasedValue || 0; // Ensure consistency

  const dp = costs.downPaymentAmount || 0;
  const principal = totalPrincipalRepaid; 
  const interest = totalInterestPaid;     
  const rvr = costs.realizedResidualValue || 0;
  
  // Nafas Total Gross Revenue (Excluding client-paid tax)
  const nafasTotalGrossRevenue = dp + (monthlyHardwareLeasePaymentExTax * N) + totalSeparateAGRevenue + rvr;

  const cogsHw = costs.costOfGoodsSold || 0; // Hardware COGS
  const totalAirGuardOpExForNafas = (costs.calculatedAirGuardCostAnnual || 0) * (N / 12);
  const totalReferralNafas = costs.referralFeeAmount || 0;
  const totalUninstallNafas = costs.calculatedUninstallationCost || 0;
  const totalNafasOperationalCosts = cogsHw + totalAirGuardOpExForNafas + totalReferralNafas + totalUninstallNafas;
  const netLeaseProfit = costs.leaseProfit || 0;


  const chartData: WaterfallDataItem[] = [];
  let currentOffset = 0;

  // Revenue Build-up
  chartData.push({ name: 'Down Pmt', value: dp, offset: currentOffset, labelValue: dp, fill: 'var(--theme-waterfall-base)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (dp / nafasTotalGrossRevenue) * 100 : 0 });
  currentOffset += dp;

  chartData.push({ name: '+ Principal Repaid (HW)', value: principal, offset: currentOffset, labelValue: principal, fill: 'var(--theme-secondary-blue)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (principal / nafasTotalGrossRevenue) * 100 : 0 });
  currentOffset += principal;
  
  chartData.push({ name: '+ Interest Paid (HW)', value: interest, offset: currentOffset, labelValue: interest, fill: 'var(--theme-accent-light-blue)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (interest / nafasTotalGrossRevenue) * 100 : 0 });
  currentOffset += interest;

  if (!bundleAirGuard && totalSeparateAGRevenue > 0) {
    chartData.push({ name: '+ AirGuard Fees (Client)', value: totalSeparateAGRevenue, offset: currentOffset, labelValue: totalSeparateAGRevenue, fill: '#FF8C00', percentOfTotalRevenue: nafasTotalGrossRevenue ? (totalSeparateAGRevenue / nafasTotalGrossRevenue) * 100 : 0 }); // DarkOrange
    currentOffset += totalSeparateAGRevenue;
  }

  chartData.push({ name: '+ Residual Value', value: rvr, offset: currentOffset, labelValue: rvr, fill: 'var(--theme-warning)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (rvr / nafasTotalGrossRevenue) * 100 : 0 });
  currentOffset += rvr; // This currentOffset is now Total Gross Revenue

  // Total Gross Revenue Bar
  chartData.push({ name: '= Gross Revenue (Nafas)', value: currentOffset, offset: 0, labelValue: currentOffset, fill: 'var(--theme-info)', percentOfTotalRevenue: 100, isTotal: true });

  // Costs Deduction (as negative, but value is positive for bar length)
  chartData.push({ name: '- Total Nafas Costs', value: totalNafasOperationalCosts, offset: currentOffset - totalNafasOperationalCosts, labelValue: -totalNafasOperationalCosts, fill: 'var(--theme-danger)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (totalNafasOperationalCosts / nafasTotalGrossRevenue) * 100 : 0, isCost: true });
  
  // Net Lease Profit
  chartData.push({ name: '= Net Lease Profit', value: Math.abs(netLeaseProfit), offset: netLeaseProfit >= 0 ? 0 : netLeaseProfit, labelValue: netLeaseProfit, fill: netLeaseProfit >=0 ? 'var(--theme-success)' : 'var(--theme-danger)', percentOfTotalRevenue: nafasTotalGrossRevenue ? (netLeaseProfit / nafasTotalGrossRevenue) * 100 : 0, isTotal: true });

  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};
  
  let minX = 0, maxX = 0;
  chartData.forEach(item => {
    const barStart = item.offset;
    let barEnd;
    if (item.isCost) { 
        barEnd = item.offset - item.value;
        minX = Math.min(minX, barEnd); 
        maxX = Math.max(maxX, barStart); 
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


  const padding = (maxX - minX) * 0.1 || 100; 
  minX = Math.floor(minX - padding / 2 ); 
  maxX = Math.ceil(maxX + padding / 2);
  
  const CustomTooltipContent = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as WaterfallDataItem;
      return (
        <div className="p-2 rounded-md shadow-lg" style={{ backgroundColor: 'var(--theme-bg-card)', border: '1px solid var(--theme-border-primary)', color: 'var(--theme-text-primary)'}}>
          <p className="font-semibold text-sm">{data.name.replace(/^(\+|–|=)\s*/, '')}</p>
          <p className="text-xs" style={{color: data.fill}}>Value: {formatCurrencyVal(data.labelValue, currencySymbol, 2)}</p>
          {data.percentOfTotalRevenue !== undefined && <p className="text-xs" style={{color: 'var(--theme-text-secondary)'}}>% of Gross Revenue: {formatPercentageVal(data.percentOfTotalRevenue)}</p>}
        </div>
      );
    }
    return null;
  };

  const WaterfallLabelWithProps = (labelProps: LabelProps) => {
    // Casting payload to any to access custom properties like `payload` if not directly on LabelProps
    const extendedLabelProps = labelProps as CustomLabelProps;
    return <WaterfallCustomBarLabel {...extendedLabelProps} currencySymbol={currencySymbol} totalRevenueForPercentage={nafasTotalGrossRevenue} />;
  };

  return (
    <Card title="Lease Financial Flow (Nafas Perspective)">
      <ResponsiveContainer width="100%" height={chartData.length * 40 + 30}> 
        <BarChart layout="vertical" data={chartData} margin={{ top: 10, right: 30, left: 30, bottom: 5 }} barCategoryGap="15%">
          <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" horizontal={true} vertical={false}/>
          <XAxis type="number" tickFormatter={(value) => formatCurrencyVal(value, currencySymbol)} style={FONT_SETTINGS_AXIS} domain={[minX, maxX]} allowDataOverflow={true}/>
          <YAxis type="category" dataKey="name" style={FONT_SETTINGS_AXIS} width={110} interval={0} />
          <Tooltip content={<CustomTooltipContent />} cursor={{fill: 'rgba(0,0,0,0.03)'}}/>
          <Bar dataKey="offset" stackId="a" fill="transparent" stroke="none" />
          <Bar dataKey="value" stackId="a" radius={[2, 2, 2, 2]}>
            {chartData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.fill} />))}
            <LabelList dataKey="value" content={WaterfallLabelWithProps} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
};
