
import * as React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Label, ReferenceLine, TooltipProps } from 'recharts';
import { CalculatedCosts, Currency, LeasingPricingParams } from '../../types';
import { CURRENCY_OPTIONS } from '../../constants';
import { ValueType, NameType } from 'recharts/types/component/DefaultTooltipContent';

interface NafasLeaseCashFlowChartProps {
  costs: CalculatedCosts | null;
  currency: Currency;
  leasingParams: LeasingPricingParams;
}

interface ChartDataItem {
  year: number;
  cumulativeCashFlow: number;
  remainingLoanPrincipal?: number;
}

const formatTooltipValue = (value: number, currencySymbol: string) => `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

const CustomTooltip = (props: any) => {
  const { active, payload, label, currencySymbol } = props;
  if (active && payload && payload.length) {
    return (
      <div className="p-2 rounded-md shadow-lg bg-white border border-gray-200">
        <p className="font-semibold text-sm mb-1">{`Year: ${label}`}</p>
        {payload.map((pld: any) => (
          <p key={pld.dataKey as string} style={{ color: pld.color }} className="text-xs">
            {`${pld.name}: ${formatTooltipValue(pld.value as number, currencySymbol)}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const NafasLeaseCashFlowChart: React.FC<NafasLeaseCashFlowChartProps> = ({ costs, currency, leasingParams }) => {
  if (!costs || !leasingParams || !costs.yearlyLeasingClientBreakdown) {
    return (
      <div>
        <h4 className="text-lg font-semibold mb-2">Nafas Lease Cash Flow & Debt Recovery</h4>
        <div className="flex items-center justify-center h-[350px] bg-[color:var(--theme-bg-card-secondary)] rounded-lg">
            <p className="text-[color:var(--theme-text-tertiary)]">Data unavailable for chart.</p>
        </div>
      </div>
    );
  }

  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';
  const { leasingPeriodMonths } = leasingParams;
  const numberOfYears = Math.ceil(leasingPeriodMonths / 12);

  const chartData: ChartDataItem[] = [];

  const clientDownPayment = costs.downPaymentAmount || 0;
  const nafasHwCogs = costs.costOfGoodsSold || 0;
  const nafasBankLoanReceived = leasingParams.useNafasBankFinancing ? (costs.nafasBankLoanPrincipal || 0) : 0;
  const yearZeroCashFlow = clientDownPayment - nafasHwCogs + nafasBankLoanReceived;
  
  chartData.push({
    year: 0,
    cumulativeCashFlow: yearZeroCashFlow,
    remainingLoanPrincipal: leasingParams.useNafasBankFinancing ? (costs.nafasBankLoanPrincipal || 0) : undefined,
  });

  let currentCumulativeCashFlow = yearZeroCashFlow;

  for (let year = 1; year <= numberOfYears; year++) {
    const clientBreakdownForYear = costs.yearlyLeasingClientBreakdown?.find(item => item.year === year);
    const bankAmortizationForYear = costs.nafasBankLoanAmortizationSchedule?.find(item => item.year === year);

    const clientAnnualHwLeaseExTax = (clientBreakdownForYear?.principalRepaymentComponent || 0) + (clientBreakdownForYear?.annualInterestComponent || 0);
    const clientAnnualAgFeeExTax = clientBreakdownForYear?.annualSeparateAirGuardFeeClientExTax || 0;
    
    const nafasAnnualPaymentToBank = leasingParams.useNafasBankFinancing ? (bankAmortizationForYear?.totalPaymentToBankByNafas || 0) : 0;
    const nafasAnnualAirGuardOpEx = costs.calculatedAirGuardCostAnnual || 0;
    const nafasAnnualReferralFee = (costs.referralFeeAmount || 0) / numberOfYears;
    const nafasAnnualUninstallationCost = (year === numberOfYears) ? (costs.calculatedUninstallationCost || 0) : 0;

    const yearlyNetCashFlow = clientAnnualHwLeaseExTax + clientAnnualAgFeeExTax - nafasAnnualPaymentToBank - nafasAnnualAirGuardOpEx - nafasAnnualReferralFee - nafasAnnualUninstallationCost;
    currentCumulativeCashFlow += yearlyNetCashFlow;

    chartData.push({
      year,
      cumulativeCashFlow: currentCumulativeCashFlow,
      remainingLoanPrincipal: leasingParams.useNafasBankFinancing ? (bankAmortizationForYear?.endLoanPrincipal) : undefined,
    });
  }

  const FONT_SETTINGS_AXIS = { fontFamily: 'var(--font-primary)', fontSize: 10, fill: 'var(--theme-text-tertiary)'};
  
  const formatCurrencyForAxis = (value: number) => {
     if (value === 0) return `${currencySymbol}0`;
     if (Math.abs(value) >= 1000000) return `${currencySymbol}${(value/1000000).toFixed(value % 1000000 === 0 ? 0 : 1)}M`;
     if (Math.abs(value) >= 1000) return `${currencySymbol}${(value/1000).toFixed(value % 1000 === 0 ? 0 : 1)}K`;
     return `${currencySymbol}${value.toFixed(0)}`;
  };

  const allCashFlowValues = chartData.map(d => d.cumulativeCashFlow);
  if (leasingParams.useNafasBankFinancing) {
    chartData.forEach(d => {
      if (d.remainingLoanPrincipal !== undefined) allCashFlowValues.push(d.remainingLoanPrincipal);
    });
  }
  const minY = Math.min(0, ...allCashFlowValues.filter(v => !isNaN(v)));
  const maxY = Math.max(0, ...allCashFlowValues.filter(v => !isNaN(v)));
  const padding = Math.max(Math.abs(maxY) * 0.1, Math.abs(minY) * 0.1, 100);
  
  const yAxisDomain: [number | string, number | string] = [
    isNaN(minY) ? 'auto' : Math.floor(minY - padding),
    isNaN(maxY) ? 'auto' : Math.ceil(maxY + padding)
  ];


  return (
    <div>
        <h4 className="text-lg font-semibold mb-2">Nafas Lease Cash Flow & Debt Recovery (Annual)</h4>
        <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 20, left: 25, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" />
                <XAxis dataKey="year" type="number" domain={[0, numberOfYears]} style={FONT_SETTINGS_AXIS} tickFormatter={(tick) => tick.toString()}>
                    <Label value="Year" offset={-15} position="insideBottom" fill={FONT_SETTINGS_AXIS.fill} fontSize={11} />
                </XAxis>
                <YAxis 
                    yAxisId="left" 
                    orientation="left" 
                    style={FONT_SETTINGS_AXIS} 
                    tickFormatter={formatCurrencyForAxis} 
                    domain={yAxisDomain}
                    allowDataOverflow={true}
                >
                    <Label value={`Cumulative Value (${currencySymbol})`} angle={-90} position="insideLeft" style={{ textAnchor: 'middle', fill: FONT_SETTINGS_AXIS.fill, fontSize: 11 }} offset={-20}/>
                </YAxis>
                {leasingParams.useNafasBankFinancing && (
                    <YAxis 
                        yAxisId="right" 
                        orientation="right" 
                        style={FONT_SETTINGS_AXIS} 
                        tickFormatter={formatCurrencyForAxis} 
                        domain={yAxisDomain}
                        allowDataOverflow={true}
                    >
                        <Label value={`Loan Principal (${currencySymbol})`} angle={90} position="insideRight" style={{ textAnchor: 'middle', fill: FONT_SETTINGS_AXIS.fill, fontSize: 11 }} offset={-15}/>
                    </YAxis>
                )}
                <Tooltip content={<CustomTooltip currencySymbol={currencySymbol} />} cursor={{ stroke: 'var(--theme-secondary-blue)', strokeWidth: 1, strokeDasharray: '3 3' }} />
                <Legend wrapperStyle={{ ...FONT_SETTINGS_AXIS, bottom: -5, fontSize:11 }} formatter={(value, entry) => <span style={{color:entry.color || '#000000'}}>{value}</span>}/>
                <Line yAxisId="left" type="monotone" dataKey="cumulativeCashFlow" name="Nafas Cumulative Cash Flow" stroke="var(--theme-primary-blue)" strokeWidth={2.5} dot={{ r: 4, fill:'var(--theme-primary-blue)', strokeWidth:1, stroke: 'var(--theme-bg-card)' }} activeDot={{ r: 5 }} />
                {leasingParams.useNafasBankFinancing && (
                    <Line yAxisId={leasingParams.useNafasBankFinancing ? "right" : "left"} type="monotone" dataKey="remainingLoanPrincipal" name="Remaining Bank Loan Principal" stroke="var(--theme-danger)" strokeWidth={2} dot={{ r: 4, fill:'var(--theme-danger)', strokeWidth:1, stroke: 'var(--theme-bg-card)' }} activeDot={{ r: 5 }} connectNulls={false} />
                )}
                </LineChart>
            </ResponsiveContainer>
        </div>
        <p className="text-xs text-center mt-2 text-[color:var(--theme-text-tertiary)]">
            Cumulative Cash Flow for Nafas: Year 0 starts with (Client Down Payment - Nafas Hardware COGS + Nafas Bank Loan Received). Subsequent years add net operational cash flow.
        </p>
    </div>
  );
};
