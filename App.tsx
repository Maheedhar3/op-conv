import React, { useState, useEffect } from 'react';
import { 
    Settings, Image as ImageIcon, FileText, Download, RefreshCw, 
    ArrowLeft, Zap, Moon, Sun, ChevronLeft, ArrowRight,
    Layers, Scissors, Minimize2, Plus, GripVertical
} from 'lucide-react';
import Dropzone from './components/Dropzone';
import FileItem from './components/FileItem';
import { 
    FileCategory, ProcessedFile, FileStatus, 
    ImageFormat, ConversionOptions, PdfMode 
} from './types';
import { compressImage, compressPdfSimple, formatBytes } from './services/imageService';
import { mergePdfs, splitPdf, getPdfPageCount } from './services/pdfService';
import { v4 as uuidv4 } from 'uuid';

const App: React.FC = () => {
  const [category, setCategory] = useState<FileCategory | null>(null);
  const [pdfMode, setPdfMode] = useState<PdfMode>(PdfMode.COMPRESS);
  const [files, setFiles] = useState<ProcessedFile[]>([]);
  const [isProcessingAll, setIsProcessingAll] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [mergedResult, setMergedResult] = useState<{ url: string; name: string; size: number } | null>(null);
  const [mergeName, setMergeName] = useState("merged-document");

  // Initialize theme
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setIsDark(true);
    }
  }, []);

  // Apply theme class
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Auto-scroll to bottom when files added
  const endRef = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (files.length > 0) {
        endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [files.length]);

  const handleCategorySelect = (cat: FileCategory) => {
    setCategory(cat);
    // Reset mode to compress by default
    setPdfMode(PdfMode.COMPRESS);
    setFiles([]);
    setMergedResult(null);
  };

  const handlePdfModeChange = (mode: PdfMode) => {
      setPdfMode(mode);
      setMergedResult(null);
  };

  const handleFilesAdded = async (newFiles: File[]) => {
    const processedNewFiles: ProcessedFile[] = await Promise.all(newFiles.map(async file => {
      let pageCount = 0;
      if (category === FileCategory.PDF) {
          pageCount = await getPdfPageCount(file);
      }

      return {
        id: uuidv4(),
        originalFile: file,
        previewUrl: URL.createObjectURL(file),
        status: FileStatus.IDLE,
        progress: 0,
        pageCount: pageCount,
        options: {
            targetFormat: category === FileCategory.IMAGE ? ImageFormat.JPG : 'application/pdf',
            targetSizeKB: undefined,
            customName: file.name.substring(0, file.name.lastIndexOf('.')),
            pageRange: category === FileCategory.PDF ? `1-${pageCount || 1}` : undefined
        }
      };
    }));

    setFiles(prev => [...prev, ...processedNewFiles]);
  };

  const handleRemoveFile = (id: string) => {
    setFiles(prev => {
        const file = prev.find(f => f.id === id);
        if (file) URL.revokeObjectURL(file.previewUrl);
        return prev.filter(f => f.id !== id);
    });
  };

  const handleUpdateOptions = (id: string, updates: Partial<ConversionOptions>) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, options: { ...f.options, ...updates } } : f));
  };

  const processFile = async (fileItem: ProcessedFile): Promise<ProcessedFile> => {
    try {
        const updateProgress = (prog: number) => {
            setFiles(current => current.map(f => f.id === fileItem.id ? { ...f, progress: prog } : f));
        };

        updateProgress(10);
        let blob: Blob;
        
        if (category === FileCategory.IMAGE) {
            blob = await compressImage(fileItem.originalFile, fileItem.options);
        } else {
            if (pdfMode === PdfMode.SPLIT && fileItem.options.pageRange) {
                blob = await splitPdf(fileItem.originalFile, fileItem.options.pageRange);
            } else {
                blob = await compressPdfSimple(fileItem.originalFile);
            }
        }

        updateProgress(90);

        const extensionMap: Record<string, string> = {
            [ImageFormat.JPG]: 'jpg',
            [ImageFormat.JPEG]: 'jpeg',
            [ImageFormat.PNG]: 'png',
            [ImageFormat.WEBP]: 'webp',
            [ImageFormat.BMP]: 'bmp',
            [ImageFormat.PDF]: 'pdf'
        };

        const ext = extensionMap[fileItem.options.targetFormat] || 'bin';
        const finalName = `${fileItem.options.customName || 'converted'}.${ext}`;

        updateProgress(100);

        return {
            ...fileItem,
            status: FileStatus.COMPLETED,
            progress: 100,
            result: {
                blob,
                url: URL.createObjectURL(blob),
                size: blob.size,
                name: finalName
            }
        };

    } catch (e: any) {
        return {
            ...fileItem,
            status: FileStatus.ERROR,
            error: e.message || "Failed to convert"
        };
    }
  };

  const handleMergeAll = async () => {
    if (files.length < 2) {
        alert("Please add at least 2 PDF files to merge.");
        return;
    }

    setIsProcessingAll(true);
    try {
        const sourceFiles = files.map(f => f.originalFile);
        const mergedBlob = await mergePdfs(sourceFiles);
        
        const url = URL.createObjectURL(mergedBlob);
        setMergedResult({
            url,
            name: `${mergeName}.pdf`,
            size: mergedBlob.size
        });
        
        setFiles(prev => prev.map(f => ({ ...f, status: FileStatus.COMPLETED, progress: 100 })));

    } catch (error) {
        console.error("Merge failed", error);
        alert("Failed to merge PDFs. Please ensure all files are valid.");
    } finally {
        setIsProcessingAll(false);
    }
  };

  const handleProcessAll = async () => {
    if (category === FileCategory.PDF && pdfMode === PdfMode.MERGE) {
        handleMergeAll();
        return;
    }

    setIsProcessingAll(true);
    const queue = files.filter(f => f.status === FileStatus.IDLE || f.status === FileStatus.ERROR);
    
    for (const fileItem of queue) {
        setFiles(prev => prev.map(f => f.id === fileItem.id ? { ...f, status: FileStatus.PROCESSING, progress: 0 } : f));
        const resultItem = await processFile(fileItem);
        setFiles(prev => prev.map(f => f.id === fileItem.id ? resultItem : f));
    }
    setIsProcessingAll(false);
  };

  const handleDownload = (url: string, name: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const goBack = () => {
    if (files.length > 0) {
        if (window.confirm("Going back will remove your current files. Continue?")) {
            resetApp();
        }
    } else {
        resetApp();
    }
  };

  const resetApp = () => {
    files.forEach(f => {
        URL.revokeObjectURL(f.previewUrl);
        if (f.result) URL.revokeObjectURL(f.result.url);
    });
    setFiles([]);
    setCategory(null);
    setMergedResult(null);
  };

  const TabButton = ({ active, onClick, icon: Icon, label }: any) => (
      <button 
        onClick={onClick}
        className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
            active 
            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 dark:shadow-indigo-900/40' 
            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
        }`}
      >
          <Icon size={16} /> {label}
      </button>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300 pb-40">
      
      {/* Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30 transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
             {category && (
                <button 
                    onClick={goBack}
                    className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors"
                    title="Back to Home"
                >
                    <ArrowLeft size={20} />
                </button>
             )}
             
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => category ? goBack() : null}>
                <div className="bg-indigo-600 p-2 rounded-lg text-white">
                    <Zap size={20} fill="currentColor" />
                </div>
                <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-indigo-500 dark:from-indigo-400 dark:to-indigo-300 select-none">
                OptiConvert
                </h1>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsDark(!isDark)}
                className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              
              {category && files.length > 0 && (
                <button 
                    onClick={resetApp}
                    className="hidden sm:flex text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 items-center gap-1 px-3 py-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                    <RefreshCw size={14} /> Clear All
                </button>
              )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        
        {!category ? (
          <div className="mt-12 animate-fade-in">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-4">What would you like to convert?</h2>
              <p className="text-slate-500 dark:text-slate-400 max-w-lg mx-auto">
                Select a file type to get started. We support bulk optimization, format conversion, PDF merging, and splitting.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              <button 
                onClick={() => handleCategorySelect(FileCategory.IMAGE)}
                className="group relative p-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-100 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 hover:shadow-xl dark:hover:shadow-indigo-900/10 transition-all duration-300 text-left"
              >
                <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ArrowRight className="text-indigo-500" />
                </div>
                <div className="w-14 h-14 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-6 group-hover:scale-110 transition-transform">
                  <ImageIcon size={32} />
                </div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Image Converter</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">
                  Convert JPG, PNG, WEBP, BMP. Resize and compress to specific file sizes.
                </p>
              </button>

              <button 
                onClick={() => handleCategorySelect(FileCategory.PDF)}
                className="group relative p-8 bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-100 dark:border-slate-800 hover:border-red-500 dark:hover:border-red-500 hover:shadow-xl dark:hover:shadow-red-900/10 transition-all duration-300 text-left"
              >
                <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ArrowRight className="text-red-500" />
                </div>
                <div className="w-14 h-14 bg-red-50 dark:bg-red-900/20 rounded-xl flex items-center justify-center text-red-600 dark:text-red-400 mb-6 group-hover:scale-110 transition-transform">
                  <FileText size={32} />
                </div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">PDF Tools</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm">
                  Compress PDF size, merge multiple PDFs into one, or split specific pages.
                </p>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                 <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <button onClick={goBack} className="hover:text-indigo-500 dark:hover:text-indigo-400 flex items-center gap-1 transition-colors">
                        <ChevronLeft size={16} /> Home
                    </button>
                    <span>/</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                        {category === FileCategory.IMAGE ? 'Image Processing' : 'PDF Tools'}
                    </span>
                 </div>

                 {category === FileCategory.PDF && (
                     <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-xl">
                         <TabButton active={pdfMode === PdfMode.COMPRESS} onClick={() => handlePdfModeChange(PdfMode.COMPRESS)} icon={Minimize2} label="Compress" />
                         <TabButton active={pdfMode === PdfMode.MERGE} onClick={() => handlePdfModeChange(PdfMode.MERGE)} icon={Layers} label="Merge" />
                         <TabButton active={pdfMode === PdfMode.SPLIT} onClick={() => handlePdfModeChange(PdfMode.SPLIT)} icon={Scissors} label="Split" />
                     </div>
                 )}
            </div>
            
            {category === FileCategory.PDF && (
                <div className="text-center sm:text-left text-sm text-slate-500 dark:text-slate-400 bg-blue-50 dark:bg-blue-900/10 p-3 rounded-lg border border-blue-100 dark:border-blue-900/30">
                    {pdfMode === PdfMode.COMPRESS && "Upload PDFs to reduce their file size while maintaining quality."}
                    {pdfMode === PdfMode.MERGE && "Upload multiple PDFs. They will be combined into a single document in the order listed."}
                    {pdfMode === PdfMode.SPLIT && "Upload PDFs and specify which pages to extract (e.g. 1-3, 5)."}
                </div>
            )}

            <Dropzone category={category} onFilesAdded={handleFilesAdded} />

            {files.length > 0 && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
                           <Settings size={20} className="text-slate-400"/> 
                           {pdfMode === PdfMode.MERGE ? "Merge Order" : "Files to Process"} ({files.length})
                        </h3>
                    </div>
                    
                    <div className="grid gap-4">
                        {files.map(file => (
                            <FileItem 
                                key={file.id} 
                                item={file} 
                                category={category} 
                                pdfMode={pdfMode}
                                onRemove={handleRemoveFile}
                                onUpdateOptions={handleUpdateOptions}
                            />
                        ))}
                    </div>
                    <div ref={endRef} />
                </div>
            )}
            
            {files.length === 0 && (
                <div className="text-center py-12 text-slate-400 dark:text-slate-600">
                    <p>Files you upload will appear here.</p>
                </div>
            )}

            {mergedResult && (
                <div className="mt-8 bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-900/30 rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                     <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center text-green-600 dark:text-green-400">
                            <Layers size={24} />
                        </div>
                        <div>
                            <h4 className="font-bold text-green-800 dark:text-green-300 text-lg">Merge Successful!</h4>
                            <p className="text-green-600 dark:text-green-400 text-sm">
                                {mergedResult.name} • {formatBytes(mergedResult.size)}
                            </p>
                        </div>
                     </div>
                     <button
                        onClick={() => handleDownload(mergedResult.url, mergedResult.name)}
                        className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium shadow-sm transition-colors flex items-center gap-2"
                     >
                        <Download size={18} /> Download Merged PDF
                     </button>
                </div>
            )}

          </div>
        )}
      </main>

      {files.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] dark:shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.3)] p-4 z-40 transition-colors duration-300">
            <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
                
                <div className="text-sm text-slate-500 dark:text-slate-400 hidden sm:block flex-1">
                    {pdfMode === PdfMode.MERGE ? (
                        <div className="flex items-center gap-2">
                            <label className="font-medium">Filename:</label>
                            <input 
                                type="text"
                                value={mergeName}
                                onChange={(e) => setMergeName(e.target.value)}
                                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                            <span className="text-slate-400">.pdf</span>
                        </div>
                    ) : (
                        <span>{files.filter(f => f.status === FileStatus.COMPLETED).length} / {files.length} Completed</span>
                    )}
                </div>
                
                <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                    <button 
                        className="px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors w-1/2 sm:w-auto"
                        onClick={() => (document.querySelector('input[type="file"]') as HTMLInputElement)?.click()} 
                    >
                        <span className="hidden sm:inline">Add Files</span>
                        <span className="sm:hidden">Add</span>
                    </button>

                    {files.some(f => f.status !== FileStatus.COMPLETED) || (pdfMode === PdfMode.MERGE && !mergedResult) ? (
                        <button
                            onClick={handleProcessAll}
                            disabled={isProcessingAll}
                            className={`
                                flex-1 sm:flex-none px-8 py-3 rounded-xl font-bold text-white shadow-lg shadow-indigo-200 dark:shadow-indigo-900/40 transition-all flex items-center justify-center gap-2
                                ${isProcessingAll 
                                    ? 'bg-indigo-400 dark:bg-indigo-500 cursor-not-allowed' 
                                    : 'bg-indigo-600 hover:bg-indigo-700 hover:scale-105 active:scale-95'
                                }
                            `}
                        >
                            {isProcessingAll ? (
                                <><Loader2 className="animate-spin" size={20} /> Processing...</>
                            ) : (
                                <>
                                    {pdfMode === PdfMode.MERGE ? <Layers size={20} /> : <RefreshCw size={20} />} 
                                    {pdfMode === PdfMode.MERGE ? "Merge All" : (pdfMode === PdfMode.SPLIT ? "Split All" : "Convert All")}
                                </>
                            )}
                        </button>
                    ) : (
                        <button
                            onClick={() => {
                                if (mergedResult) {
                                    handleDownload(mergedResult.url, mergedResult.name);
                                } else {
                                    files.forEach(f => f.result && handleDownload(f.result.url, f.result.name));
                                }
                            }}
                            className="flex-1 sm:flex-none px-8 py-3 rounded-xl font-bold text-white bg-green-600 hover:bg-green-700 shadow-lg shadow-green-200 dark:shadow-green-900/40 transition-all flex items-center justify-center gap-2 hover:scale-105"
                        >
                            <Download size={20} /> Download
                        </button>
                    )}
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

const Loader2 = ({ className, size }: { className?: string, size?: number }) => (
    <svg 
        className={className} 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="2" 
        strokeLinecap="round" 
        strokeLinejoin="round"
    >
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
);

export default App;