import { Video, VideoOff, Mic, MicOff, Phone, PhoneOff, MonitorUp } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/cn';

interface ControlPanelProps {
  onToggleVideo: () => void;
  onToggleAudio: () => void;
  onStartCall: () => void;
  onEndCall: () => void;
  onShareScreen: () => void;
  isInCall: boolean;
}

export function ControlPanel({
  onToggleVideo,
  onToggleAudio,
  onStartCall,
  onEndCall,
  onShareScreen,
  isInCall,
}: ControlPanelProps) {
  const { cameraEnabled, microphoneEnabled } = useAppStore();

  return (
    <div className="flex items-center justify-center gap-4 py-6">
      {/* Video toggle */}
      <button
        onClick={onToggleVideo}
        className={cn(
          "w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200",
          cameraEnabled
            ? "bg-gray-700 hover:bg-gray-600 text-white"
            : "bg-red-500 hover:bg-red-600 text-white"
        )}
        title={cameraEnabled ? "关闭摄像头" : "开启摄像头"}
      >
        {cameraEnabled ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
      </button>

      {/* Audio toggle */}
      <button
        onClick={onToggleAudio}
        className={cn(
          "w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200",
          microphoneEnabled
            ? "bg-gray-700 hover:bg-gray-600 text-white"
            : "bg-red-500 hover:bg-red-600 text-white"
        )}
        title={microphoneEnabled ? "静音" : "取消静音"}
      >
        {microphoneEnabled ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
      </button>

      {/* Screen share */}
      <button
        onClick={onShareScreen}
        className="w-14 h-14 rounded-full flex items-center justify-center bg-gray-700 hover:bg-gray-600 text-white transition-all duration-200"
        title="分享屏幕"
      >
        <MonitorUp className="w-6 h-6" />
      </button>

      {/* Call toggle */}
      <button
        onClick={isInCall ? onEndCall : onStartCall}
        className={cn(
          "w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200",
          isInCall
            ? "bg-red-500 hover:bg-red-600 text-white"
            : "bg-green-500 hover:bg-green-600 text-white"
        )}
        title={isInCall ? "挂断" : "开始通话"}
      >
        {isInCall ? <PhoneOff className="w-6 h-6" /> : <Phone className="w-6 h-6" />}
      </button>
    </div>
  );
}
