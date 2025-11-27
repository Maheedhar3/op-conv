import imageCompression from 'browser-image-compression';
import { jsPDF } from 'jspdf';
import { ImageFormat, ConversionOptions } from '../types';

const MIME_MAP: Record<string, string> = {
    [ImageFormat.JPG]: 'image/jpeg',
    [ImageFormat.JPEG]: 'image/jpeg',
    [ImageFormat.PNG]: 'image/png',
    [ImageFormat.WEBP]: 'image/webp',
    [ImageFormat.BMP]: 'image/bmp',
    [ImageFormat.PDF]: 'application/pdf'
};

export const formatBytes = (bytes: number, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

export const compressImage = async (
  file: File, 
  options: ConversionOptions
): Promise<Blob> => {
  let workingFile = file;
  const targetMimeType = MIME_MAP[options.targetFormat as ImageFormat] || 'image/jpeg';

  // 1. Resize if dimensions provided
  if (options.width || options.height) {
    try {
        workingFile = await resizeImage(file, options.width, options.height);
    } catch (e) {
        console.warn("Resize failed, proceeding with original dimensions", e);
    }
  }

  // 2. Handle PDF output
  if (options.targetFormat === ImageFormat.PDF) {
    return convertImageToPdf(workingFile);
  }

  // 3. Compress/Convert Image
  
  // Special handling: BMP usually doesn't support compression via browser-image-compression lib efficiently,
  // or the lib might default to PNG/JPG behavior. We use manual canvas conversion for BMP.
  if (options.targetFormat === ImageFormat.BMP) {
      return convertFormatManual(workingFile, targetMimeType);
  }

  const compressionConfig = {
    maxSizeMB: options.targetSizeKB ? options.targetSizeKB / 1024 : 1, // Default to 1MB if not specified
    maxWidthOrHeight: 4096, // High limit as we already resized if needed
    useWebWorker: true,
    fileType: targetMimeType,
    initialQuality: 0.9,
  };

  try {
    let compressedFile = await imageCompression(workingFile, compressionConfig);
    
    // Fallback: If the library returned a different type (sometimes happens), force convert
    if (compressedFile.type !== targetMimeType) {
       return await convertFormatManual(compressedFile, targetMimeType);
    }

    return compressedFile;
  } catch (error) {
    console.warn("Library compression failed, falling back to manual canvas conversion.", error);
    // Fallback to basic canvas conversion if advanced compression fails
    return await convertFormatManual(workingFile, targetMimeType);
  }
};

const resizeImage = (file: File, width?: number, height?: number): Promise<File> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        
        img.onload = () => {
            URL.revokeObjectURL(url);
            
            let targetWidth = width || img.width;
            let targetHeight = height || img.height;

            // Maintain aspect ratio if only one dimension is provided
            if (width && !height) {
                const ratio = img.height / img.width;
                targetHeight = Math.round(width * ratio);
            } else if (height && !width) {
                const ratio = img.width / img.height;
                targetWidth = Math.round(height * ratio);
            }

            const canvas = document.createElement('canvas');
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            const ctx = canvas.getContext('2d');
            
            if (!ctx) {
                reject(new Error("Canvas context failed"));
                return;
            }

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
            
            // Default to source type for resize intermediate step, or PNG if unsupported
            const exportType = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
            
            canvas.toBlob((blob) => {
                if (blob) {
                    const resizedFile = new File([blob], file.name, { 
                        type: exportType, 
                        lastModified: Date.now() 
                    });
                    resolve(resizedFile);
                } else {
                    reject(new Error("Canvas to Blob failed"));
                }
            }, exportType, 0.95);
        };
        
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Failed to load image for resizing"));
        };
        
        img.src = url;
    });
};

const convertFormatManual = (file: File | Blob, format: string): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error("Canvas context failed"));
          return;
        }
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error(`Conversion to ${format} not supported by this browser.`));
        }, format, 0.9);
      };
      img.onerror = () => reject(new Error("Failed to load image for conversion"));
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};

const convertImageToPdf = (file: File): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        try {
            const doc = new jsPDF({
            orientation: img.width > img.height ? 'l' : 'p',
            unit: 'px',
            format: [img.width, img.height]
            });
            
            doc.addImage(img, 'JPEG', 0, 0, img.width, img.height);
            const pdfBlob = doc.output('blob');
            resolve(pdfBlob);
        } catch (e) {
            reject(new Error("Failed to generate PDF from image."));
        }
      };
      img.onerror = () => reject(new Error("Failed to load image for PDF conversion"));
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
};

// Mock PDF Compression
export const compressPdfSimple = async (file: File): Promise<Blob> => {
    return new Promise(resolve => setTimeout(() => resolve(file), 1000));
}