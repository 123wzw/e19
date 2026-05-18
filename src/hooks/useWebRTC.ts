import { useState, useCallback, useRef, useEffect } from 'react';
import { WebRTCManager } from '@/utils/webrtc';

export function useWebRTC() {
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new');
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [localOffer, setLocalOffer] = useState<string>('');
  const [localAnswer, setLocalAnswer] = useState<string>('');
  const rtcManagerRef = useRef<WebRTCManager | null>(null);

  const initManager = useCallback(() => {
    if (!rtcManagerRef.current) {
      rtcManagerRef.current = new WebRTCManager();
      rtcManagerRef.current.setOnRemoteStream((stream) => {
        setRemoteStream(stream);
      });
    }
    return rtcManagerRef.current;
  }, []);

  const createOffer = useCallback(async () => {
    const manager = initManager();
    const offer = await manager.createOffer();
    const offerStr = JSON.stringify(offer);
    setLocalOffer(offerStr);
    return offerStr;
  }, [initManager]);

  const createAnswer = useCallback(async (offerStr: string) => {
    const manager = initManager();
    const offer = JSON.parse(offerStr);
    await manager.setRemoteDescription(offer);
    const answer = await manager.createAnswer();
    const answerStr = JSON.stringify(answer);
    setLocalAnswer(answerStr);
    return answerStr;
  }, [initManager]);

  const acceptAnswer = useCallback(async (answerStr: string) => {
    const manager = initManager();
    const answer = JSON.parse(answerStr);
    await manager.setRemoteDescription(answer);
  }, [initManager]);

  const setLocalStream = useCallback((stream: MediaStream) => {
    const manager = initManager();
    manager.setLocalStream(stream);
  }, [initManager]);

  const checkConnectionState = useCallback(() => {
    if (rtcManagerRef.current) {
      setConnectionState(rtcManagerRef.current.getConnectionState());
    }
  }, []);

  const closeConnection = useCallback(() => {
    if (rtcManagerRef.current) {
      rtcManagerRef.current.close();
      rtcManagerRef.current = null;
    }
    setConnectionState('closed');
    setRemoteStream(null);
    setLocalOffer('');
    setLocalAnswer('');
  }, []);

  useEffect(() => {
    const interval = setInterval(checkConnectionState, 1000);
    return () => {
      clearInterval(interval);
      closeConnection();
    };
  }, [checkConnectionState, closeConnection]);

  return {
    connectionState,
    remoteStream,
    localOffer,
    localAnswer,
    createOffer,
    createAnswer,
    acceptAnswer,
    setLocalStream,
    closeConnection,
  };
}
