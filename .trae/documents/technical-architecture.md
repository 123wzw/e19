## 1. 架构设计

```mermaid
graph TB
    subgraph "浏览器端"
        UI["React UI 层"]
        VP["视频处理层"]
        RTC["WebRTC 层"]
    end
    
    subgraph "外部服务"
        TF["TensorFlow.js<br/>BodyPix 模型"]
        SIGNAL["信令服务器<br/>(可选)"]
    end
    
    UI --> VP
    VP --> RTC
    VP --> TF
    RTC --> SIGNAL
```

## 2. 技术描述

- **前端框架**: React@18 + TypeScript
- **构建工具**: Vite@5
- **样式方案**: Tailwind CSS@3
- **状态管理**: Zustand
- **图标库**: Lucide React
- **AI 模型**: @tensorflow/tfjs + @tensorflow-models/body-pix
- **视频编解码**: WebCodecs API (浏览器原生)
- **实时通信**: WebRTC API (浏览器原生)
- **无后端架构**: 纯前端实现，可选配简单信令服务器

## 3. 核心技术模块

### 3.1 视频采集与处理流程

```mermaid
sequenceDiagram
    participant C as 摄像头
    participant V as Video 元素
    participant W as WebCodecs
    participant B as BodyPix
    participant Ca as Canvas
    participant R as WebRTC

    C->>V: 实时视频流
    V->>W: 抽取视频帧
    W->>B: ImageFrame
    B->>B: 人像分割
    B->>Ca: 分割掩码
    Ca->>Ca: 合成虚拟背景
    Ca->>R: 处理后的帧
    R->>R: H.264 编码
    R->>R: 发送到远端
```

### 3.2 目录结构

```
src/
├── components/
│   ├── VideoPreview.tsx      # 视频预览组件
│   ├── ControlPanel.tsx      # 控制面板
│   ├── BackgroundSelector.tsx # 背景选择器
│   ├── SettingsPanel.tsx     # 设置面板
│   ├── WebRTCConnector.tsx   # WebRTC 连接组件
│   └── ParticipantView.tsx   # 参会者视图
├── hooks/
│   ├── useCamera.ts          # 摄像头管理 hook
│   ├── useBodyPix.ts         # BodyPix 模型 hook
│   ├── useVirtualBackground.ts # 虚拟背景处理 hook
│   └── useWebRTC.ts          # WebRTC 连接 hook
├── utils/
│   ├── videoProcessor.ts     # 视频处理工具
│   ├── webrtc.ts             # WebRTC 工具
│   └── constants.ts          # 常量定义
├── store/
│   └── useAppStore.ts        # 全局状态
├── types/
│   └── index.ts              # 类型定义
├── App.tsx
└── main.tsx
```

## 4. 核心功能实现方案

### 4.1 摄像头视频采集

使用 `navigator.mediaDevices.getUserMedia()` API，支持：
- 分辨率选择 (720p / 1080p)
- 帧率控制 (30fps / 60fps)
- 设备选择（前后摄像头）

### 4.2 WebCodecs 视频帧解码

```typescript
// 核心概念
const videoDecoder = new VideoDecoder({
  output: (frame) => processFrame(frame),
  error: (err) => console.error(err)
});
```

### 4.3 BodyPix 人像分割

模型配置选项：
- **架构**: MobileNetV1 / ResNet50
- **输出步长**: 8 / 16 (精度与性能权衡)
- **乘数**: 0.5 / 0.75 / 1.0
- **量化字节**: 1 / 2 / 4

### 4.4 Canvas 虚拟背景合成

处理步骤：
1. 绘制背景图片/颜色
2. 应用分割掩码到人像
3. 边缘羽化处理
4. 混合前景和背景

### 4.5 WebRTC H.264 编码传输

- 使用 `RTCPeerConnection` 建立连接
- `MediaStreamTrackProcessor` 捕获 Canvas 输出
- `RTCRtpScriptTransform` 进行编码处理
- 支持 SDP 协商强制 H.264 编码

## 5. 性能优化策略

### 5.1 模型推理优化
- WebGL 后端加速
- WASM 多线程支持
- 动态降分辨率策略
- 帧跳过机制（每 2 帧处理一次）

### 5.2 内存管理
- 及时释放 VideoFrame
- Canvas 缓冲区复用
- 模型加载进度管理

### 5.3 渲染优化
- OffscreenCanvas 离屏渲染
- requestAnimationFrame 同步
- 避免频繁 DOM 操作

## 6. 浏览器兼容性

| 功能 | Chrome | Edge | Firefox | Safari |
|------|--------|------|---------|--------|
| WebCodecs | ✅ 94+ | ✅ 94+ | ⚙️ 开发中 | ❌ |
| WebRTC H.264 | ✅ | ✅ | ✅ | ✅ |
| BodyPix (WebGL) | ✅ | ✅ | ✅ | ✅ |

**降级策略**: WebCodecs 不可用时，使用 Canvas 2D 捕获视频帧作为 fallback。

## 7. 预设背景资源

- 办公场景：现代办公室、会议室
- 自然风景：山脉、海滩、森林
- 抽象背景：渐变、几何、模糊
- 纯色背景：绿幕、蓝幕、灰幕
