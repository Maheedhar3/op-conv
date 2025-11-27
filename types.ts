export enum FileCategory {
  IMAGE = 'IMAGE',
  PDF = 'PDF'
}

export enum PdfMode {
    COMPRESS = 'COMPRESS',
    MERGE = 'MERGE',
    SPLIT = 'SPLIT'
}

export enum FileStatus {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export enum ImageFormat {
  JPG = 'JPG',
  JPEG = 'JPEG',
  PNG = 'PNG',
  WEBP = 'WEBP',
  BMP = 'BMP',
  PDF = 'PDF'
}

export interface ConversionOptions {
  targetFormat: ImageFormat | string;
  targetSizeKB?: number; // Optional target size in KB
  width?: number; // Optional width in px
  height?: number; // Optional height in px
  quality?: number; // 0 to 1
  resizeScale?: number; // 0.1 to 1.0
  customName?: string;
  pageRange?: string; // For PDF Split: "1-3, 5"
}

export interface ProcessedFile {
  id: string;
  originalFile: File;
  previewUrl: string; // Original preview
  status: FileStatus;
  progress: number;
  options: ConversionOptions;
  result?: {
    blob: Blob;
    url: string;
    size: number;
    name: string;
  };
  error?: string;
  pageCount?: number; // For PDF Split display
}

export interface ProcessingStats {
  totalFiles: number;
  completed: number;
  totalOriginalSize: number;
  totalSavedSize: number;
}