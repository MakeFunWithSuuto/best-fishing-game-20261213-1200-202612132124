// Procedural naturalist-style species renderer for Saltbell Sound.
// Draws species-distinct silhouettes, metallic layered fish eyes, scale crosshatching,
// fin rays, salmon kype/adipose fin, tarpon dorsal filament, dorado crest, and organic squid tentacles.

export function getBodyDimensions(shape) {
  switch (shape) {
    case 'tuna':
      return { len: 36, height: 15.5, tailLen: 15, nose: 35, fork: 0.74 };
    case 'shark':
      return { len: 42, height: 13.5, tailLen: 19, nose: 40, fork: 0.56 };
    case 'swordfish':
      return { len: 40, height: 12.2, tailLen: 17, nose: 58, fork: 0.78 };
    case 'dorado':
      return { len: 38, height: 15.2, tailLen: 16, nose: 34, fork: 0.78 };
    case 'salmon':
      return { len: 38, height: 12.8, tailLen: 14, nose: 37, fork: 0.36 };
    case 'tarpon':
      return { len: 39, height: 13.4, tailLen: 17, nose: 37, fork: 0.74 };
    case 'gar':
      return { len: 44, height: 8.2, tailLen: 11, nose: 54, fork: 0.18 };
    case 'sturgeon':
      return { len: 43, height: 11.5, tailLen: 16, nose: 44, fork: 0.5 };
    case 'snapper':
      return { len: 31, height: 15.6, tailLen: 12, nose: 30, fork: 0.35 };
    case 'cod':
      return { len: 36, height: 14.0, tailLen: 12, nose: 34, fork: 0.14 };
    case 'bass':
      return { len: 34, height: 13.8, tailLen: 13, nose: 33, fork: 0.36 };
    case 'trout':
      return { len: 34, height: 11.4, tailLen: 12, nose: 33, fork: 0.28 };
    case 'sleek':
      return { len: 30, height: 9.0, tailLen: 11, nose: 29, fork: 0.62 };
    case 'flat':
      return { len: 29, height: 17.0, tailLen: 12, nose: 28, fork: 0.15 };
    case 'squid':
      return { len: 30, height: 11.0, tailLen: 12, nose: 28, fork: 0.2 };
    case 'angler':
      return { len: 24, height: 17.5, tailLen: 13, nose: 23, fork: 0.2 };
    case 'oarfish':
      return { len: 48, height: 8.0, tailLen: 16, nose: 32, fork: 0.1 };
    default:
      return { len: 33, height: 11.5, tailLen: 12, nose: 31, fork: 0.42 };
  }
}

/** Exact world-space mouth coordinates so fishing line & lure always connect to the fish's lip. */
export function getFishMouthWorldPos(fish, species, renderScale = fish.scale, tilt = 0) {
  const dim = getBodyDimensions(species.shape);
  const localX = (dim.nose - 1.5) * fish.dir * renderScale;
  const localY = (species.shape === 'tarpon' ? -2.2 : 1.5) * renderScale;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  return {
    x: fish.x + localX * cos - localY * sin,
    y: fish.y + localX * sin + localY * cos,
  };
}

export function drawSpeciesFish(ctx, species, options = {}) {
  const {
    x = 0,
    y = 0,
    scale = 1,
    dir = 1,
    swimPhase = 0,
    tilt = 0,
    alpha = 1,
    silhouetteMix = 0,
    mouthOpen = false,
  } = options;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(dir * scale, scale);
  ctx.globalAlpha = alpha;

  const wag = Math.sin(swimPhase) * 4.2;
  const shape = species.shape;

  if (shape === 'squid') {
    drawSquidBody(ctx, species, wag, silhouetteMix);
  } else if (shape === 'oarfish') {
    drawOarfishBody(ctx, species, wag, silhouetteMix);
  } else if (shape === 'flat') {
    drawFlatfishBody(ctx, species, wag, silhouetteMix);
  } else if (shape === 'angler') {
    drawAnglerBody(ctx, species, wag, silhouetteMix);
  } else {
    drawStandardFishBody(ctx, species, wag, silhouetteMix, mouthOpen);
  }

  ctx.restore();
}

function drawRealisticEye(ctx, ex, ey, radius, irisColor) {
  // Subtle dark orbital socket shadow
  ctx.fillStyle = 'rgba(8, 16, 24, 0.42)';
  ctx.beginPath();
  ctx.arc(ex, ey, radius + 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Metallic translucent iris ring (never a giant white cartoon circle!)
  const irisGrad = ctx.createRadialGradient(ex - 0.5, ey - 0.5, radius * 0.2, ex, ey, radius);
  irisGrad.addColorStop(0, '#eef3eb');
  irisGrad.addColorStop(0.55, irisColor);
  irisGrad.addColorStop(1, '#364652');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(ex, ey, radius, 0, Math.PI * 2);
  ctx.fill();

  // Deep dark pupil
  ctx.fillStyle = '#091018';
  ctx.beginPath();
  ctx.arc(ex + 0.3, ey, radius * 0.58, 0, Math.PI * 2);
  ctx.fill();

  // Crisp pinpoint catchlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.arc(ex + radius * 0.25, ey - radius * 0.3, radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

function drawStandardFishBody(ctx, species, wag, silhouetteMix, mouthOpen) {
  const dim = getBodyDimensions(species.shape);
  const { len, height, tailLen, nose, fork } = dim;
  const tailBaseX = -len * 0.86;
  const tailTipX = tailBaseX - tailLen;
  const darkSilhouette = silhouetteMix > 0.65;

  // Caudal tail fin
  ctx.fillStyle = darkSilhouette ? '#10293d' : species.fin;
  ctx.beginPath();
  ctx.moveTo(tailBaseX + 3, -height * 0.22);
  if (species.shape === 'shark' || species.shape === 'sturgeon') {
    ctx.quadraticCurveTo(tailBaseX - tailLen * 0.5, -height * 1.18 + wag * 0.4, tailTipX - 4, -height * 1.3 + wag);
    ctx.lineTo(tailBaseX - tailLen * (1 - fork), wag * 0.5);
    ctx.lineTo(tailTipX + 4, height * 0.78 + wag);
  } else {
    ctx.quadraticCurveTo(tailBaseX - tailLen * 0.45, -height * 0.88 + wag * 0.4, tailTipX, -height * 1.02 + wag);
    ctx.lineTo(tailBaseX - tailLen * (1 - fork), wag * 0.45);
    ctx.lineTo(tailTipX, height * 1.02 + wag);
  }
  ctx.quadraticCurveTo(tailBaseX - tailLen * 0.45, height * 0.88 + wag * 0.4, tailBaseX + 3, height * 0.22);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin(s) tailored to species anatomy
  ctx.fillStyle = darkSilhouette ? '#112c40' : species.fin;
  ctx.beginPath();
  if (species.shape === 'dorado') {
    // Iconic continuous mahi-mahi ribbon crest from forehead to tail
    ctx.moveTo(len * 0.78, -height * 0.82);
    ctx.quadraticCurveTo(len * 0.2, -height * 1.68, -len * 0.72, -height * 0.42);
    ctx.lineTo(-len * 0.64, -height * 0.22);
    ctx.lineTo(len * 0.68, -height * 0.58);
  } else if (species.shape === 'shark' || species.shape === 'swordfish') {
    ctx.moveTo(len * 0.26, -height * 0.84);
    ctx.quadraticCurveTo(len * 0.04, -height * 2.1, -len * 0.24, -height * 1.55);
    ctx.quadraticCurveTo(-len * 0.14, -height * 0.95, -len * 0.18, -height * 0.78);
  } else if (species.shape === 'tarpon') {
    // Tarpon short dorsal + iconic long filamentous trailing ray
    ctx.moveTo(len * 0.08, -height * 0.86);
    ctx.lineTo(-len * 0.08, -height * 1.56);
    ctx.lineTo(-len * 0.24, -height * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = darkSilhouette ? '#15344b' : '#d2e6f5';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-len * 0.14, -height * 1.25);
    ctx.quadraticCurveTo(-len * 0.44, -height * 1.38 + wag * 0.25, -len * 0.76, -height * 0.78 + wag * 0.45);
    ctx.stroke();
    ctx.beginPath();
  } else {
    ctx.moveTo(len * 0.22, -height * 0.8);
    ctx.quadraticCurveTo(-len * 0.02, -height * 1.44, -len * 0.34, -height * 0.74);
    ctx.lineTo(len * 0.18, -height * 0.64);
  }
  ctx.closePath();
  ctx.fill();

  // Salmon / Trout small fleshy adipose fin near tail
  if (species.shape === 'salmon' || species.shape === 'trout') {
    ctx.fillStyle = darkSilhouette ? '#112c40' : species.bodyTop;
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, -height * 0.54);
    ctx.quadraticCurveTo(-len * 0.6, -height * 0.92, -len * 0.68, -height * 0.44);
    ctx.closePath();
    ctx.fill();
  }

  // Anal & pelvic fins
  ctx.fillStyle = darkSilhouette ? '#112c40' : species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.2, height * 0.7);
  ctx.lineTo(-len * 0.48, height * 1.18);
  ctx.lineTo(-len * 0.62, height * 0.54);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(len * 0.12, height * 0.74);
  ctx.lineTo(-len * 0.08, height * 1.16);
  ctx.lineTo(-len * 0.12, height * 0.76);
  ctx.closePath();
  ctx.fill();

  // Main body gradient
  const grad = ctx.createLinearGradient(0, -height, 0, height);
  if (darkSilhouette) {
    grad.addColorStop(0, '#0f283b');
    grad.addColorStop(1, '#1d445c');
  } else {
    grad.addColorStop(0, species.bodyTop);
    grad.addColorStop(0.5, species.bodyMid);
    grad.addColorStop(1, species.belly);
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  if (species.shape === 'dorado') {
    // Steep vertical mahi-mahi forehead
    ctx.moveTo(nose, 4);
    ctx.bezierCurveTo(nose + 2, -height * 0.82, nose - 3, -height * 1.06, len * 0.58, -height * 0.98);
    ctx.bezierCurveTo(0, -height * 0.92, -len * 0.58, -height * 0.48, tailBaseX, -height * 0.18);
    ctx.lineTo(tailBaseX, height * 0.18);
    ctx.bezierCurveTo(-len * 0.56, height * 0.54, 0, height * 0.96, nose, 4);
  } else if (species.shape === 'tarpon') {
    // Upturned underslung tarpon jaw
    ctx.moveTo(nose, -3);
    ctx.quadraticCurveTo(len * 0.54, -height * 0.95, -len * 0.28, -height * 0.92);
    ctx.quadraticCurveTo(-len * 0.65, -height * 0.58, tailBaseX, -height * 0.2);
    ctx.lineTo(tailBaseX, height * 0.2);
    ctx.bezierCurveTo(-len * 0.32, height * 1.02, len * 0.52, height * 1.06, nose + 2, -0.5);
    ctx.lineTo(nose, -3);
  } else if (species.shape === 'salmon') {
    // Elongated salmon torpedo with subtle hooked kype jaw
    ctx.moveTo(nose, -0.5);
    ctx.quadraticCurveTo(nose - 4, -height * 0.45, len * 0.55, -height * 0.94);
    ctx.bezierCurveTo(-len * 0.05, -height * 1.02, -len * 0.56, -height * 0.68, tailBaseX, -height * 0.2);
    ctx.lineTo(tailBaseX, height * 0.2);
    ctx.bezierCurveTo(-len * 0.54, height * 0.68, len * 0.15, height * 1.02, len * 0.72, height * 0.56);
    ctx.quadraticCurveTo(nose - 2, height * 0.34, nose - 1, mouthOpen ? 4.8 : 2.2);
    ctx.lineTo(len * 0.72, 1.5);
    ctx.lineTo(nose, -0.5);
  } else {
    ctx.moveTo(nose, mouthOpen ? -2 : 0);
    ctx.bezierCurveTo(len * 0.58, -height * 1.06, -len * 0.35, -height * 1.02, tailBaseX, -height * 0.22);
    ctx.lineTo(tailBaseX, height * 0.22);
    ctx.bezierCurveTo(-len * 0.35, height * 1.02, len * 0.58, height * 1.06, nose - (mouthOpen ? 1 : 0), mouthOpen ? 4.5 : 0);
  }
  ctx.closePath();
  ctx.fill();

  // Swordfish bill or Gar snout
  if (species.shape === 'swordfish') {
    ctx.fillStyle = darkSilhouette ? '#10283b' : species.bodyTop;
    ctx.beginPath();
    ctx.moveTo(len * 0.84, -3.5);
    ctx.lineTo(nose + 12, -0.5);
    ctx.lineTo(len * 0.84, 2.2);
    ctx.closePath();
    ctx.fill();
  } else if (species.shape === 'gar') {
    ctx.fillStyle = darkSilhouette ? '#10283b' : species.bodyMid;
    ctx.beginPath();
    ctx.moveTo(len * 0.84, -3.0);
    ctx.lineTo(nose, -1.0);
    ctx.lineTo(nose, 1.6);
    ctx.lineTo(len * 0.84, 3.0);
    ctx.closePath();
    ctx.fill();
  }

  if (!darkSilhouette) {
    drawSpeciesMarkings(ctx, species, len, height);

    // Subtle diamond scale lattice on Tarpon, Salmon, Snapper, Bass
    if (species.shape === 'tarpon' || species.shape === 'salmon' || species.shape === 'snapper' || species.shape === 'bass') {
      ctx.save();
      ctx.strokeStyle = species.shape === 'tarpon' ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 0.7;
      for (let sx = -len * 0.55; sx <= len * 0.35; sx += 6.5) {
        ctx.beginPath();
        ctx.arc(sx, -2, 3.4, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.arc(sx - 3, 2.5, 3.4, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Naturalist dorsal wet specular sheen
    ctx.strokeStyle = 'rgba(255, 255, 250, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(len * 0.56, -height * 0.56);
    ctx.quadraticCurveTo(0, -height * 0.78, -len * 0.58, -height * 0.28);
    ctx.stroke();

    // Fine caudal fin rays
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(tailBaseX, -height * 0.14);
    ctx.lineTo(tailTipX + 2, -height * 0.68 + wag * 0.75);
    ctx.moveTo(tailBaseX, 0);
    ctx.lineTo(tailBaseX - tailLen * 0.74, wag * 0.45);
    ctx.moveTo(tailBaseX, height * 0.14);
    ctx.lineTo(tailTipX + 2, height * 0.68 + wag * 0.75);
    ctx.stroke();

    // Pectoral fin with translucent shading
    ctx.save();
    ctx.fillStyle = species.fin;
    ctx.globalAlpha *= 0.82;
    ctx.beginPath();
    ctx.moveTo(len * 0.3, height * 0.22);
    ctx.quadraticCurveTo(len * 0.04, height * 0.96, -len * 0.1, height * 0.7);
    ctx.quadraticCurveTo(len * 0.12, height * 0.36, len * 0.3, height * 0.22);
    ctx.fill();
    ctx.restore();

    // Curved operculum (gill cover) double stroke
    ctx.strokeStyle = 'rgba(12, 24, 36, 0.48)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(len * 0.44, 0.5, height * 0.62, Math.PI * 0.68, Math.PI * 1.32);
    ctx.stroke();

    // Jaw crease
    ctx.strokeStyle = 'rgba(12, 22, 30, 0.58)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    if (species.shape === 'tarpon') {
      ctx.moveTo(nose, -2);
      ctx.lineTo(len * 0.62, 3.2);
    } else {
      ctx.moveTo(nose - 1, mouthOpen ? 2.5 : 1.2);
      ctx.lineTo(len * 0.66, 3.4);
    }
    ctx.stroke();

    // Layered metallic fish eye (compact & anatomically placed)
    const eyeX = species.shape === 'dorado' ? len * 0.7 : len * 0.66;
    const eyeY = species.shape === 'tarpon' ? -height * 0.26 : -height * 0.22;
    const irisTone = species.shape === 'tarpon' ? '#d4c890' : species.shape === 'salmon' ? '#d4b47c' : '#a8c4c8';
    drawRealisticEye(ctx, eyeX, eyeY, 2.35, irisTone);
  }
}

function drawSpeciesMarkings(ctx, species, len, height) {
  ctx.save();
  if (species.pattern === 'striped') {
    ctx.strokeStyle = species.accent;
    ctx.lineWidth = 1.3;
    ctx.globalAlpha *= 0.6;
    for (let row = -2; row <= 1; row += 1) {
      const y = row * (height * 0.27);
      ctx.beginPath();
      ctx.moveTo(len * 0.36, y);
      ctx.quadraticCurveTo(0, y - 1.5, -len * 0.74, y * 0.45);
      ctx.stroke();
    }
  } else if (species.pattern === 'speckled') {
    ctx.fillStyle = species.accent;
    ctx.globalAlpha *= 0.58;
    const spots = [
      [0.24, -0.44], [0.08, -0.54], [-0.12, -0.46], [-0.34, -0.36], [-0.54, -0.22],
      [0.16, -0.2], [-0.06, -0.24], [-0.28, -0.14], [-0.46, -0.02], [0.3, -0.22],
      [-0.2, -0.34], [0.02, -0.36],
    ];
    for (let i = 0; i < spots.length; i += 1) {
      ctx.beginPath();
      ctx.ellipse(spots[i][0] * len, spots[i][1] * height, 1.45, 1.05, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'tiger') {
    ctx.strokeStyle = species.accent;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha *= 0.56;
    for (let i = -5; i <= 3; i += 1) {
      const sx = i * (len * 0.13);
      ctx.beginPath();
      ctx.moveTo(sx, -height * 0.82);
      ctx.quadraticCurveTo(sx - 4, -height * 0.35, sx + 2, -height * 0.06);
      ctx.stroke();
    }
  } else if (species.pattern === 'tailspot') {
    ctx.fillStyle = species.accent;
    ctx.beginPath();
    ctx.arc(-len * 0.72, -height * 0.14, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2c97d';
    ctx.lineWidth = 0.95;
    ctx.stroke();
  } else if (species.pattern === 'mottled') {
    ctx.fillStyle = species.accent;
    ctx.globalAlpha *= 0.36;
    for (let i = -3; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(i * (len * 0.2), -height * 0.32 + (i % 2) * 3, 5.2, 3.0, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scutes') {
    ctx.fillStyle = species.accent;
    ctx.globalAlpha *= 0.7;
    for (let i = -4; i <= 3; i += 1) {
      const x = i * (len * 0.16);
      ctx.beginPath();
      ctx.moveTo(x - 3, -height * 0.4);
      ctx.lineTo(x + 2, -height * 0.62);
      ctx.lineTo(x + 4, -height * 0.36);
      ctx.closePath();
      ctx.fill();
    }
  } else if (species.pattern === 'lateral') {
    ctx.strokeStyle = species.accent;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha *= 0.58;
    ctx.beginPath();
    ctx.moveTo(len * 0.44, -1);
    ctx.quadraticCurveTo(0, -3.5, -len * 0.78, 0);
    ctx.stroke();
  } else if (species.pattern === 'shimmer') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(len * 0.45, -height * 0.28);
    ctx.quadraticCurveTo(0, -height * 0.44, -len * 0.65, -height * 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFlatfishBody(ctx, species, wag, silhouetteMix) {
  const dark = silhouetteMix > 0.65;
  ctx.fillStyle = dark ? '#122c3f' : species.fin;
  ctx.beginPath();
  ctx.moveTo(-25, -5);
  ctx.quadraticCurveTo(-33, -10, -39, -11 + wag);
  ctx.quadraticCurveTo(-36, 0, -39, 11 + wag);
  ctx.quadraticCurveTo(-33, 10, -25, 5);
  ctx.closePath();
  ctx.fill();

  const grad = ctx.createLinearGradient(0, -18, 0, 18);
  grad.addColorStop(0, dark ? '#0f2638' : species.bodyTop);
  grad.addColorStop(0.55, dark ? '#15344b' : species.bodyMid);
  grad.addColorStop(1, dark ? '#1b425c' : species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 29, 16.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!dark) {
    drawSpeciesMarkings(ctx, species, 28, 16);
    drawRealisticEye(ctx, 17, -6, 2.0, '#c8b88a');
    drawRealisticEye(ctx, 14, -1.5, 1.85, '#c8b88a');
  }
}

function drawSquidBody(ctx, species, wag, silhouetteMix) {
  const dark = silhouetteMix > 0.65;

  // Flowing undulating organic tentacles (tapered sine curves, no horizontal sticks!)
  for (let i = -3; i <= 3; i += 1) {
    const isLong = i === -1 || i === 1;
    const tipX = 14 + (isLong ? 26 : 18);
    const waveA = Math.sin(wag * 0.45 + i * 0.7) * 4.5;
    ctx.strokeStyle = dark ? '#183a52' : i % 2 === 0 ? 'rgba(218, 172, 212, 0.85)' : 'rgba(240, 212, 236, 0.78)';
    ctx.lineWidth = isLong ? 1.8 : 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(12, i * 1.9);
    ctx.bezierCurveTo(
      19,
      i * 3.4 + waveA,
      tipX - 5,
      i * 4.2 - waveA * 0.7,
      tipX,
      i * 3.1 + waveA * 0.6,
    );
    ctx.stroke();
  }

  // Translucent spear-shaped mantle & diamond tail fins
  ctx.fillStyle = dark ? '#112a3d' : 'rgba(138, 92, 166, 0.75)';
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.quadraticCurveTo(-24, -13, -34, -2);
  ctx.lineTo(-34, 2);
  ctx.quadraticCurveTo(-24, 13, -14, 0);
  ctx.closePath();
  ctx.fill();

  const grad = ctx.createLinearGradient(-30, -8, 16, 8);
  grad.addColorStop(0, dark ? '#10283a' : 'rgba(98, 66, 134, 0.88)');
  grad.addColorStop(0.55, dark ? '#183a52' : 'rgba(182, 124, 186, 0.82)');
  grad.addColorStop(1, dark ? '#1d445d' : 'rgba(232, 198, 228, 0.76)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-32, 0);
  ctx.bezierCurveTo(-18, -11, 2, -9, 14, -6.5);
  ctx.quadraticCurveTo(17, 0, 14, 6.5);
  ctx.bezierCurveTo(2, 9, -18, 11, -32, 0);
  ctx.closePath();
  ctx.fill();

  if (!dark) {
    // Soft bioluminescent photophore glow spots
    const dots = [[-16, -2.5], [-6, 1.8], [2, -2.8], [7, 2.2]];
    for (let i = 0; i < dots.length; i += 1) {
      const glow = ctx.createRadialGradient(dots[i][0], dots[i][1], 0.5, dots[i][0], dots[i][1], 5);
      glow.addColorStop(0, '#c8fff9');
      glow.addColorStop(0.5, 'rgba(120, 238, 228, 0.55)');
      glow.addColorStop(1, 'rgba(120, 238, 228, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(dots[i][0], dots[i][1], 5, 0, Math.PI * 2);
      ctx.fill();
    }
    drawRealisticEye(ctx, 11, -2.5, 2.0, '#96c8d8');
  }
}

function drawAnglerBody(ctx, species, wag, silhouetteMix) {
  const dark = silhouetteMix > 0.65;
  ctx.fillStyle = dark ? '#11293c' : species.fin;
  ctx.beginPath();
  ctx.moveTo(-20, -4);
  ctx.lineTo(-36, -12 + wag);
  ctx.lineTo(-34, 12 + wag);
  ctx.lineTo(-20, 4);
  ctx.closePath();
  ctx.fill();

  const grad = ctx.createRadialGradient(4, -2, 3, 0, 0, 26);
  grad.addColorStop(0, dark ? '#17374e' : species.bodyMid);
  grad.addColorStop(1, dark ? '#0d2233' : species.bodyTop);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 1, 23, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = dark ? '#20455e' : '#857fa8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(8, -14);
  ctx.quadraticCurveTo(26, -28, 34, -12);
  ctx.stroke();

  const glow = ctx.createRadialGradient(34, -12, 1, 34, -12, 14);
  glow.addColorStop(0, '#fff7cc');
  glow.addColorStop(0.45, species.accent);
  glow.addColorStop(1, 'rgba(255, 216, 107, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(34, -12, 14, 0, Math.PI * 2);
  ctx.fill();

  if (!dark) {
    ctx.strokeStyle = '#e7edf2';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.lineTo(15, 3);
    ctx.lineTo(18, 9);
    ctx.lineTo(21, 3);
    ctx.stroke();
    drawRealisticEye(ctx, 12, -5, 2.0, '#ffd87a');
  }
}

function drawOarfishBody(ctx, species, wag, silhouetteMix) {
  const dark = silhouetteMix > 0.65;
  ctx.strokeStyle = dark ? '#163952' : species.fin;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(26, -7);
  ctx.bezierCurveTo(6, -15 + wag * 0.4, -18, -8 - wag * 0.6, -48, -4 + wag);
  ctx.stroke();

  ctx.fillStyle = dark ? '#122e42' : species.bodyMid;
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.bezierCurveTo(10, -8 + wag * 0.3, -20, -6 - wag * 0.5, -52, wag);
  ctx.bezierCurveTo(-20, 7 - wag * 0.5, 10, 9 + wag * 0.3, 32, 0);
  ctx.fill();

  if (!dark) {
    ctx.strokeStyle = species.accent;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(26, -5);
    ctx.quadraticCurveTo(32, -22, 18, -26);
    ctx.moveTo(24, -4);
    ctx.quadraticCurveTo(28, -18, 13, -19);
    ctx.stroke();
    drawRealisticEye(ctx, 25, -1, 2.1, '#d8c4a0');
  }
}
