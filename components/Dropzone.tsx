import React, { useRef, useState } from 'react';
import { Upload, FileType, Image as ImageIcon } from 'lucide-react';
import { FileCategory } from '../types';

interface DropzoneProps {
  category: FileCategory;
  onFilesAdded: (files: File[]) => void;
}

const Dropzone: React.FC<DropzoneProps> = ({ category, onFilesAdded }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFiles = (files: File[]) => {
    const validFiles = files.filter(f => {
        if (category === FileCategory.IMAGE) return f.type.startsWith('image/');
        if (category === FileCategory.PDF) return f.type === 'application/pdf';
        return false;
    });
    
    if (validFiles.length > 0) {
      onFilesAdded(validFiles);
    } else {
        alert(`Please upload valid ${category === FileCategory.IMAGE ? 'Image' : 'PDF'} files.`);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const acceptType = category === FileCategory.IMAGE ? "image/*" : "application/pdf";

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative w-full h-64 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300
        ${isDragOver 
          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 scale-[1.01]' 
          : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 hover:bg-slate-50 dark:hover:bg-slate-900 bg-white dark:bg-slate-800'
        }
      `}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        multiple
        accept={acceptType}
        onChange={handleChange}
      />
      
      <div className="p-4 rounded-full bg-indigo-100 dark:bg-indigo-900/30 mb-4 text-indigo-600 dark:text-indigo-400">
        {category === FileCategory.IMAGE ? <ImageIcon size={32} /> : <FileType size={32} />}
      </div>
      
      <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-2">
        {isDragOver ? "Drop files here" : `Upload ${category === FileCategory.IMAGE ? 'Images' : 'PDFs'}`}
      </h3>
      
      <p className="text-slate-500 dark:text-slate-400 text-sm max-w-xs text-center">
        Drag & drop files here or click to browse. 
        <br />
        <span className="text-xs text-slate-400 dark:text-slate-500 mt-2 block">
          Supports {category === FileCategory.IMAGE ? 'JPG, PNG, WEBP, GIF' : 'PDF documents'}
        </span>
      </p>
    </div>
  );
};

export default Dropzone;