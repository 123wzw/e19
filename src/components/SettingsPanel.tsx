import { useState, useEffect } from 'react';
import { X, Cpu, Zap, Activity } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { ProcessingMode } from '@/types';
import { cn } from '@/utils/cn';

interface SettingsPanelProps {
  onClose: () => void;
  fps?: number;
}

const modeOptions: { value: ProcessingMode; label: string; desc: string; icon: React.ReactNode }[] = [
  { value: 'performance', label: '性能优先', desc: '更快的处理速度，适合低端设备', icon: <Zap className="w-4 h-4" /> },
  { value: 'balanced', label: '平衡模式', desc: '速度与精度的最佳平衡', icon: <Activity className="w-4 h-4" /> },
  { value: 'quality', label: '质量优先', desc: '更高的精度和边缘细节', icon: <Cpu className="w-4 h-4" /> },
];

export function SettingsPanel({ onClose, fps = 0 }: SettingsPanelProps) {
  const { processingMode, setProcessingMode, virtualBackground, setVirtualBackground } = useAppStore();
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <div className="bg-gray-800/95 backdrop-blur-md rounded-2xl p-6 border border-gray-700 max-h-[80vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-white">设置</h3>
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-gray-400" />
        </button>
      </div>

      <div className="space-y-6">
        {/* Performance Stats */}
        {fps > 0 && (
          <div className="p-4 bg-blue-500/10 rounded-xl border border-blue-500/30">
            <div className="flex items-center gap-3">
              <Activity className="w-5 h-5 text-blue-400" />
              <div>
                <p className="text-white font-medium">实时帧率</p>
                <p className={cn(
                  "text-2xl font-bold",
                  fps >= 25 ? "text-green-400" : fps >= 15 ? "text-yellow-400" : "text-red-400"
                )}>
                  {fps} FPS
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Processing Mode */}
        <div>
          <h4 className="text-white font-medium mb-3">处理模式</h4>
          <div className="space-y-2">
            {modeOptions.map((mode) => (
              <button
                key={mode.value}
                onClick={() => setProcessingMode(mode.value)}
                className={cn(
                  "w-full p-4 rounded-xl text-left transition-all",
                  processingMode === mode.value
                    ? "bg-blue-500/20 border border-blue-500/50"
                    : "bg-gray-700/50 border border-transparent hover:bg-gray-700"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      "p-2 rounded-lg",
                      processingMode === mode.value ? "bg-blue-500/30 text-blue-400" : "text-gray-400"
                    )}>
                      {mode.icon}
                    </span>
                    <div>
                      <p className="text-white font-medium">{mode.label}</p>
                      <p className="text-gray-400 text-sm">{mode.desc}</p>
                    </div>
                  </div>
                  {processingMode === mode.value && (
                    <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Mask Threshold */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium">分割阈值</h4>
            <span className="text-blue-400 text-sm">{Math.round(virtualBackground.maskThreshold * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.3"
            max="0.9"
            step="0.05"
            value={virtualBackground.maskThreshold}
            onChange={(e) => setVirtualBackground({ maskThreshold: parseFloat(e.target.value) })}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
          <p className="text-gray-400 text-sm mt-2">
            调整阈值以平衡前景和背景的分割精度，较低的值保留更多细节
          </p>
        </div>

        {/* Edge Blur */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium">边缘模糊</h4>
            <span className="text-blue-400 text-sm">{virtualBackground.edgeBlur}px</span>
          </div>
          <input
            type="range"
            min="0"
            max="8"
            step="1"
            value={virtualBackground.edgeBlur}
            onChange={(e) => setVirtualBackground({ edgeBlur: parseInt(e.target.value) })}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
          <p className="text-gray-400 text-sm mt-2">
            对分割掩码应用高斯模糊，使边缘更平滑自然
          </p>
        </div>

        {/* Advanced Options Toggle */}
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm"
        >
          <svg
            className={cn("w-4 h-4 transition-transform", showAdvanced && "rotate-180")}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
          {showAdvanced ? '隐藏' : '显示'}高级选项
        </button>

        {showAdvanced && (
          <div className="space-y-6 pl-4 border-l-2 border-gray-700">
            {/* Edge Softness */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-white font-medium">边缘软过渡</h4>
                <span className="text-blue-400 text-sm">{virtualBackground.edgeSoftness || 20}</span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                step="5"
                value={virtualBackground.edgeSoftness || 20}
                onChange={(e) => setVirtualBackground({ edgeSoftness: parseInt(e.target.value) })}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <p className="text-gray-400 text-sm mt-2">
                alpha通道渐变范围，值越大边缘过渡越柔和
              </p>
            </div>

            {/* Detail Preservation */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-white font-medium">细节保留程度</h4>
                <span className="text-blue-400 text-sm">{Math.round((virtualBackground.detailPreservation || 0.8) * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="1"
                step="0.05"
                value={virtualBackground.detailPreservation || 0.8}
                onChange={(e) => setVirtualBackground({ detailPreservation: parseFloat(e.target.value) })}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <p className="text-gray-400 text-sm mt-2">
                影响头发丝等精细边缘的保留程度，质量模式建议设为最高
              </p>
            </div>
          </div>
        )}

        {/* Info */}
        <div className="p-4 bg-gray-700/30 rounded-xl">
          <h4 className="text-white font-medium mb-2">优化说明</h4>
          <ul className="text-gray-400 text-sm space-y-2">
            <li>• <span className="text-green-400">音画同步：</span>视频轨道与音频轨道经过时间戳对齐</li>
            <li>• <span className="text-green-400">自适应跳帧：</span>根据设备性能自动调整处理频率</li>
            <li>• <span className="text-green-400">软边缘处理：</span>使用alpha渐变替代二值化掩码</li>
            <li>• <span className="text-green-400">低延迟模式：</span>视频轨道已启用低延迟约束</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
