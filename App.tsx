import React, { useState, useEffect } from 'react';
import { parseScriptToShots, generateShotImage, generateSingleSceneView, expandShotSequence, editShotImage, generateSpeech } from './services/gemini';
import { ScriptShot, Character, HistoryItem, Language } from './types';
import { Button } from './components/Button';
import { ShotCard } from './components/ShotCard';
import { SceneViewCard } from './components/SceneViewCard';
import { UploadZone } from './components/UploadZone';
import { ImagePreview } from './components/ImagePreview';
import { HistoryDrawer } from './components/HistoryDrawer';
import { Clapperboard, Sparkles, Layout, Trash2, Download, Palette, Users, Image as ImageIcon, Plus, Activity, Key, Globe, Wand2, History as HistoryIcon, Lock, ArrowRight, Mic, RectangleHorizontal, Cpu, AudioWaveform } from 'lucide-react';
import JSZip from 'jszip';

const SAMPLE_SCRIPT = `内景. 赛博朋克拉面店 - 夜

霓虹色的雨水划过雾蒙蒙的窗户。合成面条的碗里升起热气。

健次（20多岁，机械臂）蜷缩在柜台前。他看起来很紧张。

他瞥了一眼入口。门滑开了。

一个模糊的身影走了进来，穿着长风衣。

那个身影坐在健次旁边。

身影
你带驱动器了吗？

健次敲了敲他的金属手臂。它发出蓝色的嗡嗡声。`;

// Updated Scene Views to 8 Angles for Full Spatial Context
const SCENE_VIEWS = [
  "正视图 (Front - Standard)", 
  "后视图 (Back - Reverse)", 
  "左侧视图 (Left Profile)", 
  "右侧视图 (Right Profile)",
  "上帝俯视 (Top-down Map)", 
  "鸟瞰近景 (Bird's Eye Detail)", 
  "仰视/虫视 (Worm's Eye)", 
  "等轴测45° (Isometric)"
];

// Available Voices from Gemini API
const GEMINI_VOICES = [
  { name: 'Puck', gender: 'Male', label: 'Puck ♂ (中性/柔和)' },
  { name: 'Charon', gender: 'Male', label: 'Charon ♂ (深沉/严肃)' },
  { name: 'Kore', gender: 'Female', label: 'Kore ♀ (温和/清晰)' },
  { name: 'Fenrir', gender: 'Male', label: 'Fenrir ♂ (粗犷/有力)' },
  { name: 'Zephyr', gender: 'Female', label: 'Zephyr ♀ (轻快/活泼)' },
];

const ASPECT_RATIOS = [
  { label: "16:9 (横屏电影)", value: "16:9" },
  { label: "9:16 (竖屏短剧)", value: "9:16" },
  { label: "1:1 (方形)", value: "1:1" },
  { label: "4:3 (电视/复古)", value: "4:3" },
  { label: "3:4 (纵向)", value: "3:4" },
  { label: "3:2 (摄影)", value: "3:2" },
];

// --- TRANSLATIONS ---
const TRANSLATIONS = {
  cn: {
    appTitle: "昱昱的分镜生成器",
    subtitle: "Index-TTS 3.5 (8维空间+盒子理论)",
    projectSettings: "项目设置",
    clearAll: "清空全部",
    directorStyle: "导演/分镜风格 (叙事)",
    artStyle: "画面/渲染风格 (视觉)",
    aspectRatio: "画幅比例",
    searchEnabled: "Google 搜索增强开启",
    searchDisabled: "Google 搜索增强关闭",
    sceneRef: "场景空间参考 (分别细化)",
    characterSettings: "角色 & 音色设定",
    addCharacter: "添加新角色",
    charName: "角色名 (如: 健次)",
    voiceStyle: "音色风格 (如: 深沉, 恐惧)",
    add: "添加",
    scriptContent: "剧本内容",
    analyzeScript: "智能分析 (搜索名场面 + 物理摄影机)",
    statsTitle: "Nano Banana 流量/消耗估算",
    totalShots: "分镜总数",
    generatedImages: "已生成图像",
    estTraffic: "预计请求消耗",
    storyboardTitle: "分镜表",
    exportZip: "一键导出 (.zip)",
    visualizeAll: "全部可视化 (视+听)",
    noShotsTitle: "暂无镜头",
    noShotsDesc: "请在左侧设置项目素材，输入剧本，选择风格并启用搜索增强。",
    unlock: "解锁"
  },
  jp: {
    appTitle: "Yuyuの絵コンテ生成",
    subtitle: "Index-TTS 3.5 (8D Space + Box)",
    projectSettings: "プロジェクト設定",
    clearAll: "全てクリア",
    directorStyle: "演出スタイル (ナラティブ)",
    artStyle: "アートスタイル (ビジュアル)",
    aspectRatio: "アスペクト比",
    searchEnabled: "Google検索拡張 ON",
    searchDisabled: "Google検索拡張 OFF",
    sceneRef: "シーン参照 (個別生成)",
    characterSettings: "キャラ & 音声設定",
    addCharacter: "キャラ追加",
    charName: "名前 (例: ケンジ)",
    voiceStyle: "声のトーン (例: 低音、恐怖)",
    add: "追加",
    scriptContent: "脚本内容",
    analyzeScript: "分析 (名シーン検索 + 物理カメラ)",
    statsTitle: "Nano Banana 消費見積もり",
    totalShots: "総ショット数",
    generatedImages: "生成済み画像",
    estTraffic: "予想リクエスト数",
    storyboardTitle: "絵コンテ表",
    exportZip: "一括エクスポート (.zip)",
    visualizeAll: "全て可視化 (視覚+聴覚)",
    noShotsTitle: "ショットなし",
    noShotsDesc: "左側のパネルで設定を行い、脚本を入力して生成を開始してください。",
    unlock: "解除"
  },
  kr: {
    appTitle: "유유의 스토리보드 생성기",
    subtitle: "Index-TTS 3.5 (8D Space + Box)",
    projectSettings: "프로젝트 설정",
    clearAll: "모두 지우기",
    directorStyle: "연출 스타일 (내러티브)",
    artStyle: "아트 스타일 (비주얼)",
    aspectRatio: "화면 비율",
    searchEnabled: "Google 검색 강화 ON",
    searchDisabled: "Google 검색 강화 OFF",
    sceneRef: "장면 참조 (개별 생성)",
    characterSettings: "캐릭터 & 음성 설정",
    addCharacter: "캐릭터 추가",
    charName: "이름 (예: 켄지)",
    voiceStyle: "음성 스타일 (예: 깊은, 공포)",
    add: "추가",
    scriptContent: "대본 내용",
    analyzeScript: "분석 (명장면 검색 + 물리 카메라)",
    statsTitle: "Nano Banana 트래픽 추정",
    totalShots: "총 샷 수",
    generatedImages: "생성된 이미지",
    estTraffic: "예상 요청 수",
    storyboardTitle: "스토리보드",
    exportZip: "일괄 내보내기 (.zip)",
    visualizeAll: "모두 시각화 (영상+오디오)",
    noShotsTitle: "샷 없음",
    noShotsDesc: "왼쪽 패널에서 프로젝트를 설정하고 대본을 입력하세요.",
    unlock: "잠금 해제"
  },
  en: {
    appTitle: "Yuyu's Storyboard Gen",
    subtitle: "Index-TTS 3.5 (8D Space + Box)",
    projectSettings: "Project Settings",
    clearAll: "Clear All",
    directorStyle: "Directorial Style",
    artStyle: "Art Style",
    aspectRatio: "Aspect Ratio",
    searchEnabled: "Google Search Grounding ON",
    searchDisabled: "Google Search Grounding OFF",
    sceneRef: "Scene Reference (Detail Gen)",
    characterSettings: "Characters & Voice",
    addCharacter: "Add Character",
    charName: "Name (e.g. Kenji)",
    voiceStyle: "Tone (e.g. Deep, Fearful)",
    add: "Add",
    scriptContent: "Script Content",
    analyzeScript: "Analyze (Search + Physics Cam)",
    statsTitle: "Nano Banana Usage Est.",
    totalShots: "Total Shots",
    generatedImages: "Generated Images",
    estTraffic: "Est. Requests",
    storyboardTitle: "Storyboard",
    exportZip: "Export All (.zip)",
    visualizeAll: "Visualize All (A/V)",
    noShotsTitle: "No Shots Yet",
    noShotsDesc: "Configure project settings, input script, and select styles to begin.",
    unlock: "Unlock"
  },
  fr: {
    appTitle: "Générateur de Storyboard",
    subtitle: "Index-TTS 3.5 (8D Space + Box)",
    projectSettings: "Paramètres",
    clearAll: "Tout effacer",
    directorStyle: "Style de réalisation",
    artStyle: "Style artistique",
    aspectRatio: "Format d'image",
    searchEnabled: "Recherche Google ACTIVÉE",
    searchDisabled: "Recherche Google DÉSACTIVÉE",
    sceneRef: "Référence Scène (Génération Détail)",
    characterSettings: "Personnages & Voix",
    addCharacter: "Ajouter Perso",
    charName: "Nom (ex: Kenji)",
    voiceStyle: "Ton (ex: Grave, Peur)",
    add: "Ajouter",
    scriptContent: "Contenu du Scénario",
    analyzeScript: "Analyser (Recherche + Cam Physique)",
    statsTitle: "Estimation Usage",
    totalShots: "Total Plans",
    generatedImages: "Images Générées",
    estTraffic: "Requêtes Est.",
    storyboardTitle: "Storyboard",
    exportZip: "Tout Exporter (.zip)",
    visualizeAll: "Tout Visualiser",
    noShotsTitle: "Aucun Plan",
    noShotsDesc: "Configurez le projet à gauche pour commencer.",
    unlock: "Déverrouiller"
  },
  ru: {
    appTitle: "Генератор Раскадровки",
    subtitle: "Index-TTS 3.5 (8D Space + Box)",
    projectSettings: "Настройки Проекта",
    clearAll: "Очистить",
    directorStyle: "Режиссерский стиль",
    artStyle: "Худ. стиль",
    aspectRatio: "Соотношение сторон",
    searchEnabled: "Поиск Google ВКЛ",
    searchDisabled: "Поиск Google ВЫКЛ",
    sceneRef: "Референс Сцены",
    characterSettings: "Персонажи и Голос",
    addCharacter: "Добавить",
    charName: "Имя (напр. Кендзи)",
    voiceStyle: "Тон (напр. Глубокий)",
    add: "Добавить",
    scriptContent: "Сценарий",
    analyzeScript: "Анализ (Поиск + Физика)",
    statsTitle: "Статистика Nano Banana",
    totalShots: "Всего Кадров",
    generatedImages: "Генер. Изображения",
    estTraffic: "Запросы",
    storyboardTitle: "Раскадровка",
    exportZip: "Экспорт (.zip)",
    visualizeAll: "Визуализировать Всё",
    noShotsTitle: "Нет Кадров",
    noShotsDesc: "Настройте проект слева, чтобы начать.",
    unlock: "Разблокировать"
  }
};

// --- ICONS FOR MODE TOGGLE (BAGUA) ---
// Qian (Heaven/Day) - 3 Solid Lines
const QianIcon = () => (
  <svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="3" y1="6" x2="21" y2="6" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="18" x2="21" y2="18" />
  </svg>
);

// Kun (Earth/Night) - 3 Broken Lines
const KunIcon = () => (
  <svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="3" y1="6" x2="10" y2="6" />
    <line x1="14" y1="6" x2="21" y2="6" />
    <line x1="3" y1="12" x2="10" y2="12" />
    <line x1="14" y1="12" x2="21" y2="12" />
    <line x1="3" y1="18" x2="10" y2="18" />
    <line x1="14" y1="18" x2="21" y2="18" />
  </svg>
);

// --- PEEKING GIRLS COMPONENT ---
const PeekingGirlsNav = ({ currentLang, setLang }: { currentLang: Language, setLang: (l: Language) => void }) => {
  const girls = [
    { 
      lang: 'cn', 
      label: 'CN', 
      color: '#ef4444', 
      desc: '满族格格',
      // Flag Head / Qi Tou (Accurate: Big trapezoid board with flower and tassels)
      svg: (
        <g>
          {/* Face */}
          <path d="M30 45 C30 70 70 70 70 45" fill="#fecaca" />
          
          {/* The Big Board (Da La Chi) - Black Trapezoid */}
          <path d="M15 20 L85 20 L80 42 L20 42 Z" fill="#1f2937" /> 
          
          {/* Flower Center (Peony) */}
          <circle cx="50" cy="30" r="7" fill="#ec4899" stroke="#be185d" strokeWidth="1" />
          <circle cx="50" cy="30" r="2.5" fill="#fbbf24" />
          
          {/* Tassels (Sui Zi) */}
          <path d="M18 20 L18 60" stroke="#ef4444" strokeWidth="2" />
          <circle cx="18" cy="60" r="2.5" fill="#fbbf24" />
          <path d="M82 20 L82 60" stroke="#ef4444" strokeWidth="2" />
          <circle cx="82" cy="60" r="2.5" fill="#fbbf24" />
          
          {/* Hair hairline */}
          <path d="M30 42 Q50 38 70 42" fill="#1f2937" />

          {/* Face details */}
          <path d="M40 55 Q50 58 60 55" stroke="#1f2937" fill="none" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="40" cy="50" r="2" fill="#1f2937" />
          <circle cx="60" cy="50" r="2" fill="#1f2937" />
          <circle cx="35" cy="53" r="3" fill="#ec4899" opacity="0.3" /> {/* Blush */}
          <circle cx="65" cy="53" r="3" fill="#ec4899" opacity="0.3" />
          
          {/* Hands */}
          <circle cx="35" cy="80" r="5" fill="#fecaca" />
          <circle cx="65" cy="80" r="5" fill="#fecaca" />
        </g>
      )
    },
    // ... (Other girls retained, shortened for brevity in this response but kept in full file)
    { 
      lang: 'jp', 
      label: 'JP', 
      color: '#a855f7', 
      desc: '花魁',
      svg: <g><path d="M30 40 C30 65 70 65 70 40" fill="#fecaca" /><path d="M25 30 Q50 10 75 30" fill="#1f2937" /><ellipse cx="50" cy="25" rx="15" ry="10" fill="#1f2937" /><rect x="20" y="30" width="10" height="20" fill="#1f2937" /><rect x="70" y="30" width="10" height="20" fill="#1f2937" /><path d="M30 20 L70 35" stroke="#fbbf24" strokeWidth="2" /><path d="M70 20 L30 35" stroke="#fbbf24" strokeWidth="2" /><path d="M42 52 Q50 52 58 52" stroke="#ef4444" fill="none" strokeWidth="2" strokeLinecap="round" /><path d="M38 45 L42 43" stroke="#1f2937" strokeWidth="2" /><path d="M62 45 L58 43" stroke="#1f2937" strokeWidth="2" /><circle cx="35" cy="75" r="5" fill="#fecaca" /><circle cx="65" cy="75" r="5" fill="#fecaca" /></g>
    },
    { 
      lang: 'kr', 
      label: 'KR', 
      color: '#ec4899', 
      desc: '大长今',
      svg: <g><path d="M32 48 C32 73 68 73 68 48" fill="#fecaca" /><path d="M20 45 A 30 32 0 1 1 80 45" fill="none" stroke="#1f2937" strokeWidth="16" strokeLinecap="round" /><path d="M22 45 A 28 30 0 1 1 78 45" fill="none" stroke="#374151" strokeWidth="1" strokeDasharray="3 3" /><path d="M20 40 C 20 20 80 20 80 40" fill="none" stroke="#1f2937" strokeWidth="16" /><path d="M32 48 Q50 38 68 48" fill="#1f2937" /><line x1="10" y1="35" x2="90" y2="35" stroke="#fbbf24" strokeWidth="4" /><circle cx="90" cy="35" r="4" fill="#ef4444" /><path d="M80 35 L85 50 L90 35" fill="#ef4444" opacity="0.8" /><path d="M42 58 Q50 61 58 58" stroke="#1f2937" fill="none" strokeWidth="1.5" strokeLinecap="round" /><circle cx="42" cy="53" r="2" fill="#1f2937" /><circle cx="58" cy="53" r="2" fill="#1f2937" /><circle cx="35" cy="80" r="5" fill="#fecaca" /><circle cx="65" cy="80" r="5" fill="#fecaca" /></g>
    },
    { 
      lang: 'en', 
      label: 'UK', 
      color: '#3b82f6', 
      desc: '哥特女王',
      svg: <g><path d="M32 45 C32 70 68 70 68 45" fill="#f3f4f6" /><path d="M20 30 Q10 45 20 60 Q30 75 20 90" fill="none" stroke="#1e293b" strokeWidth="14" strokeLinecap="round" /><path d="M20 30 Q10 45 20 60 Q30 75 20 90" fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="2 4" /><path d="M80 30 Q90 45 80 60 Q70 75 80 90" fill="none" stroke="#1e293b" strokeWidth="14" strokeLinecap="round" /><path d="M80 30 Q90 45 80 60 Q70 75 80 90" fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="2 4" /><path d="M25 20 L25 55 L35 55 L35 25 Q50 30 65 25 L65 55 L75 55 L75 20 Z" fill="#1e293b" /><path d="M25 20 Q50 5 75 20" stroke="#f8fafc" strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M35 15 L50 25 L65 15 L65 10 L35 10 Z" fill="#1e1b4b" /><circle cx="50" cy="18" r="3" fill="#ef4444" /><circle cx="40" cy="50" r="2.5" fill="#b91c1c" /><path d="M37 47 L43 47" stroke="#0f172a" strokeWidth="1" /><circle cx="60" cy="50" r="2.5" fill="#b91c1c" /><path d="M57 47 L63 47" stroke="#0f172a" strokeWidth="1" /><path d="M48 60 Q50 63 52 60" stroke="#0f172a" strokeWidth="1" fill="none" /><path d="M48 60 L49 63 L50 60" fill="white" /><rect x="42" y="68" width="16" height="3" fill="#1e1b4b" /><circle cx="35" cy="80" r="5" fill="#f3f4f6" /><circle cx="65" cy="80" r="5" fill="#f3f4f6" /></g>
    },
    { 
      lang: 'fr', 
      label: 'FR', 
      color: '#60a5fa', 
      desc: '洛可可',
      svg: <g><path d="M32 55 C32 80 68 80 68 55" fill="#fecaca" /><rect x="20" y="50" width="12" height="25" rx="6" fill="#f8fafc" /><rect x="68" y="50" width="12" height="25" rx="6" fill="#f8fafc" /><path d="M25 55 C 20 0 80 0 75 55" fill="#f8fafc" /><path d="M30 40 Q50 45 70 40" stroke="#e2e8f0" strokeWidth="1" fill="none" /><path d="M35 25 Q50 30 65 25" stroke="#e2e8f0" strokeWidth="1" fill="none" /><path d="M28 45 Q50 55 72 45" stroke="#f9a8d4" strokeWidth="3" fill="none" /><circle cx="50" cy="50" r="3" fill="#f9a8d4" /><path d="M50 15 L45 5" stroke="#e2e8f0" strokeWidth="2" opacity="0.8" /><path d="M50 15 L55 5" stroke="#e2e8f0" strokeWidth="2" opacity="0.8" /><path d="M42 65 Q50 68 58 65" stroke="#1f2937" fill="none" strokeWidth="1.5" /><circle cx="42" cy="60" r="2" fill="#1f2937" /><circle cx="58" cy="60" r="2" fill="#1f2937" /><circle cx="60" cy="66" r="1" fill="#1f2937" /><circle cx="38" cy="64" r="3" fill="#f9a8d4" opacity="0.4" /><circle cx="62" cy="64" r="3" fill="#f9a8d4" opacity="0.4" /><circle cx="35" cy="80" r="5" fill="#fecaca" /><circle cx="65" cy="80" r="5" fill="#fecaca" /></g>
    },
    { 
      lang: 'ru', 
      label: 'RU', 
      color: '#fbbf24', 
      desc: '女皇',
      svg: <g><path d="M30 45 C30 70 70 70 70 45" fill="#fecaca" /><path d="M25 45 Q50 20 75 45" fill="#92400e" /><path d="M35 25 L45 15 L55 25 L65 15 L65 30 L35 30 Z" fill="#fbbf24" stroke="#b45309" /><circle cx="45" cy="15" r="2" fill="#ef4444" /><circle cx="65" cy="15" r="2" fill="#3b82f6" /><path d="M40 55 Q50 58 60 55" stroke="#1f2937" fill="none" strokeWidth="1.5" /><circle cx="40" cy="50" r="2" fill="#1f2937" /><circle cx="60" cy="50" r="2" fill="#1f2937" /><circle cx="35" cy="80" r="5" fill="#fecaca" /><circle cx="65" cy="80" r="5" fill="#fecaca" /></g>
    }
  ];

  return (
    <div className="w-full bg-stone-100 dark:bg-slate-900 rounded-xl overflow-hidden shadow-inner border border-stone-200 dark:border-slate-800 mb-4">
       <div className="relative h-20 w-full flex justify-between items-end px-2 pt-2">
          {girls.map((girl) => (
             <button
               key={girl.lang}
               onClick={() => setLang(girl.lang as Language)}
               className={`group relative w-12 h-16 transition-all duration-300 ${currentLang === girl.lang ? '-translate-y-2 scale-110 z-10' : 'hover:-translate-y-2 hover:scale-105'} focus:outline-none`}
               title={`${girl.desc} (${girl.label})`}
             >
                {/* The Girl SVG */}
                <svg viewBox="0 0 100 100" className={`w-full h-full drop-shadow-lg transition-transform ${currentLang === girl.lang ? 'animate-bounce' : ''}`}>
                   {girl.svg}
                </svg>
                {/* Active Indicator Dot */}
                {currentLang === girl.lang && (
                   <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-zen-600 dark:bg-indigo-400" />
                )}
             </button>
          ))}
          
          {/* The Wall */}
          <div className="absolute bottom-0 left-0 right-0 h-4 bg-stone-300 dark:bg-slate-700 border-t-2 border-stone-400 dark:border-slate-600 rounded-b-lg z-20 pointer-events-none">
             {/* Brick Pattern */}
             <div className="w-full h-full opacity-20" style={{
                backgroundImage: 'linear-gradient(335deg, rgba(0,0,0,0.2) 23px, transparent 23px), linear-gradient(155deg, rgba(0,0,0,0.2) 23px, transparent 23px), linear-gradient(335deg, rgba(0,0,0,0.2) 23px, transparent 23px), linear-gradient(155deg, rgba(0,0,0,0.2) 23px, transparent 23px)',
                backgroundSize: '58px 58px',
                backgroundPosition: '0px 2px, 4px 35px, 29px 31px, 34px 6px'
             }}></div>
          </div>
       </div>
    </div>
  );
};

export default function App() {
  // Theme & Language State
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [currentLang, setCurrentLang] = useState<Language>('cn');

  // Translation Helper
  const t = (key: keyof typeof TRANSLATIONS.cn) => {
    return TRANSLATIONS[currentLang][key] || TRANSLATIONS['cn'][key];
  };

  // Toggle Theme logic
  useEffect(() => {
    const html = document.documentElement;
    if (isDarkMode) {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }, [isDarkMode]);

  const [script, setScript] = useState<string>(SAMPLE_SCRIPT);
  const [shots, setShots] = useState<ScriptShot[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  
  // Style Config
  const [directorialStyle, setDirectorialStyle] = useState<string>("王家卫");
  const [artStyle, setArtStyle] = useState<string>("赛博朋克, 霓虹诺尔, 高对比度");
  const [aspectRatio, setAspectRatio] = useState<string>("16:9");
  const [useSearch, setUseSearch] = useState<boolean>(true);
  
  // Assets State - Updated to array of 8 for new view logic
  // Now using state arrays for granular control
  const [sceneImages, setSceneImages] = useState<(string | null)[]>(new Array(8).fill(null));
  const [scenePrompts, setScenePrompts] = useState<string[]>(new Array(8).fill(""));
  const [isGeneratingScenes, setIsGeneratingScenes] = useState<boolean[]>(new Array(8).fill(false));

  const [characters, setCharacters] = useState<Character[]>([]);
  
  // Character Form State
  const [newCharName, setNewCharName] = useState('');
  const [newCharVoice, setNewCharVoice] = useState('Puck');
  const [newCharStyle, setNewCharStyle] = useState('');

  // New Features State
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [apiKeyStatus, setApiKeyStatus] = useState<'checking' | 'set' | 'unset'>('checking');

  // Lock Screen State
  const [isLocked, setIsLocked] = useState(true);
  const [passwordInput, setPasswordInput] = useState('');
  const [lockError, setLockError] = useState(false);

  // Check Lock Status on Mount
  useEffect(() => {
    const accessGranted = localStorage.getItem('app_access_granted');
    if (accessGranted === 'true') {
      setIsLocked(false);
    }
  }, []);

  const handleUnlock = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (passwordInput === '1206') { 
       localStorage.setItem('app_access_granted', 'true');
       setIsLocked(false);
       setLockError(false);
    } else {
       setLockError(true);
       // Shake effect or clear
       setTimeout(() => setLockError(false), 2000);
    }
  };

  // Check API Key
  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const has = await window.aistudio.hasSelectedApiKey();
        setApiKeyStatus(has ? 'set' : 'unset');
      } else {
        // If not in aistudio env, assume env var is set or handled elsewhere
        setApiKeyStatus(process.env.API_KEY ? 'set' : 'unset');
      }
    };
    checkKey();
  }, []);

  const handleConfigureKey = async () => {
    if (window.aistudio) {
      try {
        await window.aistudio.openSelectKey();
        // Optimistically update
        setApiKeyStatus('set');
      } catch (e) {
        console.error("Failed to select key", e);
      }
    }
  };

  // Helper to add to history
  const addToHistory = (imageUrl: string, action: string, type: 'shot' | 'grid' = 'shot') => {
    setHistory(prev => [{
      id: Date.now().toString(),
      imageUrl,
      action,
      timestamp: Date.now(),
      type
    }, ...prev]);
  };

  // Character Management
  const handleAddCharacter = () => {
    if (characters.length >= 10) {
      alert("最多只能添加10个角色。");
      return;
    }
    if (!newCharName.trim()) return;

    const newChar: Character = {
      id: Date.now().toString(),
      name: newCharName.trim(),
      imageBase64: '',
      voiceName: newCharVoice,
      voiceStyle: newCharStyle.trim()
    };
    setCharacters([...characters, newChar]);
    setNewCharName('');
    setNewCharStyle('');
    setNewCharVoice('Puck');
  };

  const handleUpdateCharacterImage = (id: string, base64: string) => {
    setCharacters(prev => prev.map(c => c.id === id ? { ...c, imageBase64: base64 } : c));
  };

  const handleRemoveCharacter = (id: string) => {
    setCharacters(prev => prev.filter(c => c.id !== id));
  };

  // Scene Management Functions
  const handleUpdateSceneImage = (index: number, base64: string) => {
    const newImages = [...sceneImages];
    newImages[index] = base64;
    setSceneImages(newImages);
  };

  const handleRemoveSceneImage = (index: number) => {
    const newImages = [...sceneImages];
    newImages[index] = null;
    setSceneImages(newImages);
  };

  const handleScenePromptChange = (index: number, text: string) => {
    const newPrompts = [...scenePrompts];
    newPrompts[index] = text;
    setScenePrompts(newPrompts);
  };

  const handleGenerateSingleScene = async (index: number) => {
     if (!script.trim() || !artStyle.trim()) {
       alert("请先输入剧本和画面风格。");
       return;
     }

     const newIsGen = [...isGeneratingScenes];
     newIsGen[index] = true;
     setIsGeneratingScenes(newIsGen);

     try {
       const viewLabel = SCENE_VIEWS[index];
       const userDetail = scenePrompts[index];
       
       // Pass ALL current scene images as context to ensure consistency
       const generatedImage = await generateSingleSceneView(
         viewLabel, 
         userDetail, 
         script, 
         artStyle, 
         sceneImages
       );
       
       handleUpdateSceneImage(index, generatedImage);

     } catch (error) {
       console.error(error);
       alert(`生成 ${SCENE_VIEWS[index]} 失败，请重试。`);
     } finally {
       const finishedGen = [...isGeneratingScenes];
       finishedGen[index] = false;
       setIsGeneratingScenes(finishedGen);
       // Hack to trigger re-render if needed
       // forceUpdate();
     }
  };
  
  // Parse script into shots
  const handleParseScript = async () => {
    if (!script.trim()) return;
    
    setIsParsing(true);
    setShots([]); // Clear previous
    
    try {
      const response = await parseScriptToShots(script, directorialStyle, artStyle, useSearch);
      const newShots: ScriptShot[] = response.shots.map((s, i) => ({
        id: `shot-${Date.now()}-${i}`,
        ...s,
        isGeneratingImage: false
      }));
      setShots(newShots);
    } catch (error) {
      alert("解析剧本失败。请确保 API Key 已配置。");
      console.error(error);
    } finally {
      setIsParsing(false);
    }
  };

  // Update shot details
  const handleUpdateShot = (id: string, updates: Partial<ScriptShot>) => {
    setShots(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  // AUDIO GENERATION HELPER
  const handleGenerateAudioForShot = async (shot: ScriptShot, index: number) => {
    if (!shot.dialogue || shot.dialogue.trim() === '') return;

    setShots(prev => prev.map(s => s.id === shot.id ? { ...s, isGeneratingAudio: true } : s));

    try {
      // 1. Determine which character is speaking
      let voiceName = "Puck"; // Default base voice
      let voiceStyle = "Neutral"; 

      // Check if this shot has a specific character assigned
      const speaker = characters.find(c => shot.characterFocus && shot.characterFocus.includes(c.name));
      
      if (speaker) {
        // Use character specific voice
        voiceName = speaker.voiceName;
        voiceStyle = speaker.voiceStyle || "";
      } else {
        // If no character found, check if it looks like narration or Off-Screen (OS)
        // Since we don't have "recorded voice" cloning in this public demo, we assign a distinct "Narrator" style
        // Fenrir is deeper, suitable for narration.
        voiceName = "Fenrir"; 
        voiceStyle = "Narrator, Deep, Calm"; 
      }

      // 2. Call Service
      const audioUrl = await generateSpeech(shot.dialogue, voiceName, voiceStyle);

      setShots(prev => prev.map(s => s.id === shot.id ? { ...s, audioUrl: audioUrl, isGeneratingAudio: false } : s));

    } catch (error) {
      console.error(`Audio generation failed for shot ${index}`, error);
      setShots(prev => prev.map(s => s.id === shot.id ? { ...s, isGeneratingAudio: false } : s));
    }
  };

  // Generate image for a specific shot (AND AUDIO)
  const handleGenerateImage = async (shotId: string) => {
    const shotIndex = shots.findIndex(s => s.id === shotId);
    if (shotIndex === -1) return;

    const shot = shots[shotIndex];
    
    // Optimistic update
    const updatedShots = [...shots];
    updatedShots[shotIndex] = { ...shot, isGeneratingImage: true };
    setShots(updatedShots);

    // Trigger Audio Generation AUTOMATICALLY if dialogue exists
    if (shot.dialogue) {
       handleGenerateAudioForShot(shot, shotIndex);
    }

    try {
      // Calls Gemini Nano Banana (gemini-2.5-flash-image) with assets
      const validSceneImages = sceneImages.filter(img => img !== null) as string[];
      
      const base64Image = await generateShotImage(
        shot.action,
        shot.shotSize, 
        shot.angle,    
        shot.characterFocus,
        shot.composition || 'Cinematic composition',
        directorialStyle,
        artStyle,
        validSceneImages,
        characters,
        aspectRatio // Pass selected aspect ratio
      );

      setShots(prev => prev.map(s => 
        s.id === shotId 
          ? { ...s, imageUrl: base64Image, isGeneratingImage: false } 
          : s
      ));
      
      // Add to history
      addToHistory(base64Image, `Shot ${shotIndex + 1}: ${shot.action.slice(0, 30)}...`);

    } catch (error) {
      console.error(error);
      setShots(prev => prev.map(s => 
        s.id === shotId 
          ? { ...s, isGeneratingImage: false } 
          : s
      ));
    }
  };

  const handleEditShot = async (shotId: string, imageBase64: string, instruction: string, hasSelection: boolean) => {
    const shotIndex = shots.findIndex(s => s.id === shotId);
    if (shotIndex === -1) return;

    // Optimistic update
    const updatedShots = [...shots];
    updatedShots[shotIndex] = { ...updatedShots[shotIndex], isGeneratingImage: true };
    setShots(updatedShots);

    try {
      const newImage = await editShotImage(imageBase64, instruction, hasSelection);
      
      setShots(prev => prev.map(s => 
        s.id === shotId 
          ? { ...s, imageUrl: newImage, isGeneratingImage: false } 
          : s
      ));
      
      // Add to history
      addToHistory(newImage, `Edit Shot ${shotIndex + 1}: ${instruction}`);

    } catch (error) {
      console.error("Edit failed:", error);
      alert("修改失败，请重试");
      setShots(prev => prev.map(s => 
        s.id === shotId 
          ? { ...s, isGeneratingImage: false } 
          : s
      ));
    }
  };

  const handleExpandShot = async (shotId: string) => {
    const shotIndex = shots.findIndex(s => s.id === shotId);
    if (shotIndex === -1) return;
    const shot = shots[shotIndex];
    if (!shot.imageUrl) return;

    // Optimistic update
    const updatedShots = [...shots];
    updatedShots[shotIndex] = { ...shot, isExpanding: true };
    setShots(updatedShots);

    try {
      const expandedData = await expandShotSequence(
        shot.imageUrl, 
        `${directorialStyle} + ${artStyle}`
      );

      setShots(prev => prev.map(s => 
        s.id === shotId 
          ? { ...s, expandedSequence: expandedData, isExpanding: false }
          : s
      ));
      
      // Add grid to history
      addToHistory(expandedData.gridImageUrl, `Grid: Shot ${shotIndex + 1}`, 'grid');

    } catch (error) {
      console.error(error);
      alert("拓展分镜序列失败");
      setShots(prev => prev.map(s => 
        s.id === shotId 
          ? { ...s, isExpanding: false }
          : s
      ));
    }
  };

  // Generate images for all shots sequentially
  const handleGenerateAll = async () => {
    for (const shot of shots) {
      if (!shot.imageUrl) {
        await handleGenerateImage(shot.id);
      }
    }
  };

  // Export All Functionality
  const handleExportAll = async () => {
    const validShots = shots.filter(s => s.imageUrl);
    if (validShots.length === 0) {
      alert("没有可导出的图片。请先生成分镜。");
      return;
    }

    setIsExporting(true);
    try {
      const zip = new JSZip();
      
      // Add images and description text
      validShots.forEach((shot, i) => {
        if (shot.imageUrl) {
           const idx = i + 1;
           const imgData = shot.imageUrl.split(',')[1];
           zip.file(`shot-${idx}.png`, imgData, {base64: true});
           
           // Audio
           if (shot.audioUrl) {
             // Retrieve blob data
             // NOTE: Since audioUrl is a blob URL, we can't easily fetch inside this sync loop without async fetch.
             // JSZip supports Promises.
           }

           // Add individual breakdown text
           const textContent = `Shot ${idx}
Action: ${shot.action}
Shot Size: ${shot.shotSize}
Angle: ${shot.angle}
Character: ${shot.characterFocus}
Dialogue: ${shot.dialogue || 'N/A'}
Composition: ${shot.composition || 'N/A'}`;
           zip.file(`shot-${idx}-info.txt`, textContent);
        }
      });
      
      // Handle Audio Export separately or sequentially to avoid complex logic here for now
      // (Simplified for this version)

      // Add full script
      zip.file("full_script.txt", script);

      // Generate zip
      const content = await zip.generateAsync({type: "blob"});
      
      // Trigger download
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `storyboard_export_${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

    } catch (error) {
      console.error("Export failed:", error);
      alert("导出失败，请重试。");
    } finally {
      setIsExporting(false);
    }
  };

  const handleClear = () => {
    if (confirm("确定要清空当前项目吗？")) {
      setShots([]);
      setScript('');
      setSceneImages(new Array(8).fill(null));
      setScenePrompts(new Array(8).fill(""));
      setCharacters([]);
    }
  };

  // Traffic Calculation Logic
  const generatedCount = shots.filter(s => s.imageUrl).length;
  const totalShots = shots.length;
  const estimatedTraffic = totalShots > 0 ? totalShots : 0;

  // Lock Screen Render
  if (isLocked) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
         {/* Background Effect */}
         <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/20 via-slate-950 to-purple-900/20 pointer-events-none"></div>
         
         <div className="relative z-10 w-full max-w-md p-8 bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-2xl shadow-2xl flex flex-col items-center gap-6 animate-in fade-in zoom-in duration-300">
            <div className="p-4 rounded-full bg-slate-800 border border-slate-700 shadow-lg">
               <Lock className="w-8 h-8 text-indigo-400" />
            </div>
            
            <div className="text-center">
              <h1 className="text-2xl font-bold text-white mb-2">{t('appTitle')}</h1>
              <p className="text-slate-400 text-sm">此项目受访问保护。请输入密码以继续。</p>
            </div>

            <form onSubmit={handleUnlock} className="w-full flex flex-col gap-4">
               <div className="relative">
                 <input 
                   type="password"
                   value={passwordInput}
                   onChange={(e) => setPasswordInput(e.target.value)}
                   placeholder="请输入访问密码..."
                   className={`w-full bg-slate-950 border ${lockError ? 'border-red-500 animate-pulse' : 'border-slate-700'} rounded-lg px-4 py-3 text-center text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all`}
                   autoFocus
                 />
               </div>
               
               <Button 
                 type="submit" 
                 className="w-full py-3 text-base flex items-center justify-center gap-2"
               >
                 {t('unlock')} <ArrowRight size={16} />
               </Button>
            </form>

            <div className="text-xs text-slate-600 text-center">
              (请勿泄露分享链接以保护代码隐私)
            </div>
         </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zen-50 dark:bg-slate-950 text-zen-900 dark:text-slate-100 font-sans selection:bg-zen-700/30 dark:selection:bg-indigo-500/30 transition-colors duration-500">
      {/* Fullscreen Preview */}
      <ImagePreview 
        imageUrl={previewImage} 
        onClose={() => setPreviewImage(null)} 
      />
      
      {/* History Drawer */}
      <HistoryDrawer 
        isOpen={showHistory} 
        onClose={() => setShowHistory(false)} 
        history={history}
        onImageClick={(url) => setPreviewImage(url)}
      />

      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-zen-200 dark:border-slate-800 transition-colors duration-500">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-zen-700 dark:bg-indigo-600 p-2 rounded-lg transition-colors duration-300">
              <Clapperboard className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-zen-800 to-zen-700 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent transition-all duration-300">
                {t('appTitle')}
              </h1>
              <p className="text-xs text-zen-500 dark:text-slate-400">{t('subtitle')}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Status Badges - Requested Feature */}
            <div className="hidden lg:flex items-center gap-2">
                <div className="flex items-center gap-1 bg-emerald-100 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 px-2 py-1 rounded text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">
                   <Cpu size={12} />
                   <span>NANOBANANA 🍌 Configured</span>
                </div>
                <div className="flex items-center gap-1 bg-indigo-100 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800 px-2 py-1 rounded text-[10px] text-indigo-700 dark:text-indigo-400 font-medium">
                   <AudioWaveform size={12} />
                   <span>TTS 2.0 🔊 Ready</span>
                </div>
            </div>

            {/* History Toggle */}
            <button
               onClick={() => setShowHistory(!showHistory)}
               className="p-2 rounded-lg hover:bg-zen-100 dark:hover:bg-slate-900 text-zen-600 dark:text-slate-400 relative"
               title="查看历史生成记录"
            >
               <HistoryIcon size={20} />
               {history.length > 0 && (
                 <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
               )}
            </button>

            {/* Qian Kun Toggle Switch */}
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="group relative p-2 rounded-lg hover:bg-zen-100 dark:hover:bg-slate-900 transition-all duration-300 border border-transparent hover:border-zen-200 dark:hover:border-slate-700"
              title={isDarkMode ? "切换至日间模式 (乾)" : "切换至夜间模式 (坤)"}
            >
              <div className="relative w-6 h-6 flex items-center justify-center transform group-hover:scale-110 transition-transform">
                {isDarkMode ? <KunIcon /> : <QianIcon />}
              </div>
            </button>

            {/* API Status Indicators / Config Button */}
            <button 
              onClick={handleConfigureKey}
              className={`hidden md:flex items-center gap-2 text-xs py-1.5 px-3 rounded-full border shadow-sm transition-all ${
                apiKeyStatus === 'set' 
                  ? 'bg-white dark:bg-slate-900 border-zen-200 dark:border-slate-800 text-zen-500 dark:text-slate-400' 
                  : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 animate-pulse'
              }`}
              title={apiKeyStatus === 'set' ? 'API Key 已配置 (点击重新配置)' : '点击配置 API Key'}
            >
              <Key size={12} className={apiKeyStatus === 'set' ? "text-emerald-500" : "text-red-500"} />
              <span>{apiKeyStatus === 'set' ? 'API Key 已配置' : '配置 API Key'}</span>
            </button>

            {/* Lock Button (Manually Lock) */}
            <button 
              onClick={() => {
                setIsLocked(true);
                localStorage.removeItem('app_access_granted');
              }}
              className="p-2 rounded-lg hover:bg-zen-100 dark:hover:bg-slate-900 text-zen-600 dark:text-slate-400"
              title="锁定应用"
            >
              <Lock size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Panel: Inputs & Assets */}
        <div className="lg:col-span-4 flex flex-col gap-6 h-fit">
          <div className="bg-white dark:bg-slate-900 border border-zen-200 dark:border-slate-800 rounded-xl p-6 shadow-xl dark:shadow-none flex flex-col gap-6 transition-colors duration-300">
            
            {/* Peeking Girls Language Nav (New Component) */}
            <PeekingGirlsNav currentLang={currentLang} setLang={setCurrentLang} />

            {/* Header with Clear */}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2 text-zen-800 dark:text-slate-100">
                <Layout size={18} className="text-zen-700 dark:text-indigo-400" />
                {t('projectSettings')}
              </h2>
              <button onClick={handleClear} className="text-zen-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 transition-colors" title={t('clearAll')}>
                <Trash2 size={16} />
              </button>
            </div>

            {/* Style Inputs */}
            <div className="space-y-4">
                <div>
                   <label className="block text-sm font-medium text-zen-500 dark:text-slate-400 mb-2 flex items-center gap-2">
                     <Clapperboard size={14} />
                     {t('directorStyle')}
                   </label>
                   <input
                     type="text"
                     value={directorialStyle}
                     onChange={(e) => setDirectorialStyle(e.target.value)}
                     className="w-full bg-zen-50 dark:bg-slate-950 border border-zen-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-zen-500 dark:focus:ring-indigo-500 outline-none transition-all placeholder-zen-400 dark:placeholder-slate-600 text-zen-900 dark:text-slate-100"
                     placeholder="例如：王家卫、昆汀、希区柯克..."
                   />
                </div>
                <div>
                   <label className="block text-sm font-medium text-zen-500 dark:text-slate-400 mb-2 flex items-center gap-2">
                     <Palette size={14} />
                     {t('artStyle')}
                   </label>
                   <input
                     type="text"
                     value={artStyle}
                     onChange={(e) => setArtStyle(e.target.value)}
                     className="w-full bg-zen-50 dark:bg-slate-950 border border-zen-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-zen-500 dark:focus:ring-indigo-500 outline-none transition-all placeholder-zen-400 dark:placeholder-slate-600 text-zen-900 dark:text-slate-100"
                     placeholder="例如：赛博朋克、水墨画、皮克斯3D..."
                   />
                </div>

                {/* Aspect Ratio Selector */}
                <div>
                   <label className="block text-sm font-medium text-zen-500 dark:text-slate-400 mb-2 flex items-center gap-2">
                     <RectangleHorizontal size={14} />
                     {t('aspectRatio')}
                   </label>
                   <div className="grid grid-cols-2 gap-2">
                      {ASPECT_RATIOS.map((ratio) => (
                        <button
                          key={ratio.value}
                          onClick={() => setAspectRatio(ratio.value)}
                          className={`text-xs px-2 py-2 rounded-lg border transition-all ${
                            aspectRatio === ratio.value
                              ? 'bg-zen-700 dark:bg-indigo-600 text-white border-zen-700 dark:border-indigo-600'
                              : 'bg-zen-50 dark:bg-slate-950 text-zen-700 dark:text-slate-300 border-zen-200 dark:border-slate-700 hover:bg-zen-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {ratio.label}
                        </button>
                      ))}
                   </div>
                </div>
                
                {/* Search Toggle */}
                <div className="flex items-center justify-between bg-zen-50 dark:bg-slate-950 p-3 rounded-lg border border-zen-200 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                        <Globe size={16} className={useSearch ? "text-zen-700 dark:text-blue-400" : "text-zen-400 dark:text-slate-500"} />
                        <span className="text-sm text-zen-600 dark:text-slate-300">{useSearch ? t('searchEnabled') : t('searchDisabled')}</span>
                    </div>
                    <button 
                        onClick={() => setUseSearch(!useSearch)}
                        className={`w-10 h-5 rounded-full relative transition-colors ${useSearch ? 'bg-zen-700 dark:bg-indigo-600' : 'bg-zen-300 dark:bg-slate-700'}`}
                    >
                        <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-transform ${useSearch ? 'left-6' : 'left-1'}`} />
                    </button>
                </div>
            </div>
            
            {/* Scene Reference Upload (8 Views - New Granular Control) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                 <div className="flex items-center gap-2">
                    <ImageIcon size={14} className="text-zen-500 dark:text-slate-400" />
                    <span className="text-sm font-medium text-zen-600 dark:text-slate-400">{t('sceneRef')}</span>
                 </div>
              </div>
              
              <div className="grid grid-cols-2 gap-3 mb-2">
                {SCENE_VIEWS.map((label, idx) => (
                  <SceneViewCard
                    key={idx}
                    label={label}
                    image={sceneImages[idx]}
                    prompt={scenePrompts[idx]}
                    isGenerating={isGeneratingScenes[idx]}
                    onUpload={(base64) => handleUpdateSceneImage(idx, base64)}
                    onRemove={() => handleRemoveSceneImage(idx)}
                    onPromptChange={(text) => handleScenePromptChange(idx, text)}
                    onGenerate={() => handleGenerateSingleScene(idx)}
                    className="h-full"
                  />
                ))}
              </div>
            </div>

            {/* Character Management */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                   <Users size={14} className="text-zen-500 dark:text-slate-400" />
                   <span className="text-sm font-medium text-zen-600 dark:text-slate-400">{t('characterSettings')} ({characters.length}/10)</span>
                </div>
              </div>
              
              {/* Character List */}
              <div className="space-y-3 mb-3">
                {characters.map((char) => (
                  <div key={char.id} className="bg-zen-50 dark:bg-slate-950 border border-zen-200 dark:border-slate-800 rounded-lg p-2 flex gap-3 items-start">
                    <div className="w-16 h-16 shrink-0">
                      <UploadZone 
                        label=""
                        image={char.imageBase64 || null}
                        onUpload={(base64) => handleUpdateCharacterImage(char.id, base64)}
                        onRemove={() => handleUpdateCharacterImage(char.id, '')}
                        className="h-full"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between h-16 py-1">
                      <div>
                        <span className="text-sm font-medium text-zen-900 dark:text-slate-200 truncate block">{char.name}</span>
                        <div className="flex items-center gap-1 mt-1 text-[10px] text-zen-500 dark:text-slate-400">
                          <Mic size={10} />
                          <span>{char.voiceName}</span>
                          {char.voiceStyle && <span className="opacity-70">({char.voiceStyle})</span>}
                        </div>
                      </div>
                      <button 
                        onClick={() => handleRemoveCharacter(char.id)}
                        className="text-xs text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 self-start flex items-center gap-1"
                      >
                        <Trash2 size={10} /> 删除
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Character Input */}
              {characters.length < 10 && (
                <div className="flex flex-col gap-2 p-3 bg-zen-50 dark:bg-slate-950 border border-dashed border-zen-300 dark:border-slate-700 rounded-lg">
                  <span className="text-xs text-zen-500 dark:text-slate-400 font-medium">{t('addCharacter')}</span>
                  <input
                    type="text"
                    value={newCharName}
                    onChange={(e) => setNewCharName(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 border border-zen-200 dark:border-slate-700 rounded px-2 py-1.5 text-sm outline-none focus:ring-1 focus:ring-zen-500"
                    placeholder={t('charName')}
                  />
                  
                  <div className="flex gap-2">
                    <select
                      value={newCharVoice}
                      onChange={(e) => setNewCharVoice(e.target.value)}
                      className="flex-1 bg-white dark:bg-slate-900 border border-zen-200 dark:border-slate-700 rounded px-2 py-1.5 text-xs outline-none focus:ring-1 focus:ring-zen-500"
                      title="选择基础音色"
                    >
                      {GEMINI_VOICES.map(v => (
                        <option key={v.name} value={v.name}>{v.label}</option>
                      ))}
                    </select>
                  </div>

                  <input
                     type="text"
                     value={newCharStyle}
                     onChange={(e) => setNewCharStyle(e.target.value)}
                     className="w-full bg-white dark:bg-slate-900 border border-zen-200 dark:border-slate-700 rounded px-2 py-1.5 text-xs outline-none focus:ring-1 focus:ring-zen-500"
                     placeholder={t('voiceStyle')}
                  />

                  <Button onClick={handleAddCharacter} size="sm" variant="secondary" disabled={!newCharName.trim()} className="mt-1">
                    <Plus size={14} /> {t('add')}
                  </Button>
                </div>
              )}
            </div>

            {/* Script Input */}
            <div>
               <label className="block text-sm font-medium text-zen-500 dark:text-slate-400 mb-2">{t('scriptContent')}</label>
               <textarea
                 value={script}
                 onChange={(e) => setScript(e.target.value)}
                 className="w-full h-48 bg-zen-50 dark:bg-slate-950 border border-zen-200 dark:border-slate-700 rounded-lg p-3 font-mono text-xs text-zen-800 dark:text-slate-300 focus:ring-2 focus:ring-zen-500 dark:focus:ring-indigo-500 outline-none resize-none custom-scrollbar placeholder-zen-400 dark:placeholder-slate-700"
                 placeholder="粘贴剧本..."
               />
            </div>

            <Button 
              onClick={handleParseScript} 
              isLoading={isParsing} 
              className="w-full"
              icon={<Sparkles size={16} />}
              disabled={!script.trim() || !directorialStyle.trim() || !artStyle.trim()}
            >
              {t('analyzeScript')}
            </Button>
          </div>
          
          {/* Traffic/Usage Stats */}
          <div className="bg-white dark:bg-slate-900 border border-zen-200 dark:border-slate-800 rounded-xl p-4 shadow-md transition-colors duration-300">
            <h3 className="text-xs font-semibold text-zen-500 dark:text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Activity size={14} className="text-emerald-600 dark:text-emerald-500" />
              {t('statsTitle')}
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                 <span className="text-zen-500 dark:text-slate-400">{t('totalShots')}</span>
                 <span className="text-zen-800 dark:text-slate-200 font-mono">{totalShots}</span>
              </div>
              <div className="flex justify-between text-sm">
                 <span className="text-zen-500 dark:text-slate-400">{t('generatedImages')}</span>
                 <span className="text-zen-800 dark:text-slate-200 font-mono">{generatedCount}</span>
              </div>
              <div className="h-px bg-zen-100 dark:bg-slate-800 my-2"></div>
              <div className="flex justify-between text-sm font-medium">
                 <span className="text-zen-700 dark:text-indigo-400">{t('estTraffic')}</span>
                 <span className="text-zen-700 dark:text-indigo-300 font-mono">~{estimatedTraffic} reqs</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Storyboard */}
        <div className="lg:col-span-8 flex flex-col gap-6">
           <div className="flex items-center justify-between">
             <h2 className="text-xl font-semibold text-zen-800 dark:text-slate-100">{t('storyboardTitle')} ({shots.length})</h2>
             {shots.length > 0 && (
               <div className="flex gap-2">
                 <Button 
                   variant="secondary" 
                   size="sm"
                   icon={<Download size={16} />}
                   onClick={handleExportAll}
                   isLoading={isExporting}
                 >
                   {t('exportZip')}
                 </Button>
                 <Button 
                   variant="primary" 
                   size="sm"
                   onClick={handleGenerateAll}
                   icon={<Sparkles size={16} />}
                 >
                   {t('visualizeAll')}
                 </Button>
               </div>
             )}
           </div>

           {shots.length === 0 ? (
             <div className="bg-zen-100/50 dark:bg-slate-900/50 border border-zen-300 dark:border-slate-800 border-dashed rounded-xl h-96 flex flex-col items-center justify-center text-zen-400 dark:text-slate-500 gap-4 transition-colors duration-300">
               <Clapperboard size={48} className="opacity-20" />
               <p className="text-center max-w-sm">
                 {t('noShotsDesc')}
               </p>
             </div>
           ) : (
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               {shots.map((shot, index) => (
                 <ShotCard 
                    key={shot.id} 
                    shot={shot} 
                    index={index}
                    onRegenerate={handleGenerateImage}
                    onExpand={handleExpandShot}
                    onUpdateShot={handleUpdateShot}
                    onEditShot={handleEditShot}
                    onImageClick={(url) => setPreviewImage(url)}
                    stylePreset={`${directorialStyle} + ${artStyle}`}
                    aspectRatio={aspectRatio}
                 />
               ))}
             </div>
           )}
        </div>
      </main>
    </div>
  );
}