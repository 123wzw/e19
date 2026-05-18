import { useRef, useEffect } from 'react';
import { Video, VideoOff, Users, Settings } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/cn';

interface VideoPreviewProps {
  onSettingsClick: () => void;
  onParticipantsClick: () => void;
}

export function VideoPreview({ onSettingsClick, onParticipantsClick }: VideoPreviewProps) {
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const { cameraEnabled, modelLoading, isProcessing, cameraConfig } = useAppStore();

  return (
    <div className="relative w-full aspect-video bg-gray-900 rounded-2xl overflow-hidden shadow-2xl">
      {/* Output canvas */}
      <canvas
        ref={displayCanvasRef}
        className="w-full h-full object-cover"
      />

      {/* Placeholder when camera is off */}
      {!cameraEnabled && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
          <VideoOff className="w-20 h-20 text-gray-500 mb-4" />
          <p className="text-gray-400 text-lg">摄像头已关闭</p>
          <p className="text-gray-500 text-sm mt-2">点击下方按钮开启摄像头</p>
        </div>
      )}

      {/* Model loading overlay */}
      {modelLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-white text-lg font-medium">正在加载 AI 模型...</p>
          <p className="text-gray-400 text-sm mt-2">首次加载可能需要一些时间</p>
        </div>
      )}

      {/* Status indicator */}
      {isProcessing && (
        <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-green-500/20 backdrop-blur-sm rounded-full border border-green-500/30">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <span className="text-green-400 text-sm font-medium">虚拟背景运行中</span>
        </div>
      )}

      {/* Top right controls */}
      <div className="absolute top-4 right-4 flex gap-2">
        <button
          onClick={onParticipantsClick}
          className="p-2.5 bg-black/40 backdrop-blur-sm rounded-xl hover:bg-black/60 transition-colors text-white"
          title="参会者"
        >
          <Users className="w-5 h-5" />
        </button>
        <button
          onClick={onSettingsClick}
          className="p-2.5 bg-black/40 backdrop-blur-sm rounded-xl hover:bg-black/60 transition-colors text-white"
          title="设置"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {/* Bottom info bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-2 h-2 rounded-full",
              cameraEnabled ? "bg-green-500" : "bg-red-500"
            )} />
            <span className="text-white text-sm">
              {cameraEnabled ? "摄像头已开启" : "摄像头已关闭"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
