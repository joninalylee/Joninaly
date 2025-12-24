import React, { useState, useRef, useEffect } from 'react';
import { ScriptShot } from '../types';
import { Button } from './Button';
import { RefreshCw, Camera, MessageSquare, User, Film, FileText, Wand2, X, Check, Grid3x3, Maximize2, Edit3, Video, Play, Volume2, Loader2, Download, Mic, Info } from 'lucide-react';

interface ShotCardProps {
  shot: ScriptShot;
  index: number;
  onRegenerate: (id: string) => void;
  onExpand?: (id: string) => void;
  onUpdateShot: (id: string, updates: Partial<ScriptShot>) => void;
  onEditShot?: (id: string, imageBase64: string, instruction: string, hasSelection: boolean) => void;
  onImageClick: (url: string) => void;
  stylePreset: string;
  aspectRatio: string;
}

interface SelectionBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const ShotCard: React.FC<ShotCardProps> = ({ shot, index, onRegenerate, onExpand, onUpdateShot, onEditShot, onImageClick, stylePreset, aspectRatio }) => {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showCompLogic, setShowCompLogic] = useState(false);
  
  // Edit Mode State (Image)
  const [isEditing, setIsEditing] = useState(false);
  const [editPrompt, setEditPrompt] = useState("");
  const [selection, setSelection] = useState<SelectionBox | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  // Text Edit State
  const [localAction, setLocalAction] = useState(shot.action);
  const [isFocused, setIsFocused] = useState(false);

  // Sync local action state with prop if prop changes externally
  useEffect(() => {
    setLocalAction(shot.action);
  }, [shot.action]);

  const handleActionBlur = () => {
    setIsFocused(false);
    if (localAction !== shot.action) {
      onUpdateShot(shot.id, { action: localAction });
    }
  };

  // Handle drawing the selection box
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!isEditing || !imageContainerRef.current) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * 100;
    const y = (e.clientY - rect.top) / rect.height * 100;
    setStartPos({ x, y });
    setSelection({ x, y, w: 0, h: 0 });
    setIsDrawing(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing || !imageContainerRef.current) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    const currentX = (e.clientX - rect.left) / rect.width * 100;
    const currentY = (e.clientY - rect.top) / rect.height * 100;

    const x = Math.min(currentX, startPos.x);
    const y = Math.min(currentY, startPos.y);
    const w = Math.abs(currentX - startPos.x);
    const h = Math.abs(currentY - startPos.y);

    setSelection({ x, y, w, h });
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
  };

  const handleConfirmEdit = async () => {
    if (!shot.imageUrl || !onEditShot) return;
    
    // If we have a selection, draw it onto the image first
    let finalImage = shot.imageUrl;
    const hasSelection = !!selection && selection.w > 1 && selection.h > 1;

    if (hasSelection && selection) {
      // Create a canvas to draw the red box
      const canvas = document.createElement('canvas');
      const img = new Image();
      img.src = shot.imageUrl;
      await new Promise(resolve => { img.onload = resolve; });
      
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        
        // Draw Red Box matching the selection %
        const rx = (selection.x / 100) * img.width;
        const ry = (selection.y / 100) * img.height;
        const rw = (selection.w / 100) * img.width;
        const rh = (selection.h / 100) * img.height;

        ctx.strokeStyle = 'red';
        ctx.lineWidth = Math.max(3, img.width * 0.005);
        ctx.strokeRect(rx, ry, rw, rh);
        
        finalImage = canvas.toDataURL('image/jpeg', 0.95);
      }
    }

    onEditShot(shot.id, finalImage, editPrompt, hasSelection);
    setIsEditing(false);
    setEditPrompt("");
    setSelection(null);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setSelection(null);
    setEditPrompt("");
  };
  
  // Calculate dynamic aspect ratio style
  const getAspectRatioStyle = () => {
     if (!aspectRatio) return { aspectRatio: '16/9' };
     const ratio = aspectRatio.replace(':', '/');
     return { aspectRatio: ratio };
  };

  return (
    <div className={`bg-white dark:bg-slate-800 border ${isEditing ? 'border-zen-500 dark:border-indigo-400 ring-2 ring-zen-500/20 dark:ring-indigo-500/20' : 'border-zen-200 dark:border-slate-700'} rounded-xl overflow-hidden flex flex-col h-full shadow-lg hover:shadow-zen-700/10 dark:hover:shadow-indigo-500/10 transition-all duration-300`}>
      {/* Header - Top Right: SHOT SIZE (景别) */}
      <div className="p-3 bg-zen-50 dark:bg-slate-900/50 border-b border-zen-200 dark:border-slate-700 flex justify-between items-center transition-colors">
        <span className="font-mono text-xs font-bold text-zen-700 dark:text-indigo-400 bg-zen-200/50 dark:bg-indigo-400/10 px-2 py-1 rounded">
          镜头 {index + 1}
        </span>
        <div className="flex items-center gap-2 text-xs text-zen-500 dark:text-slate-400 min-w-0 flex-1 justify-end ml-4" title="景别 (Shot Size)">
          <Camera size={14} className="shrink-0 text-zen-400 dark:text-indigo-400" />
          <input 
            type="text"
            value={shot.shotSize || ""}
            onChange={(e) => onUpdateShot(shot.id, { shotSize: e.target.value })}
            placeholder="景别 (如: 特写)"
            className="bg-transparent border-b border-dashed border-zen-300 dark:border-slate-700 hover:border-zen-500 dark:hover:border-indigo-400 focus:border-zen-500 dark:focus:border-indigo-500 outline-none text-right w-full max-w-[120px] truncate focus:text-zen-900 dark:focus:text-slate-100 transition-colors cursor-text pb-0.5"
          />
        </div>
      </div>

      {/* Main Image Area with Selection Overlay */}
      <div 
        ref={imageContainerRef}
        className={`relative bg-zen-100 dark:bg-black group ${isEditing ? 'cursor-crosshair' : ''} w-full`}
        style={getAspectRatioStyle()}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {shot.imageUrl ? (
          <>
            <img 
              src={shot.imageUrl} 
              alt={shot.action} 
              className={`w-full h-full object-cover transition-opacity ${isEditing ? 'opacity-90' : ''} pointer-events-none select-none`}
            />
            {!isEditing && (
              <div 
                className="absolute inset-0 cursor-zoom-in"
                onClick={() => onImageClick(shot.imageUrl!)}
                title="点击全屏预览"
              ></div>
            )}
          </>
        ) : shot.isGeneratingImage ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-zen-400 dark:text-slate-400 gap-3">
            <div className="w-8 h-8 border-2 border-zen-700 dark:border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-xs animate-pulse text-center px-4">正在生成 {stylePreset} 风格...</span>
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-zen-400 dark:text-slate-600 gap-2">
            <div className="p-4 rounded-full bg-zen-200/50 dark:bg-slate-800/50">
               <Camera size={24} />
            </div>
            <span className="text-sm">准备生成可视化</span>
          </div>
        )}

        {/* Selection Box Overlay */}
        {isEditing && selection && (
          <div 
            className="absolute border-2 border-red-500 bg-red-500/10 shadow-[0_0_10px_rgba(255,0,0,0.5)] z-20 pointer-events-none"
            style={{
              left: `${selection.x}%`,
              top: `${selection.y}%`,
              width: `${selection.w}%`,
              height: `${selection.h}%`
            }}
          >
            <div className="absolute -top-6 left-0 bg-red-600 text-white text-[10px] px-1.5 py-0.5 rounded font-bold uppercase">
              修改区域
            </div>
          </div>
        )}
        
        {/* Hover Overlay for Regenerate (Only when NOT editing) */}
        {!isEditing && (
          <div className={`absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent flex items-end justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 gap-2 ${shot.isGeneratingImage ? 'hidden' : ''} pointer-events-none`}>
             <div className="flex gap-2 pointer-events-auto">
               <Button 
                 onClick={() => onRegenerate(shot.id)} 
                 size="sm" 
                 variant="primary"
                 icon={<RefreshCw size={14} />}
               >
                 {shot.imageUrl ? '重新生成' : '生成镜头'}
               </Button>
               
               {shot.imageUrl && onEditShot && (
                 <Button
                   onClick={(e) => {
                     e.stopPropagation();
                     setIsEditing(true);
                   }}
                   size="sm"
                   variant="secondary"
                   icon={<Wand2 size={14} />}
                 >
                   精修
                 </Button>
               )}
               
               {shot.imageUrl && (
                 <Button
                   onClick={(e) => {
                      e.stopPropagation();
                      onImageClick(shot.imageUrl!);
                   }}
                   size="sm"
                   variant="ghost"
                   className="text-white hover:bg-white/20"
                 >
                   <Maximize2 size={14} />
                 </Button>
               )}
             </div>
          </div>
        )}
      </div>

      {/* Edit Mode Controls */}
      {isEditing && (
        <div className="p-4 bg-zen-100 dark:bg-slate-900 border-b border-zen-200 dark:border-slate-700 animate-in slide-in-from-top-2 fade-in">
           <div className="flex items-center justify-between mb-2">
             <span className="text-xs font-bold text-zen-700 dark:text-indigo-400 flex items-center gap-1">
               <Wand2 size={12} /> 画面精修模式
             </span>
             <button onClick={handleCancelEdit} className="text-zen-400 hover:text-zen-700 dark:hover:text-slate-200">
               <X size={14} />
             </button>
           </div>
           
           <p className="text-[10px] text-zen-500 dark:text-slate-400 mb-2">
             {selection && selection.w > 1 ? "已选定红框区域。请输入修改指令：" : "在图片上拖拽框选修改区域，或直接输入全局指令："}
           </p>

           <div className="flex gap-2">
             <input 
               type="text" 
               value={editPrompt}
               onChange={(e) => setEditPrompt(e.target.value)}
               placeholder="例如：把这个人换成穿西装的..."
               className="flex-1 text-sm bg-white dark:bg-slate-800 border border-zen-300 dark:border-slate-600 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-zen-500 dark:focus:ring-indigo-500 outline-none text-zen-900 dark:text-slate-100"
               onKeyDown={(e) => e.key === 'Enter' && handleConfirmEdit()}
             />
             <Button 
               size="sm" 
               variant="primary" 
               onClick={handleConfirmEdit}
               disabled={!editPrompt.trim()}
             >
               <Check size={14} />
             </Button>
           </div>
        </div>
      )}

      {/* Content Area */}
      <div className="p-4 flex-1 flex flex-col gap-3">
        
        {/* AUDIO PLAYER - HIGH VISIBILITY POSITIONING BELOW IMAGE */}
        {(shot.dialogue && shot.dialogue.trim().length > 0) && (
          <div className="flex items-center gap-3 bg-indigo-100 dark:bg-indigo-900/40 p-3 rounded-lg border-2 border-indigo-200 dark:border-indigo-700 shadow-md animate-in fade-in transition-all">
             {shot.isGeneratingAudio ? (
               <div className="flex items-center gap-2 text-xs text-indigo-700 dark:text-indigo-300 animate-pulse w-full justify-center py-1 font-medium">
                 <Loader2 size={16} className="animate-spin" />
                 <span>正在生成对白语音... (TTS 2.0)</span>
               </div>
             ) : shot.audioUrl ? (
               <div className="w-full flex items-center gap-2">
                  <div className="p-2 bg-indigo-600 dark:bg-indigo-600 rounded-full text-white shadow-sm">
                    <Volume2 size={16} />
                  </div>
                  <audio 
                    controls 
                    src={shot.audioUrl} 
                    className="w-full h-8 block custom-audio" 
                    title="播放对白"
                  />
                  <a 
                    href={shot.audioUrl} 
                    download={`dialogue_shot_${index+1}.wav`}
                    className="p-2 bg-white dark:bg-slate-800 hover:bg-zen-100 dark:hover:bg-slate-700 rounded text-zen-600 dark:text-slate-300 transition-colors border border-zen-200 dark:border-slate-700 shadow-sm"
                    title="下载音频"
                  >
                    <Download size={16} />
                  </a>
               </div>
             ) : (
               /* Generate Button if not generated yet (e.g. failure fallback) */
               <div className="flex items-center justify-between w-full px-1">
                  <div className="flex flex-col">
                    <span className="flex items-center gap-2 text-xs font-bold text-indigo-800 dark:text-indigo-300">
                      <MessageSquare size={14} />
                      检测到对白
                    </span>
                    <span className="text-[10px] text-indigo-600/80 dark:text-indigo-400/80 truncate max-w-[150px]">"{shot.dialogue.slice(0, 20)}..."</span>
                  </div>
                  <button 
                    onClick={() => onRegenerate(shot.id)} 
                    className="flex items-center gap-1 text-xs bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-full transition-colors shadow-lg shadow-indigo-500/30"
                  >
                    <Mic size={12} />
                    生成语音
                  </button>
               </div>
             )}
          </div>
        )}

        <div className="flex-1">
          <div className="flex items-center justify-between mb-1">
            <h4 className="text-sm font-medium text-zen-800 dark:text-slate-200 flex items-center gap-2">
              <span className="mt-0.5"><User size={14} className="text-zen-600 dark:text-indigo-400" /></span>
              {shot.characterFocus}
            </h4>
            
            {/* Quick Regenerate Button available when text is modified or focused */}
            {(isFocused || localAction !== shot.action) && (
              <button 
                 onClick={() => {
                   onUpdateShot(shot.id, { action: localAction });
                   onRegenerate(shot.id);
                 }}
                 className="text-[10px] flex items-center gap-1 bg-zen-100 dark:bg-slate-700 text-zen-700 dark:text-slate-200 px-2 py-1 rounded hover:bg-zen-200 dark:hover:bg-slate-600 transition-colors animate-in fade-in"
              >
                 <RefreshCw size={10} /> 保存并重新生成
              </button>
            )}
          </div>
          
          <div className="relative group/text">
             <textarea
               value={localAction}
               onChange={(e) => setLocalAction(e.target.value)}
               onFocus={() => setIsFocused(true)}
               onBlur={handleActionBlur}
               className="w-full text-sm text-zen-600 dark:text-slate-400 leading-relaxed bg-transparent border border-transparent hover:border-zen-200 dark:hover:border-slate-700 focus:border-zen-300 dark:focus:border-indigo-500 rounded p-1.5 -ml-1.5 transition-all resize-none outline-none focus:bg-white dark:focus:bg-slate-900/50 min-h-[5rem] custom-scrollbar focus:ring-2 focus:ring-zen-100 dark:focus:ring-indigo-500/10"
               title="点击修改提示词"
             />
             {!isFocused && (
               <div className="absolute top-1 right-1 opacity-0 group-hover/text:opacity-100 transition-opacity pointer-events-none">
                 <Edit3 size={12} className="text-zen-400 dark:text-slate-500" />
               </div>
             )}
          </div>

           {/* Composition Logic Display */}
           <div className="mt-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-lg p-2.5">
              <div 
                className="flex items-center gap-2 text-[10px] font-bold text-amber-800 dark:text-amber-200 cursor-pointer select-none"
                onClick={() => setShowCompLogic(!showCompLogic)}
              >
                 <Info size={12} />
                 <span>构图参考 & 逻辑 (点击展开)</span>
              </div>
              {showCompLogic && (
                <p className="mt-1 text-[10px] text-amber-700 dark:text-amber-300 leading-relaxed whitespace-pre-wrap animate-in fade-in">
                  {shot.composition || "智能构图分析中..."}
                </p>
              )}
           </div>

           {/* Bottom Action Bar: Angle (Left) & Composition (Right) */}
           <div className="flex items-center justify-between mt-2 pt-2 border-t border-dashed border-zen-200 dark:border-slate-800/50">
             
             {/* Left: ANGLE (机位) */}
             <div className="flex items-center gap-2 text-xs text-zen-500 dark:text-slate-400 flex-1 mr-2 relative group/cam" title="机位/角度 (Camera Angle)">
                <Video size={12} className="shrink-0 text-zen-400 dark:text-slate-500" />
                <input 
                  type="text"
                  value={shot.angle || ""}
                  onChange={(e) => onUpdateShot(shot.id, { angle: e.target.value })}
                  placeholder="机位 (如: 仰拍)"
                  className="bg-transparent border-b border-dashed border-zen-300 dark:border-slate-700 hover:border-zen-500 dark:hover:border-indigo-400 focus:border-zen-500 dark:focus:border-indigo-500 outline-none text-left w-full truncate focus:text-zen-900 dark:focus:text-slate-100 transition-colors cursor-text pb-0.5"
                />
             </div>

             {/* Right: COMPOSITION (构图) */}
             <div className="flex items-center justify-end gap-2 text-xs text-zen-500 dark:text-slate-400 flex-1 ml-2 text-right relative group/comp" title="构图方式 (Composition)">
                <Grid3x3 size={12} className="shrink-0 text-zen-400 dark:text-slate-500" />
                <input 
                  type="text"
                  value={shot.composition ? shot.composition.split('|')[0].slice(0, 15) + "..." : ""}
                  readOnly
                  placeholder="构图方式"
                  className="bg-transparent border-b border-dashed border-zen-300 dark:border-slate-700 hover:border-zen-500 dark:hover:border-indigo-400 focus:border-zen-500 dark:focus:border-indigo-500 outline-none text-right w-full truncate focus:text-zen-900 dark:focus:text-slate-100 transition-colors cursor-default pb-0.5"
                />
             </div>
           </div>
        </div>

        {/* Expansion / Sequence Section */}
        {shot.imageUrl && !shot.isGeneratingImage && (
          <div className="pt-3 border-t border-zen-200 dark:border-slate-700/50">
            {shot.expandedSequence ? (
              <div className="space-y-3">
                 <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zen-700 dark:text-indigo-300 flex items-center gap-1">
                      <Film size={12} /> 9帧分镜序列
                    </span>
                    <button 
                      onClick={() => setShowBreakdown(!showBreakdown)}
                      className="text-xs text-zen-500 hover:text-zen-800 dark:text-slate-500 dark:hover:text-slate-300 flex items-center gap-1"
                    >
                      <FileText size={12} />
                      {showBreakdown ? '隐藏详情' : '查看分析'}
                    </button>
                 </div>
                 
                 {/* The 3x3 Grid Image - Click to preview */}
                 <div 
                   className="rounded-lg overflow-hidden border border-zen-300 dark:border-indigo-500/30 shadow-lg shadow-zen-700/10 dark:shadow-indigo-900/20 cursor-pointer hover:opacity-95 transition-opacity" 
                   onClick={() => onImageClick(shot.expandedSequence!.gridImageUrl)}
                 >
                    <img src={shot.expandedSequence.gridImageUrl} className="w-full h-auto" alt="Contact sheet" />
                 </div>

                 {/* Breakdown Text (Collapsible) */}
                 {showBreakdown && (
                   <div className="bg-zen-50 dark:bg-slate-950 p-3 rounded text-xs text-zen-600 dark:text-slate-400 font-mono whitespace-pre-wrap max-h-60 overflow-y-auto custom-scrollbar border border-zen-200 dark:border-slate-800">
                     {shot.expandedSequence.breakdown}
                   </div>
                 )}
              </div>
            ) : (
              <Button 
                onClick={() => onExpand && onExpand(shot.id)}
                size="sm"
                variant="secondary"
                isLoading={shot.isExpanding}
                className="w-full border border-zen-300 dark:border-indigo-500/20 bg-zen-100 dark:bg-indigo-500/10 hover:bg-zen-200 dark:hover:bg-indigo-500/20 text-zen-700 dark:text-indigo-300"
                icon={<Film size={14} />}
              >
                🎬 拓展为分镜序列 (伪3D多视角)
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};