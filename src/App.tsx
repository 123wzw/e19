import { useState, useEffect, useRef, useCallback } from 'react';
import { Video, VideoOff, Settings, Image as ImageIcon, Users } from 'lucide-react';
import { ControlPanel } from './components/ControlPanel';
import { BackgroundSelector } from './components/BackgroundSelector';
import { SettingsPanel } from './components/SettingsPanel';
import { WebRTCConnector } from './components/WebRTCConnector';
import { useAppStore } from './store/useAppStore';
import { useCamera } from './hooks/useCamera';
import { useBodyPix } from './hooks/useBodyPix';
import { useVirtualBackground } from './hooks/useVirtualBackground';
import { useWebRTC } from './hooks/useWebRTC';
import { cn } from './utils/cn';

type Panel = 'background' | 'settings' | 'webrtc' | null;

function App() {
  const {
    cameraEnabled,
    microphoneEnabled,
    isProcessing,
    modelLoading,
    setCameraEnabled,
    setMicrophoneEnabled,
    setModelLoading,
    setProcessing,
    bodyPixConfig,
    cameraConfig,
    virtualBackground,
    processingMode,
  } = useAppStore();

  const [activePanel, setActivePanel] = useState<Panel>(null);
  const [isModelReady, setIsModelReady] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenVideoRef = useRef<HTMLVideoElement>(null);

  const {
    stream,
    startCamera,
    stopCamera,
    toggleVideo,
    toggleAudio,
  } = useCamera(cameraConfig);

  const {
    loadModel,
    getProcessor,
    isLoading,
  } = useBodyPix();

  const {
    startProcessing,
    stopProcessing,
    getOutputStream,
    fps,
    loadBackgroundVideo,
  } = useVirtualBackground({
    processor: getProcessor(),
    videoRef: hiddenVideoRef,
    canvasRef,
    config: virtualBackground,
    cameraConfig,
    originalStream: stream,
    performanceMode: processingMode,
  });

  const handleVideoLoaded = useCallback((video: HTMLVideoElement) => {
    if (virtualBackground.backgroundType === 'video') {
      startProcessing();
    }
  }, [virtualBackground.backgroundType, startProcessing]);

  const {
    connectionState,
    localOffer,
    localAnswer,
    createOffer,
    createAnswer,
    acceptAnswer,
    setLocalStream,
    closeConnection,
  } = useWebRTC();

  // Load model on mount
  useEffect(() => {
    const load = async () => {
      try {
        setModelLoading(true);
        await loadModel(bodyPixConfig);
        setIsModelReady(true);
      } catch (error) {
        console.error('Failed to load BodyPix model:', error);
      } finally {
        setModelLoading(false);
      }
    };
    load();
  }, [loadModel, bodyPixConfig, setModelLoading]);

  // Handle stream change
  useEffect(() => {
    if (stream && hiddenVideoRef.current) {
      hiddenVideoRef.current.srcObject = stream;
      hiddenVideoRef.current.play().catch(console.error);
    }
  }, [stream]);

  // Start processing when virtual background is enabled
  useEffect(() => {
    if (virtualBackground.enabled && cameraEnabled && isModelReady) {
      startProcessing();
      setProcessing(true);
    } else {
      stopProcessing();
      setProcessing(false);
    }
  }, [virtualBackground.enabled, cameraEnabled, isModelReady, startProcessing, stopProcessing, setProcessing]);

  const handleToggleCamera = useCallback(async () => {
    if (cameraEnabled) {
      stopCamera();
      setCameraEnabled(false);
    } else {
      try {
        await startCamera();
        setCameraEnabled(true);
        setMicrophoneEnabled(true);
      } catch (error) {
        console.error('Failed to start camera:', error);
      }
    }
  }, [cameraEnabled, startCamera, stopCamera, setCameraEnabled, setMicrophoneEnabled]);

  const handleToggleMicrophone = useCallback(() => {
    toggleAudio(!microphoneEnabled);
    setMicrophoneEnabled(!microphoneEnabled);
  }, [microphoneEnabled, toggleAudio, setMicrophoneEnabled]);

  const handleStartCall = useCallback(() => {
    setActivePanel('webrtc');
  }, []);

  const handleEndCall = useCallback(() => {
    closeConnection();
    setActivePanel(null);
  }, [closeConnection]);

  const handleShareScreen = useCallback(async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      // Set screen stream to WebRTC
      setLocalStream(screenStream);
    } catch (error) {
      console.error('Failed to share screen:', error);
    }
  }, [setLocalStream]);

  const isInCall = connectionState === 'connected';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Hidden video element for processing */}
      <video
        ref={hiddenVideoRef}
        className="hidden"
        playsInline
        muted
      />

      {/* Hidden canvas for output stream */}
      <canvas
        ref={canvasRef}
        className="hidden"
      />

      {/* Header */}
      <header className="px-6 py-4 border-b border-gray-700/50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Video className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">VirtualCam</h1>
              <p className="text-gray-400 text-sm">AI 虚拟背景会议工具</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActivePanel(activePanel === 'background' ? null : 'background')}
              className={cn(
                "px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2",
                activePanel === 'background'
                  ? "bg-blue-500 text-white shadow-lg shadow-blue-500/20"
                  : "bg-gray-700/50 text-gray-300 hover:bg-gray-700"
              )}
            >
              <ImageIcon className="w-4 h-4" />
              背景
            </button>
            <button
              onClick={() => setActivePanel(activePanel === 'settings' ? null : 'settings')}
              className={cn(
                "px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2",
                activePanel === 'settings'
                  ? "bg-blue-500 text-white shadow-lg shadow-blue-500/20"
                  : "bg-gray-700/50 text-gray-300 hover:bg-gray-700"
              )}
            >
              <Settings className="w-4 h-4" />
              设置
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Video Preview - 2/3 width */}
          <div className="lg:col-span-2">
            <div className="relative w-full aspect-video bg-gray-900 rounded-2xl overflow-hidden shadow-2xl">
              {/* Video element */}
              <video
                ref={hiddenVideoRef}
                className={cn(
                  "w-full h-full object-cover",
                  virtualBackground.enabled && isProcessing && "hidden"
                )}
                playsInline
                muted
                autoPlay
              />

              {/* Canvas for virtual background */}
              <canvas
                ref={canvasRef}
                className={cn(
                  "w-full h-full object-cover",
                  (!virtualBackground.enabled || !isProcessing) && "hidden"
                )}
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
              {isLoading && (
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
                  onClick={() => setActivePanel('webrtc')}
                  className="p-2.5 bg-black/40 backdrop-blur-sm rounded-xl hover:bg-black/60 transition-colors text-white"
                  title="参会者"
                >
                  <Users className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setActivePanel('settings')}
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

            {/* Control Panel */}
            <ControlPanel
              onToggleVideo={handleToggleCamera}
              onToggleAudio={handleToggleMicrophone}
              onStartCall={handleStartCall}
              onEndCall={handleEndCall}
              onShareScreen={handleShareScreen}
              isInCall={isInCall}
            />
          </div>

          {/* Side Panel - 1/3 width */}
          <div className="lg:col-span-1">
            {activePanel === 'background' && (
          <BackgroundSelector
            onClose={() => setActivePanel(null)}
            onVideoLoaded={handleVideoLoaded}
          />
        )}
            {activePanel === 'settings' && (
          <SettingsPanel
            onClose={() => setActivePanel(null)}
            fps={fps}
          />
        )}
            {activePanel === 'webrtc' && (
              <WebRTCConnector
                isInCall={isInCall}
                connectionState={connectionState}
                localOffer={localOffer}
                localAnswer={localAnswer}
                onCreateOffer={createOffer}
                onCreateAnswer={createAnswer}
                onAcceptAnswer={acceptAnswer}
                onClose={() => setActivePanel(null)}
              />
            )}
            {!activePanel && (
              <div className="bg-gray-800/50 rounded-2xl p-8 border border-gray-700/50 text-center">
                <div className="w-16 h-16 bg-gray-700/50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <ImageIcon className="w-8 h-8 text-gray-500" />
                </div>
                <h3 className="text-white font-medium mb-2">选择功能</h3>
                <p className="text-gray-400 text-sm mb-6">
                  点击上方按钮配置虚拟背景或开始视频会议
                </p>
                <div className="space-y-3">
                  <button
                    onClick={() => setActivePanel('background')}
                    className="w-full py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl font-medium transition-colors"
                  >
                    配置虚拟背景
                  </button>
                  <button
                    onClick={() => setActivePanel('webrtc')}
                    className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-medium transition-colors"
                  >
                    开始视频会议
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info Section */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700/30">
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mb-4">
              <Video className="w-6 h-6 text-blue-400" />
            </div>
            <h3 className="text-white font-semibold mb-2">实时视频处理</h3>
            <p className="text-gray-400 text-sm">
              使用 TensorFlow.js BodyPix 模型进行实时人像分割，纯浏览器端处理，无需后端
            </p>
          </div>
          <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700/30">
            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
              </svg>
            </div>
            <h3 className="text-white font-semibold mb-2">自定义背景</h3>
            <p className="text-gray-400 text-sm">
              支持图片、纯色背景和背景模糊，可自定义上传任何图片作为虚拟背景
            </p>
          </div>
          <div className="bg-gray-800/30 rounded-2xl p-6 border border-gray-700/30">
            <div className="w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-white font-semibold mb-2">WebRTC 视频会议</h3>
            <p className="text-gray-400 text-sm">
              内置 WebRTC 支持，无需注册即可与他人进行实时视频会议，支持屏幕共享
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 px-6 py-6 border-t border-gray-700/50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p className="text-gray-500 text-sm">
            VirtualCam - 基于 WebCodecs + TensorFlow.js + WebRTC 的纯前端虚拟背景工具
          </p>
          <div className="flex items-center gap-4">
            <span className={cn(
              "px-3 py-1 rounded-full text-xs font-medium",
              isModelReady
                ? "bg-green-500/20 text-green-400"
                : "bg-yellow-500/20 text-yellow-400"
            )}>
              {isLoading ? '模型加载中...' : isModelReady ? 'AI 模型就绪' : '初始化中'}
            </span>
            <span className={cn(
              "px-3 py-1 rounded-full text-xs font-medium",
              processingMode === 'performance'
                ? "bg-orange-500/20 text-orange-400"
                : processingMode === 'quality'
                ? "bg-purple-500/20 text-purple-400"
                : "bg-blue-500/20 text-blue-400"
            )}>
              {processingMode === 'performance' ? '性能模式' : processingMode === 'quality' ? '质量模式' : '平衡模式'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
