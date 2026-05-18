import { useState, useCallback, useRef, useEffect } from 'react';
import { BodyPixConfig } from '@/types';
import { VideoProcessor } from '@/utils/videoProcessor';

export function useBodyPix() {
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const processorRef = useRef<VideoProcessor | null>(null);

  const loadModel = useCallback(async (config: BodyPixConfig) => {
    setIsLoading(true);
    setLoadingProgress(0);
    
    try {
      if (!processorRef.current) {
        processorRef.current = new VideoProcessor();
      }
      
      await processorRef.current.loadModel(config, (progress) => {
        setLoadingProgress(progress);
      });
      
      setIsModelLoaded(true);
      return processorRef.current;
    } catch (error) {
      console.error('Failed to load BodyPix model:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getProcessor = useCallback(() => {
    return processorRef.current;
  }, []);

  useEffect(() => {
    return () => {
      if (processorRef.current) {
        processorRef.current.dispose();
        processorRef.current = null;
      }
    };
  }, []);

  return {
    isModelLoaded,
    isLoading,
    loadingProgress,
    loadModel,
    getProcessor,
  };
}
