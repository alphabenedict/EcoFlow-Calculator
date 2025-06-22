
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ReportData, Currency, CalculatedCosts, EnvironmentalImpactParams, EnvironmentalImpactResults, AHUDetail, GroundingChunk } from '../types';
import { CURRENCY_OPTIONS, EXISTING_FILTER_OPTIONS, EFFECTIVE_SDG_EQUIVALENCY_FACTORS } from '../constants';


const PAGE_MARGIN_TOP = 20;
const PAGE_MARGIN_BOTTOM = 20;
const PAGE_MARGIN_LEFT = 14;
const PAGE_MARGIN_RIGHT = 14;
const CONTENT_WIDTH = 210 - PAGE_MARGIN_LEFT - PAGE_MARGIN_RIGHT; // A4 width is 210mm
const MAX_Y_CONTENT = 297 - PAGE_MARGIN_BOTTOM; // A4 height is 297mm

// McKinsey-esque Colors
const MCKINSEY_BLUE = '#005F9E';
const MCKINSEY_LIGHT_BLUE = '#0073B6';
const TEXT_COLOR_DARK = '#212529';
const TEXT_COLOR_MEDIUM = '#495057';
const TEXT_COLOR_LIGHT = '#6C757D';
const BORDER_COLOR_LIGHT = '#DEE2E6';
const BACKGROUND_LIGHT_GREY = '#F8F9FA';

let currentPage = 1;
let totalPages = 1; // Will be updated at the end

// Line height and spacing constants
const LINE_HEIGHT_NORMAL_TEXT = 4.5; // For 9pt font
const LINE_HEIGHT_HEADING_TEXT = 5; // For 11pt font
const PARAGRAPH_SPACING = 3; // Space after a paragraph or bullet list
const HEADING_SPACING = 4; // Space after a main heading in AI content
const SECTION_SPACING = 8; // Space after a major section like AI Recommendation

// Helper to add page header
const addPageHeader = (doc: jsPDF, reportTitle: string) => {
    if (currentPage === 1) return; // No header on title page

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(TEXT_COLOR_LIGHT);
    doc.text(reportTitle, PAGE_MARGIN_LEFT, PAGE_MARGIN_TOP - 8);
    doc.setLineWidth(0.1);
    doc.setDrawColor(BORDER_COLOR_LIGHT);
    doc.line(PAGE_MARGIN_LEFT, PAGE_MARGIN_TOP - 5, PAGE_MARGIN_LEFT + CONTENT_WIDTH, PAGE_MARGIN_TOP - 5);
};

// Helper to add page footer
const addPageFooter = (doc: jsPDF) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(TEXT_COLOR_LIGHT);
    const footerTextLeft = "Nafas Confidential";
    // Placeholder for totalPages, will be replaced later
    const footerTextRight = `Page ${currentPage} of ${totalPages > 99 ? '...' : totalPages}`; 
    
    const footerY = doc.internal.pageSize.getHeight() - (PAGE_MARGIN_BOTTOM / 2);
    doc.text(footerTextLeft, PAGE_MARGIN_LEFT, footerY);
    doc.text(footerTextRight, doc.internal.pageSize.getWidth() - PAGE_MARGIN_RIGHT - doc.getTextWidth(footerTextRight), footerY);
};

const checkAndAddPage = (doc: jsPDF, yPos: number, requiredSpace: number, reportTitle: string): number => {
    if (yPos + requiredSpace > MAX_Y_CONTENT) {
        addPageFooter(doc); // Add footer to current page before adding new one
        doc.addPage();
        currentPage++;
        addPageHeader(doc, reportTitle);
        return PAGE_MARGIN_TOP;
    }
    return yPos;
};


// Helper to format currency for PDF
const formatCurrencyForPdf = (value: number | undefined, currency: Currency, withParenthesesForNegative = true): string => {
    if (value === undefined || isNaN(value)) return 'N/A';
    const currencyDetail = CURRENCY_OPTIONS.find(c => c.value === currency);
    const symbol = currencyDetail ? (currencyDetail.label.split(' ')[1] || (currencyDetail.value === 'QAR' ? 'ر.ق' : '$')) : '$';

    const formattedValue = Math.abs(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    if (value < 0 && withParenthesesForNegative) {
        return `(${symbol}${formattedValue})`;
    }
    return `${symbol}${formattedValue}`;
};

const formatNumberForPdf = (value: number | undefined, digits = 2, unit = ''): string => {
    if (value === undefined || isNaN(value)) return 'N/A';
    return `${value.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })}${unit}`;
};

const formatPercentageForPdf = (value: number | undefined): string => {
    if (value === undefined || isNaN(value)) return 'N/A';
    return `${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
};

// Helper to add a section title (McKinsey Style)
const addSectionTitle = (doc: jsPDF, title: string, yPos: number, sectionCounter?: number, reportTitleForHeader?: string): number => {
    yPos = checkAndAddPage(doc, yPos, 20, reportTitleForHeader || "Nafas Strategic Report");
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(MCKINSEY_BLUE);
    const fullTitle = sectionCounter ? `${sectionCounter}. ${title}` : title;
    doc.text(fullTitle, PAGE_MARGIN_LEFT, yPos);
    doc.setLineWidth(0.3);
    doc.setDrawColor(MCKINSEY_BLUE);
    doc.line(PAGE_MARGIN_LEFT, yPos + 2, PAGE_MARGIN_LEFT + CONTENT_WIDTH, yPos + 2);
    doc.setFont('helvetica', 'normal'); // Reset font
    doc.setTextColor(TEXT_COLOR_DARK);
    return yPos + 10;
};

// Helper for Key-Value pairs
const addKeyValuePairs = (doc: jsPDF, pairs: { key: string, value: string | number | undefined }[], startY: number, currency?: Currency, reportTitleForHeader?: string): number => {
    let y = startY;
    doc.setFontSize(9);
    doc.setTextColor(TEXT_COLOR_MEDIUM);

    pairs.forEach(pair => {
        const keyText = `${pair.key}:`;
        const keyWidth = doc.getTextWidth(keyText);
        
        let displayValue: string;
        const lKey = pair.key.toLowerCase().trim();

        if (typeof pair.value === 'number') {
            if (currency && !lKey.includes('percentage') && !lKey.includes('period') && !lKey.includes('cbm') && !lKey.includes('rate') && !lKey.includes('markup') && !lKey.includes('factor') && !lKey.includes('ahu') && !lKey.includes('pressure') && !lKey.includes('efficiency') && !lKey.includes('target gm') && !(lKey.includes('discount') && !lKey.includes('amount')) && !(lKey.includes('tax') && !lKey.includes('amount')) && !lKey.includes('interest rate') && !lKey.includes('residual value') && !lKey.includes('down payment amount') && !lKey.includes('quantity')) {
                 displayValue = formatCurrencyForPdf(pair.value, currency);
            } else if (currency && lKey.includes('down payment amount')) {
                 displayValue = formatCurrencyForPdf(pair.value, currency);
            } else if (
                lKey.includes('percentage') || lKey.includes('markup') || lKey.includes('target gm') ||
                (lKey.includes('discount') && !lKey.includes('amount') && !lKey.includes('applied')) ||
                (lKey.includes('tax') && !lKey.includes('amount')) ||
                (lKey.includes('referral fee') && !lKey.includes('amount') && !lKey.includes('paid')) ||
                lKey.includes('interest rate') || lKey.includes('residual value')
            ) {
                displayValue = formatPercentageForPdf(pair.value);
            } else if (lKey.includes('period') || lKey.includes('cbm') || lKey.includes('rate') || lKey.includes('factor') || lKey.includes('ahu') && lKey.includes('volume') || lKey.includes('pressure') || lKey.includes('efficiency') || lKey.includes('hours/day') || lKey.includes('days/year') || lKey.includes('quantity')) {
                const digits = lKey.includes('cbm') ? 4 : (lKey.includes('rate') || lKey.includes('factor') ? 3 : 0);
                displayValue = pair.value.toLocaleString(undefined, {minimumFractionDigits: digits, maximumFractionDigits: digits });
                if (lKey.includes('period')) displayValue += ' months';
                else if (lKey.includes('cbm') && !lKey.includes('rate')) displayValue += ' m³';
                else if (lKey.includes('usd/cbm')) displayValue = `$${displayValue} USD/CBM`;
                else if (lKey.includes('kg co2e/kwh')) displayValue += ' kg CO2e/kWh';
                else if (lKey.includes('$/kwh') && currency) displayValue = `${CURRENCY_OPTIONS.find(c => c.value === currency)?.label.split(' ')[1] || '$'}${displayValue}/kWh`;
                else if (lKey.includes('(pa)') || lKey.includes('pressure drop')) displayValue += ' Pa';
                else if (lKey.includes('m³/hr')) displayValue += ' m³/hr';
                else if (lKey.includes('hours/day')) displayValue += ' hrs/day';
                else if (lKey.includes('days/year')) displayValue += ' days/yr';
                else if (lKey.includes('quantity')) displayValue += ' units';
            } else {
                 displayValue = String(pair.value);
            }
        } else {
            displayValue = pair.value !== undefined ? String(pair.value) : 'N/A';
        }
        
        const valueXPos = PAGE_MARGIN_LEFT + Math.max(70, keyWidth + 2);
        const valueMaxWidth = CONTENT_WIDTH - (valueXPos - PAGE_MARGIN_LEFT);
        const valueLines = doc.splitTextToSize(displayValue, valueMaxWidth);
        const requiredPairSpace = (valueLines.length * LINE_HEIGHT_NORMAL_TEXT) + 1; // +1 for small buffer

        y = checkAndAddPage(doc, y, requiredPairSpace, reportTitleForHeader || "Nafas Strategic Report");

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(TEXT_COLOR_DARK);
        doc.text(keyText, PAGE_MARGIN_LEFT, y);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(TEXT_COLOR_MEDIUM);
        doc.text(valueLines, valueXPos, y);
        y += requiredPairSpace; // Use calculated height
    });
    return y + PARAGRAPH_SPACING; // Space after a block of K-V pairs
};

// Helper to add chart SVG
const addChartSvg = (doc: jsPDF, svgString: string | undefined, yPos: number, chartTitle: string, reportTitleForHeader: string): number => {
    if (!svgString) return yPos;

    const chartHeight = 70; 
    const chartWidth = CONTENT_WIDTH * 0.85; 
    const chartX = PAGE_MARGIN_LEFT + (CONTENT_WIDTH - chartWidth) / 2;
    const requiredChartSpace = chartHeight + 12;

    yPos = checkAndAddPage(doc, yPos, requiredChartSpace, reportTitleForHeader);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(TEXT_COLOR_DARK);
    doc.text(chartTitle, PAGE_MARGIN_LEFT + CONTENT_WIDTH / 2, yPos, { align: 'center' });
    yPos += 7;
    doc.setFont('helvetica', 'normal');

    try {
        // @ts-ignore
        doc.addSVG(svgString, chartX, yPos, chartWidth, chartHeight);
        yPos += chartHeight + 8;
    } catch (e) {
        console.error("Error adding SVG to PDF:", e);
        doc.setFontSize(9);
        doc.setTextColor(255,0,0);
        doc.text("Error rendering chart in PDF.", chartX, yPos + chartHeight / 2);
        doc.setTextColor(TEXT_COLOR_DARK);
        yPos += chartHeight + 8;
    }
    return yPos;
};

const addTitlePage = (doc: jsPDF, data: ReportData) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(24);
    doc.setTextColor(MCKINSEY_BLUE);
    const mainTitle = data.projectName;
    const titleWidth = doc.getTextWidth(mainTitle);
    doc.text(mainTitle, doc.internal.pageSize.getWidth() / 2 - titleWidth / 2, 80);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(16);
    doc.setTextColor(TEXT_COLOR_DARK);
    const subTitle = "Strategic Pricing & Recommendation Report";
    const subTitleWidth = doc.getTextWidth(subTitle);
    doc.text(subTitle, doc.internal.pageSize.getWidth() / 2 - subTitleWidth / 2, 95);
    
    doc.setFontSize(12);
    doc.setTextColor(TEXT_COLOR_MEDIUM);
    const forClient = "Prepared for Nafas Leadership";
    const forClientTextWidth = doc.getTextWidth(forClient);
    doc.text(forClient, doc.internal.pageSize.getWidth() / 2 - forClientTextWidth / 2, 105);


    doc.setFontSize(10);
    doc.setTextColor(TEXT_COLOR_LIGHT);
    const dateText = `Date: ${data.generationDate}`;
    const dateTextWidth = doc.getTextWidth(dateText);
    doc.text(dateText, doc.internal.pageSize.getWidth() / 2 - dateTextWidth / 2, 125);
};

const renderAIRecommendation = (doc: jsPDF, markdownText: string, startY: number, reportTitleForHeader: string): number => {
    let y = startY;
    const lines = markdownText.split('\n');
    
    lines.forEach(line => {
        line = line.trim();
        if (line.length === 0) {
            y = checkAndAddPage(doc, y, PARAGRAPH_SPACING, reportTitleForHeader); 
            y += PARAGRAPH_SPACING;
            return;
        }

        if (line.startsWith('**') && line.endsWith(':**')) { // Section Headers like **Executive Summary:**
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(MCKINSEY_BLUE);
            const text = line.substring(2, line.length - 3);
            const splitText = doc.splitTextToSize(text, CONTENT_WIDTH);
            const requiredSpace = (splitText.length * LINE_HEIGHT_HEADING_TEXT) + HEADING_SPACING;
            y = checkAndAddPage(doc, y, requiredSpace, reportTitleForHeader);
            doc.text(splitText, PAGE_MARGIN_LEFT, y);
            y += (splitText.length * LINE_HEIGHT_HEADING_TEXT) + HEADING_SPACING;
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(TEXT_COLOR_DARK);
        } else if (line.startsWith('* ') || line.startsWith('- ')) { // Bullet points
            doc.setFontSize(9);
            doc.setTextColor(TEXT_COLOR_MEDIUM);
            const bullet = '\u2022'; 
            const bulletX = PAGE_MARGIN_LEFT + 3;
            const textX = bulletX + 3;
            const textContent = line.substring(2);
            const splitText = doc.splitTextToSize(textContent, CONTENT_WIDTH - (textX - PAGE_MARGIN_LEFT));
            const requiredSpace = (splitText.length * LINE_HEIGHT_NORMAL_TEXT) + PARAGRAPH_SPACING; // Use PARAGRAPH_SPACING for bullet list items too
            y = checkAndAddPage(doc, y, requiredSpace, reportTitleForHeader);
            
            doc.text(bullet, bulletX, y);
            doc.text(splitText, textX, y);
            y += (splitText.length * LINE_HEIGHT_NORMAL_TEXT) + PARAGRAPH_SPACING;
        } else { // Normal paragraph text
            doc.setFontSize(9);
            doc.setTextColor(TEXT_COLOR_MEDIUM);
            const splitText = doc.splitTextToSize(line, CONTENT_WIDTH);
            const requiredSpace = (splitText.length * LINE_HEIGHT_NORMAL_TEXT) + PARAGRAPH_SPACING;
            y = checkAndAddPage(doc, y, requiredSpace, reportTitleForHeader);
            doc.text(splitText, PAGE_MARGIN_LEFT, y);
            y += (splitText.length * LINE_HEIGHT_NORMAL_TEXT) + PARAGRAPH_SPACING;
        }
    });
    return y + SECTION_SPACING; // Extra space after the entire AI section
};


export const generatePdfReport = (data: ReportData): void => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    currentPage = 1;
    totalPages = 1; 

    addTitlePage(doc, data);

    // Dry run to calculate total pages
    const tempDoc = new jsPDF({ unit: 'mm', format: 'a4' }); // Use a temporary doc for dry run
    currentPage = 1; // Reset for dry run
    renderReportContent(tempDoc, data, PAGE_MARGIN_TOP, true);
    totalPages = currentPage;
    tempDoc.deletePage(1); // Clean up temp doc if necessary, or just let it be GC'd

    // Actual rendering
    currentPage = 1; // Reset for actual rendering
    renderReportContent(doc, data, PAGE_MARGIN_TOP);
    
    doc.save(`${data.projectName.replace(/[^\w\s]/gi, '').replace(/\s+/g, '_') || 'Nafas_Report'}_Strategic.pdf`);
};

const renderReportContent = (doc: jsPDF, data: ReportData, initialYPos: number, isDryRun = false): number => {
    let yPos = initialYPos;
    let sectionCounter = 1;
    const reportTitleForHeader = data.projectName || "Nafas Strategic Report";

    if (!isDryRun) addPageHeader(doc, reportTitleForHeader);


    if (data.aiRecommendationContent) {
        yPos = addSectionTitle(doc, `Strategic Recommendation`, yPos, sectionCounter++, reportTitleForHeader);
        yPos = renderAIRecommendation(doc, data.aiRecommendationContent, yPos, reportTitleForHeader);
        
        if (data.aiRecommendationGroundingSources && data.aiRecommendationGroundingSources.length > 0) {
            const requiredSpaceForGroundingHeader = 10;
            yPos = checkAndAddPage(doc, yPos, requiredSpaceForGroundingHeader, reportTitleForHeader);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(TEXT_COLOR_DARK);
            doc.text("Grounding Sources (from AI Web Search):", PAGE_MARGIN_LEFT, yPos);
            yPos += 5;
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(TEXT_COLOR_MEDIUM);
            data.aiRecommendationGroundingSources.forEach(source => {
                const uri = source.web?.uri || source.retrievedContext?.uri;
                const title = source.web?.title || source.retrievedContext?.title || uri;
                if (uri && title) {
                    const requiredLinkSpace = LINE_HEIGHT_NORMAL_TEXT;
                    yPos = checkAndAddPage(doc, yPos, requiredLinkSpace, reportTitleForHeader);
                    doc.textWithLink(`\u2022 ${title}`, PAGE_MARGIN_LEFT + 3, yPos, { url: uri });
                    yPos += requiredLinkSpace;
                }
            });
            yPos += PARAGRAPH_SPACING;
        }
    }


    yPos = addSectionTitle(doc, `Project Input Parameters`, yPos, sectionCounter++, reportTitleForHeader);

    const commonParamsForReport: { key: string, value: string | number | undefined }[] = [
      { key: "Currency", value: data.commonFinancialParams.currency },
      { key: "Ship To Destination", value: data.commonFinancialParams.shipToDestination },
      { key: "Incoterm", value: data.commonFinancialParams.incoterm },
      { key: "Opt-out Installation Cost", value: data.commonFinancialParams.optOutInstallationCost ? "Yes" : "No" },
      { key: "Opt-out Uninstallation Cost", value: data.commonFinancialParams.optOutUninstallationCost ? "Yes" : "No" },
      { key: "Opt-out AirGuard Cost (Annual)", value: data.commonFinancialParams.optOutAirGuardCost ? "Yes" : "No" },
      { key: "Custom Shipping Cost Used", value: data.calculatedShippingDetails.wasCustomShippingCost ? "Yes" : "No" },
    ];
    if (data.calculatedShippingDetails.wasCustomShippingCost) {
        commonParamsForReport.push(
            { key: "Custom Shipping Cost", value: data.calculatedShippingDetails.finalShippingCost }
        );
    } else {
        commonParamsForReport.push(
            { key: "Total Calculated CBM", value: data.calculatedShippingDetails.totalCBM },
            { key: "Selected Shipping Rate", value: `$${data.calculatedShippingDetails.selectedRateUSD.toFixed(2)} USD/CBM` },
            { key: "Calculated Shipping Cost", value: data.calculatedShippingDetails.finalShippingCost }
        );
    }
    yPos = addKeyValuePairs(doc, commonParamsForReport, yPos, data.currency, reportTitleForHeader);
    yPos += PARAGRAPH_SPACING;

    const requiredProductTableHeaderSpace = 10;
    yPos = checkAndAddPage(doc, yPos, requiredProductTableHeaderSpace, reportTitleForHeader);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(TEXT_COLOR_DARK);
    doc.text('Product Selection & Quantities:', PAGE_MARGIN_LEFT, yPos);
    yPos += 6;
    doc.setFont('helvetica', 'normal');

    const productTableData = data.productQuantities.map(pq => {
        const product = data.allProducts.find(p => p.id === pq.productId);
        return [
            product?.name || 'Unknown Product',
            pq.quantity.toString(),
            product?.unit || 'N/A'
        ];
    });

    autoTable(doc, {
        startY: yPos,
        head: [['Product Name', 'Quantity', 'Unit']],
        body: productTableData,
        theme: 'grid',
        headStyles: { fillColor: MCKINSEY_BLUE, textColor: '#FFFFFF', fontStyle: 'bold', fontSize: 9, cellPadding: 2},
        styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.8, lineColor: BORDER_COLOR_LIGHT, lineWidth: 0.1 },
        alternateRowStyles: { fillColor: BACKGROUND_LIGHT_GREY },
        didDrawPage: (hookData) => { 
            if (!isDryRun) addPageFooter(doc); 
            yPos = hookData.cursor?.y || PAGE_MARGIN_TOP; 
            if (hookData.pageNumber > currentPage && !isDryRun) { // A new page was added by autoTable
                currentPage = hookData.pageNumber; // Sync currentPage
                addPageHeader(doc, reportTitleForHeader);
            } else if (hookData.pageNumber === currentPage && yPos < PAGE_MARGIN_TOP + 10 && !isDryRun) { // Content continued on same page near top
                // No need to re-add header if autoTable didn't break page but cursor is high
            }
        }
    });
    yPos = (doc as any).lastAutoTable.finalY + 7;


    const requiredModelParamsHeaderSpace = 10;
    yPos = checkAndAddPage(doc, yPos, requiredModelParamsHeaderSpace, reportTitleForHeader);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(TEXT_COLOR_DARK);
    doc.text('Model-Specific Input Parameters:', PAGE_MARGIN_LEFT, yPos);
    yPos += 6;
    doc.setFont('helvetica', 'normal');

    yPos = addKeyValuePairs(doc, [
        { key: "DP - Material Discount (%)", value: data.directPurchaseInputs.materialDiscountPercentage },
        { key: "DP - Target GM (%)", value: data.directPurchaseInputs.targetGM },
        { key: "DP - Selling Price Discount (%)", value: data.directPurchaseInputs.sellingPriceDiscountPercentage },
        { key: "DP - Tax (%)", value: data.directPurchaseInputs.taxPercentage },
        { key: "DP - Referral Fee (%)", value: data.directPurchaseInputs.referralFeePercentage },
        { key: "DP - Ship. in COGS", value: data.directPurchaseInputs.includeShippingInCOGS ? "Yes" : "No" },
        { key: "DP - Install. in COGS", value: data.directPurchaseInputs.includeInstallationInCOGS ? "Yes" : "No" },
        { key: "DP - 1st Yr AirGuard in COGS", value: data.directPurchaseInputs.includeFirstYearAirGuardInCOGS ? "Yes" : "No" },
        { key: "DP - Uninstall. in COGS", value: data.directPurchaseInputs.includeUninstallationInCOGS ? "Yes" : "No" },
    ], yPos, data.currency, reportTitleForHeader);

    const subscriptionInputItems: {key: string; value: string | number | undefined}[] = [
        { key: "Sub - Price Driver", value: data.subscriptionInputs.pricingDriver === 'gm' ? 'Target GM' : 'Target Payback' },
    ];
    if (data.subscriptionInputs.pricingDriver === 'gm') {
        subscriptionInputItems.push({ key: "Sub - Target GM (%)", value: data.subscriptionInputs.targetGM });
    } else {
        subscriptionInputItems.push({ key: "Sub - Target Payback", value: data.subscriptionInputs.targetPaybackPeriod });
    }
    subscriptionInputItems.push(
        { key: "Sub - Discount (%)", value: data.subscriptionInputs.sellingPriceDiscountPercentage },
        { key: "Sub - Period (Months)", value: data.subscriptionInputs.periodMonths },
        { key: "Sub - Tax (%)", value: data.subscriptionInputs.taxPercentage },
        { key: "Sub - Referral (%)", value: data.subscriptionInputs.referralFeePercentage },
    );
    yPos = addKeyValuePairs(doc, subscriptionInputItems, yPos, data.currency, reportTitleForHeader);

    yPos = addKeyValuePairs(doc, [
        { key: "Lease - Target GM (%)", value: data.leasingInputs.targetGM },
        { key: "Lease - Discount (%)", value: data.leasingInputs.sellingPriceDiscountPercentage },
        { key: "Lease - Period (Months)", value: data.leasingInputs.periodMonths },
        { key: "Lease - Down Pmt (%)", value: data.leasingInputs.downPaymentPercentage },
        { key: "Lease - Residual Val (%)", value: data.leasingInputs.residualValuePercentage },
        { key: "Lease - Interest Rate (% Ann.)", value: data.leasingInputs.interestRateAnnual },
        { key: "Lease - Tax (%)", value: data.leasingInputs.taxPercentage },
        { key: "Lease - Referral (%)", value: data.leasingInputs.referralFeePercentage },
    ], yPos, data.currency, reportTitleForHeader);

    if (data.bankLeasingInputs) {
        yPos = addKeyValuePairs(doc, [
            { key: "Bank Lease - Target GM (%)", value: data.bankLeasingInputs.targetGM },
            { key: "Bank Lease - Cust. DP (%)", value: data.bankLeasingInputs.downPaymentPercentage },
            { key: "Bank Lease - Tax (%)", value: data.bankLeasingInputs.taxPercentage },
            { key: "Bank Lease - Referral (%)", value: data.bankLeasingInputs.referralFeePercentage },
        ], yPos, data.currency, reportTitleForHeader);
    }
    yPos += SECTION_SPACING;

    const financialModels = [
        { title: 'Direct Purchase Analysis', results: data.directPurchaseResults, inputs: data.directPurchaseInputs, charts: { pie: data.directPurchasePieChartSvg, bar: data.directPurchaseBarChartSvg } },
        { title: 'Subscription Analysis', results: data.subscriptionResults, inputs: data.subscriptionInputs, charts: { pie: data.subscriptionPieChartSvg, bar: data.subscriptionBarChartSvg } },
        { title: 'In-House Leasing Analysis', results: data.leasingResults, inputs: data.leasingInputs, charts: { pie: data.leasingPieChartSvg, bar: data.leasingBarChartSvg } },
        { title: 'Bank/3rd Party Leasing Analysis', results: data.bankLeasingResults, inputs: data.bankLeasingInputs, charts: { pie: data.bankLeasingPieChartSvg, bar: data.bankLeasingBarChartSvg } }
    ];
        
    const getModelDetails = (modelName: string, modelResults: CalculatedCosts | null | undefined, modelInputs: any) => {
        if (!modelResults) return [];
        
        if (modelName === 'Direct Purchase Analysis') {
            const dp = modelResults as CalculatedCosts;
             const cogsComponents: string[] = ["Material"];
            if (dp.shippingCostIncludedInCOGS) cogsComponents.push("Shipping");
            if (dp.installationCostIncludedInCOGS) cogsComponents.push("Installation");
            if (dp.airGuardCostIncludedInCOGS_DP) cogsComponents.push("1st Yr AirGuard");
            if (dp.uninstallationCostIncludedInCOGS) cogsComponents.push("Uninstallation");
            const cogsLabel = `Total Direct Costs (COGS: ${cogsComponents.join('+')})`;

            return [
                { key: "Net Material Cost", value: dp.breakdown.material},
                { key: "Installation Cost", value: dp.installationCostOptedOut ? "Opted Out" : dp.calculatedInstallationCost },
                { key: "1st Year AirGuard Cost", value: dp.airGuardCostOptedOut ? "Opted Out" : dp.firstYearAirGuardCostForDP },
                { key: "Uninstallation Cost", value: dp.uninstallationCostOptedOut ? "Opted Out" : dp.calculatedUninstallationCost},
                { key: "Shipping Cost", value: dp.breakdown.shipping },
                { key: cogsLabel, value: dp.costOfGoodsSold },
                { key: "Original Selling Price", value: dp.originalSellingPrice }, 
                { key: "Selling Price Discount", value: dp.sellingPriceDiscountAmount },
                { key: "Final Selling Price", value: dp.finalSellingPrice }, 
                { key: "Tax Amount", value: dp.taxAmount },
                { key: "Customer Invoice Total", value: dp.finalPrice }, 
                { key: "Referral Fee Paid", value: dp.referralFeeAmount },
                { key: "Profit Amount", value: dp.grossProfitAmount }, 
                { key: "Gross Margin (%)", value: dp.grossMarginPercentage }
            ];
        }
        if (modelName === 'Subscription Analysis') {
            const sub = modelResults as CalculatedCosts;
            const subInputs = modelInputs as typeof data.subscriptionInputs;
            const subPeriodMonths = subInputs.periodMonths || 1;
            const monthlyTax = (sub.taxAmount || 0) / subPeriodMonths;
            let gmLabel = "Resulting GM (%)";
            let paybackLabel = "Resulting Payback (mo)";
            if (subInputs.pricingDriver === 'gm') gmLabel = "Target GM (%)";
            if (subInputs.pricingDriver === 'payback') paybackLabel = "Target Payback (mo)";

            return [
                { key: "Monthly Sub Price (Orig.)", value: sub.originalSellingPrice },
                { key: "Monthly Sub Discount", value: sub.sellingPriceDiscountAmount },
                { key: "Monthly Sub Price (Final, ex-tax)", value: sub.finalSellingPrice },
                { key: "Monthly Tax", value: monthlyTax },
                { key: "Monthly Sub Price (Final, incl. tax)", value: sub.monthlySubscriptionPrice },
                { key: "ARR", value: sub.annualRecurringRevenue },
                { key: "Total Revenue (Period)", value: sub.totalSubscriptionRevenue },
                { key: paybackLabel, value: sub.paybackPeriodMonths },
                { key: gmLabel, value: sub.calculatedSubscriptionGM },
                { key: "Total Upfront COGS", value: sub.costOfGoodsSold },
                { key: "Total AirGuard Cost (Period)", value: sub.calculatedAirGuardCostAnnual ? sub.calculatedAirGuardCostAnnual * (subPeriodMonths / 12) : 0},
                { key: "Total Uninstallation Cost", value: sub.calculatedUninstallationCost},
                { key: "Total Referral Fee (Period)", value: sub.referralFeeAmount},
                { key: "Total Costs (Period)", value: sub.totalSubscriptionCost },
                { key: "Total Profit (Period)", value: sub.subscriptionProfit },
            ];
        }
         if (modelName === 'In-House Leasing Analysis') {
            const lease = modelResults as CalculatedCosts;
            const leaseInputs = modelInputs as typeof data.leasingInputs;
            return [
                { key: "Down Payment", value: lease.downPaymentAmount},
                { key: "Net Amount Financed", value: lease.totalLeasedValue },
                { key: "Monthly Lease Pmt (Client, incl. HW tax)", value: lease.monthlyLeasePayment },
                { key: "Total Revenue (excl. client tax)", value: lease.totalLeaseRevenue },
                { key: "Residual Value Realized", value: lease.realizedResidualValue },
                { key: "Total HW COGS (Nafas)", value: lease.costOfGoodsSold },
                { key: "Total AirGuard Cost (Nafas OpEx)", value: lease.calculatedAirGuardCostAnnual ? lease.calculatedAirGuardCostAnnual * ((leaseInputs.periodMonths || 1) / 12) : 0},
                { key: "Total Referral Fee", value: lease.referralFeeAmount},
                { key: "Total Costs (Nafas)", value: lease.totalLeaseCost },
                { key: "Total Profit (Nafas)", value: lease.leaseProfit },
                { key: "Lease GM (Nafas, %)", value: lease.calculatedLeaseGM },
            ];
        }
         if (modelName === 'Bank/3rd Party Leasing Analysis') {
            const bl = modelResults as CalculatedCosts;
            const blInputs = modelInputs as typeof data.bankLeasingInputs;
            return [
                { key: "Nafas Material COGS (Net)", value: bl.priceAfterDiscount - (bl.breakdown.shipping || 0) - (bl.calculatedInstallationCost || 0) - (bl.firstYearAirGuardCostForDP || 0) },
                { key: "Shipping Cost (Nafas COGS)", value: bl.breakdown.shipping },
                { key: "Installation Cost (Nafas COGS)", value: bl.installationCostOptedOut ? "Opted Out" : bl.calculatedInstallationCost },
                { key: "1st Year AirGuard (Nafas COGS)", value: bl.airGuardCostOptedOut ? "Opted Out" : bl.firstYearAirGuardCostForDP },
                { key: "Total Nafas COGS for Sale", value: bl.costOfGoodsSold },
                { key: "Sale Price to Bank/Lessor", value: bl.finalSellingPrice }, 
                { key: "Tax on Sale", value: bl.taxAmount },
                { key: "Total Invoice to Bank", value: bl.finalPrice }, 
                { key: "Nafas Referral Fee Paid", value: bl.referralFeeAmount },
                { key: "Nafas Profit from Sale", value: bl.grossProfitAmount }, 
                { key: "Nafas GM on Sale (%)", value: bl.grossMarginPercentage },
                { key: "Customer Down Payment to Bank (%)", value: blInputs?.downPaymentPercentage },
            ];
        }
        return [];
    };


    for (const model of financialModels) {
        if (model.results) {
            yPos = addSectionTitle(doc, model.title, yPos, sectionCounter++, reportTitleForHeader);
            const details = getModelDetails(model.title, model.results, model.inputs);
            yPos = addKeyValuePairs(doc, details, yPos, data.currency, reportTitleForHeader);

            yPos = addChartSvg(doc, model.charts.pie, yPos, `${model.title} - Cost Composition`, reportTitleForHeader);
            yPos = addChartSvg(doc, model.charts.bar, yPos, `${model.title} - Pricing Overview`, reportTitleForHeader);
        }
    }
    
    // Add Subscription Yearly Breakdown Table
     if (data.subscriptionResults?.yearlySubscriptionBreakdown && data.subscriptionResults.yearlySubscriptionBreakdown.length > 0) {
        const requiredTableSpace = 40; // Estimate
        yPos = checkAndAddPage(doc, yPos, requiredTableSpace, reportTitleForHeader);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(TEXT_COLOR_DARK);
        doc.text('Subscription Yearly Financial Breakdown:', PAGE_MARGIN_LEFT, yPos);
        yPos += 7;
        doc.setFont('helvetica', 'normal');

        const yearlySubTableData = data.subscriptionResults.yearlySubscriptionBreakdown.map(item => [
            item.year.toString(),
            formatCurrencyForPdf(item.annualRevenue, data.currency),
            formatCurrencyForPdf(item.cumulativeRevenue, data.currency),
            formatCurrencyForPdf(item.annualHardwareAmortization, data.currency),
            formatCurrencyForPdf(item.annualAirGuardCost, data.currency),
            formatCurrencyForPdf(item.annualReferralFee, data.currency),
            formatCurrencyForPdf(item.annualUninstallationCostIncurred, data.currency),
            formatCurrencyForPdf(item.annualProfit, data.currency),
            formatCurrencyForPdf(item.cumulativeProfit, data.currency),
            formatCurrencyForPdf(item.cumulativeCashFlow, data.currency),
        ]);

        autoTable(doc, {
            startY: yPos,
            head: [['Year', 'Revenue', 'Cum. Rev.', 'HW Amort.', 'AirGuard', 'Referral', 'Uninstall', 'Profit', 'Cum. Profit', 'Cum. Cash Flow']],
            body: yearlySubTableData,
            theme: 'grid',
            headStyles: { fillColor: MCKINSEY_BLUE, textColor: '#FFFFFF', fontStyle: 'bold', fontSize: 7, cellPadding: 1.5 },
            styles: { font: 'helvetica', fontSize: 6.5, cellPadding: 1, lineColor: BORDER_COLOR_LIGHT, lineWidth: 0.1 },
            alternateRowStyles: { fillColor: BACKGROUND_LIGHT_GREY },
            columnStyles: { 0: { halign: 'center', cellWidth: 10 }, 1: {halign: 'right'}, 2: {halign: 'right'}, 3: {halign: 'right'}, 4: {halign: 'right'}, 5: {halign: 'right'}, 6: {halign: 'right'}, 7: {halign: 'right'}, 8: {halign: 'right'}, 9: {halign: 'right'} },
            didDrawPage: (hookData) => { 
                if (!isDryRun) addPageFooter(doc); 
                yPos = hookData.cursor?.y || PAGE_MARGIN_TOP; 
                if (hookData.pageNumber > currentPage && !isDryRun) {
                    currentPage = hookData.pageNumber;
                    addPageHeader(doc, reportTitleForHeader);
                }
            }
        });
        yPos = (doc as any).lastAutoTable.finalY + 7;
    }

    // Add Leasing Yearly Client Breakdown Table
    if (data.leasingResults?.yearlyLeasingClientBreakdown && data.leasingResults.yearlyLeasingClientBreakdown.length > 0) {
        const requiredTableSpace = 40; // Estimate
        yPos = checkAndAddPage(doc, yPos, requiredTableSpace, reportTitleForHeader);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(TEXT_COLOR_DARK);
        doc.text('In-House Leasing: Client Payment & Nafas Revenue Breakdown (Annual)', PAGE_MARGIN_LEFT, yPos);
        yPos += 7;
        doc.setFont('helvetica', 'normal');

        const yearlyLeasingTableData = data.leasingResults.yearlyLeasingClientBreakdown.map(item => [
            item.year.toString(),
            formatCurrencyForPdf(item.annualLeasePaymentByClient, data.currency),
            formatCurrencyForPdf(item.annualSeparateAirGuardFeeClientExTax, data.currency),
            formatCurrencyForPdf(item.cumulativeLeasePaymentByClient, data.currency),
            formatCurrencyForPdf(item.financingCostComponent, data.currency),
            formatCurrencyForPdf(item.principalRepaymentComponent, data.currency),
            formatCurrencyForPdf(item.nafasAnnualNetRevenue, data.currency),
        ]);
        
        const leasingTableHeaders = ['Year', 'Annual HW Pmt (Client, Incl. Tax)', 'Annual AG Fee (Client, Ex. Tax)', 'Cum. Client Pmt', 'Fin. Cost (Int+Ref)', 'Principal Repaid', 'Nafas Net Rev.'];
        if(data.leasingInputs.bundleAirGuardInLease) {
            leasingTableHeaders.splice(2,1); // remove AG Fee col if bundled
        }

        autoTable(doc, {
            startY: yPos,
            head: [leasingTableHeaders],
            body: yearlyLeasingTableData.map(row => {
                if(data.leasingInputs.bundleAirGuardInLease) row.splice(2,1);
                return row;
            }),
            theme: 'grid',
            headStyles: { fillColor: MCKINSEY_BLUE, textColor: '#FFFFFF', fontStyle: 'bold', fontSize: 7, cellPadding: 1.5 },
            styles: { font: 'helvetica', fontSize: 6.5, cellPadding: 1, lineColor: BORDER_COLOR_LIGHT, lineWidth: 0.1 },
            alternateRowStyles: { fillColor: BACKGROUND_LIGHT_GREY },
             columnStyles: { 0: { halign: 'center', cellWidth: 10 } },
            didDrawPage: (hookData) => { 
                if (!isDryRun) addPageFooter(doc); 
                yPos = hookData.cursor?.y || PAGE_MARGIN_TOP; 
                if (hookData.pageNumber > currentPage && !isDryRun) {
                    currentPage = hookData.pageNumber;
                    addPageHeader(doc, reportTitleForHeader);
                }
            }
        });
        yPos = (doc as any).lastAutoTable.finalY + 7;
    }


    if (data.environmentalImpactParams && data.environmentalImpactResults) {
        yPos = addSectionTitle(doc, `Environmental Impact Analysis`, yPos, sectionCounter++, reportTitleForHeader);

        const envParams = data.environmentalImpactParams;
        const envResults = data.environmentalImpactResults;

        const requiredEnvHeaderSpace = 10;
        yPos = checkAndAddPage(doc, yPos, requiredEnvHeaderSpace, reportTitleForHeader);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(TEXT_COLOR_DARK);
        doc.text('AHU Specifications:', PAGE_MARGIN_LEFT, yPos);
        yPos += 6;
        doc.setFont('helvetica', 'normal');

        if (envParams.ahuDetails && envParams.ahuDetails.length > 0) {
            envParams.ahuDetails.forEach((detail, index) => {
                const existingFilterInfo = EXISTING_FILTER_OPTIONS.find(f => f.value === detail.existingFilterType);
                const detailParams = [
                    { key: `AHU Group ${index + 1} Name`, value: detail.name },
                    { key: `  Quantity`, value: detail.quantity },
                    { key: `  Air Volume (m³/hr/unit)`, value: detail.airVolume_m3hr },
                    { key: `  Existing Filter Type`, value: existingFilterInfo ? existingFilterInfo.label : detail.existingFilterType },
                    { key: `  Existing Filter ΔP (Pa)`, value: detail.existingFilterPressureDrop_Pa },
                ];
                yPos = addKeyValuePairs(doc, detailParams, yPos, data.currency, reportTitleForHeader);
            });
        } else {
            yPos = addKeyValuePairs(doc, [{key: "AHU Details", value: "Not specified"}], yPos, data.currency, reportTitleForHeader);
        }
        yPos += PARAGRAPH_SPACING;

        yPos = checkAndAddPage(doc, yPos, requiredEnvHeaderSpace, reportTitleForHeader);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(TEXT_COLOR_DARK);
        doc.text('General Operational Parameters:', PAGE_MARGIN_LEFT, yPos);
        yPos += 6;
        doc.setFont('helvetica', 'normal');
        yPos = addKeyValuePairs(doc, [
            { key: "Fan Efficiency (%)", value: envParams.fanEfficiencyPercentage },
            { key: "Operation (hrs/day)", value: envParams.operationHoursPerDay },
            { key: "Operation (days/yr)", value: envParams.operationDaysPerYear },
            { key: "Nafas AirGuard Filter ΔP (Pa)", value: envParams.ecoflowFilterPressureDrop_Pa },
            { key: "Energy Cost ($/kWh)", value: envParams.energyCost_per_kWh }, 
            { key: "Carbon Factor (kgCO2e/kWh)", value: envParams.energyToCarbonFactor_kgCO2e_per_kWh },
        ], yPos, data.currency, reportTitleForHeader);
        yPos += PARAGRAPH_SPACING;

        yPos = addChartSvg(doc, data.cumulativeCostChartSvg, yPos, "Cumulative TCO: Existing vs. Nafas AirGuard", reportTitleForHeader);
        yPos += PARAGRAPH_SPACING;


        yPos = checkAndAddPage(doc, yPos, requiredEnvHeaderSpace, reportTitleForHeader);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(TEXT_COLOR_DARK);
        doc.text('Annual Savings with Nafas AirGuard:', PAGE_MARGIN_LEFT, yPos);
        yPos += 6;
        doc.setFont('helvetica', 'normal');
        yPos = addKeyValuePairs(doc, [
            { key: "Energy Saved (kWh/yr)", value: envResults.annualSavings.energy_kWh }, 
            { key: "Cost Saved ($/yr)", value: envResults.annualSavings.cost }, 
            { key: "CO2 Reduced (kgCO2e/yr)", value: envResults.annualSavings.co2_kgCO2e },
        ], yPos, data.currency, reportTitleForHeader); 
        yPos += PARAGRAPH_SPACING;

        yPos = checkAndAddPage(doc, yPos, requiredEnvHeaderSpace, reportTitleForHeader);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(TEXT_COLOR_DARK);
        doc.text('Comparative Analysis (Annual):', PAGE_MARGIN_LEFT, yPos);
        yPos += 6;
        doc.setFont('helvetica', 'normal');

        const envComparisonTableData = [
            ["Energy (kWh)", formatNumberForPdf(envResults.existingFilter.annualEnergyConsumption_kWh,0), formatNumberForPdf(envResults.ecoflowFilter.annualEnergyConsumption_kWh,0), formatNumberForPdf(envResults.annualSavings.energy_kWh,0)],
            [`Energy Cost (${CURRENCY_OPTIONS.find(c => c.value === data.currency)?.label.split(' ')[1] || '$'})`, formatCurrencyForPdf(envResults.existingFilter.annualEnergyCost, data.currency), formatCurrencyForPdf(envResults.ecoflowFilter.annualEnergyCost, data.currency), formatCurrencyForPdf(envResults.annualSavings.cost, data.currency)],
            ["CO2 Emissions (kg)", formatNumberForPdf(envResults.existingFilter.annualCO2Emissions_kgCO2e,0), formatNumberForPdf(envResults.ecoflowFilter.annualCO2Emissions_kgCO2e,0), formatNumberForPdf(envResults.annualSavings.co2_kgCO2e,0)],
        ];
        autoTable(doc, {
            startY: yPos,
            head: [['Metric', 'Existing Filter', 'Nafas AirGuard', 'Savings']],
            body: envComparisonTableData,
            theme: 'grid',
            headStyles: { fillColor: MCKINSEY_BLUE, textColor: '#FFFFFF', fontStyle: 'bold', fontSize: 9, cellPadding: 2 },
            styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.8, lineColor: BORDER_COLOR_LIGHT, lineWidth: 0.1 },
            alternateRowStyles: { fillColor: BACKGROUND_LIGHT_GREY },
            didDrawPage: (hookData) => { 
                if (!isDryRun) addPageFooter(doc); 
                yPos = hookData.cursor?.y || PAGE_MARGIN_TOP; 
                if (hookData.pageNumber > currentPage && !isDryRun) {
                    currentPage = hookData.pageNumber;
                    addPageHeader(doc, reportTitleForHeader);
                }
            }
        });
        yPos = (doc as any).lastAutoTable.finalY + 7;

        yPos = addChartSvg(doc, data.envImpactEnergyChartSvg, yPos, "Annual Energy Consumption Comparison", reportTitleForHeader);
        yPos = addChartSvg(doc, data.envImpactCO2ChartSvg, yPos, "Annual CO2 Emissions Comparison", reportTitleForHeader);
        yPos += PARAGRAPH_SPACING;

        yPos = checkAndAddPage(doc, yPos, requiredEnvHeaderSpace, reportTitleForHeader);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(TEXT_COLOR_DARK);
        doc.text('CO2 Savings Equivalencies (Over 5 Years):', PAGE_MARGIN_LEFT, yPos);
        yPos += 4;
        doc.setFontSize(9);
        doc.setTextColor(TEXT_COLOR_MEDIUM);
        const co2FiveYearSavingsText = `Total CO2 emissions reduced over 5 years: ${formatNumberForPdf(envResults.fiveYearSavings.co2_kgCO2e, 0)} kg CO2e. This is equivalent to:`;
        const co2SplitText = doc.splitTextToSize(co2FiveYearSavingsText, CONTENT_WIDTH);
        yPos = checkAndAddPage(doc, yPos, co2SplitText.length * LINE_HEIGHT_NORMAL_TEXT, reportTitleForHeader);
        doc.text(co2SplitText, PAGE_MARGIN_LEFT, yPos);
        yPos += (co2SplitText.length * LINE_HEIGHT_NORMAL_TEXT) + 2;
        
        doc.setFont('helvetica', 'normal');
        yPos = addKeyValuePairs(doc, [
            { key: "Trees Planted", value: formatNumberForPdf(envResults.equivalencies.treesPlanted, 0) },
            { key: "Km Driven Avoided", value: `${formatNumberForPdf(envResults.equivalencies.kmDrivenAvoided, 0)} km` },
            { key: "Short-Haul Flights Avoided", value: formatNumberForPdf(envResults.equivalencies.shortHaulFlightsAvoided, 0) },
            { key: "Beef Production Avoided", value: `${formatNumberForPdf(envResults.equivalencies.kgBeefProductionAvoided, 0)} kg` },
        ], yPos, data.currency, reportTitleForHeader);
         
         const equivalencyNote = `Equivalency factors (approx): Tree: ${EFFECTIVE_SDG_EQUIVALENCY_FACTORS.kgCO2ePerTreeYear}kgCO2e/yr, Car: ${EFFECTIVE_SDG_EQUIVALENCY_FACTORS.kgCO2ePerKmDriven.toFixed(3)}kgCO2e/km, Flight: ${EFFECTIVE_SDG_EQUIVALENCY_FACTORS.kgCO2ePerShortHaulFlight}kgCO2e/event, Beef: ${EFFECTIVE_SDG_EQUIVALENCY_FACTORS.kgCO2ePerKgBeef}kgCO2e/kg.`;
         const noteSplitText = doc.splitTextToSize(equivalencyNote, CONTENT_WIDTH);
         yPos = checkAndAddPage(doc, yPos, noteSplitText.length * 3.5, reportTitleForHeader); // Smaller line height for this note
         doc.setFontSize(7);
         doc.setTextColor(TEXT_COLOR_LIGHT);
         doc.text(noteSplitText, PAGE_MARGIN_LEFT, yPos);
         yPos += (noteSplitText.length * 3.5) + SECTION_SPACING;
         doc.setTextColor(TEXT_COLOR_DARK); // Reset text color
    }

    if (!isDryRun) addPageFooter(doc); 

    return yPos;
};
