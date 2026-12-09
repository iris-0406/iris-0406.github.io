const migoPortraitMotion = (() => {
  "use strict";

  const portraitSize = 627;
  const coordinateScale = 1254 / 900;
  const bodyLift = [[0, 0], [0.18, 1], [0.34, 0.76], [0.57, 0.84], [1, 0]];

  function loadImage(path) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = path;
    });
  }

  // Each span eases to a held pose, including the final frame of the shot.
  function pose(time, cues) {
    for (let index = 1; index < cues.length; index += 1) {
      const [end, to] = cues[index];
      if (time <= end) {
        const [start, from] = cues[index - 1];
        const ratio = (time - start) / (end - start);
        return from + (to - from) * (0.5 - 0.5 * Math.cos(Math.PI * ratio));
      }
    }
    return cues.at(-1)[1];
  }

  const characters = {
    m: {
      origin: [0, 0],
      duration: 1510,
      hem: [[40, 371], [94, 374], [139, 378], [178, 383], [198, 389],
        [226, 395], [252, 400], [269, 402], [289, 400]],
      draw({ time, variant, stamp, rotate, clip, context }) {
        const gaze = variant === "gesture" ? 0 : pose(time, [[0, 0], [310, 1], [1090, 1], [1510, 0]]);
        if (gaze > 0) {
          stamp("mLeftWhite");
          stamp("mRightWhite");
          stamp("mLeftPupil", -10 * gaze, -14 * gaze);
          stamp("mRightPupil", -6 * gaze, -15 * gaze);
        }

        const left = pose(time, [[0, 0], [360, 0], [515, -7], [635, 0],
          [820, 0], [930, -5], [1050, 0]]);
        const right = pose(time, [[0, 0], [610, 0], [745, 8], [855, 0],
          [1030, 0], [1140, 7], [1280, 0]]);
        if (variant !== "glance" && (left || right)) {
          stamp("mHandsBase");
          rotate("mLeftHand", 149, 315, left);
          context.save();
          // The laptop front stays above the back hand at every pose.
          clip("M240 260 H367 L325 279 Q316 283 312 296 L286 376 H240 Z");
          rotate("mRightHand", 310, 330, right);
          context.restore();
        }
      },
    },
    i: {
      origin: [627, 0],
      duration: 1340,
      hem: [[575, 397], [617, 399], [657, 402], [699, 399], [735, 397]],
      draw({ time, variant, stamp, rotate, erase }) {
        const wave = variant === "glance" ? 0 : variant === "gesture"
          ? pose(time, [[0, 0], [370, -16], [575, -9], [800, -18], [1180, 0]])
          : pose(time, [[0, 0], [270, -23], [485, -7], [688, -25], [870, -8], [1055, -15], [1340, 0]]);
        if (wave) {
          erase("iBaseClear");
          stamp("iBase");
          rotate("iArm", 720, 290, wave);
        }
        const glance = pose(time, [[0, 0], [175, 0], [340, -3.5], [410, -3.5],
          [635, 8], [730, 8], [990, 0]]);
        if (variant !== "gesture" && glance) {
          stamp("iLeftWhite");
          stamp("iRightWhite");
          stamp("iLeftPupil", 0, glance);
          stamp("iRightPupil", 0, glance);
        }
      },
    },
    g: {
      origin: [0, 627],
      duration: 1280,
      hem: [[68, 805], [115, 810], [216, 815], [307, 815], [382, 808]],
      draw({ time, variant, stamp, rotate }) {
        if (variant === "glance") return;
        const hand = pose(time, [[0, 0], [255, -0.5], [490, -2.5], [680, -2.5], [1280, 0]]);
        const glasses = pose(time, [[0, 0], [270, 0], [480, 1], [680, 1], [1140, 0]]);
        if (hand || glasses) {
          const strength = variant === "gesture" ? .55 : 1;
          stamp("gBase");
          stamp("gFrames", 1.75 * glasses * strength, -8 * glasses * strength);
          rotate("gHand", 86, 704, hand * strength, 5.25 * glasses * strength, -5 * glasses * strength);
        }
      },
    },
    o: {
      origin: [627, 627],
      duration: 1570,
      hem: [[505, 804], [563, 798], [647, 803], [704, 803], [752, 810], [810, 814]],
      drawAtRest: true,
      draw({ time, variant, stamp, rotate, erase, context }) {
        const wave = variant === "glance" ? 0 : pose(time, [[0, 0], [265, 25], [490, 8], [780, 27],
          [1050, 11], [1270, 16], [1570, 0]]);
        if (wave) {
          erase("oBaseClear");
          stamp("oBase");
          rotate("oArm", 532, 699, wave);
        }
        const blink = variant === "gesture" ? 0 : pose(time, [[0, 0], [510, 0], [750, 1], [1030, 1], [1320, 0]]);
        stamp("oRightEyeBase");
        if (blink < 1) {
          context.save();
          if (blink) {
            // The eyelids close across the open pose. Its artwork stays rigid.
            const upperGap = 38 * (1 - blink);
            const lowerGap = 68 * (1 - blink);
            context.beginPath();
            context.moveTo(674, 643 - upperGap);
            context.bezierCurveTo(696, 612 - upperGap, 726, 608 - upperGap, 754, 639 - upperGap);
            context.lineTo(754, 639 + lowerGap);
            context.bezierCurveTo(726, 608 + lowerGap, 696, 612 + lowerGap, 674, 643 + lowerGap);
            context.closePath();
            context.clip();
          }
          context.translate(713, 630);
          context.scale(0.89, 0.89);
          context.translate(-621, -634);
          stamp("oOpenEye");
          context.restore();
        }
        if (blink > 0.76) {
          context.save();
          context.globalAlpha = (blink - 0.76) / 0.24;
          stamp("oWink");
          context.restore();
        }
      },
    },
  };

  function prepareHem(anchors, offsetX, offsetY) {
    const strips = [];
    const left = anchors[0][0];
    const right = anchors.at(-1)[0];

    for (let index = 1; index < anchors.length; index += 1) {
      const [startX, startY] = anchors[index - 1];
      const [endX, endY] = anchors[index];
      const start = Math.round(startX * coordinateScale) - offsetX;
      const end = Math.round(endX * coordinateScale) - offsetX;
      for (let x = start; x < end; x += 3) {
        const width = Math.min(3, end - x);
        const position = ((x + width / 2) - start) / (end - start);
        const y = Math.round((startY + (endY - startY) * position) * coordinateScale) - offsetY;
        const worldX = (offsetX + x + width / 2) / coordinateScale;
        const taper = Math.min(1, (worldX - left) / 31, (right - worldX) / 31);
        strips.push({ x, y, width, taper, wavePhase: (worldX - left) * Math.PI / 70 });
      }
    }
    return strips;
  }

  function prepare(canvas, character, { source, atlas }, onFrame = () => {}) {
    const { origin: [offsetX, offsetY], duration, hem, draw, drawAtRest } = characters[character];
    const context = canvas.getContext("2d");
    if (!context) return null;
    canvas.width = canvas.height = portraitSize;
    canvas.style.transformOrigin = "50% 70%";
    const hemStrips = prepareHem(hem, offsetX, offsetY);
    let frame = 0;
    let startedAt;
    let variant = "signature";

    function stamp(name, dx = 0, dy = 0) {
      const [sx, sy, width, height, x, y] = migoPortraitRig[name];
      context.drawImage(atlas, sx, sy, width, height,
        x / coordinateScale + dx, y / coordinateScale + dy,
        width / coordinateScale, height / coordinateScale);
    }

    function erase(name) {
      context.save();
      context.globalCompositeOperation = "destination-out";
      stamp(name);
      context.restore();
    }

    function rotate(name, x, y, angle, dx = 0, dy = 0) {
      context.save();
      context.translate(x + dx, y + dy);
      context.rotate(angle * Math.PI / 180);
      context.translate(-x, -y);
      stamp(name);
      context.restore();
    }

    function rippleHem(progress) {
      const strength = 0.25 * Math.sin(Math.PI * progress) ** 2;
      const phase = 2.5 * Math.PI * progress;

      // Each vertical strip is pinned at the top of the hem.
      // Use the original pixels so color and transparency stay continuous.
      for (const { x, y, width, taper, wavePhase } of hemStrips) {
        const height = portraitSize - y;
        const stretch = 1 + strength * taper * Math.sin(phase - wavePhase);
        context.clearRect(x, y, width, height);
        context.drawImage(source, offsetX + x, offsetY + y, width, height,
          x, y, width, height * stretch);
      }
    }

    function render(time) {
      const elapsed = Math.max(0, Math.min(time, duration));
      const progress = elapsed / duration;
      const lift = pose(progress, bodyLift) * (variant === "glance" ? .35 : variant === "gesture" ? .6 : 1);
      const tilt = variant === "glance" ? -3 * Math.sin(Math.PI * progress) ** 2 : 0;
      context.clearRect(0, 0, portraitSize, portraitSize);
      context.drawImage(source, offsetX, offsetY, portraitSize, portraitSize,
        0, 0, portraitSize, portraitSize);
      if (elapsed > 0 && elapsed < duration) rippleHem(progress);
      if (drawAtRest || (elapsed > 0 && elapsed < duration)) {
        context.save();
        context.setTransform(coordinateScale, 0, 0, coordinateScale, -offsetX, -offsetY);
        draw({ time: elapsed, variant, stamp, rotate, erase, context, clip: (path) => context.clip(new Path2D(path)) });
        context.restore();
      }
      // Transform the whole portrait together, independently of its joint animation.
      canvas.style.transform = lift ? `translateY(${-5.5 * lift}%) scale(${1 + 0.1 * lift})${tilt ? ` rotate(${tilt}deg)` : ""}` : "";
      onFrame(progress);
    }

    function cancel() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    function tick(now) {
      startedAt ??= now;
      const elapsed = Math.min(duration, now - startedAt);
      render(elapsed);
      frame = elapsed < duration ? requestAnimationFrame(tick) : 0;
    }

    function play(restart = false, nextVariant = "signature") {
      if (frame && !restart) return;
      cancel();
      variant = nextVariant;
      startedAt = undefined;
      render(0);
      frame = requestAnimationFrame(tick);
    }

    render(0);
    return {
      play,
      seek(progress) {
        cancel();
        render(progress * duration);
      },
    };
  }

  async function load(sourceUrl, atlasUrl) {
    const [source, atlas] = await Promise.all([loadImage(sourceUrl), loadImage(atlasUrl)]);
    return { source, atlas };
  }

  return { load, prepare };
})();
