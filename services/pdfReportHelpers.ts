
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ReportData, Currency, CalculatedCosts, EnvironmentalImpactParams, EnvironmentalImpactResults, AHUDetail, GroundingChunk, LeasingPricingParams, BuildingType, SDGEquivalencies, YearlySubscriptionBreakdownItem, YearlyLeasingClientPaymentItem, NafasBankLoanAmortizationItem } from '../types';
import { CURRENCY_OPTIONS, EXISTING_FILTER_OPTIONS, EFFECTIVE_SDG_EQUIVALENCY_FACTORS, BUILDING_TYPE_OPTIONS } from '../constants';

// CONFIGURATION
export const PAGE_MARGIN_TOP = 20;
const PAGE_MARGIN_BOTTOM = 20; 
export const PAGE_MARGIN_LEFT = 14;
const PAGE_MARGIN_RIGHT = 14;
const CONTENT_WIDTH = 210 - PAGE_MARGIN_LEFT - PAGE_MARGIN_RIGHT; // A4 width is 210mm
const MAX_Y_CONTENT = 297 - PAGE_MARGIN_BOTTOM; // A4 height is 297mm

const BRAND_BLUE = '#1A73E8'; // Google Blue
const TEXT_COLOR_DARK = '#202124';
const TEXT_COLOR_MEDIUM = '#5F6368';
const TEXT_COLOR_LIGHT = '#80868B';
const BORDER_COLOR_LIGHT = '#DADCE0';
const BACKGROUND_LIGHT_GREY = '#F8F9FA';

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

const formatCurrencyForPdf = (value: number | undefined, currency: Currency): string => {
    if (value === undefined || value === null || isNaN(value)) return 'N/A';
    const symbol = CURRENCY_OPTIONS.find(c => c.value === currency)?.label.split(' ')[1] || '$';
    const formatted = Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
        if (!isDryRun) {
            addPageFooter(data.doc, totalPageCount);
            if (data.pageNumber > currentPage) {
                setCurrentPage(data.pageNumber);
                addPageHeader(data.doc, reportTitle);
            }
        }
    };
};

const autoTableDryRunHook = () => {
    return (data: any) => {
        if (data.pageNumber > currentPage) {
            setCurrentPage(data.pageNumber);
            totalPages++;
        }
    };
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
        doc.text(line, PAGE_MARGIN_LEFT, yPos);
        yPos += LINE_HEIGHT_NORMAL_TEXT;
    });
    return yPos + SECTION_SPACING;
};

export const renderInputsSection = (doc: jsPDF, data: ReportData, yPos: number, sectionCounter: number, reportTitle: string, drawPageHook: (data: any) => void, isDryRun: boolean, totalPages: number): number => {
    yPos = addSectionTitle(doc, "Project Input Parameters", yPos, sectionCounter, reportTitle, isDryRun, totalPages);
    const hook = isDryRun ? autoTableDryRunHook() : drawPageHook;
    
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

    return yPos + SECTION_SPACING;
};

const renderModelDetailTable = (doc: jsPDF, title: string, modelData: (string | number | undefined)[][], yPos: number, hook: (data: any) => void) => {
    autoTable(doc, {
        startY: yPos,
        head: [[{ content: title, colSpan: 2, styles: { halign: 'center', fillColor: BRAND_BLUE } }]],
        body: modelData,
        theme: 'grid',
        didDrawPage: hook,
    });
    return (doc as any).lastAutoTable.finalY;
};

export const renderFinancialResultsSection = (doc: jsPDF, data: ReportData, yPos: number, sectionCounter: number, reportTitle: string, drawPageHook: (data: any) => void, isDryRun: boolean, totalPages: number): number => {
    yPos = addSectionTitle(doc, "Financial Analysis", yPos, sectionCounter, reportTitle, isDryRun, totalPages);
    const hook = isDryRun ? autoTableDryRunHook() : drawPageHook;
    const { currency } = data;

    yPos = addSubTitle(doc, "High-Level Financial Summary", yPos, reportTitle, isDryRun, totalPages);
    const summaryData = [
        data.directPurchaseResults,
        data.leasingResults,
        data.subscriptionResults,
        data.airguardOnlyResults,
    ].filter(Boolean).map(d => {
        const costs = d as CalculatedCosts;
        let modelName = 'Direct Purchase';
        if (costs.monthlyLeasePayment) modelName = 'Financing Lease';
        else if (costs.monthlySubscriptionPrice) modelName = 'Subscription';
        else if (costs.monthlyServicePrice) modelName = 'AirGuard Only';
        
        return [
            modelName,
            formatCurrencyForPdf(costs.finalPrice, currency),
            formatCurrencyForPdf(costs.grossProfitAmount, currency),
            formatPercentageForPdf(costs.grossMarginPercentage || costs.calculatedSubscriptionGM || costs.calculatedLeaseGM),
        ];
    });
    autoTable(doc, { startY: yPos, head: [['Model', 'Final Price/Total Revenue', 'Net Profit', 'Gross Margin (%)']], body: summaryData, theme: 'grid', headStyles: { fillColor: BRAND_BLUE }, didDrawPage: hook });
    yPos = (doc as any).lastAutoTable.finalY + 7;

    // Detailed Breakdowns
    if(data.directPurchaseResults) {
        yPos = addSubTitle(doc, "Direct Purchase - Detailed Breakdown", yPos, reportTitle, isDryRun, totalPages);
        const dpData = [['Net Material Cost', formatCurrencyForPdf(data.directPurchaseResults.breakdown.material, currency)], ['Total COGS', formatCurrencyForPdf(data.directPurchaseResults.costOfGoodsSold, currency)], ['Final Selling Price', formatCurrencyForPdf(data.directPurchaseResults.finalSellingPrice, currency)], ['Referral Fee', formatCurrencyForPdf(data.directPurchaseResults.referralFeeAmount, currency)], ['Net Profit', formatCurrencyForPdf(data.directPurchaseResults.grossProfitAmount, currency)], ['Gross Margin', formatPercentageForPdf(data.directPurchaseResults.grossMarginPercentage)]];
        autoTable(doc, { startY: yPos, body: dpData, theme: 'grid', headStyles: { fillColor: BRAND_BLUE }, didDrawPage: hook });
        yPos = (doc as any).lastAutoTable.finalY + 7;
    }

    if(data.leasingResults) {
        yPos = addSubTitle(doc, "Financing Lease - Detailed Breakdown", yPos, reportTitle, isDryRun, totalPages);
        const leaseData = [
            ['Total Selling Price', formatCurrencyForPdf(data.leasingResults.finalSellingPrice, currency)],
            ['Down Payment (%)', formatPercentageForPdf(data.leasingInputs.downPaymentPercentage)],
            ['Down Payment Amount', formatCurrencyForPdf(data.leasingResults.downPaymentAmount, currency)],
            ['Total Client Payments', formatCurrencyForPdf(data.leasingResults.totalRevenueWithInterest, currency)],
            ['Monthly Installment', formatCurrencyForPdf(data.leasingResults.monthlyPaymentWithInterest, currency)],
            ['Nafas Cost (incl. bank interest)', formatCurrencyForPdf(data.leasingResults.nafasCostWithBankInterest, currency)],
            ['Total Profit', formatCurrencyForPdf(data.leasingResults.leaseProfit, currency)],
            ['Resulting GM', formatPercentageForPdf(data.leasingResults.calculatedLeaseGM)]
        ];
        autoTable(doc, { startY: yPos, body: leaseData, theme: 'grid', didDrawPage: hook });
        yPos = (doc as any).lastAutoTable.finalY + 7;
        
        const leaseYearlyData = data.leasingResults.yearlyLeasingClientBreakdown?.map(d => [d.year, formatCurrencyForPdf(d.annualLeasePaymentByClient, currency), formatCurrencyForPdf(d.principalRepaymentComponent, currency), formatCurrencyForPdf(d.nafasAnnualNetRevenue, currency)]) || [];
        autoTable(doc, { startY: yPos, head: [['Year', 'Annual Client Pmt', 'Client Principal Repaid', 'Nafas Net Revenue']], body: leaseYearlyData, theme: 'grid', headStyles: { fillColor: BRAND_BLUE }, didDrawPage: hook });
        yPos = (doc as any).lastAutoTable.finalY + 7;
    }

    if(data.subscriptionResults) {
        yPos = addSubTitle(doc, "Subscription - Detailed Breakdown", yPos, reportTitle, isDryRun, totalPages);
        const subData = [['Monthly Price', formatCurrencyForPdf(data.subscriptionResults.finalSellingPrice, currency)], ['Total Revenue', formatCurrencyForPdf(data.subscriptionResults.totalSubscriptionRevenue, currency)], ['Upfront COGS', formatCurrencyForPdf(data.subscriptionResults.costOfGoodsSold, currency)], ['Total Costs', formatCurrencyForPdf(data.subscriptionResults.totalSubscriptionCost, currency)], ['Total Profit', formatCurrencyForPdf(data.subscriptionResults.subscriptionProfit, currency)], ['Resulting GM', formatPercentageForPdf(data.subscriptionResults.calculatedSubscriptionGM)], ['Payback Period', formatNumberForPdf(data.subscriptionResults.paybackPeriodMonths, 1, ' mos')]];
        autoTable(doc, { startY: yPos, body: subData, theme: 'grid', didDrawPage: hook });
        yPos = (doc as any).lastAutoTable.finalY + 7;

        const subYearlyData = data.subscriptionResults.yearlySubscriptionBreakdown?.map(d => [d.year, formatCurrencyForPdf(d.annualRevenue, currency), formatCurrencyForPdf(d.annualProfit, currency), formatCurrencyForPdf(d.cumulativeCashFlow, currency)]) || [];
        autoTable(doc, { startY: yPos, head: [['Year', 'Annual Revenue', 'Annual Profit', 'Cumulative Cash Flow']], body: subYearlyData, theme: 'grid', headStyles: { fillColor: BRAND_BLUE }, didDrawPage: hook });
        yPos = (doc as any).lastAutoTable.finalY + 7;
    }

    if(data.airguardOnlyResults) {
        yPos = addSubTitle(doc, "AirGuard Service Only - Detailed Breakdown", yPos, reportTitle, isDryRun, totalPages);
        const agData = [['Annual Service Price', formatCurrencyForPdf(data.airguardOnlyResults.annualServicePrice, currency)], ['Total Contract Value', formatCurrencyForPdf(data.airguardOnlyResults.totalTermPrice, currency)], ['Total Profit', formatCurrencyForPdf(data.airguardOnlyResults.grossProfitAmount, currency)]];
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

export const renderEnvironmentalSection = (doc: jsPDF, data: ReportData, yPos: number, sectionCounter: number, reportTitle: string, drawPageHook: (data: any) => void, isDryRun: boolean, totalPages: number): number => {
    if (!data.environmentalImpactResults) return yPos;
    const { currency } = data;
    const hook = isDryRun ? autoTableDryRunHook() : drawPageHook;

    yPos = addSectionTitle(doc, "Environmental Impact Analysis", yPos, sectionCounter, reportTitle, isDryRun, totalPages);
    
    yPos = addSubTitle(doc, "Annual Savings & Reductions", yPos, reportTitle, isDryRun, totalPages);
    const results = data.environmentalImpactResults;
    const savingsData = [
        ['Energy Saved', `${formatNumberForPdf(results.annualSavings.energy_kWh, 0)} kWh/year`],
        ['Cost Saved', `${formatCurrencyForPdf(results.annualSavings.cost, currency)}/year`],
        ['Energy CO₂e Reduced', `${formatNumberForPdf(results.annualSavings.co2_kgCO2e, 0)} kg CO₂e/year`],
        ['Hidden Emissions Avoided', `${formatNumberForPdf(results.disposalImpact?.totalAnnualCo2e_kg, 0)} kg CO₂e/year`],
    ];
    autoTable(doc, { startY: yPos, body: savingsData, theme: 'grid', didDrawPage: hook });
    yPos = (doc as any).lastAutoTable.finalY + 7;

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

    return yPos + SECTION_SPACING;
};
