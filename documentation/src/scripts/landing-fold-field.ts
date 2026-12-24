const canvas = document.querySelector<HTMLCanvasElement>(".landing-fold-field");
const context = canvas?.getContext("2d", { alpha: true });

if (canvas && context) {
  document.body.prepend(canvas);
  let width = 0;
  let height = 0;
  let frame = 0;
  let pointerX = 0.5;
  let pointerY = 0.34;
  let targetX = pointerX;
  let targetY = pointerY;
  let pointerSpeed = 0;
  let lastPointerX = pointerX;
  let lastPointerY = pointerY;
  const started = performance.now();

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const draw = (now: number) => {
    if (document.hidden) {
      frame = 0;
      return;
    }

    const time = (now - started) * 0.00012;
    pointerX += (targetX - pointerX) * 0.035;
    pointerY += (targetY - pointerY) * 0.035;
    context.clearRect(0, 0, width, height);

    const horizon = height * (0.33 + pointerY * 0.12);
    for (let layer = 0; layer < 7; layer += 1) {
      const depth = layer / 6;
      const amplitude = 14 + depth * 48;
      const phase = time * (0.75 + depth * 0.45) + layer * 1.08;
      const pointerPull = (pointerX - 0.5) * (24 + depth * 64);
      const baseline = horizon + layer * 31;

      context.beginPath();
      context.moveTo(0, height);
      context.lineTo(0, baseline);
      for (let x = 0; x <= width + 18; x += 18) {
        const progress = x / Math.max(width, 1);
        const fold = Math.sin(progress * Math.PI * 2.2 + phase) * amplitude;
        const crease = Math.sin(progress * Math.PI * 5.4 - phase * 0.64) * amplitude * 0.42;
        const mouseWave = Math.exp(-Math.pow((progress - pointerX) * 2.4, 2)) * (pointerY - 0.4) * (82 + pointerSpeed * 70);
        const y = baseline + fold + crease + mouseWave + pointerPull * (progress - 0.5);
        context.lineTo(x, y);
      }
      context.lineTo(width, height);
      context.closePath();
      const palette = [
        [128, 222, 253], // sky
        [133, 213, 253], // blue
        [145, 194, 253], // periwinkle
        [157, 174, 252], // lavender blue
        [145, 245, 206], // mint
        [186, 157, 251], // violet
        [210, 148, 249], // lavender
      ][layer];
      context.fillStyle = `rgba(${palette[0]}, ${palette[1]}, ${palette[2]}, ${0.075 + depth * 0.052})`;
      context.fill();

      context.beginPath();
      for (let x = 0; x <= width + 18; x += 18) {
        const progress = x / Math.max(width, 1);
        const fold = Math.sin(progress * Math.PI * 2.2 + phase) * amplitude;
        const crease = Math.sin(progress * Math.PI * 5.4 - phase * 0.64) * amplitude * 0.42;
        const mouseWave = Math.exp(-Math.pow((progress - pointerX) * 2.4, 2)) * (pointerY - 0.4) * (82 + pointerSpeed * 70);
        const y = baseline + fold + crease + mouseWave + pointerPull * (progress - 0.5);
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.strokeStyle = `rgba(${palette[0]}, ${palette[1]}, ${palette[2]}, ${0.19 + depth * 0.075})`;
      context.lineWidth = 1;
      context.stroke();
    }

    frame = requestAnimationFrame(draw);
  };

  resize();
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener(
    "pointermove",
    (event) => {
      const nextX = event.clientX / Math.max(width, 1);
      const nextY = event.clientY / Math.max(height, 1);
      pointerSpeed = Math.min(1, Math.hypot(nextX - lastPointerX, nextY - lastPointerY) * 12);
      lastPointerX = nextX;
      lastPointerY = nextY;
      targetX = nextX;
      targetY = nextY;
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && frame === 0) frame = requestAnimationFrame(draw);
  });
  frame = requestAnimationFrame(draw);
}
