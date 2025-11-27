import React from 'react';
import { FileCategory, ProcessedFile, ImageFormat, FileStatus, PdfMode } from '../types';
import { formatBytes } from '../services/imageService';
import { X, Check, Loader2, ArrowRight, FileText, Image as ImageIcon } from 'lucide-react';

interface FileItemProps {
  item: ProcessedFile;
  category: FileCategory;
  pdfMode?: PdfMode;
  onRemove: (id: string) => void;
  onUpdateOptions: (id: string, updates: Partial<ProcessedFile['options']>) => void;
}

const FileItem: React.FC<FileItemProps> = ({ item, category, pdfMode, onRemove, onUpdateOptions }) => {
  const isCompleted = item.status === FileStatus.COMPLETED;
  const isProcessing = item.status === FileStatus.PROCESSING;

  // Render Logic based on mode
  const showOptions = !isCompleted && !isProcessing && pdfMode !== PdfMode.MERGE;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start gap-4">
        {/* Preview / Icon */}
        <div className="w-16 h-16 shrink-0 rounded-lg bg-slate-100 dark:bg-slate-700 overflow-hidden flex items-center justify-center border border-slate-100 dark:border-slate-600 relative">
          {category === FileCategory.IMAGE ? (
            <img src={item.previewUrl} alt="preview" className="w-full h-full object-cover" />
          ) : (
            <>
                <FileText className="text-slate-400 dark:text-slate-500" size={32} />
                {item.pageCount ? (
                    <span className="absolute bottom-1 right-1 text-[10px] font-bold bg-slate-200 dark:bg-slate-600 px-1 rounded text-slate-600 dark:text-slate-300">
                        {item.pageCount}p
                    </span>
                ) : null}
            </>
          )}
        </div>

        {/* Info & Controls */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start mb-1">
            <h4 className="font-medium text-slate-900 dark:text-slate-100 truncate pr-2" title={item.originalFile.name}>
              {item.originalFile.name}
            </h4>
            <button 
              onClick={() => onRemove(item.id)}
              className="text-slate-400 hover:text-red-500 transition-colors"
              disabled={isProcessing}
            >
              <X size={18} />
            </button>
          </div>
          
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
            <span>{formatBytes(item.originalFile.size)}</span>
            <span>•</span>
            <span className="uppercase">{item.originalFile.type.split('/')[1] || 'FILE'}</span>
          </div>

          {/* Options Grid */}
          {showOptions && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-2">
              
              {/* Target Format / Mode Specific Input */}
              {pdfMode === PdfMode.SPLIT ? (
                  <div className="col-span-2">
                     <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                         Pages to Extract <span className="font-normal opacity-70">(Total: {item.pageCount || '?'})</span>
                     </label>
                     <input
                        type="text"
                        placeholder="e.g. 1-3, 5, 8-10"
                        value={item.options.pageRange || ''}
                        onChange={(e) => onUpdateOptions(item.id, { pageRange: e.target.value })}
                        className="w-full text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 dark:text-slate-200"
                     />
                  </div>
              ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Convert To</label>
                    <select
                    value={item.options.targetFormat}
                    onChange={(e) => onUpdateOptions(item.id, { targetFormat: e.target.value })}
                    className="w-full text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 dark:text-slate-200"
                    >
                    {category === FileCategory.IMAGE && (
                        <>
                        <option value={ImageFormat.JPG}>JPG (.jpg)</option>
                        <option value={ImageFormat.JPEG}>JPEG (.jpeg)</option>
                        <option value={ImageFormat.PNG}>PNG</option>
                        <option value={ImageFormat.WEBP}>WEBP</option>
                        <option value={ImageFormat.BMP}>BMP</option>
                        <option value={ImageFormat.PDF}>PDF</option>
                        </>
                    )}
                    {category === FileCategory.PDF && (
                        <option value="application/pdf">PDF (Compressed)</option>
                    )}
                    </select>
                  </div>
              )}

              {/* Resize (Image Only) */}
              {category === FileCategory.IMAGE ? (
                <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Resize (px)</label>
                    <div className="flex items-center gap-2">
                    <input
                        type="number"
                        placeholder="W"
                        value={item.options.width || ''}
                        onChange={(e) => onUpdateOptions(item.id, { width: e.target.value ? parseInt(e.target.value) : undefined })}
                        className="w-full min-w-0 text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 dark:text-slate-200"
                    />
                    <span className="text-slate-400 text-xs">x</span>
                    <input
                        type="number"
                        placeholder="H"
                        value={item.options.height || ''}
                        onChange={(e) => onUpdateOptions(item.id, { height: e.target.value ? parseInt(e.target.value) : undefined })}
                        className="w-full min-w-0 text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 dark:text-slate-200"
                    />
                    </div>
                </div>
              ) : null}

              {/* Target Size (Optional) - Only relevant for compression/conversion */}
              {pdfMode !== PdfMode.SPLIT && (
                <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Target Size (KB)</label>
                    <div className="relative">
                    <input
                        type="number"
                        placeholder="Auto"
                        value={item.options.targetSizeKB || ''}
                        onChange={(e) => onUpdateOptions(item.id, { targetSizeKB: e.target.value ? parseInt(e.target.value) : undefined })}
                        className="w-full text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 dark:text-slate-200"
                    />
                    <span className="absolute right-2 top-1.5 text-xs text-slate-400 pointer-events-none">KB</span>
                    </div>
                </div>
              )}

              {/* Rename File */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Output Name</label>
                <input 
                    type="text" 
                    value={item.options.customName || ''}
                    onChange={(e) => onUpdateOptions(item.id, { customName: e.target.value })}
                    className="w-full text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 dark:text-slate-200"
                    placeholder="Filename"
                />
              </div>
            </div>
          )}

          {/* Result State */}
          {isCompleted && item.result && (
             <div className="mt-3 bg-green-50 dark:bg-green-900/10 border border-green-100 dark:border-green-900/30 rounded-lg p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="bg-green-100 dark:bg-green-900/30 p-1.5 rounded-full text-green-600 dark:text-green-400">
                        <Check size={14} />
                    </div>
                    <div>
                        <div className="text-sm font-semibold text-green-800 dark:text-green-300">Done</div>
                        <div className="text-xs text-green-600 dark:text-green-400 flex gap-1 items-center">
                            {formatBytes(item.result.size)}
                            <ArrowRight size={10} />
                            {pdfMode !== PdfMode.SPLIT && (
                                <span className="font-bold">
                                    {Math.round((1 - item.result.size / item.originalFile.size) * 100)}% saved
                                </span>
                            )}
                        </div>
                    </div>
                </div>
                
                <div className="flex flex-col items-end gap-1">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.result.name}</span>
                </div>
             </div>
          )}

          {isProcessing && (
             <div className="mt-4">
                <div className="flex justify-between text-xs text-indigo-600 dark:text-indigo-400 mb-1.5">
                    <span className="flex items-center gap-1">
                        <Loader2 className="animate-spin" size={12} /> Processing...
                    </span>
                    <span>{item.progress}%</span>
                </div>
                <div className="h-1.5 bg-indigo-100 dark:bg-indigo-900/30 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-indigo-500 transition-all duration-300" 
                        style={{ width: `${item.progress}%` }}
                    />
                </div>
             </div>
          )}
          
          {item.status === FileStatus.ERROR && (
              <div className="mt-3 text-sm text-red-500 bg-red-50 dark:bg-red-900/20 p-2 rounded-lg border border-red-100 dark:border-red-900/30">
                  Error: {item.error || 'Operation failed'}
              </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FileItem;