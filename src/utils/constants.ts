import { CameraConfig, BodyPixConfig, VirtualBackgroundConfig, ProcessingMode } from '@/types';

export const DEFAULT_CAMERA_CONFIG: CameraConfig = {
  width: 1280,
  height: 720,
  fps: 30,
};

export const BODYPIX_CONFIGS: Record<ProcessingMode, BodyPixConfig> = {
  performance: {
    architecture: 'MobileNetV1',
    outputStride: 16,
    multiplier: 0.5,
    quantBytes: 1,
  },
  balanced: {
    architecture: 'MobileNetV1',
    outputStride: 16,
    multiplier: 0.75,
    quantBytes: 2,
  },
  quality: {
    architecture: 'MobileNetV1',
    outputStride: 8,
    multiplier: 1.0,
    quantBytes: 4,
  },
};

export const DEFAULT_VIRTUAL_BACKGROUND: VirtualBackgroundConfig = {
  enabled: true,
  backgroundType: 'image',
  edgeBlur: 2,
  maskThreshold: 0.65,
  edgeSoftness: 20,
  detailPreservation: 0.8,
};

export const PRESET_BACKGROUNDS = [
  { id: 'office1', type: 'image', name: '现代办公室', url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=1280&h=720&fit=crop' },
  { id: 'office2', type: 'image', name: '会议室', url: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=1280&h=720&fit=crop' },
  { id: 'nature1', type: 'image', name: '山脉', url: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1280&h=720&fit=crop' },
  { id: 'nature2', type: 'image', name: '海滩', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1280&h=720&fit=crop' },
  { id: 'nature3', type: 'image', name: '森林', url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1280&h=720&fit=crop' },
  { id: 'gradient1', type: 'image', name: '蓝色渐变', url: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1280&h=720&fit=crop' },
  { id: 'gradient2', type: 'image', name: '紫色渐变', url: 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=1280&h=720&fit=crop' },
  { id: 'green', type: 'color', name: '绿幕', color: '#00FF00' },
  { id: 'blue', type: 'color', name: '蓝幕', color: '#0000FF' },
  { id: 'gray', type: 'color', name: '灰幕', color: '#808080' },
];

export const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
];
