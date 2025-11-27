import { PDFDocument } from 'pdf-lib';

export const getPdfPageCount = async (file: File): Promise<number> => {
    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
        return pdfDoc.getPageCount();
    } catch (e) {
        console.error("Failed to count pages", e);
        return 0;
    }
}

export const mergePdfs = async (files: File[]): Promise<Blob> => {
    const mergedPdf = await PDFDocument.create();
    
    for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
    }
    
    const pdfBytes = await mergedPdf.save();
    return new Blob([pdfBytes], { type: 'application/pdf' });
}

export const splitPdf = async (file: File, range: string): Promise<Blob> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(arrayBuffer);
    const newPdf = await PDFDocument.create();
    const totalPages = pdfDoc.getPageCount();
    
    const pageIndices = parsePageRange(range, totalPages);
    
    if (pageIndices.length === 0) {
        throw new Error("Invalid page range selected.");
    }

    const copiedPages = await newPdf.copyPages(pdfDoc, pageIndices);
    copiedPages.forEach((page) => newPdf.addPage(page));
    
    const pdfBytes = await newPdf.save();
    return new Blob([pdfBytes], { type: 'application/pdf' });
}

// Helper to parse range string like "1-3, 5, 8-10" to zero-based indices [0, 1, 2, 4, 7, 8, 9]
const parsePageRange = (range: string, maxPages: number): number[] => {
    const indices = new Set<number>();
    const parts = range.split(',');
    
    parts.forEach(part => {
        const trimmed = part.trim();
        if (trimmed.includes('-')) {
            const [startStr, endStr] = trimmed.split('-');
            const start = parseInt(startStr);
            const end = parseInt(endStr);
            
            if (!isNaN(start) && !isNaN(end)) {
                // Handle reverse ranges or normal ranges
                const low = Math.min(start, end);
                const high = Math.max(start, end);
                
                for (let i = low; i <= high; i++) {
                    if (i >= 1 && i <= maxPages) {
                        indices.add(i - 1); // Convert to 0-based
                    }
                }
            }
        } else {
            const page = parseInt(trimmed);
            if (!isNaN(page) && page >= 1 && page <= maxPages) {
                indices.add(page - 1); // Convert to 0-based
            }
        }
    });
    
    return Array.from(indices).sort((a, b) => a - b);
}