import { useState, useRef } from 'react';
import { Upload, Check, X, Video, Image, Palette } from 'lucide-react';
import { PRESET_BACKGROUNDS } from '@/utils/constants';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/cn';

interface BackgroundSelectorProps {
  onClose: () => void;
  onVideoLoaded?: (video: HTMLVideoElement) => void;
}

type CategoryType = 'image' | 'video' | 'color';

export function BackgroundSelector({ onClose, onVideoLoaded }: BackgroundSelectorProps) {
  const { virtualBackground, setVirtualBackground } = useAppStore();
  const [activeCategory, setActiveCategory] = useState<CategoryType>('image');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = (bg: typeof PRESET_BACKGROUNDS[0]) => {
    if (bg.type === 'color') {
      setVirtualBackground({
        backgroundType: 'color',
        backgroundColor: bg.color,
      });
    } else {
      setVirtualBackground({
        backgroundType: 'image',
        backgroundImage: bg.url,
      });
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploading(true);
      const url = URL.createObjectURL(file);
      setVirtualBackground({
        backgroundType: 'image',
        backgroundImage: url,
      });
      setUploading(false);
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploading(true);
      const video = document.createElement('video');
      video.src = URL.createObjectURL(file);
      video.onloadeddata = () => {
        setVirtualBackground({
          backgroundType: 'video',
          backgroundVideo: video.src,
        });
        setUploading(false);
        if (onVideoLoaded) {
          onVideoLoaded(video);
        }
      };
    }
  };

  const isSelected = (bg: typeof PRESET_BACKGROUNDS[0]) => {
    if (bg.type === 'color') {
      return virtualBackground.backgroundType === 'color' &&
        virtualBackground.backgroundColor === bg.color;
    }
    return virtualBackground.backgroundType === 'image' &&
      virtualBackground.backgroundImage === bg.url;
  };

  const categories = [
    { id: 'image' as CategoryType, label: '图片', icon: Image },
    { id: 'video' as CategoryType, label: '视频', icon: Video },
    { id: 'color' as CategoryType, label: '纯色', icon: Palette },
  ];

  return (
    <div className="bg-gray-800/95 backdrop-blur-md rounded-2xl border border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-white">虚拟背景</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Toggle virtual background */}
        <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-xl">
          <div>
            <p className="text-white font-medium">启用虚拟背景</p>
            <p className="text-gray-400 text-sm">使用 AI 实时抠图替换背景</p>
          </div>
          <button
            onClick={() => setVirtualBackground({ enabled: !virtualBackground.enabled })}
            className={cn(
              "w-14 h-7 rounded-full transition-colors relative",
              virtualBackground.enabled ? "bg-blue-500" : "bg-gray-600"
            )}
          >
            <div
              className={cn(
                "absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform",
                virtualBackground.enabled ? "translate-x-8" : "translate-x-1"
              )}
            />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Category Tabs */}
        <div className="flex gap-2 mb-6">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                  activeCategory === cat.id
                    ? "bg-blue-500/20 text-blue-400 border border-blue-500/50"
                    : "text-gray-400 hover:text-white hover:bg-gray-700/50"
                )}
              >
                <Icon className="w-4 h-4" />
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Blur Control */}
        <div className="mb-6 p-4 bg-gray-700/30 rounded-xl">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium">背景模糊程度</h4>
            <span className="text-blue-400 text-sm">{virtualBackground.backgroundBlurAmount || 10}</span>
          </div>
          <input
            type="range"
            min="0"
            max="20"
            step="1"
            value={virtualBackground.backgroundBlurAmount || 10}
            onChange={(e) => setVirtualBackground({ backgroundBlurAmount: parseInt(e.target.value) })}
            className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
          <p className="text-gray-400 text-sm mt-2">
            使用 WebGL Shader 实现实时高斯模糊
          </p>
        </div>

        {/* Shader Blur Toggle */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-white font-medium">启用 Shader 加速</p>
            <p className="text-gray-400 text-sm">使用 WebGL 硬件加速模糊</p>
          </div>
          <button
            onClick={() => setVirtualBackground({ useShaderBlur: !virtualBackground.useShaderBlur })}
            className={cn(
              "w-14 h-7 rounded-full transition-colors relative",
              virtualBackground.useShaderBlur !== false ? "bg-blue-500" : "bg-gray-600"
            )}
          >
            <div
              className={cn(
                "absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform",
                virtualBackground.useShaderBlur !== false ? "translate-x-8" : "translate-x-1"
              )}
            />
          </button>
        </div>

        {/* Upload Section */}
        {activeCategory === 'image' && (
          <div className="mb-6">
            <label className="flex items-center justify-center gap-3 w-full p-4 border-2 border-dashed border-gray-600 rounded-xl cursor-pointer hover:border-blue-500 hover:bg-blue-500/10 transition-all">
              <Upload className="w-5 h-5 text-gray-400" />
              <span className="text-gray-300">上传背景图片</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
        )}

        {activeCategory === 'video' && (
          <div className="mb-6">
            <label className="flex items-center justify-center gap-3 w-full p-4 border-2 border-dashed border-gray-600 rounded-xl cursor-pointer hover:border-blue-500 hover:bg-blue-500/10 transition-all">
              <Video className="w-5 h-5 text-gray-400" />
              <span className="text-gray-300">上传背景视频 (MP4)</span>
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm"
                onChange={handleVideoUpload}
                className="hidden"
              />
            </label>
            <p className="text-gray-500 text-xs mt-2 text-center">
              建议使用 720p 或更低分辨率的视频以获得更好性能
            </p>
          </div>
        )}

        {/* Preset Backgrounds */}
        <div>
          <h4 className="text-gray-400 text-sm font-medium mb-4">预设{activeCategory === 'image' ? '图片' : activeCategory === 'color' ? '颜色' : ''}</h4>
          
          {activeCategory === 'video' && (
            <div className="text-center py-8 text-gray-500">
              <Video className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>视频背景需要您自己上传</p>
              <p className="text-sm mt-1">支持 MP4, WebM 格式</p>
            </div>
          )}

          {(activeCategory === 'image' || activeCategory === 'color') && (
            <div className="grid grid-cols-2 gap-3">
              {PRESET_BACKGROUNDS
                .filter(bg => activeCategory === 'color' ? bg.type === 'color' : bg.type === 'image')
                .map((bg) => (
                  <button
                    key={bg.id}
                    onClick={() => handleImageSelect(bg)}
                    className={cn(
                      "relative aspect-video rounded-xl overflow-hidden group transition-all",
                      isSelected(bg) && "ring-2 ring-blue-500 ring-offset-2 ring-offset-gray-800"
                    )}
                  >
                    {bg.type === 'color' ? (
                      <div
                        className="w-full h-full"
                        style={{ backgroundColor: bg.color }}
                      />
                    ) : (
                      <img
                        src={bg.url}
                        alt={bg.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    )}
                    {isSelected(bg) && (
                      <div className="absolute top-2 right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="absolute bottom-2 left-2 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity">
                      {bg.name}
                    </span>
                  </button>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
