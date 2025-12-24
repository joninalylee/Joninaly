import React, { useState } from 'react';
import { UploadZone } from './UploadZone';
import { Button } from './Button';
import { generateVeoVideo } from '../services/gemini';
import { Film, Video, Loader2, Download, AlertCircle } from 'lucide-react';

interface VeoStudioProps {
  className?: string;
}

export const VeoStudio: React.FC<VeoStudioProps> = ({ className = "" }) => {
  const [startImage, setStartImage] = useState<string | null>(null);
  const [endImage, setEndImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!startImage || !endImage || !prompt.trim()) {
      setError("请上传首帧、尾帧并输入连接提示词。");
      return;
    }
    
    // Ensure Key is selected
    if (window.aistudio) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
            await window.aistudio.openSelectKey();
        }
    }

    setIsGenerating(true);
    setError(null);
    setVideoUrl(null);

    try {
      const url = await generateVeoVideo(prompt, startImage, endImage);
      setVideoUrl(url);
    } catch (err: any) {
      setError("视频生成失败。请确保您使用的是付费项目 API Key，且该项目有权限访问 Veo 模型。");
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className={`bg-white dark:bg-slate-900 border border-zen-200 dark:border-slate-800 rounded-xl p-6 shadow-xl dark:shadow-none ${className}`}>
      <div className="flex items-center gap-2 mb-6 border-b border-zen-100 dark:border-slate-800 pb-4">
        <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg text-indigo-600 dark:text-indigo-400">
           <Video size={20} />
        </div>
        <div>
           <h2 className="text-lg font-bold text-zen-800 dark:text-slate-100">Veo 3 动态分镜生成器</h2>
           <p className="text-xs text-zen-500 dark:text-slate-400">基于首尾帧插值 (Image-to-Video) 生成高流畅度视频</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
        <UploadZone 
           label="1. 上传首帧图片 (Start Frame)"
           image={startImage}
           onUpload={setStartImage}
           onRemove={() => setStartImage(null)}
        />
        <UploadZone 
           label="2. 上传尾帧图片 (End Frame)"
           image={endImage}
           onUpload={setEndImage}
           onRemove={() => setEndImage(null)}
        />
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-zen-500 dark:text-slate-400 mb-2">3. 动态连接提示词 (Prompt)</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="描述首帧如何过渡到尾帧，例如：镜头缓慢推进，角色转头微笑，光影发生变化..."
          className="w-full h-20 bg-zen-50 dark:bg-slate-950 border border-zen-200 dark:border-slate-700 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-lg flex items-center gap-2">
           <AlertCircle size={16} /> {error}
        </div>
      )}

      {videoUrl ? (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
           <div className="aspect-video bg-black rounded-lg overflow-hidden relative shadow-2xl">
              <video 
                src={videoUrl} 
                controls 
                autoPlay 
                loop 
                className="w-full h-full object-contain"
              />
           </div>
           <div className="flex justify-end gap-2">
              <Button 
                variant="secondary"
                onClick={() => setVideoUrl(null)}
              >
                重置
              </Button>
              <a 
                href={videoUrl} 
                download={`veo_generated_${Date.now()}.mp4`}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors shadow-lg shadow-indigo-500/30"
              >
                <Download size={16} /> 下载视频
              </a>
           </div>
        </div>
      ) : (
        <Button 
          onClick={handleGenerate} 
          isLoading={isGenerating} 
          className="w-full py-4 text-base bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 border-none text-white shadow-xl shadow-indigo-500/20"
          icon={isGenerating ? <Loader2 size={20} className="animate-spin" /> : <Film size={20} />}
          disabled={!startImage || !endImage || !prompt}
        >
          {isGenerating ? "Veo 正在渲染中 (可能需要几分钟)..." : "生成动态视频"}
        </Button>
      )}
    </div>
  );
};
