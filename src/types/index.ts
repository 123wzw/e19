export interface CameraConfig {
  width: number;
  height: number;
  fps: number;
  deviceId?: string;
}

export interface BodyPixConfig {
  architecture: 'MobileNetV1' | 'ResNet50';
  outputStride: 8 | 16;
  multiplier: 0.5 | 0.75 | 1.0;
  quantBytes: 1 | 2 | 4;
}

export interface VirtualBackgroundConfig {
  enabled: boolean;
  backgroundType: 'image' | 'color' | 'blur' | 'video';
  backgroundImage?: string;
  backgroundColor?: string;
  backgroundVideo?: string;
  blurAmount?: number;
  backgroundBlurAmount?: number;
  edgeBlur: number;
  maskThreshold: number;
  edgeSoftness?: number;
  detailPreservation?: number;
  useShaderBlur?: boolean;
}

export interface WebRTCConfig {
  roomId: string;
  userId: string;
  isHost: boolean;
}

export interface Participant {
  id: string;
  stream?: MediaStream;
  videoEnabled: boolean;
  audioEnabled: boolean;
}

export type ProcessingMode = 'performance' | 'balanced' | 'quality';

export interface AppState {
  cameraEnabled: boolean;
  microphoneEnabled: boolean;
  isProcessing: boolean;
  modelLoading: boolean;
  modelProgress: number;
  processingMode: ProcessingMode;
  cameraConfig: CameraConfig;
  bodyPixConfig: BodyPixConfig;
  virtualBackground: VirtualBackgroundConfig;
  participants: Participant[];
  connectionStatus: 'disconnected' | 'connecting' | 'connected';
}
