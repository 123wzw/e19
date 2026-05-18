import { useState, useCallback, useRef, useEffect } from 'react';
import { VirtualBackgroundConfig, CameraConfig, ProcessingMode } from '@/types';
import { VideoProcessor } from '@/utils/videoProcessor';

interface UseVirtualBackgroundOptions {
  processor: VideoProcessor | null;
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  config: VirtualBackgroundConfig;
  cameraConfig: CameraConfig;
  originalStream?: MediaStream | null;
  performanceMode?: ProcessingMode;
}

export function useVirtualBackground({
  processor,
  videoRef,
  canvasRef,
  config,
  cameraConfig,
  originalStream,
  performanceMode = 'balanced',
}: UseVirtualBackgroundOptions) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [fps, setFps] = useState(0);
  const outputCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameCountRef = useRef(0);
  const lastFpsUpdateRef = useRef(performance.now());
  const videoLoadedRef = useRef(false);

  const setupAudioSync = useCallback(() => {
    if (processor && originalStream) {
      processor.setupAudioSync(originalStream);
    }
  }, [processor, originalStream]);

  const loadBackgroundVideo = useCallback(async (urlOrFile: string | File): Promise<HTMLVideoElement | null> => {
    if (!processor) return null;
    try {
      const video = await processor.loadBackgroundVideo(urlOrFile);
      return video;
    } catch (error) {
      console.error('Failed to load background video:', error);
      return null;
    }
  }, [processor]);

  const startProcessing = useCallback(async () => {
    if (!processor || !videoRef.current || !config.enabled) {
      return;
    }

    if (config.backgroundType === 'video' && config.backgroundVideo && !videoLoadedRef.current) {
      await loadBackgroundVideo(config.backgroundVideo);
      videoLoadedRef.current = true;
    } else if (config.backgroundType === 'image' && config.backgroundImage) {
      await processor.loadBackgroundImage(config.backgroundImage);
    }

    processor.setCanvasSize(cameraConfig.width, cameraConfig.height);
    processor.setPerformanceMode(performanceMode);
    setupAudioSync();
    setIsProcessing(true);

    processor.startProcessing(videoRef.current, config, (canvas) => {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          canvasRef.current.width = cameraConfig.width;
          canvasRef.current.height = cameraConfig.height;
          ctx.drawImage(canvas, 0, 0);
        }
      }
      outputCanvasRef.current = canvas;

      frameCountRef.current++;
      const now = performance.now();
      if (now - lastFpsUpdateRef.current > 1000) {
        setFps(Math.round(frameCountRef.current * 1000 / (now - lastFpsUpdateRef.current)));
        frameCountRef.current = 0;
        lastFpsUpdateRef.current = now;
      }
    });
  }, [processor, videoRef, canvasRef, config, cameraConfig, performanceMode, setupAudioSync, loadBackgroundVideo]);

  const stopProcessing = useCallback(() => {
    if (processor) {
      processor.stopProcessing();
      setIsProcessing(false);
      videoLoadedRef.current = false;
    }
  }, [processor]);

  const getOutputStream = useCallback((fps = 30): MediaStream | null => {
    if (processor) {
      return processor.getSynchronizedStream(fps, originalStream || undefined);
    }
    return null;
  }, [processor, originalStream]);

  useEffect(() => {
    if (processor) {
      processor.setPerformanceMode(performanceMode);
    }
  }, [processor, performanceMode]);

  useEffect(() => {
    return () => {
      stopProcessing();
    };
  }, [stopProcessing]);

  return {
    isProcessing,
    fps,
    startProcessing,
    stopProcessing,
    getOutputStream,
    loadBackgroundVideo,
  };
}
