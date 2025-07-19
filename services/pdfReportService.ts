
import jsPDF from 'jspdf';
import { ReportData } from '../types';
import * as pdfHelpers from './pdfReportHelpers';

/**
 * Main function to generate the complete, multi-page PDF report.
 * @param data The comprehensive report data object.
 */
export const generatePdfReport = (data: ReportData): void => {
    // 1. Dry Run Pass: Create a temporary document to calculate the total number of pages accurately.
    const tempDoc = new jsPDF({ unit: 'mm', format: 'a4' });
    pdfHelpers.resetPageCounters(); // Reset counters for the dry run
    
    // Render all content without actually drawing it to get the final page count
    renderReportContent(tempDoc, data, pdfHelpers.PAGE_MARGIN_TOP, true);
    const totalPages = pdfHelpers.getTotalPages();

    // 2. Actual Rendering Pass: Create the final document.
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    pdfHelpers.resetPageCounters(); // Reset counters for the final render

    // Render the title page, which does not have standard headers/footers.
    pdfHelpers.addTitlePage(doc, data);

    // Render the main body of the report on subsequent pages, if there's content to show.
    if (data.productQuantities.filter(pq => pq.quantity > 0).length > 0) {
        doc.addPage();
        pdfHelpers.incrementPageCount(); // We are now on page 2
        renderReportContent(doc, data, pdfHelpers.PAGE_MARGIN_TOP, false, totalPages);
    }

    // Save the final document.
    const safeProjectName = data.projectName.replace(/[^\w\s-]/gi, '').replace(/\s+/g, '_');
    doc.save(`${safeProjectName || 'Nafas_Report'}_Strategic.pdf`);
};

/**
 * Orchestrates the rendering of the main report content after the title page.
 * @param doc The jsPDF instance.
 * @param data The report data.
 * @param initialYPos The starting Y position for rendering.
 * @param isDryRun If true, only page counting logic is executed.
 * @param totalPages The total page count determined from the dry run.
 * @returns The final Y position on the last page.
 */
const renderReportContent = (doc: jsPDF, data: ReportData, initialYPos: number, isDryRun = false, totalPages = 1): number => {
    let yPos = initialYPos;
    let sectionCounter = 1;
    const reportTitleForHeader = data.projectName || "Nafas Strategic Report";

    // This hook is passed to autoTable to add headers/footers on pages it creates automatically.
    const drawPageHook = (hookData: any) => {
        if (!isDryRun) {
            // Add the standard footer to every page.
            pdfHelpers.addPageFooter(doc, totalPages);
            
            // If autoTable has added a new page, update our page counter and add the header.
            if (hookData.pageNumber > pdfHelpers.getCurrentPage()) {
                pdfHelpers.setCurrentPage(hookData.pageNumber);
                pdfHelpers.addPageHeader(doc, reportTitleForHeader);
            }
        }
    };

    // Add the header to the first page of the main content.
    if (!isDryRun) {
        pdfHelpers.addPageHeader(doc, reportTitleForHeader);
    }

    // Render each major section of the report in logical order.
    // Each rendering function is responsible for managing its own content and page breaks.
    if (data.aiRecommendationContent) {
        yPos = pdfHelpers.renderAiRecommendationSection(doc, data, yPos, sectionCounter++, reportTitleForHeader, isDryRun, totalPages);
    }
    
    yPos = pdfHelpers.renderInputsSection(doc, data, yPos, sectionCounter++, reportTitleForHeader, drawPageHook, isDryRun, totalPages);
    
    yPos = pdfHelpers.renderFinancialResultsSection(doc, data, yPos, sectionCounter++, reportTitleForHeader, drawPageHook, isDryRun, totalPages);

    if (data.environmentalImpactParams && data.environmentalImpactResults) {
        yPos = pdfHelpers.renderEnvironmentalSection(doc, data, yPos, sectionCounter++, reportTitleForHeader, drawPageHook, isDryRun, totalPages);
    }

    // Add the footer to the very last page.
    if (!isDryRun) {
      pdfHelpers.addPageFooter(doc, totalPages);
    }

    return yPos;
};
