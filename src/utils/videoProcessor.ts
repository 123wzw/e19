import * as tf from '@tensorflow/tfjs';
import * as bodyPix from '@tensorflow-models/body-pix';
import { BodyPixConfig, VirtualBackgroundConfig } from '@/types';
import { GaussianBlurRenderer } from './GaussianBlurRenderer';

export class VideoProcessor {
  private model: bodyPix.BodyPix | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private backgroundImage: HTMLImageElement | null = null;
  private backgroundVideo: HTMLVideoElement | null = null;
  private animationId: number | null = null;
  private lastFrameTime: number = 0;
  private frameSkip: number = 2;
  private frameCount: number = 0;
  private targetFPS: number = 30;
  private frameDelay: number = 1000 / 30;
  
  private audioContext: AudioContext | null = null;
  private audioDestination: MediaStreamAudioDestinationNode | null = null;
  private audioSource: MediaStreamAudioSourceNode | null = null;
  
  private tempCanvas: HTMLCanvasElement | null = null;
  private tempCtx: CanvasRenderingContext2D | null = null;
  private maskCanvas: HTMLCanvasElement | null = null;
  private maskCtx: CanvasRenderingContext2D | null = null;
  
  private blurRenderer: GaussianBlurRenderer | null = null;
  private webglCanvas: HTMLCanvasElement | null = null;
  
  private lastVideoTime: number = 0;
  private processingQueue: number = 0;
  private maxQueueSize: number = 2;
  private adaptiveFrameSkip: boolean = true;
  
  private segmentationCache: bodyPix.SemanticPersonSegmentation | null = null;
  private cacheFrameCount: number = 0;
  
  private isVideoBackground: boolean = false;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    
    this.tempCanvas = document.createElement('canvas');
    this.tempCtx = this.tempCanvas.getContext('2d');
    
    this.maskCanvas = document.createElement('canvas');
    this.maskCtx = this.maskCanvas.getContext('2d');
    
    this.webglCanvas = document.createElement('canvas');
    
    try {
      this.blurRenderer = new GaussianBlurRenderer(this.webglCanvas);
    } catch (e) {
      console.warn('WebGL not supported, falling back to canvas blur', e);
    }
  }

  async loadModel(config: BodyPixConfig, onProgress?: (progress: number) => void) {
    await tf.ready();
    await tf.setBackend('webgl');
    tf.enableProdMode();
    
    if (onProgress) onProgress(0.2);

    this.model = await bodyPix.load({
      architecture: config.architecture,
      outputStride: config.outputStride,
      multiplier: config.multiplier,
      quantBytes: config.quantBytes,
    });

    if (onProgress) onProgress(1.0);
    return this.model;
  }

  setCanvasSize(width: number, height: number) {
    if (this.canvas) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    if (this.tempCanvas) {
      this.tempCanvas.width = width;
      this.tempCanvas.height = height;
    }
    if (this.maskCanvas) {
      this.maskCanvas.width = width;
      this.maskCanvas.height = height;
    }
    if (this.webglCanvas) {
      this.webglCanvas.width = width;
      this.webglCanvas.height = height;
    }
    if (this.blurRenderer) {
      this.blurRenderer.resize(width, height);
    }
  }

  async loadBackgroundImage(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.backgroundImage = img;
        this.backgroundVideo = null;
        this.isVideoBackground = false;
        resolve();
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  async loadBackgroundVideo(url: string | File): Promise<HTMLVideoElement> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      
      video.onloadeddata = () => {
        this.backgroundVideo = video;
        this.backgroundImage = null;
        this.isVideoBackground = true;
        video.play().catch(e => console.warn('Auto-play prevented', e));
        resolve(video);
      };
      
      video.onerror = reject;
      
      if (typeof url === 'string') {
        video.src = url;
      } else {
        video.src = URL.createObjectURL(url);
      }
    });
  }

  stopBackgroundVideo() {
    if (this.backgroundVideo) {
      this.backgroundVideo.pause();
      this.backgroundVideo.src = '';
      this.backgroundVideo = null;
    }
    this.isVideoBackground = false;
  }

  setupAudioSync(stream: MediaStream) {
    try {
      this.audioContext = new AudioContext({ sampleRate: 48000 });
      this.audioDestination = this.audioContext.createMediaStreamDestination();
      this.audioSource = this.audioContext.createMediaStreamSource(stream);
      
      const gainNode = this.audioContext.createGain();
      gainNode.gain.value = 1.0;
      
      this.audioSource.connect(gainNode);
      gainNode.connect(this.audioDestination);
    } catch (e) {
      console.warn('Audio sync setup failed, falling back to default audio track', e);
    }
  }

  private drawBackground(
    config: VirtualBackgroundConfig,
    width: number,
    height: number
  ) {
    if (!this.ctx) return;

    this.ctx.globalAlpha = 1;
    this.ctx.filter = 'none';

    if (config.backgroundType === 'color') {
      this.ctx.fillStyle = config.backgroundColor || '#00FF00';
      this.ctx.fillRect(0, 0, width, height);
    } else if (config.backgroundType === 'video' && this.backgroundVideo) {
      if (this.backgroundVideo.readyState >= 2) {
        this.ctx.drawImage(this.backgroundVideo, 0, 0, width, height);
      } else {
        this.ctx.fillStyle = '#1a1a2e';
        this.ctx.fillRect(0, 0, width, height);
      }
    } else if (this.backgroundImage) {
      this.ctx.drawImage(this.backgroundImage, 0, 0, width, height);
    } else {
      this.ctx.fillStyle = '#1a1a2e';
      this.ctx.fillRect(0, 0, width, height);
    }
  }

  private createSoftMask(
    segmentation: bodyPix.SemanticPersonSegmentation,
    width: number,
    height: number,
    config: VirtualBackgroundConfig
  ): ImageData {
    if (!this.maskCtx || !this.maskCanvas) {
      throw new Error('Mask canvas not available');
    }

    const { data: maskData } = segmentation;
    const maskImageData = this.maskCtx.createImageData(width, height);
    const { data: maskPixels } = maskImageData;

    const threshold = config.maskThreshold * 255;
    const softness = (config.edgeSoftness || 20) * 255 / 100;

    for (let i = 0; i < maskData.length; i++) {
      const value = maskData[i];
      
      let alpha: number;
      if (value < threshold - softness) {
        alpha = 0;
      } else if (value > threshold + softness) {
        alpha = 255;
      } else {
        alpha = Math.round(((value - (threshold - softness)) / (softness * 2)) * 255);
      }

      const idx = i * 4;
      maskPixels[idx] = 255;
      maskPixels[idx + 1] = 255;
      maskPixels[idx + 2] = 255;
      maskPixels[idx + 3] = alpha;
    }

    return maskImageData;
  }

  private applyGaussianBlur(
    imageData: ImageData,
    width: number,
    height: number,
    radius: number
  ): ImageData {
    if (!this.maskCtx || !this.maskCanvas) return imageData;

    this.maskCtx.putImageData(imageData, 0, 0);
    
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const tempCtx = tempCanvas.getContext('2d');
    if (!tempCtx) return imageData;

    this.maskCtx.filter = `blur(${radius}px)`;
    tempCtx.drawImage(this.maskCanvas, 0, 0);
    this.maskCtx.filter = 'none';
    
    return tempCtx.getImageData(0, 0, width, height);
  }

  private applyMaskWithAlpha(
    video: HTMLVideoElement,
    segmentation: bodyPix.SemanticPersonSegmentation,
    config: VirtualBackgroundConfig,
    width: number,
    height: number
  ) {
    if (!this.ctx || !this.tempCtx || !this.tempCanvas) return;

    this.tempCtx.clearRect(0, 0, width, height);
    this.tempCtx.filter = 'none';
    this.tempCtx.drawImage(video, 0, 0, width, height);

    const frameData = this.tempCtx.getImageData(0, 0, width, height);
    const { data: framePixels } = frameData;

    const softMask = this.createSoftMask(segmentation, width, height, config);
    const blurredMask = this.applyGaussianBlur(softMask, width, height, config.edgeBlur);
    const { data: maskPixels } = blurredMask;

    for (let i = 0; i < framePixels.length; i += 4) {
      const maskAlpha = maskPixels[i + 3] / 255;
      
      if (maskAlpha < 1) {
        const videoAlpha = framePixels[i + 3] / 255;
        framePixels[i + 3] = Math.round(maskAlpha * videoAlpha * 255);
      }
    }

    this.tempCtx.putImageData(frameData, 0, 0);

    this.ctx.save();
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.drawImage(this.tempCanvas, 0, 0, width, height);
    this.ctx.restore();
  }

  private renderWithWebGL(
    video: HTMLVideoElement,
    segmentation: bodyPix.SemanticPersonSegmentation,
    config: VirtualBackgroundConfig,
    width: number,
    height: number
  ) {
    if (!this.blurRenderer || !this.maskCtx || !this.maskCanvas) {
      this.applyMaskWithAlpha(video, segmentation, config, width, height);
      return;
    }

    const softMask = this.createSoftMask(segmentation, width, height, config);
    this.maskCtx.putImageData(softMask, 0, 0);

    let backgroundSource: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement = this.backgroundImage || this.canvas!;
    
    if (config.backgroundType === 'video' && this.backgroundVideo && this.backgroundVideo.readyState >= 2) {
      backgroundSource = this.backgroundVideo;
    } else if (this.backgroundImage) {
      backgroundSource = this.backgroundImage;
    } else if (config.backgroundType === 'color') {
        if (!this.tempCtx) return;
        this.tempCtx.fillStyle = config.backgroundColor || '#1a1a2e';
        this.tempCtx.fillRect(0, 0, width, height);
        backgroundSource = this.tempCanvas!;
    } else {
        if (!this.tempCtx) return;
        this.tempCtx.fillStyle = '#1a1a2e';
        this.tempCtx.fillRect(0, 0, width, height);
        backgroundSource = this.tempCanvas!;
    }

    this.blurRenderer.setBlurRadius(config.backgroundBlurAmount || 10);
    this.blurRenderer.render(
      video,
      backgroundSource,
      this.maskCanvas,
      config.useShaderBlur !== false
    );

    if (this.ctx && this.webglCanvas) {
      this.ctx.drawImage(this.webglCanvas, 0, 0, width, height);
    }
  }

  private adaptiveSkip(video: HTMLVideoElement): boolean {
    if (!this.adaptiveFrameSkip) return false;

    const currentTime = performance.now();
    const elapsed = currentTime - this.lastFrameTime;
    
    if (elapsed < this.frameDelay * 0.8) {
      return true;
    }

    if (this.processingQueue > this.maxQueueSize) {
      this.frameSkip = Math.min(4, this.frameSkip + 1);
    } else if (this.processingQueue === 0 && this.frameSkip > 1) {
      this.frameSkip = Math.max(1, this.frameSkip - 1);
    }

    this.frameCount++;
    return this.frameCount % this.frameSkip !== 0;
  }

  async processFrame(
    video: HTMLVideoElement,
    config: VirtualBackgroundConfig
  ): Promise<HTMLCanvasElement | null> {
    if (!this.model || !this.ctx || !this.canvas) {
      return null;
    }

    const width = this.canvas.width;
    const height = this.canvas.height;

    if (!config.enabled) {
      this.ctx.drawImage(video, 0, 0, width, height);
      return this.canvas;
    }

    if (this.adaptiveSkip(video)) {
      return this.canvas;
    }

    this.processingQueue++;

    try {
      const segmentation = await this.model.segmentPerson(video, {
        flipHorizontal: false,
        internalResolution: 'medium',
        segmentationThreshold: Math.max(0.3, config.maskThreshold - 0.2),
        scoreThreshold: 0.4,
      });

      this.segmentationCache = segmentation;
      this.cacheFrameCount = 0;

      if (config.useShaderBlur !== false && this.blurRenderer) {
        this.renderWithWebGL(video, segmentation, config, width, height);
      } else {
        this.drawBackground(config, width, height);
        this.applyMaskWithAlpha(video, segmentation, config, width, height);
      }

    } finally {
      this.processingQueue--;
      this.lastFrameTime = performance.now();
    }

    return this.canvas;
  }

  startProcessing(
    video: HTMLVideoElement,
    config: VirtualBackgroundConfig,
    onFrame: (canvas: HTMLCanvasElement) => void
  ) {
    let lastProcessTime = performance.now();
    
    const process = async () => {
      const now = performance.now();
      const targetInterval = 1000 / this.targetFPS;
      
      if (video.readyState >= 2 && now - lastProcessTime >= targetInterval * 0.9) {
        try {
          const canvas = await this.processFrame(video, config);
          if (canvas) {
            onFrame(canvas);
          }
          lastProcessTime = now;
        } catch (e) {
          console.warn('Frame processing error:', e);
        }
      }

      this.animationId = requestAnimationFrame(process);
    };

    process();
  }

  stopProcessing() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.segmentationCache = null;
  }

  getSynchronizedStream(fps: number = 30, originalStream?: MediaStream): MediaStream | null {
    if (!this.canvas) return null;

    const videoTrack = this.canvas.captureStream(fps).getVideoTracks()[0];
    
    if (this.audioDestination && this.audioDestination.stream.getAudioTracks().length > 0) {
      const audioTrack = this.audioDestination.stream.getAudioTracks()[0];
      const stream = new MediaStream([videoTrack, audioTrack]);
      return stream;
    } else if (originalStream && originalStream.getAudioTracks().length > 0) {
      const audioTrack = originalStream.getAudioTracks()[0];
      const stream = new MediaStream([videoTrack, audioTrack]);
      return stream;
    }

    return this.canvas.captureStream(fps);
  }

  setPerformanceMode(mode: 'performance' | 'balanced' | 'quality') {
    switch (mode) {
      case 'performance':
        this.frameSkip = 3;
        this.targetFPS = 20;
        this.adaptiveFrameSkip = true;
        break;
      case 'balanced':
        this.frameSkip = 2;
        this.targetFPS = 25;
        this.adaptiveFrameSkip = true;
        break;
      case 'quality':
        this.frameSkip = 1;
        this.targetFPS = 30;
        this.adaptiveFrameSkip = false;
        break;
    }
    this.frameDelay = 1000 / this.targetFPS;
  }

  dispose() {
    this.stopProcessing();
    this.stopBackgroundVideo();
    if (this.model) {
      this.model.dispose();
    }
    if (this.audioContext) {
      this.audioContext.close();
    }
    if (this.blurRenderer) {
      this.blurRenderer.dispose();
    }
    tf.disposeVariables();
  }
}

export async function getVideoDevices(): Promise<MediaDeviceInfo[]> {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter(device => device.kind === 'videoinput');
}

export async function requestCameraPermission(
  config: { width: number; height: number; fps: number }
): Promise<MediaStream> {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      width: { ideal: config.width },
      height: { ideal: config.height },
      frameRate: { ideal: config.fps, max: config.fps },
    },
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      sampleRate: 48000,
    },
  });

  const videoTrack = stream.getVideoTracks()[0];
  if (videoTrack && 'applyConstraints' in videoTrack) {
    try {
      await videoTrack.applyConstraints({
        advanced: [{ 'latencyMode': 'realtime' } as any],
      });
    } catch (e) {
      console.warn('Could not apply low latency constraints');
    }
  }

  return stream;
}
