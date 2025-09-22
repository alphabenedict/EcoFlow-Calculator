

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ReportData, Currency, CalculatedCosts, EnvironmentalImpactParams, EnvironmentalImpactResults, AHUDetail, GroundingChunk, LeasingPricingParams, BuildingType, SDGEquivalencies, YearlySubscriptionBreakdownItem, YearlyLeasingClientPaymentItem, NafasBankLoanAmortizationItem, Product, ProductQuantity, TcoAnalysisResults } from '../types';
import { CURRENCY_OPTIONS, EXISTING_FILTER_OPTIONS, EFFECTIVE_SDG_EQUIVALENCY_FACTORS, BUILDING_TYPE_OPTIONS } from '../constants';
import { getPriceForQuantity } from './pricingService';


// CONFIGURATION
export const PAGE_MARGIN_TOP = 20;
const PAGE_MARGIN_BOTTOM = 20; 
export const PAGE_MARGIN_LEFT = 14;
const PAGE_MARGIN_RIGHT = 14;
const CONTENT_WIDTH = 210 - PAGE_MARGIN_LEFT - PAGE_MARGIN_RIGHT; // A4 width is 210mm
const MAX_Y_CONTENT = 297 - PAGE_MARGIN_BOTTOM; // A4 height is 297mm

const BRAND_BLUE = '#2563eb';
const TEXT_COLOR_DARK = '#111827';
const TEXT_COLOR_MEDIUM = '#374151';
const TEXT_COLOR_LIGHT = '#6b7280';
const BORDER_COLOR_LIGHT = '#e5e7eb';
const BACKGROUND_LIGHT_GREY = '#f8f9fa';

const LINE_HEIGHT_NORMAL_TEXT = 4.5;
const SECTION_SPACING = 10;

// PAGE MANAGEMENT
let currentPage = 1;
let totalPages = 1;

export const resetPageCounters = () => { currentPage = 1; totalPages = 1; };
export const incrementPageCount = () => { currentPage++; totalPages++; };
export const getCurrentPage = () => currentPage;
export const setCurrentPage = (page: number) => { currentPage = page; };
export const getTotalPages = () => totalPages;

// HELPER FUNCTIONS
export const addPageHeader = (doc: jsPDF, reportTitle: string) => {
    if (currentPage === 1) return; // No header on title page
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(TEXT_COLOR_LIGHT);
    doc.text(reportTitle, PAGE_MARGIN_LEFT, PAGE_MARGIN_TOP - 10);
    doc.setLineWidth(0.2);
    doc.setDrawColor(BORDER_COLOR_LIGHT);
    doc.line(PAGE_MARGIN_LEFT, PAGE_MARGIN_TOP - 7, PAGE_MARGIN_LEFT + CONTENT_WIDTH, PAGE_MARGIN_TOP - 7);
};

export const addPageFooter = (doc: jsPDF, totalPageNum: number) => {
    const pageNumText = `Page ${currentPage} of ${totalPageNum}`;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(TEXT_COLOR_LIGHT);
    doc.text("Nafas Confidential", PAGE_MARGIN_LEFT, doc.internal.pageSize.getHeight() - (PAGE_MARGIN_BOTTOM / 2));
    doc.text(pageNumText, doc.internal.pageSize.getWidth() - PAGE_MARGIN_RIGHT, doc.internal.pageSize.getHeight() - (PAGE_MARGIN_BOTTOM / 2), { align: 'right' });
};

const checkAndAddPage = (doc: jsPDF, yPos: number, requiredSpace: number, reportTitle: string, isDryRun: boolean, totalPageNum: number): number => {
    if (yPos + requiredSpace > MAX_Y_CONTENT) {
        if (!isDryRun) addPageFooter(doc, totalPageNum); 
        doc.addPage();
        currentPage++;
        if(isDryRun) totalPages++;
        if (!isDryRun) addPageHeader(doc, reportTitle);
        return PAGE_MARGIN_TOP;
    }
    return yPos;
};

const formatCurrencyForPdf = (value: number | undefined, currency: Currency, digits = 0): string => {
    if (value === undefined || value === null || isNaN(value)) return 'N/A';
    const symbol = CURRENCY_OPTIONS.find(c => c.value === currency)?.label.split(' ')[1] || '$';
    const formatted = Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    return value < 0 ? `(${symbol}${formatted})` : `${symbol}${formatted}`;
};

const formatNumberForPdf = (value: number | undefined, digits = 0, unit = ''): string => {
    if (value === undefined || value === null || isNaN(value)) return 'N/A';
    return `${value.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })}${unit}`;
};

const formatPercentageForPdf = (value: number | undefined): string => {
    if (value === undefined || value === null || isNaN(value)) return 'N/A';
    return `${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
};

const addSectionTitle = (doc: jsPDF, title: string, yPos: number, sectionCounter?: number, reportTitle?: string, isDryRun?: boolean, totalPages?: number): number => {
    yPos = checkAndAddPage(doc, yPos, 15, reportTitle || "", isDryRun || false, totalPages || 1);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(BRAND_BLUE);
    const fullTitle = sectionCounter ? `${sectionCounter}. ${title}` : title;
    doc.text(fullTitle, PAGE_MARGIN_LEFT, yPos);
    doc.setLineWidth(0.3);
    doc.setDrawColor(BRAND_BLUE);
    doc.line(PAGE_MARGIN_LEFT, yPos + 2, PAGE_MARGIN_LEFT + 30, yPos + 2);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(TEXT_COLOR_DARK);
    return yPos + 10;
};

const addSubTitle = (doc: jsPDF, title: string, yPos: number, reportTitle: string, isDryRun: boolean, totalPages: number): number => {
    yPos = checkAndAddPage(doc, yPos, 10, reportTitle, isDryRun, totalPages);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(TEXT_COLOR_DARK);
    doc.text(title, PAGE_MARGIN_LEFT, yPos);
    return yPos + 6;
};

const autoTableHook = (isDryRun: boolean, reportTitle: string, totalPageCount: number) => {
    return (data: any) => {
        if (data.pageNumber > currentPage) {
            if (!isDryRun) addPageFooter(data.doc, totalPageCount);
            setCurrentPage(data.pageNumber);
            if(isDryRun) totalPages++;
            if (!isDryRun) addPageHeader(data.doc, reportTitle);
        }
    };
};

const calculatePdfAnnualOperationalSavings = (data: ReportData): { value: number, perspective: string } => {
    const tco = data.tcoAnalysisResults;
    if (!tco || !tco.projection.data || tco.projection.data.length < 2) return { value: 0, perspective: 'N/A' };

    const year2ExistingCost = tco.projection.data[1].existing.total;
    
    // Prioritize DP, then Lease, then Sub
    if (data.directPurchaseResults) {
        const year2NafasCost = tco.projection.data[1].dp.total;
        return { value: year2ExistingCost - year2NafasCost, perspective: 'vs Direct Purchase' };
    }
    if (data.leasingResults) {
        const year2NafasCost = tco.projection.data[1].lease.total;
        return { value: year2ExistingCost - year2NafasCost, perspective: 'vs Financing Lease' };
    }
    if (data.subscriptionResults) {
        const year2NafasCost = tco.projection.data[1].sub.total;
        return { value: year2ExistingCost - year2NafasCost, perspective: 'vs Subscription' };
    }

    return { value: 0, perspective: 'N/A' };
};


// SECTION RENDERERS
export const addTitlePage = (doc: jsPDF, data: ReportData) => {
    doc.setFillColor(BACKGROUND_LIGHT_GREY);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight(), 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(26);
    doc.setTextColor(BRAND_BLUE);
    doc.text(data.projectName, doc.internal.pageSize.getWidth() / 2, 100, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(16);
    doc.setTextColor(TEXT_COLOR_DARK);
    doc.text("Strategic Pricing & Impact Analysis", doc.internal.pageSize.getWidth() / 2, 115, { align: 'center' });
    doc.setFontSize(12);
    doc.setTextColor(TEXT_COLOR_MEDIUM);
    doc.text("Prepared for Nafas Leadership", doc.internal.pageSize.getWidth() / 2, 135, { align: 'center' });
    doc.setFontSize(10);
    doc.setTextColor(TEXT_COLOR_LIGHT);
    doc.text(`Report Date: ${data.generationDate}`, doc.internal.pageSize.getWidth() / 2, 150, { align: 'center' });
};

export const renderAiRecommendationSection = (doc: jsPDF, data: ReportData, yPos: number, sectionCounter: number, reportTitle: string, isDryRun: boolean, totalPages: number): number => {
    if (!data.aiRecommendationContent) return yPos;
    yPos = addSectionTitle(doc, "AI-Generated Strategic Recommendation", yPos, sectionCounter, reportTitle, isDryRun, totalPages);
    doc.setFontSize(10);
    doc.setTextColor(TEXT_COLOR_MEDIUM);
    const lines = doc.splitTextToSize(data.aiRecommendationContent, CONTENT_WIDTH);
    lines.forEach((line: string) => {
        yPos = checkAndAddPage(doc, yPos, LINE_HEIGHT_NORMAL_TEXT, reportTitle, isDryRun, totalPages);
        if (!isDryRun) doc.text(line, PAGE_MARGIN_LEFT, yPos);
        yPos += LINE_HEIGHT_NORMAL_TEXT;
    });
    return yPos + SECTION_SPACING;
};

export const renderInputsSection = (doc: jsPDF, data: ReportData, yPos: number, sectionCounter: number, reportTitle: string, isDryRun: boolean, totalPages: number): number => {
    yPos = addSectionTitle(doc, "Project Input Parameters", yPos, sectionCounter, reportTitle, isDryRun, totalPages);
    const hook = autoTableHook(isDryRun, reportTitle, totalPages);
    
    yPos = addSubTitle(doc, "Product Quote Details", yPos, reportTitle, isDryRun, totalPages);
    const productTableData = data.productQuantities.map(pq => {
        const product = data.allProducts.find(p => p.id === pq.productId);
        return [product?.name || 'N/A', pq.quantity.toString(), product?.unit || 'N/A'];
    });
    autoTable(doc, { startY: yPos, head: [['Product Name', 'Quantity', 'Unit']], body: productTableData, theme: 'grid', headStyles: { fillColor: BRAND_BLUE }, didDrawPage: hook });
    yPos = (doc as any).lastAutoTable.finalY + 7;

    yPos = addSubTitle(doc, "Global Financial & Service Parameters", yPos, reportTitle, isDryRun, totalPages);
    const globalParamsData = [
        ['Currency', data.commonFinancialParams.currency],
        ['Ship To Destination', data.commonFinancialParams.shipToDestination],
        ['Incoterm', data.commonFinancialParams.incoterm],
        ['Total CBM', formatNumberForPdf(data.calculatedShippingDetails.totalCBM, 3)],
        ['Shipping Cost', `${formatCurrencyForPdf(data.calculatedShippingDetails.finalShippingCost, data.currency)} ${data.calculatedShippingDetails.wasCustomShippingCost ? '(Custom)' : ''}`],
        ['Installation Service', data.commonFinancialParams.optOutInstallationCost ? 'Opted Out' : 'Included'],
        ['AirGuard Service', data.commonFinancialParams.optOutAirGuardCost ? 'Opted Out' : 'Included'],
        ['Uninstallation Service', data.commonFinancialParams.optOutUninstallationCost ? 'Opted Out' : 'Included'],
    ];
    autoTable(doc, { startY: yPos, head: [['Parameter', 'Value']], body: globalParamsData, theme: 'grid', headStyles: { fillColor: BRAND_BLUE }, didDrawPage: hook });
    yPos = (doc as any).lastAutoTable.finalY + 7;

    yPos = addSubTitle(doc, "Pricing Model Parameters", yPos, reportTitle, isDryRun, totalPages);
    
    const headerRowStyle = {
        fillColor: BRAND_BLUE,
        textColor: '#ffffff',
// FIX: Removed `as const` from fontStyle to fix TypeScript error.
        fontStyle: 'bold',
        halign: 'center' as const,
    };

    const allInputsBody: any[] = [];

    // Direct Purchase
    allInputsBody.push([{ content: 'Direct Purchase', colSpan: 2, styles: headerRowStyle }]);
    allInputsBody.push(
        ['Selling Price Discount', formatPercentageForPdf(data.directPurchaseInputs.sellingPriceDiscountPercentage)],
        ['Referral Fee', formatPercentageForPdf(data.directPurchaseInputs.referralFeePercentage)],
        ['Material Discount', formatPercentageForPdf(data.directPurchaseInputs.materialDiscountPercentage)],
        ['Target GM', formatPercentageForPdf(data.directPurchaseInputs.targetGM)],
        ['COGS Includes', [
            data.directPurchaseInputs.includeShippingInCOGS && 'Shipping',
            data.directPurchaseInputs.includeInstallationInCOGS && 'Installation',
            data.directPurchaseInputs.includeFirstYearAirGuardInCOGS && '1yr AirGuard',
            data.directPurchaseInputs.includeUninstallationInCOGS && 'Uninstallation'
        ].filter(Boolean).join(', ') || 'None']
    );

    // Subscription
    allInputsBody.push([{ content: 'Subscription', colSpan: 2, styles: headerRowStyle }]);
    allInputsBody.push(
        ['Period', `${data.subscriptionInputs.periodMonths} mos`],
        ['Pricing Driver', data.subscriptionInputs.pricingDriver || 'N/A'],
        ['Target Payback/GM', data.subscriptionInputs.pricingDriver === 'gm' ? formatPercentageForPdf(data.subscriptionInputs.targetGM) : `${data.subscriptionInputs.targetPaybackPeriod} mos`],
        ['Discount', formatPercentageForPdf(data.subscriptionInputs.sellingPriceDiscountPercentage)],
        ['Referral Fee', formatPercentageForPdf(data.subscriptionInputs.referralFeePercentage)]
    );
    
    // Financing Lease
    allInputsBody.push([{ content: 'Financing Lease', colSpan: 2, styles: headerRowStyle }]);
    const buildingTypeLabel = BUILDING_TYPE_OPTIONS.find(b => b.value === data.leasingInputs.buildingType)?.label || data.leasingInputs.buildingType;
    const leaseInputs = [
        ['Building Type', buildingTypeLabel],
        ['Period (Client Lease)', `${data.leasingInputs.periodMonths} mos`],
        ['Down Payment', formatPercentageForPdf(data.leasingInputs.downPaymentPercentage)],
        ['Nafas Interest to Client (% Ann.)', formatPercentageForPdf(data.leasingInputs.interestRateAnnual)],
        ['Residual Value', formatPercentageForPdf(data.leasingInputs.residualValuePercentage)],
        ['AirGuard Bundled in Lease', data.leasingInputs.bundleAirGuardInLease ? 'Yes' : 'No'],
        ['Override Selling Price', data.leasingInputs.useOverrideSellingPrice ? `Yes (${formatCurrencyForPdf(data.leasingInputs.overrideSellingPrice || 0, data.currency, 0)})` : 'No'],
        ['Use Nafas Bank Financing', data.leasingInputs.useNafasBankFinancing ? 'Yes' : 'No']
    ];
    if (data.leasingInputs.useNafasBankFinancing) {
        leaseInputs.push(
          ['Nafas Bank Interest (% Ann.)', formatPercentageForPdf(data.leasingInputs.nafasBankInterestRateAnnual)],
          ['Nafas Bank Loan Period', `${data.leasingInputs.nafasBankLoanPeriodMonths} mos`],
          ['Include Shipping in Loan', data.leasingInputs.includeShippingInNafasBankLoan ? 'Yes' : 'No']
        );
    }
    allInputsBody.push(...leaseInputs);

    // AirGuard Only
    if (data.airguardOnlyInputs) {
        allInputsBody.push([{ content: 'AirGuard Service Only', colSpan: 2, styles: headerRowStyle }]);
        allInputsBody.push(
            ['Period', `${data.airguardOnlyInputs.periodYears} yrs`],
            ['Discount', formatPercentageForPdf(data.airguardOnlyInputs.sellingPriceDiscountPercentage)],
            ['Referral Fee', formatPercentageForPdf(data.airguardOnlyInputs.referralFeePercentage)]
        );
    }

    autoTable(doc, {
        startY: yPos,
        body: allInputsBody,
        theme: 'grid',
        columnStyles: { 0: { fontStyle: 'bold', textColor: TEXT_COLOR_DARK } },
        didDrawPage: hook
    });
    yPos = (doc as any).lastAutoTable.finalY + 5;

    return yPos + SECTION_SPACING;
};

const renderDetailedMaterialCostTable = (doc: jsPDF, yPos: number, title: string, data: ReportData, costs: CalculatedCosts, modelType: 'directPurchase' | 'subscription' | 'leasing', reportTitle: string, hook: (data: any) => void) => {
    yPos = addSubTitle(doc, title, yPos, reportTitle, false, totalPages);
    const { currency, productQuantities, allProducts } = data;
    const items = productQuantities.filter(pq => pq.quantity > 0).map(pq => {
        const product = allProducts.find(p => p.id === pq.productId);
        if(!product) return null;
        const unitCost = getPriceForQuantity(product, pq.quantity, currency);
        const totalCost = unitCost * pq.quantity;
        return [ product.name, pq.quantity, formatCurrencyForPdf(unitCost, currency), formatCurrencyForPdf(totalCost, currency) ];
    }).filter(Boolean);
    
    const totalMaterialCost = costs.breakdown.material || 0;
    
    autoTable(doc, {
        startY: yPos,
        head: [['Product', 'Qty', 'Unit Cost', 'Total Cost']],
        body: items as any,
        foot: [['Total Material Cost (Nafas)', '', '', formatCurrencyForPdf(totalMaterialCost, currency)]],
        theme: 'grid',
        headStyles: { fillColor: BRAND_BLUE },
// FIX: Removed `as const` from fontStyle to fix TypeScript error.
        footStyles: { fillColor: BACKGROUND_LIGHT_GREY, textColor: TEXT_COLOR_DARK, fontStyle: 'bold' },
        didDrawPage: hook,
    });
    
    return (doc as any).lastAutoTable.finalY + 7;
}

export const renderFinancialResultsSection = (doc: jsPDF, data: ReportData, yPos: number, sectionCounter: number, reportTitle: string, isDryRun: boolean, totalPages: number): number => {
    yPos = addSectionTitle(doc, "Financial Analysis", yPos, sectionCounter, reportTitle, isDryRun, totalPages);
    const hook = autoTableHook(isDryRun, reportTitle, totalPages);
    const { currency } = data;

    yPos = addSubTitle(doc, "High-Level Financial Summary", yPos, reportTitle, isDryRun, totalPages);
    const summaryData = [
        data.directPurchaseResults, data.leasingResults, data.subscriptionResults, data.airguardOnlyResults,
    ].filter(Boolean).map(d => {
        const costs = d as CalculatedCosts;
        let modelName = 'Direct Purchase', finalPrice = costs.finalSellingPrice, profit = costs.grossProfitAmount, gm = costs.grossMarginPercentage;
        if(costs.monthlyLeasePayment) { modelName = 'Financing Lease'; finalPrice = costs.totalRevenueWithInterest; profit = costs.leaseProfit; gm = costs.calculatedLeaseGM; }
        else if (costs.monthlySubscriptionPrice) { modelName = 'Subscription'; finalPrice = costs.totalSubscriptionRevenue; profit = costs.subscriptionProfit; gm = costs.calculatedSubscriptionGM; }
        else if (costs.monthlyServicePrice) { modelName = 'AirGuard Only'; finalPrice = costs.totalTermPrice; profit = costs.grossProfitAmount; gm = 0; }
        
        return [ modelName, formatCurrencyForPdf(finalPrice, currency, 0), formatCurrencyForPdf(profit, currency, 0), formatPercentageForPdf(gm) ];
    });
    autoTable(doc, { startY: yPos, head: [['Model', 'Final Price/Total Revenue', 'Net Profit', 'Gross Margin (%)']], body: summaryData, theme: 'grid', headStyles: { fillColor: BRAND_BLUE }, didDrawPage: hook });
    yPos = (doc as any).lastAutoTable.finalY + 7;

    // Direct Purchase
    if(data.directPurchaseResults) {
        yPos = addSubTitle(doc, "Direct Purchase - Detailed Breakdown", yPos, reportTitle, isDryRun, totalPages);
        const dp = data.directPurchaseResults;
// FIX: Removed `as const` from fontStyle to fix TypeScript error.
        const dpData = [
            ['Net Material Cost', formatCurrencyForPdf(dp.breakdown.material, currency)],
            ['Supplier Material Discount', formatCurrencyForPdf(dp.discountAmount, currency)],
            ['Shipping', formatCurrencyForPdf(dp.breakdown.shipping, currency)],
            ['Installation', formatCurrencyForPdf(dp.calculatedInstallationCost, currency)],
            ['1st Year AirGuard', formatCurrencyForPdf(dp.firstYearAirGuardCostForDP, currency)],
            ['Uninstallation', formatCurrencyForPdf(dp.calculatedUninstallationCost, currency)],
            [{ content: 'Total Direct Costs (COGS)', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(dp.costOfGoodsSold, currency), styles: { fontStyle: 'bold' } }],
            ['Original Selling Price', formatCurrencyForPdf(dp.originalSellingPrice, currency)],
            ['Selling Price Discount', formatCurrencyForPdf(dp.sellingPriceDiscountAmount, currency)],
            [{ content: 'Final Selling Price', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(dp.finalSellingPrice, currency), styles: { fontStyle: 'bold' } }],
            ['Referral Fee', formatCurrencyForPdf(dp.referralFeeAmount, currency)],
            [{ content: 'Net Profit', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(dp.grossProfitAmount, currency), styles: { fontStyle: 'bold' } }],
            [{ content: 'Gross Margin', styles: { fontStyle: 'bold' } }, { content: formatPercentageForPdf(dp.grossMarginPercentage), styles: { fontStyle: 'bold' } }]
        ];
        autoTable(doc, { startY: yPos, body: dpData, theme: 'grid', didDrawPage: hook });
        yPos = (doc as any).lastAutoTable.finalY + 7;
        yPos = renderDetailedMaterialCostTable(doc, yPos, 'Direct Purchase: Material Costs (Nafas)', data, dp, 'directPurchase', reportTitle, hook);
    }
    
    // Leasing
    if(data.leasingResults) {
        yPos = addSubTitle(doc, "Financing Lease - Detailed Breakdown", yPos, reportTitle, isDryRun, totalPages);
        const ls = data.leasingResults;
// FIX: Removed `as const` from fontStyle to fix TypeScript error.
        const lsData = [
            [{ content: 'Lease Financial Structure', colSpan: 2, styles: { fontStyle: 'bold', fillColor: BACKGROUND_LIGHT_GREY } }],
            ['Total Selling Price to Client', formatCurrencyForPdf(ls.finalSellingPrice, currency)],
            ['Cost (Hardware + Install + Ship)', formatCurrencyForPdf(ls.costOfGoodsSold, currency)],
            ['Bundled AirGuard Cost', formatCurrencyForPdf(ls.totalAirGuardCostForLease, currency)],
            ['Bank Interest on Cost', formatCurrencyForPdf(ls.nafasBankInterestOnCost, currency)],
            ['NEW Cost with Bank Interest', formatCurrencyForPdf(ls.nafasCostWithBankInterest, currency)],
            ['Gross Margin (on Selling Price)', formatPercentageForPdf(ls.grossMarginForLeasePricing)],
            ['Tenor (Client Lease Period)', formatNumberForPdf(data.leasingInputs.periodMonths, 0, ' mos')],
            [{ content: 'Client Payment Breakdown', colSpan: 2, styles: { fontStyle: 'bold', fillColor: BACKGROUND_LIGHT_GREY } }],
            ['Client Down Payment', `${formatCurrencyForPdf(ls.downPaymentAmount, currency)} (${formatPercentageForPdf(data.leasingInputs.downPaymentPercentage)})`],
            ['Amount Financed by Client', formatCurrencyForPdf(ls.clientAmountToPayNoInterest, currency)],
            ['Client Interest Rate (Annual)', formatPercentageForPdf(data.leasingInputs.interestRateAnnual)],
            ['Total Interest Paid by Client', formatCurrencyForPdf(ls.totalClientInterest, currency)],
            [{ content: 'Final Monthly Installment', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(ls.monthlyPaymentWithInterest, currency), styles: { fontStyle: 'bold' } }],
            [{ content: 'Total Payments (DP + Installments + RV)', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(ls.totalRevenueWithInterest, currency), styles: { fontStyle: 'bold' } }],
            [{ content: 'Profitability', colSpan: 2, styles: { fontStyle: 'bold', fillColor: BACKGROUND_LIGHT_GREY } }],
            ['Total Profit', formatCurrencyForPdf(ls.leaseProfit, currency)],
            ['Resulting GM (%)', formatPercentageForPdf(ls.calculatedLeaseGM)],
            ['GM Change from Interest', formatPercentageForPdf(ls.gmDifference)],
        ];
        autoTable(doc, { startY: yPos, body: lsData, theme: 'grid', didDrawPage: hook });
        yPos = (doc as any).lastAutoTable.finalY + 7;
        
        if (ls.yearlyLeasingClientBreakdown) {
            const leaseYearlyData = ls.yearlyLeasingClientBreakdown.map(d => [d.year, formatCurrencyForPdf(d.annualLeasePaymentByClient, currency), formatCurrencyForPdf(d.principalRepaymentComponent, currency), formatCurrencyForPdf(d.nafasAnnualNetRevenue, currency)]) || [];
            autoTable(doc, { startY: yPos, head: [['Year', 'Annual Client Pmt', 'Client Principal Repaid', 'Nafas Net Revenue']], body: leaseYearlyData, theme: 'grid', headStyles: { fillColor: BRAND_BLUE }, didDrawPage: hook });
            yPos = (doc as any).lastAutoTable.finalY + 7;
        }

        if(ls.nafasBankLoanAmortizationSchedule && ls.nafasBankLoanAmortizationSchedule.length > 0) {
            const amortData = ls.nafasBankLoanAmortizationSchedule.map(d => [d.year, formatCurrencyForPdf(d.interestPaidToBank, currency), formatCurrencyForPdf(d.loanPrincipalPaydownByNafas, currency), formatCurrencyForPdf(d.endLoanPrincipal, currency)]);
            autoTable(doc, { startY: yPos, head: [['Year', 'Interest Paid by Nafas', 'Principal Paydown by Nafas', 'End Loan Principal']], body: amortData, theme: 'grid', headStyles: { fillColor: BRAND_BLUE }, didDrawPage: hook });
            yPos = (doc as any).lastAutoTable.finalY + 7;
        }

        yPos = renderDetailedMaterialCostTable(doc, yPos, 'Leasing: Upfront Costs (Nafas)', data, ls, 'leasing', reportTitle, hook);
    }

    // Subscription
    if(data.subscriptionResults) {
        yPos = addSubTitle(doc, "Subscription - Detailed Breakdown", yPos, reportTitle, isDryRun, totalPages);
        const sub = data.subscriptionResults;
// FIX: Removed `as const` from fontStyle to fix TypeScript error.
        const subData = [
            ['Original Monthly Price', formatCurrencyForPdf(sub.originalSellingPrice, currency)],
            ['Monthly Discount', formatCurrencyForPdf(sub.sellingPriceDiscountAmount, currency)],
            [{ content: 'Final Monthly Price', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(sub.finalSellingPrice, currency), styles: { fontStyle: 'bold' } }],
            ['Annual Recurring Revenue (ARR)', formatCurrencyForPdf(sub.annualRecurringRevenue, currency)],
            ['Total Revenue (Full Term)', formatCurrencyForPdf(sub.totalSubscriptionRevenue, currency)],
            ['Upfront Investment (COGS)', formatCurrencyForPdf(sub.costOfGoodsSold, currency)],
            ['Total AirGuard Cost (Full Term)', formatCurrencyForPdf((sub.calculatedAirGuardCostAnnual || 0) * (data.subscriptionInputs.periodMonths / 12), currency)],
            ['Total Uninstallation Cost', formatCurrencyForPdf(sub.calculatedUninstallationCost, currency)],
            ['Total Referral Fee (Full Term)', formatCurrencyForPdf(sub.referralFeeAmount, currency)],
            [{ content: 'Total Costs (Full Term)', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(sub.totalSubscriptionCost, currency), styles: { fontStyle: 'bold' } }],
            [{ content: 'Total Profit (Full Term)', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(sub.subscriptionProfit, currency), styles: { fontStyle: 'bold' } }],
            ['Resulting GM', formatPercentageForPdf(sub.calculatedSubscriptionGM)],
            ['Payback Period', formatNumberForPdf(sub.paybackPeriodMonths, 1, ' mos')]
        ];
        autoTable(doc, { startY: yPos, body: subData, theme: 'grid', didDrawPage: hook });
        yPos = (doc as any).lastAutoTable.finalY + 7;

        if (sub.yearlySubscriptionBreakdown) {
            const subYearlyData = sub.yearlySubscriptionBreakdown.map(d => [d.year, formatCurrencyForPdf(d.annualRevenue, currency), formatCurrencyForPdf(d.annualProfit, currency), formatCurrencyForPdf(d.cumulativeCashFlow, currency)]) || [];
            autoTable(doc, { startY: yPos, head: [['Year', 'Annual Revenue', 'Annual Profit', 'Cumulative Cash Flow']], body: subYearlyData, theme: 'grid', headStyles: { fillColor: BRAND_BLUE }, didDrawPage: hook });
            yPos = (doc as any).lastAutoTable.finalY + 7;
        }
        yPos = renderDetailedMaterialCostTable(doc, yPos, 'Subscription: Upfront Costs (Nafas)', data, sub, 'subscription', reportTitle, hook);
    }
    
    // Airguard Only
    if(data.airguardOnlyResults) {
        yPos = addSubTitle(doc, "AirGuard Service Only - Detailed Breakdown", yPos, reportTitle, isDryRun, totalPages);
        const ag = data.airguardOnlyResults;
// FIX: Removed `as const` from fontStyle to fix TypeScript error.
        const agData = [
            ['Monthly Service Price', formatCurrencyForPdf(ag.monthlyServicePrice, currency)],
            ['Original Annual Price', formatCurrencyForPdf(ag.originalSellingPrice, currency)],
            ['Discount Amount (Annual)', formatCurrencyForPdf(ag.sellingPriceDiscountAmount, currency)],
            [{ content: 'Final Annual Price', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(ag.finalSellingPrice, currency), styles: { fontStyle: 'bold' } }],
            [{ content: 'Total Contract Value', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(ag.totalTermPrice, currency), styles: { fontStyle: 'bold' } }],
            ['Total Referral Fee (over term)', formatCurrencyForPdf(ag.referralFeeAmount, currency)],
            [{ content: 'Total Profit (over term)', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(ag.grossProfitAmount, currency), styles: { fontStyle: 'bold' } }]
        ];
        autoTable(doc, { startY: yPos, body: agData, theme: 'grid', didDrawPage: hook });
        yPos = (doc as any).lastAutoTable.finalY + 7;
    }

    return yPos + SECTION_SPACING;
};

const calculateSDGEquivalencies = (totalCO2e: number): SDGEquivalencies => ({
    treesPlanted: totalCO2e / (EFFECTIVE_SDG_EQUIVALENCY_FACTORS.kgCO2ePerTreeYear || 1),
    kmDrivenAvoided: totalCO2e / (EFFECTIVE_SDG_EQUIVALENCY_FACTORS.kgCO2ePerKmDriven || 1),
    shortHaulFlightsAvoided: totalCO2e / (EFFECTIVE_SDG_EQUIVALENCY_FACTORS.kgCO2ePerShortHaulFlight || 1),
    kgBeefProductionAvoided: totalCO2e / (EFFECTIVE_SDG_EQUIVALENCY_FACTORS.kgCO2ePerKgBeef || 1),
});

const renderTcoComparisonTables = (doc: jsPDF, yPos: number, data: ReportData, reportTitle: string, isDryRun: boolean, totalPages: number): number => {
    const { tcoAnalysisResults, currency } = data;
    if (!tcoAnalysisResults) return yPos;
    
    yPos = addSubTitle(doc, "Total Cost of Ownership (TCO) Comparison (10 Years)", yPos, reportTitle, isDryRun, totalPages);
    const hook = autoTableHook(isDryRun, reportTitle, totalPages);

    const comparisons = [
        { model: 'dp', title: 'Existing System vs. Nafas - Direct Purchase', enabled: !!data.directPurchaseResults },
        { model: 'lease', title: 'Existing System vs. Nafas - Financing Lease', enabled: !!data.leasingResults },
        { model: 'sub', title: 'Existing System vs. Nafas - Subscription', enabled: !!data.subscriptionResults },
    ].filter(c => c.enabled);

    for (const comp of comparisons) {
        yPos = checkAndAddPage(doc, yPos, 15, reportTitle, isDryRun, totalPages);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(TEXT_COLOR_MEDIUM);
        if (!isDryRun) doc.text(comp.title, PAGE_MARGIN_LEFT, yPos);
        yPos += 5;

        const body: any[] = [];
        tcoAnalysisResults.projection.data.forEach(yearData => {
            const nafasCost = yearData[comp.model as 'dp' | 'sub' | 'lease'];
// FIX: Removed `as const` from fontStyle to fix TypeScript error.
            body.push([{ content: `Year ${yearData.year}`, colSpan: 3, styles: { fontStyle: 'bold', fillColor: BACKGROUND_LIGHT_GREY } }]);
            body.push(['Filter Procurement', formatCurrencyForPdf(yearData.existing.filter, currency), (yearData.year === 1 && comp.model === 'dp') ? formatCurrencyForPdf(0, currency) : 'N/A']);
            body.push(['Maintenance Labor', formatCurrencyForPdf(yearData.existing.labor, currency), (yearData.year === 1 && comp.model === 'dp') ? formatCurrencyForPdf(0, currency) : 'N/A']);
            body.push(['Energy', formatCurrencyForPdf(yearData.existing.energy, currency), formatCurrencyForPdf(nafasCost.energy, currency)]);
            
            let nafasLabel = '';
            let nafasValue = 0;
            if (comp.model === 'dp') {
                nafasLabel = yearData.year === 1 ? 'Upfront Cost (Capex)' : 'AirGuard Service Fee';
                nafasValue = (nafasCost as typeof yearData.dp).capex + (nafasCost as typeof yearData.dp).airguard;
            } else if (comp.model === 'sub') {
                nafasLabel = 'Subscription Fee';
                nafasValue = (nafasCost as typeof yearData.sub).service;
            } else if (comp.model === 'lease') {
                nafasLabel = yearData.year === 1 ? 'Upfront Outlay' : 'Annual Service Fee';
                nafasValue = (nafasCost as typeof yearData.lease).downPayment + (nafasCost as typeof yearData.lease).leasePayment;
            }
            body.push([nafasLabel, yearData.year === 1 ? 'N/A' : formatCurrencyForPdf(0, currency), formatCurrencyForPdf(nafasValue, currency)]);
// FIX: Removed `as const` from fontStyle to fix TypeScript error.
            body.push([{ content: 'Year Total', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(yearData.existing.total, currency), styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(nafasCost.total, currency), styles: { fontStyle: 'bold' } }]);
        });

        const totals = tcoAnalysisResults.projection.totals;
        const savings = tcoAnalysisResults.projection.savings;

// FIX: Removed `as const` from fontStyle and halign to fix TypeScript error.
        const foot = [
            [{ content: 'Total 10-Year Cost', styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(totals.existing, currency), styles: { fontStyle: 'bold' } }, { content: formatCurrencyForPdf(totals[comp.model as 'dp' | 'sub' | 'lease'], currency), styles: { fontStyle: 'bold' } }],
            [{ content: 'Total 10-Year Savings vs Existing', colSpan: 2, styles: { fontStyle: 'bold', halign: 'right' } }, { content: formatCurrencyForPdf(savings[comp.model as 'dp' | 'sub' | 'lease'], currency), styles: { fontStyle: 'bold' } }]
        ];

        autoTable(doc, {
            startY: yPos,
            head: [['Cost Component', 'Existing System', 'Nafas Solution']],
            body: body,
            foot: foot,
            theme: 'grid',
            headStyles: { fillColor: BRAND_BLUE },
            footStyles: { fillColor: '#e0f2fe', textColor: BRAND_BLUE },
            didDrawPage: hook,
        });
        yPos = (doc as any).lastAutoTable.finalY + 7;
    }

    return yPos;
}

export const renderEnvironmentalSection = (doc: jsPDF, data: ReportData, yPos: number, sectionCounter: number, reportTitle: string, isDryRun: boolean, totalPages: number): number => {
    if (!data.environmentalImpactResults || !data.environmentalImpactParams) return yPos;
    const { currency } = data;
    const hook = autoTableHook(isDryRun, reportTitle, totalPages);
    const results = data.environmentalImpactResults;
    const params = data.environmentalImpactParams;

    yPos = addSectionTitle(doc, "Environmental & TCO Analysis", yPos, sectionCounter, reportTitle, isDryRun, totalPages);

    // --- 1. KPI Summary ---
    yPos = addSubTitle(doc, "Nafas Solution: Annual Savings Summary", yPos, reportTitle, isDryRun, totalPages);
    const savings = calculatePdfAnnualOperationalSavings(data);

    autoTable(doc, {
        startY: yPos,
        body: [
            [{ content: '', styles: { minCellHeight: 25 } }, { content: '', styles: { minCellHeight: 25 } }],
            [{ content: '', styles: { minCellHeight: 25 } }, { content: '', styles: { minCellHeight: 25 } }]
        ],
        theme: 'plain',
        didDrawCell: (hookData) => {
            if (hookData.section === 'body' && !isDryRun) {
                doc.setFillColor(BACKGROUND_LIGHT_GREY);
                doc.setDrawColor(BORDER_COLOR_LIGHT);
                doc.roundedRect(hookData.cell.x, hookData.cell.y, hookData.cell.width, hookData.cell.height, 2, 2, 'FD');
                
                let title = '', value = '', unit = '', subtitle = '';
                
                if (hookData.row.index === 0 && hookData.column.index === 0) {
                    title = 'Energy Saved';
                    value = formatNumberForPdf(results.annualSavings.energy_kWh, 0);
                    unit = 'kWh/year';
                } else if (hookData.row.index === 0 && hookData.column.index === 1) {
                    title = 'Operating Budget Saved';
                    value = formatCurrencyForPdf(savings.value, currency, 0);
                    unit = '/year';
                    subtitle = savings.perspective;
                } else if (hookData.row.index === 1 && hookData.column.index === 0) {
                    title = 'Energy CO₂e Reduced';
                    value = formatNumberForPdf(results.annualSavings.co2_kgCO2e, 0);
                    unit = 'kg CO₂e/year';
                } else if (hookData.row.index === 1 && hookData.column.index === 1) {
                    title = 'Hidden Emissions Avoided';
                    value = formatNumberForPdf(results.disposalImpact?.totalAnnualCo2e_kg, 0);
                    unit = 'kg CO₂e/year';
                    subtitle = 'From filter manufacturing & disposal';
                }
                
                doc.setFontSize(9);
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(TEXT_COLOR_MEDIUM);
                doc.text(title, hookData.cell.x + 3, hookData.cell.y + 6);

                doc.setFontSize(16);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(BRAND_BLUE);
                const valueWidth = doc.getTextWidth(value);
                doc.text(value, hookData.cell.x + 3, hookData.cell.y + 14);

                if (unit) {
                    doc.setFontSize(10);
                    doc.setFont('helvetica', 'normal');
                    doc.setTextColor(TEXT_COLOR_LIGHT);
                    doc.text(unit, hookData.cell.x + 4 + valueWidth, hookData.cell.y + 14);
                }

                if (subtitle) {
                    doc.setFontSize(7);
                    doc.setTextColor(TEXT_COLOR_LIGHT);
                    doc.text(subtitle, hookData.cell.x + 3, hookData.cell.y + 19, { maxWidth: hookData.cell.width - 6 });
                }
            }
        },
        didDrawPage: hook,
    });
    yPos = (doc as any).lastAutoTable.finalY + 7;
    
    // --- 2. CO2 Equivalencies ---
    yPos = addSubTitle(doc, "CO₂ Savings Equivalencies (10 Year Projection)", yPos, reportTitle, isDryRun, totalPages);
    const totalCO2e = (results.annualSavings.co2_kgCO2e + (results.disposalImpact?.totalAnnualCo2e_kg || 0)) * 10;
    const equivalencies = calculateSDGEquivalencies(totalCO2e);
    const equivData = [
        ['Trees Planted', formatNumberForPdf(equivalencies.treesPlanted, 0)],
        ['Km Driven Avoided', formatNumberForPdf(equivalencies.kmDrivenAvoided, 0)],
        ['Short-Haul Flights Avoided', formatNumberForPdf(equivalencies.shortHaulFlightsAvoided, 0)],
        ['Kg of Beef Production Avoided', formatNumberForPdf(equivalencies.kgBeefProductionAvoided, 0)],
    ];
    autoTable(doc, { startY: yPos, body: equivData, theme: 'grid', didDrawPage: hook });
    yPos = (doc as any).lastAutoTable.finalY + 7;

    // --- 3. Detailed Breakdowns ---
    yPos = addSubTitle(doc, "Detailed Breakdowns", yPos, reportTitle, isDryRun, totalPages);
    if (results.disposalImpact) {
        const disposalData = [
            ['Annual Filter Waste', formatNumberForPdf(results.disposalImpact.annualDisposedWeight_kg, 2, ' kg')],
            ['CO₂e from Manufacturing', formatNumberForPdf(results.disposalImpact.annualManufacturingCo2e_kg, 2, ' kg')],
            ['CO₂e from Disposal', formatNumberForPdf(results.disposalImpact.annualDisposalCo2e_kg, 2, ' kg')],
            [{ content: 'Total Hidden CO₂e from Filters', styles: { fontStyle: 'bold' } }, { content: formatNumberForPdf(results.disposalImpact.totalAnnualCo2e_kg, 2, ' kg'), styles: { fontStyle: 'bold' } }]
        ];
        autoTable(doc, { startY: yPos, head: [['Hidden Emissions from Traditional Filters (Annual)']], headStyles: { fillColor: BACKGROUND_LIGHT_GREY, textColor: TEXT_COLOR_DARK }, body: disposalData, theme: 'grid', didDrawPage: hook });
        yPos = (doc as any).lastAutoTable.finalY + 7;
    }

    // --- 4. TCO Tables ---
    yPos = renderTcoComparisonTables(doc, yPos, data, reportTitle, isDryRun, totalPages);

    // --- 5. Input Parameters ---
    yPos = addSubTitle(doc, "Input Parameters for Analysis", yPos, reportTitle, isDryRun, totalPages);
    const ahuData = params.ahuDetails.map(d => [d.name, d.quantity, formatNumberForPdf(d.airVolume_m3hr, 0, ' m³/hr'), EXISTING_FILTER_OPTIONS.find(f => f.value === d.existingFilterType)?.label || 'N/A', formatNumberForPdf(d.existingFilterPressureDrop_Pa, 0, ' Pa')]);
    autoTable(doc, { startY: yPos, head: [['AHU Group', 'Qty', 'Air Volume', 'Existing Filter', 'Pressure Drop']], body: ahuData, theme: 'grid', headStyles: { fillColor: BRAND_BLUE }, didDrawPage: hook });
    yPos = (doc as any).lastAutoTable.finalY + 7;
    const operationalData = [['Avg. Fan Efficiency', formatPercentageForPdf(params.fanEfficiencyPercentage)], ['Operation', `${params.operationHoursPerDay} hrs/day, ${params.operationDaysPerYear} days/yr`], ['Energy Cost', formatCurrencyForPdf(params.energyCost_per_kWh, currency, 3) + '/kWh'], ['Carbon Factor', formatNumberForPdf(params.energyToCarbonFactor_kgCO2e_per_kWh, 3, ' kgCO₂e/kWh')]];
    autoTable(doc, { startY: yPos, body: operationalData, theme: 'grid', didDrawPage: hook });
    yPos = (doc as any).lastAutoTable.finalY + 7;

    return yPos + SECTION_SPACING;
};