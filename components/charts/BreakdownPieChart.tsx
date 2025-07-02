
import React, { useCallback } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CalculatedCosts, Currency } from '../../types';
import { CURRENCY_OPTIONS } from '../../constants';

interface BreakdownPieChartProps {
  costs: CalculatedCosts | null;
  currency: Currency; 
  modelType: 'directPurchase' | 'subscription' | 'leasing' | 'bankLeasing';
}

const CHART_COLORS = ['#3B82F6', '#60A5FA', '#22C55E', '#0EA5E9', '#A8A29E', '#F59E0B', '#EAB308']; 

export const BreakdownPieChart: React.FC<BreakdownPieChartProps> = ({ costs, currency, modelType }) => {
  if (!costs) {
    return (
      <div>
        <h4 className="text-lg font-semibold mb-2">Cost Composition</h4>
        <div className="flex items-center justify-center h-[300px] bg-[color:var(--theme-bg-card-secondary)] rounded-lg">
            <p className="text-[color:var(--theme-text-tertiary)]">No data to display chart.</p>
        </div>
      </div>
    );
  }

  const netMaterialCost = costs.totalMaterialCost - (costs.discountAmount || 0);
  let data: { name: string; value: number }[] = [];
  let chartTitle = "Cost Composition (of Selling Price)";

  if (modelType === 'bankLeasing') {
    chartTitle = "Composition of Sale Price to Bank";
    data = [
      { name: 'Net Material (Nafas Cost)', value: Math.max(0, netMaterialCost) },
      { name: 'Shipping (Nafas Cost)', value: Math.max(0, costs.breakdown.shipping) },
      { name: 'Installation (Nafas Cost)', value: Math.max(0, costs.breakdown.installation) },
      { name: 'Referral Fee (Nafas Cost)', value: Math.max(0, costs.referralFeeAmount) },
      { name: 'Nafas Profit', value: Math.max(0, costs.grossProfitAmount || 0) },
    ].filter(item => item.value > 0);
  } else if (modelType === 'subscription' || modelType === 'leasing') {
     chartTitle = "Cost Composition (of Monthly Price Base)";
     const monthlyCOGSForChart = costs.breakdown.cogsForChart || 0;
     const monthlyGMForChart = costs.breakdown.gmForChart || 0; 
     const monthlyTax = costs.breakdown.tax || 0; 
     const monthlyReferral = costs.breakdown.referralFee || 0; 
      data = [
        { name: 'Monthly COGS (Amort. HW + AirGuard)', value: Math.max(0, monthlyCOGSForChart) },
        { name: 'Monthly GM Component', value: Math.max(0, monthlyGMForChart) },
        { name: 'Monthly Tax Component', value: Math.max(0, monthlyTax) },
        { name: 'Monthly Referral Fee Component', value: Math.max(0, monthlyReferral) },
      ].filter(item => item.value > 0);
  }
  else { // Direct Purchase
    data = [
        { name: 'Net Material Cost', value: Math.max(0, netMaterialCost) },
        { name: 'Shipping Cost', value: Math.max(0, costs.breakdown.shipping) },
        { name: 'Installation Cost', value: Math.max(0, costs.breakdown.installation) },
        { name: 'Referral Fee', value: Math.max(0, costs.referralFeeAmount) }, 
        { name: 'Nafas Gross Profit', value: Math.max(0, costs.grossProfitAmount || 0) } 
    ].filter(item => item.value > 0);
  }


  if (data.length === 0 || data.every(d => d.value === 0)) { 
     return (
      <div>
        <h4 className="text-lg font-semibold mb-2">{chartTitle}</h4>
        <div className="flex items-center justify-center h-[300px] bg-[color:var(--theme-bg-card-secondary)] rounded-lg">
            <p className="text-[color:var(--theme-text-tertiary)]">All cost components are zero or negative.</p>
        </div>
      </div>
    );
  }
  
  const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
  const currencySymbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';

  const PieLabelRenderer = useCallback((props: any) => {
    const { name, percent, x, y, cx } = props;
    if (percent < 0.05) return null; // Don't render for very small slices
    return (
      <text 
        x={x} y={y} 
        fill={'var(--theme-text-primary)'} 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central" 
        fontSize="10px"
        fontFamily="var(--font-primary)"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  }, []);

  return (
    <div>
      <h4 className="text-lg font-semibold mb-2">{chartTitle}</h4>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
            <PieChart>
            <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={'85%'}
                innerRadius={'45%'}
                fill="#8884d8"
                dataKey="value"
                label={PieLabelRenderer}
            >
                {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} stroke="var(--theme-bg-card)" strokeWidth={2} />
                ))}
            </Pie>
            <Tooltip
                formatter={(value: number) => `${currencySymbol}${value.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
                contentStyle={{ 
                backgroundColor: 'var(--theme-bg-card)',
                border: '1px solid var(--theme-border-primary)', 
                borderRadius: '8px', 
                color: 'var(--theme-text-primary)',
                fontFamily: 'var(--font-primary)',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                }}
                itemStyle={{ color: 'var(--theme-text-primary)' }}
                cursor={{ fill: 'rgba(0,0,0,0.05)' }}
            />
            <Legend 
                wrapperStyle={{ color: 'var(--theme-text-tertiary)', fontFamily: 'var(--font-primary)', fontSize: '11px', paddingTop: '10px' }} 
                formatter={(value, entry) => <span style={{ color: entry.color }}>{value}</span>}
            />
            </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};