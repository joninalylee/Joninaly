import React, { useEffect } from 'react';
import { X, Download } from 'lucide-react';

interface ImagePreviewProps {
  imageUrl: string | null;
  onClose: () => void;
}

export const ImagePreview: React.FC<ImagePreviewProps> = ({ imageUrl, onClose }) => {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (imageUrl) {
      window.addEventListener('keydown', handleEsc);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = 'unset';
    };
  }, [imageUrl, onClose]);

  if (!imageUrl) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div className="absolute top-4 right-4 flex gap-4 z-50">
        <a 
          href={imageUrl} 
          download={`shot-preview-${Date.now()}.png`}
          onClick={(e) => e.stopPropagation()}
          className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          title="下载图片"
        >
          <Download size={24} />
        </a>
        <button 
          onClick={onClose}
          className="p-3 rounded-full bg-white/10 hover:bg-red-500/50 text-white transition-colors"
          title="关闭"
        >
          <X size={24} />
        </button>
      </div>
      
      <div 
        className="w-full h-full p-4 md:p-12 flex items-center justify-center"
        onClick={(e) => e.stopPropagation()} // Prevent click through to close
      >
        <img 
          src={imageUrl} 
          alt="Full screen preview" 
          className="max-w-full max-h-full object-contain rounded-md shadow-2xl"
        />
      </div>
      
      <div className="absolute bottom-8 text-white/50 text-sm pointer-events-none">
        按 ESC 退出全屏预览
      </div>
    </div>
  );
};