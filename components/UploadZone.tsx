import React, { useRef } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';

interface UploadZoneProps {
  label: string;
  image: string | null;
  onUpload: (base64: string) => void;
  onRemove: () => void;
  className?: string;
}

export const UploadZone: React.FC<UploadZoneProps> = ({ 
  label, 
  image, 
  onUpload, 
  onRemove,
  className = "" 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpload(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      <label className="block text-xs font-medium text-zen-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
        {label}
      </label>
      
      {image ? (
        <div className="relative group rounded-lg overflow-hidden border border-zen-300 dark:border-slate-700 aspect-video bg-zen-100 dark:bg-black/50">
          <img src={image} alt="Reference" className="w-full h-full object-contain" />
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
             <button 
               onClick={onRemove}
               className="p-2 bg-red-500/80 hover:bg-red-600 text-white rounded-full transition-colors"
               title="Remove image"
             >
               <X size={16} />
             </button>
          </div>
        </div>
      ) : (
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="border border-dashed border-zen-300 dark:border-slate-700 bg-zen-50 dark:bg-slate-900/50 hover:bg-zen-100 dark:hover:bg-slate-800/80 hover:border-zen-400 dark:hover:border-indigo-500/50 rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer transition-all gap-2 h-24 group"
        >
          <div className="p-2 rounded-full bg-zen-200 dark:bg-slate-800 group-hover:bg-zen-300 dark:group-hover:bg-indigo-500/20 text-zen-400 dark:text-slate-400 group-hover:text-zen-700 dark:group-hover:text-indigo-400 transition-colors">
            <Upload size={16} />
          </div>
          <span className="text-xs text-zen-500 dark:text-slate-500 group-hover:text-zen-700 dark:group-hover:text-slate-300">点击上传图片</span>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
          />
        </div>
      )}
    </div>
  );
};