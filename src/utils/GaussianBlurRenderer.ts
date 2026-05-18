export class GaussianBlurRenderer {
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private horizontalBlurProgram: WebGLProgram | null = null;
  private verticalBlurProgram: WebGLProgram | null = null;
  private compositionProgram: WebGLProgram | null = null;
  
  private positionBuffer: WebGLBuffer | null = null;
  private texCoordBuffer: WebGLBuffer | null = null;
  
  private frameBuffers: WebGLFramebuffer[] = [];
  private renderTextures: WebGLTexture[] = [];
  
  private width: number = 0;
  private height: number = 0;
  private blurRadius: number = 10;
  
  private vertexShaderSource = `
    attribute vec2 aPosition;
    attribute vec2 aTexCoord;
    varying vec2 vTexCoord;
    void main() {
      vTexCoord = aTexCoord;
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `;
  
  private horizontalBlurFragmentShader = `
    precision highp float;
    uniform sampler2D uTexture;
    uniform vec2 uResolution;
    uniform float uRadius;
    varying vec2 vTexCoord;
    
    void main() {
      vec4 color = vec4(0.0);
      float total = 0.0;
      float sigma = uRadius / 3.0;
      
      for (float x = -20.0; x <= 20.0; x += 1.0) {
        if (abs(x) > uRadius) continue;
        float weight = exp(-(x * x) / (2.0 * sigma * sigma)) / (sqrt(2.0 * 3.14159) * sigma);
        vec2 offset = vec2(x / uResolution.x, 0.0);
        color += texture2D(uTexture, vTexCoord + offset) * weight;
        total += weight;
      }
      
      gl_FragColor = color / total;
    }
  `;
  
  private verticalBlurFragmentShader = `
    precision highp float;
    uniform sampler2D uTexture;
    uniform vec2 uResolution;
    uniform float uRadius;
    varying vec2 vTexCoord;
    
    void main() {
      vec4 color = vec4(0.0);
      float total = 0.0;
      float sigma = uRadius / 3.0;
      
      for (float y = -20.0; y <= 20.0; y += 1.0) {
        if (abs(y) > uRadius) continue;
        float weight = exp(-(y * y) / (2.0 * sigma * sigma)) / (sqrt(2.0 * 3.14159) * sigma);
        vec2 offset = vec2(0.0, y / uResolution.y);
        color += texture2D(uTexture, vTexCoord + offset) * weight;
        total += weight;
      }
      
      gl_FragColor = color / total;
    }
  `;
  
  private compositionFragmentShader = `
    precision highp float;
    uniform sampler2D uForeground;
    uniform sampler2D uBackground;
    uniform sampler2D uMask;
    varying vec2 vTexCoord;
    
    void main() {
      vec4 fg = texture2D(uForeground, vTexCoord);
      vec4 bg = texture2D(uBackground, vTexCoord);
      vec4 mask = texture2D(uMask, vTexCoord);
      
      float alpha = mask.r;
      gl_FragColor = mix(bg, fg, alpha);
    }
  `;
  
  constructor(canvas: HTMLCanvasElement) {
    this.gl = canvas.getContext('webgl', {
      preserveDrawingBuffer: true,
      alpha: true,
    });
    
    if (!this.gl) {
      throw new Error('WebGL is not supported');
    }
    
    this.init();
  }
  
  private init() {
    const gl = this.gl!;
    
    this.horizontalBlurProgram = this.createProgram(
      this.vertexShaderSource,
      this.horizontalBlurFragmentShader
    );
    
    this.verticalBlurProgram = this.createProgram(
      this.vertexShaderSource,
      this.verticalBlurFragmentShader
    );
    
    this.compositionProgram = this.createProgram(
      this.vertexShaderSource,
      this.compositionFragmentShader
    );
    
    const positions = new Float32Array([
      -1, -1,  1, -1,  -1, 1,
      -1, 1,   1, -1,   1, 1,
    ]);
    
    const texCoords = new Float32Array([
      0, 1,  1, 1,  0, 0,
      0, 0,  1, 1,  1, 0,
    ]);
    
    this.positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    
    this.texCoordBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, texCoords, gl.STATIC_DRAW);
    
    this.resize(this.width || 1280, this.height || 720);
  }
  
  private createShader(type: number, source: string): WebGLShader | null {
    const gl = this.gl!;
    const shader = gl.createShader(type);
    if (!shader) return null;
    
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    
    return shader;
  }
  
  private createProgram(vertexSource: string, fragmentSource: string): WebGLProgram | null {
    const gl = this.gl!;
    const vertexShader = this.createShader(gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = this.createShader(gl.FRAGMENT_SHADER, fragmentSource);
    
    if (!vertexShader || !fragmentShader) return null;
    
    const program = gl.createProgram();
    if (!program) return null;
    
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      return null;
    }
    
    return program;
  }
  
  private createFramebuffer(width: number, height: number): { fbo: WebGLFramebuffer | null; texture: WebGLTexture | null } {
    const gl = this.gl!;
    
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    
    return { fbo, texture };
  }
  
  resize(width: number, height: number) {
    if (this.width === width && this.height === height) return;
    
    this.width = width;
    this.height = height;
    
    const gl = this.gl!;
    
    this.frameBuffers.forEach(fbo => gl.deleteFramebuffer(fbo));
    this.renderTextures.forEach(tex => gl.deleteTexture(tex));
    this.frameBuffers = [];
    this.renderTextures = [];
    
    for (let i = 0; i < 2; i++) {
      const { fbo, texture } = this.createFramebuffer(width, height);
      if (fbo && texture) {
        this.frameBuffers.push(fbo);
        this.renderTextures.push(texture);
      }
    }
    
    if (gl.canvas) {
      (gl.canvas as HTMLCanvasElement).width = width;
      (gl.canvas as HTMLCanvasElement).height = height;
    }
  }
  
  private createTextureFromImage(image: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement): WebGLTexture | null {
    const gl = this.gl!;
    const texture = gl.createTexture();
    if (!texture) return null;
    
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    
    return texture;
  }
  
  private updateTexture(texture: WebGLTexture, image: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement) {
    const gl = this.gl!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }
  
  setBlurRadius(radius: number) {
    this.blurRadius = Math.max(0, Math.min(20, radius));
  }
  
  render(
    foreground: HTMLVideoElement | HTMLCanvasElement,
    background: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
    mask: HTMLCanvasElement,
    blurBackground: boolean = true
  ) {
    const gl = this.gl!;
    if (!this.frameBuffers[0] || !this.frameBuffers[1]) return;
    
    const bgTexture = this.createTextureFromImage(background);
    const maskTexture = this.createTextureFromImage(mask);
    const fgTexture = this.createTextureFromImage(foreground);
    
    if (!bgTexture || !maskTexture || !fgTexture) return;
    
    gl.viewport(0, 0, this.width, this.height);
    
    if (blurBackground && this.blurRadius > 0) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffers[0]);
      this.renderBlur(this.horizontalBlurProgram, bgTexture, this.blurRadius);
      
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.frameBuffers[1]);
      this.renderBlur(this.verticalBlurProgram, this.renderTextures[0], this.blurRadius);
      
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.renderComposition(fgTexture, this.renderTextures[1], maskTexture);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.renderComposition(fgTexture, bgTexture, maskTexture);
    }
    
    gl.deleteTexture(bgTexture);
    gl.deleteTexture(maskTexture);
    gl.deleteTexture(fgTexture);
  }
  
  private renderBlur(program: WebGLProgram | null, texture: WebGLTexture, radius: number) {
    const gl = this.gl!;
    if (!program) return;
    
    gl.useProgram(program);
    
    const positionLoc = gl.getAttribLocation(program, 'aPosition');
    const texCoordLoc = gl.getAttribLocation(program, 'aTexCoord');
    const textureLoc = gl.getUniformLocation(program, 'uTexture');
    const resolutionLoc = gl.getUniformLocation(program, 'uResolution');
    const radiusLoc = gl.getUniformLocation(program, 'uRadius');
    
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(textureLoc, 0);
    gl.uniform2f(resolutionLoc, this.width, this.height);
    gl.uniform1f(radiusLoc, radius);
    
    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);
    
    gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
    gl.enableVertexAttribArray(texCoordLoc);
    gl.vertexAttribPointer(texCoordLoc, 2, gl.FLOAT, false, 0, 0);
    
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  
  private renderComposition(fgTexture: WebGLTexture, bgTexture: WebGLTexture, maskTexture: WebGLTexture) {
    const gl = this.gl!;
    if (!this.compositionProgram) return;
    
    gl.useProgram(this.compositionProgram);
    
    const positionLoc = gl.getAttribLocation(this.compositionProgram, 'aPosition');
    const texCoordLoc = gl.getAttribLocation(this.compositionProgram, 'aTexCoord');
    const fgLoc = gl.getUniformLocation(this.compositionProgram, 'uForeground');
    const bgLoc = gl.getUniformLocation(this.compositionProgram, 'uBackground');
    const maskLoc = gl.getUniformLocation(this.compositionProgram, 'uMask');
    
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fgTexture);
    gl.uniform1i(fgLoc, 0);
    
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, bgTexture);
    gl.uniform1i(bgLoc, 1);
    
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, maskTexture);
    gl.uniform1i(maskLoc, 2);
    
    gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);
    
    gl.bindBuffer(gl.ARRAY_BUFFER, this.texCoordBuffer);
    gl.enableVertexAttribArray(texCoordLoc);
    gl.vertexAttribPointer(texCoordLoc, 2, gl.FLOAT, false, 0, 0);
    
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  
  dispose() {
    const gl = this.gl!;
    
    if (this.horizontalBlurProgram) gl.deleteProgram(this.horizontalBlurProgram);
    if (this.verticalBlurProgram) gl.deleteProgram(this.verticalBlurProgram);
    if (this.compositionProgram) gl.deleteProgram(this.compositionProgram);
    if (this.positionBuffer) gl.deleteBuffer(this.positionBuffer);
    if (this.texCoordBuffer) gl.deleteBuffer(this.texCoordBuffer);
    
    this.frameBuffers.forEach(fbo => gl.deleteFramebuffer(fbo));
    this.renderTextures.forEach(tex => gl.deleteTexture(tex));
    
    this.frameBuffers = [];
    this.renderTextures = [];
    this.gl = null;
  }
}
