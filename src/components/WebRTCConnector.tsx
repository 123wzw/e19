import { useState } from 'react';
import { Copy, X, Users, Link, Check } from 'lucide-react';
import { cn } from '@/utils/cn';
import { copyToClipboard } from '@/utils/webrtc';

interface WebRTCConnectorProps {
  isInCall: boolean;
  connectionState: RTCPeerConnectionState;
  localOffer: string;
  localAnswer: string;
  onCreateOffer: () => Promise<string>;
  onCreateAnswer: (offer: string) => Promise<string>;
  onAcceptAnswer: (answer: string) => Promise<void>;
  onClose: () => void;
}

type Tab = 'create' | 'join';

export function WebRTCConnector({
  isInCall,
  connectionState,
  localOffer,
  localAnswer,
  onCreateOffer,
  onCreateAnswer,
  onAcceptAnswer,
  onClose,
}: WebRTCConnectorProps) {
  const [activeTab, setActiveTab] = useState<Tab>('create');
  const [remoteOffer, setRemoteOffer] = useState('');
  const [remoteAnswer, setRemoteAnswer] = useState('');
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleCreateOffer = async () => {
    setIsGenerating(true);
    try {
      await onCreateOffer();
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCreateAnswer = async () => {
    if (!remoteOffer.trim()) return;
    setIsGenerating(true);
    try {
      await onCreateAnswer(remoteOffer);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAcceptAnswer = async () => {
    if (!remoteAnswer.trim()) return;
    await onAcceptAnswer(remoteAnswer);
  };

  const handleCopy = async (text: string) => {
    await copyToClipboard(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusColor = () => {
    switch (connectionState) {
      case 'connected': return 'text-green-400';
      case 'connecting': return 'text-yellow-400';
      case 'failed': return 'text-red-400';
      case 'disconnected': return 'text-gray-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusText = () => {
    switch (connectionState) {
      case 'connected': return '已连接';
      case 'connecting': return '连接中...';
      case 'failed': return '连接失败';
      case 'disconnected': return '已断开';
      case 'new': return '等待连接';
      default: return connectionState;
    }
  };

  return (
    <div className="bg-gray-800/95 backdrop-blur-md rounded-2xl border border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-white">视频会议</h3>
              <div className="flex items-center gap-2">
                <div className={cn("w-2 h-2 rounded-full", connectionState === 'connected' ? 'bg-green-500' : 'bg-gray-500')} />
                <span className={cn("text-sm", getStatusColor())}>
                  {getStatusText()}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
      </div>

      {isInCall ? (
        <div className="p-6">
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-green-400" />
            </div>
            <p className="text-white text-lg font-medium mb-2">通话进行中</p>
            <p className="text-gray-400 text-sm">您已成功连接到会议</p>
          </div>
        </div>
      ) : (
        <>
          {/* Tabs */}
          <div className="flex border-b border-gray-700">
            <button
              onClick={() => setActiveTab('create')}
              className={cn(
                "flex-1 py-4 text-sm font-medium transition-colors relative",
                activeTab === 'create' ? "text-blue-400" : "text-gray-400 hover:text-white"
              )}
            >
              创建会议
              {activeTab === 'create' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('join')}
              className={cn(
                "flex-1 py-4 text-sm font-medium transition-colors relative",
                activeTab === 'join' ? "text-blue-400" : "text-gray-400 hover:text-white"
              )}
            >
              加入会议
              {activeTab === 'join' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500" />
              )}
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {activeTab === 'create' ? (
              <div className="space-y-6">
                {!localOffer ? (
                  <button
                    onClick={handleCreateOffer}
                    disabled={isGenerating}
                    className="w-full py-4 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-500/50 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    {isGenerating ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        正在生成...
                      </>
                    ) : (
                      <>
                        <Link className="w-5 h-5" />
                        生成会议链接
                      </>
                    )}
                  </button>
                ) : (
                  <>
                    <div>
                      <label className="text-gray-400 text-sm mb-2 block">
                        请将此邀请码发送给对方
                      </label>
                      <div className="relative">
                        <textarea
                          readOnly
                          value={localOffer}
                          className="w-full h-32 px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white text-sm resize-none focus:outline-none"
                        />
                        <button
                          onClick={() => handleCopy(localOffer)}
                          className="absolute top-3 right-3 p-2 bg-gray-600 hover:bg-gray-500 rounded-lg transition-colors"
                        >
                          {copied ? (
                            <Check className="w-4 h-4 text-green-400" />
                          ) : (
                            <Copy className="w-4 h-4 text-white" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-gray-400 text-sm mb-2 block">
                        输入对方的应答码
                      </label>
                      <textarea
                        value={remoteAnswer}
                        onChange={(e) => setRemoteAnswer(e.target.value)}
                        placeholder="粘贴对方的应答码..."
                        className="w-full h-32 px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white text-sm resize-none focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <button
                      onClick={handleAcceptAnswer}
                      disabled={!remoteAnswer.trim()}
                      className="w-full py-4 bg-green-500 hover:bg-green-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors"
                    >
                      建立连接
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <label className="text-gray-400 text-sm mb-2 block">
                    输入对方的邀请码
                  </label>
                  <textarea
                    value={remoteOffer}
                    onChange={(e) => setRemoteOffer(e.target.value)}
                    placeholder="粘贴邀请码..."
                    className="w-full h-32 px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white text-sm resize-none focus:outline-none focus:border-blue-500"
                  />
                </div>

                {!localAnswer ? (
                  <button
                    onClick={handleCreateAnswer}
                    disabled={!remoteOffer.trim() || isGenerating}
                    className="w-full py-4 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    {isGenerating ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        正在生成...
                      </>
                    ) : (
                      '生成应答码'
                    )}
                  </button>
                ) : (
                  <>
                    <div>
                      <label className="text-gray-400 text-sm mb-2 block">
                        请将此应答码发送给对方
                      </label>
                      <div className="relative">
                        <textarea
                          readOnly
                          value={localAnswer}
                          className="w-full h-32 px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white text-sm resize-none focus:outline-none"
                        />
                        <button
                          onClick={() => handleCopy(localAnswer)}
                          className="absolute top-3 right-3 p-2 bg-gray-600 hover:bg-gray-500 rounded-lg transition-colors"
                        >
                          {copied ? (
                            <Check className="w-4 h-4 text-green-400" />
                          ) : (
                            <Copy className="w-4 h-4 text-white" />
                          )}
                        </button>
                      </div>
                    </div>
                    <p className="text-gray-400 text-sm text-center">
                      等待对方确认...
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
