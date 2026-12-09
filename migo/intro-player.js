"use strict";

function createTransparentRenderer(canvas) {
  const gl = canvas.getContext("webgl", { antialias: false });
  if (!gl) return null;

  const program = gl.createProgram();
  const sources = [
    [gl.VERTEX_SHADER, `
      attribute vec2 position;
      varying vec2 uv;
      void main() {
        uv = vec2(position.x + 1.0, 1.0 - position.y) * 0.5;
        gl_Position = vec4(position, 0.0, 1.0);
      }`],
    [gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform sampler2D clip;
      uniform float halfPixel;
      varying vec2 uv;
      void main() {
        // The top half carries premultiplied color and the bottom half carries opacity.
        // Sample between texel centers to avoid interpolation across the seam.
        float y = mix(halfPixel, 0.5 - halfPixel, uv.y);
        vec3 rgb = texture2D(clip, vec2(uv.x, y)).rgb;
        float alpha = texture2D(clip, vec2(uv.x, y + 0.5)).r;
        gl_FragColor = vec4(min(rgb, vec3(alpha)), alpha);
      }`],
  ];
  for (const [type, source] of sources) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const halfPixel = gl.getUniformLocation(program, "halfPixel");

  return (video) => {
    const height = video.videoHeight / 2;
    if (canvas.width !== video.videoWidth || canvas.height !== height) {
      canvas.width = video.videoWidth;
      canvas.height = height;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(halfPixel, 0.5 / video.videoHeight);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

// Keep the original transparent animation available without GPU acceleration.
function createCanvasRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const buffer = document.createElement("canvas");
  const pixels = buffer.getContext("2d", { willReadFrequently: true });
  if (!pixels) return null;
  return video => {
    const w = Math.min(960, video.videoWidth);
    const h = Math.round(w * video.videoHeight / (2 * video.videoWidth));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = buffer.width = w;
      canvas.height = h;
      buffer.height = h * 2;
    }
    pixels.drawImage(video, 0, 0, w, h * 2);
    const frame = pixels.getImageData(0, 0, w, h * 2);
    const data = frame.data, offset = w * h * 4;
    for (let i = 0; i < offset; i += 4) {
      const a = data[i + offset];
      data[i + 3] = a;
      if (!a || a === 255) continue;
      const scale = 255 / a;
      data[i] *= scale;
      data[i + 1] *= scale;
      data[i + 2] *= scale;
    }
    ctx.putImageData(frame, 0, 0, 0, 0, w, h);
  };
}

function createIntroPlayer({ poster, video, canvas, wordmark, control, soundControl, motion, onPlaying, holdLastFrame = false }) {
  const draw = createTransparentRenderer(canvas) || createCanvasRenderer(canvas);
  if (!draw) return null;

  let playbackStarted = false;
  let frameRequest;
  const animationLabel = canvas.getAttribute("aria-label");
  const requestFrame = video.requestVideoFrameCallback?.bind(video) ?? requestAnimationFrame;
  const cancelFrame = video.cancelVideoFrameCallback?.bind(video) ?? cancelAnimationFrame;

  function show(view) {
    poster.hidden = view !== "poster";
    canvas.hidden = view !== "animation";
    wordmark.hidden = view !== "wordmark";
  }

  function updateControl() {
    const playing = !video.paused && !video.ended;
    const label = playing ? "暂停动画" : video.ended ? "重播开场"
      : playbackStarted ? "继续播放" : "播放开场";
    control.toggleAttribute("data-playing", playing);
    control.setAttribute("aria-label", label);
  }

  function stopFrames() {
    if (frameRequest !== undefined) cancelFrame(frameRequest);
    frameRequest = undefined;
  }

  function presentFrame() {
    frameRequest = undefined;
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !video.ended) {
      draw(video);
      show("animation");
    }
    if (!video.paused && !video.ended) frameRequest = requestFrame(presentFrame);
  }

  // Local files have separate opaque origins. Load the same bytes inline
  // only for file previews so canvas can read the video frames.
  let localSource;
  function play(onError) {
    if (location.protocol === "file:" && !video.hasAttribute("src")) {
      localSource ??= new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "assets/intro-local.js";
        script.onload = () => {
          video.src = window.migoLocalIntro;
          delete window.migoLocalIntro;
          script.remove();
          resolve();
        };
        script.onerror = reject;
        document.head.append(script);
      });
      localSource.then(() => play(onError), () => show("poster"));
      return;
    }
    if (!video.hasAttribute("src")) video.src = video.dataset.src;
    if (video.ended) video.currentTime = 0;
    video.play().catch(error => {
      updateControl();
      onError?.(error);
    });
  }

  video.addEventListener("playing", () => {
    playbackStarted = true;
    if (holdLastFrame && animationLabel) canvas.setAttribute("aria-label", animationLabel);
    updateControl();
    if (frameRequest === undefined) frameRequest = requestFrame(presentFrame);
    onPlaying?.();
  });
  video.addEventListener("pause", () => {
    stopFrames();
    updateControl();
  });
  video.addEventListener("ended", () => {
    stopFrames();
    if (holdLastFrame && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      draw(video);
      show("animation");
      canvas.setAttribute("aria-label", wordmark.textContent.trim());
    } else {
      show("wordmark");
    }
    updateControl();
  });
  video.addEventListener("error", () => {
    stopFrames();
    localSource = undefined;
    video.removeAttribute("src");
    video.load();
    playbackStarted = false;
    show("poster");
    updateControl();
  });
  canvas.addEventListener("webglcontextlost", () => {
    video.pause();
    stopFrames();
    control.hidden = true;
    show("poster");
  });
  control.addEventListener("click", () => {
    if (video.paused || video.ended) play();
    else video.pause();
  });
  motion.addEventListener("change", (event) => {
    if (event.matches) video.pause();
  });

  updateControl();
  control.hidden = false;
  if (soundControl) {
    let awaitingSoundGesture = false;

    function updateSoundControl() {
      soundControl.setAttribute("aria-pressed", String(!video.muted));
      soundControl.title = video.muted ? "开启音效" : "关闭音效";
    }

    updateSoundControl();
    soundControl.hidden = false;
    video.addEventListener("volumechange", updateSoundControl);
    soundControl.addEventListener("click", () => {
      video.muted = !video.muted;
      if (!video.muted) {
        if (awaitingSoundGesture) video.currentTime = 0;
        awaitingSoundGesture = false;
        play();
      }
    });
    if (!motion.matches) {
      play(error => {
        if (error.name !== "NotAllowedError" || !video.paused || video.muted) return;
        awaitingSoundGesture = true;
        video.muted = true;
        play();
      });
    }
  }
  return { play, pause: () => video.pause() };
}
