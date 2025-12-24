import React, { useRef } from 'react';
import { Upload, X, Wand2, Image as ImageIcon, Loader2 } from 'lucide-react';
import { Button } from './Button';

interface SceneViewCardProps {
  label: string;
  image: string | null;
  prompt: string;
  isGenerating: boolean;
  onUpload: (base64: string) => void;
  onRemove: () => void;
  onPromptChange: (text: string) => void;
  onGenerate: () => void;
  className?: string;
}

export const SceneViewCard: React.FC<SceneViewCardProps> = ({ 
  label, 
  image, 
  prompt,
  isGenerating,
  onUpload, 
  onRemove,
  onPromptChange,
  onGenerate,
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
    <div className={`flex flex-col gap-2 bg-white dark:bg-slate-900 border border-zen-200 dark:border-slate-800 rounded-lg p-3 ${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center">
        <label className="text-[10px] font-bold text-zen-600 dark:text-slate-400 uppercase tracking-wider">
          {label}
        </label>
        {image && (
          <button 
            onClick={onRemove}
            className="text-zen-400 hover:text-red-500 transition-colors"
            title="移除图片"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Image Area */}
      <div className="relative aspect-video bg-zen-50 dark:bg-black/40 rounded border border-dashed border-zen-300 dark:border-slate-700 overflow-hidden group">
        {image ? (
          <img src={image} alt={label} className="w-full h-full object-cover" />
        ) : isGenerating ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-zen-400 dark:text-indigo-400 gap-2">
            <Loader2 size={24} className="animate-spin" />
            <span className="text-[10px]">构建空间中...</span>
          </div>
        ) : (
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer hover:bg-zen-100 dark:hover:bg-slate-800 transition-colors gap-1 text-zen-400"
          >
            <Upload size={16} />
            <span className="text-[10px]">上传 / 留空生成</span>
          </div>
        )}
        <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            className="hidden" 
        />
      </div>

      {/* Prompt Input */}
      <textarea
        value={prompt}
        onChange={(e) => onPromptChange(e.target.value)}
        placeholder={`描述${label}的细节 (家具/装饰)...`}
        className="w-full h-14 bg-zen-50 dark:bg-slate-950 border border-zen-200 dark:border-slate-700 rounded p-2 text-[10px] resize-none focus:ring-1 focus:ring-indigo-500 outline-none placeholder-zen-300 dark:placeholder-slate-600"
      />

      {/* Generate Button */}
      <Button 
        onClick={onGenerate}
        disabled={isGenerating}
        size="sm"
        variant="secondary"
        className="w-full text-[10px] h-8"
        icon={!isGenerating && <Wand2 size={12} />}
      >
        {isGenerating ? "生成中" : "生成此视角"}
      </Button>
    </div>
  );
};
