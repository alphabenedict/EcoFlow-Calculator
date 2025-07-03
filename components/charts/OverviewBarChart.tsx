import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CalculatedCosts } from '../../types';

interface OverviewBarChartProps {
  costs: CalculatedCosts | null;
  modelType: 'directPurchase' | 'subscription' | 'leasing' | 'bankLeasing';
}

const BAR_CHART_COLORS = {
  COGS: 'var(--theme-primary-blue)',
  GM: 'var(--theme-success)',
  Tax: 'var(--theme-text-tertiary)',
  Referral: 'var(--theme-warning)',
};

export const OverviewBarChart: React.FC<OverviewBarChartProps> = ({ costs, modelType }) => {
  if (!costs) {
    return (
      <div>
        <h4 className="text-lg font-semibold mb-2">Pricing Overview (%)</h4>
        <div className="flex items-center justify-center h-[300px] bg-[color:var(--theme-bg-card-secondary)] rounded-lg">
            <p className="text-[color:var(--theme-text-tertiary)]">No data to display chart.</p>
        </div>
      </div>
    );
  }
  
  let data: any[] = [];
  let note = "";
  let baseValueName = "";
  let cogsValue = 0, gmValue = 0, taxValue = 0, referralValue = 0;


  if (modelType === 'directPurchase') {
    baseValueName = "Final Selling Price";
    const finalSellingPrice = costs.finalSellingPrice || 0;
    const totalDirectCosts = costs.costOfGoodsSold || 0; 
    
    cogsValue = finalSellingPrice > 0 ? (totalDirectCosts / finalSellingPrice) * 100 : 0;
    gmValue = costs.grossMarginPercentage !== undefined ? costs.grossMarginPercentage : 0;
    taxValue = finalSellingPrice > 0 && costs.taxAmount ? (costs.taxAmount / finalSellingPrice) * 100 : 0;
    referralValue = costs.originalSellingPrice && costs.originalSellingPrice > 0 && costs.referralFeeAmount ? (costs.referralFeeAmount / costs.originalSellingPrice) * 100 : 0;
    note = `* COGS, GM, Tax are % of Final Selling Price. Referral is % of Original Selling Price.`;
  } else if (modelType === 'bankLeasing') {
    baseValueName = "Sale Price to Bank";
    const salePriceToBank = costs.finalSellingPrice || 0; 
    const mespCOGS = costs.costOfGoodsSold || 0;

    cogsValue = salePriceToBank > 0 ? (mespCOGS / salePriceToBank) * 100 : 0;
    gmValue = costs.grossMarginPercentage !== undefined ? costs.grossMarginPercentage : 0; 
    taxValue = salePriceToBank > 0 && costs.taxAmount ? (costs.taxAmount / salePriceToBank) * 100 : 0; 
    referralValue = salePriceToBank > 0 && costs.referralFeeAmount ? (costs.referralFeeAmount / salePriceToBank) * 100 : 0; 
    note = `* COGS, GM, Tax, Referral are % of Nafas's Sale Price to Bank.`;
  }
  else { // Subscription or In-House Leasing
    baseValueName = "Final Monthly Price";
    const baseForPercentage = costs.finalSellingPrice || costs.monthlySubscriptionPrice || costs.monthlyLeasePayment || 1; 
    const originalMonthlyPrice = costs.originalSellingPrice || baseForPercentage; 
    
    taxValue = baseForPercentage > 0 && costs.breakdown.tax ? (costs.breakdown.tax / baseForPercentage) * 100 : 0;
    referralValue = originalMonthlyPrice > 0 && costs.breakdown.referralFee ? (costs.breakdown.referralFee / originalMonthlyPrice) * 100 : 0;
    
    if (modelType === 'subscription') {
      gmValue = costs.calculatedSubscriptionGM !== undefined ? costs.calculatedSubscriptionGM : 
                (baseForPercentage > 0 && costs.breakdown.gmForChart ? (costs.breakdown.gmForChart / baseForPercentage) * 100 : 0);
      cogsValue = baseForPercentage > 0 && costs.breakdown.cogsForChart ? (costs.breakdown.cogsForChart / baseForPercentage) * 100 : 0;
      note = `* COGS (Amort. HW + AirGuard), GM, Tax are % of Final Monthly Price. Referral is % of Original Monthly Price.`;
    } else { // Leasing (In-House)
      gmValue = costs.calculatedLeaseGM !== undefined ? costs.calculatedLeaseGM :
                (baseForPercentage > 0 && costs.breakdown.gmForChart ? (costs.breakdown.gmForChart / baseForPercentage) * 100 : 0);
      cogsValue = baseForPercentage > 0 && costs.breakdown.cogsForChart ? (costs.breakdown.cogsForChart / baseForPercentage) * 100 : 0;
      note = `* COGS (Amort. HW), GM, Tax are % of Final Monthly Price. Referral is % of Original Monthly Price.`;
    }
  }

  data = [
    { name: 'Overview', 
      COGS: parseFloat(cogsValue.toFixed(1)), 
      GM: parseFloat(gmValue.toFixed(1)) > 0 ? parseFloat(gmValue.toFixed(1)) : 0, 
      Tax: parseFloat(taxValue.toFixed(1)), 
      Referral: parseFloat(referralValue.toFixed(1)),
    },
  ];

  if (data.length === 0 || data.every(d => d.COGS === 0 && d.GM === 0 && d.Tax === 0 && d.Referral === 0)) {
     return (
        <div>
            <h4 className="text-lg font-semibold mb-2">Pricing Overview (%)</h4>
            <div className="flex items-center justify-center h-[300px] bg-[color:var(--theme-bg-card-secondary)] rounded-lg">
                <p className="text-[color:var(--theme-text-tertiary)]">No data or all values are zero.</p>
            </div>
        </div>
    );
  }

  return (
    <div>
      <h4 className="text-lg font-semibold mb-2">Pricing Overview (%)</h4>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 30, bottom: 25 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border-secondary)" />
            <XAxis 
                type="number" 
                stroke="var(--theme-text-tertiary)" 
                tick={{ fill: 'var(--theme-text-tertiary)', fontSize: 10, fontFamily: 'var(--font-primary)' }}
                tickFormatter={(value) => `${value}%`} 
            />
            <YAxis 
                type="category" dataKey="name" 
                stroke="var(--theme-text-tertiary)" 
                tick={{ fill: 'var(--theme-text-tertiary)', fontSize: 10, fontFamily: 'var(--font-primary)' }}
                hide 
            />
            <Tooltip 
                formatter={(value: number) => `${value.toFixed(1)}%`}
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
                formatter={(value, entry) => <span style={{ color: `var(${entry.color})` }}>{value}</span>}
            />
            <Bar dataKey="COGS" stackId="a" fill={BAR_CHART_COLORS.COGS} name={`COGS (% of ${baseValueName})`} />
            <Bar dataKey="GM" stackId="a" fill={BAR_CHART_COLORS.GM} name={`Gross Margin (% of ${baseValueName})`} />
            <Bar dataKey="Tax" fill={BAR_CHART_COLORS.Tax} name={`Tax (% of ${baseValueName})`} />
            <Bar dataKey="Referral" fill={BAR_CHART_COLORS.Referral} name={`Referral Fee (% of ${modelType === 'directPurchase' ? 'Original Selling Price' : (modelType === 'bankLeasing' ? 'Sale Price to Bank' : 'Original Monthly Price')})`} />
            </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs mt-2 text-[color:var(--theme-text-tertiary)]">{note}</p>
    </div>
  );
};