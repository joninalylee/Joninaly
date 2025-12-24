import React from 'react';
import { HistoryItem } from '../types';
import { X, Clock, Image as ImageIcon } from 'lucide-react';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onImageClick: (url: string) => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({ isOpen, onClose, history, onImageClick }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-full sm:w-96 bg-white dark:bg-slate-900 shadow-2xl transform transition-transform duration-300 ease-in-out border-l border-zen-200 dark:border-slate-800 flex flex-col">
      <div className="p-4 border-b border-zen-200 dark:border-slate-800 flex items-center justify-between bg-zen-50 dark:bg-slate-950">
        <h3 className="font-semibold text-zen-800 dark:text-slate-100 flex items-center gap-2">
          <Clock size={16} /> 历史记录 ({history.length})
        </h3>
        <button onClick={onClose} className="p-1 rounded hover:bg-zen-200 dark:hover:bg-slate-800 text-zen-500 dark:text-slate-400">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-4">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-zen-400 dark:text-slate-600 gap-2">
            <ImageIcon size={48} className="opacity-20" />
            <p className="text-sm">暂无生成记录</p>
          </div>
        ) : (
          history.map((item) => (
            <div 
              key={item.id} 
              className="group relative bg-zen-50 dark:bg-slate-950 rounded-lg overflow-hidden border border-zen-200 dark:border-slate-800 hover:border-zen-400 dark:hover:border-indigo-500 transition-colors cursor-pointer"
              onClick={() => onImageClick(item.imageUrl)}
            >
              <div className="aspect-video relative">
                <img src={item.imageUrl} alt="History" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                <div className="absolute top-1 right-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded backdrop-blur-sm">
                  {new Date(item.timestamp).toLocaleTimeString()}
                </div>
              </div>
              <div className="p-2">
                <p className="text-xs text-zen-600 dark:text-slate-400 line-clamp-2">{item.action}</p>
                <div className="mt-1 flex items-center gap-1">
                   <span className={`text-[10px] px-1 rounded ${item.type === 'grid' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300' : 'bg-zen-200 dark:bg-slate-800 text-zen-600 dark:text-slate-400'}`}>
                     {item.type === 'grid' ? '分镜序列' : '单图'}
                   </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};