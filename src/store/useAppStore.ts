import { create } from 'zustand';
import { AppState, ProcessingMode } from '@/types';
import { DEFAULT_CAMERA_CONFIG, BODYPIX_CONFIGS, DEFAULT_VIRTUAL_BACKGROUND } from '@/utils/constants';

interface AppStateWithActions extends AppState {
  setCameraEnabled: (enabled: boolean) => void;
  setMicrophoneEnabled: (enabled: boolean) => void;
  setProcessingMode: (mode: ProcessingMode) => void;
  setVirtualBackground: (config: Partial<AppState['virtualBackground']>) => void;
  setModelLoading: (loading: boolean, progress?: number) => void;
  setProcessing: (processing: boolean) => void;
  setConnectionStatus: (status: AppState['connectionStatus']) => void;
  addParticipant: (participant: AppState['participants'][0]) => void;
  removeParticipant: (id: string) => void;
}

export const useAppStore = create<AppStateWithActions>((set) => ({
  cameraEnabled: false,
  microphoneEnabled: false,
  isProcessing: false,
  modelLoading: false,
  modelProgress: 0,
  processingMode: 'balanced',
  cameraConfig: DEFAULT_CAMERA_CONFIG,
  bodyPixConfig: BODYPIX_CONFIGS.balanced,
  virtualBackground: {
    ...DEFAULT_VIRTUAL_BACKGROUND,
    backgroundImage: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=1280&h=720&fit=crop',
  },
  participants: [],
  connectionStatus: 'disconnected',

  setCameraEnabled: (enabled) => set({ cameraEnabled: enabled }),
  setMicrophoneEnabled: (enabled) => set({ microphoneEnabled: enabled }),
  setProcessingMode: (mode) => set({ 
    processingMode: mode,
    bodyPixConfig: BODYPIX_CONFIGS[mode]
  }),
  setVirtualBackground: (config) => set((state) => ({
    virtualBackground: { ...state.virtualBackground, ...config }
  })),
  setModelLoading: (loading, progress = 0) => set({ 
    modelLoading: loading, 
    modelProgress: progress 
  }),
  setProcessing: (processing) => set({ isProcessing: processing }),
  setConnectionStatus: (status) => set({ connectionStatus: status }),
  addParticipant: (participant) => set((state) => ({
    participants: [...state.participants, participant]
  })),
  removeParticipant: (id) => set((state) => ({
    participants: state.participants.filter(p => p.id !== id)
  })),
}));
