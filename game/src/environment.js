// Coastal sky, lighting, shoreline landmarks, translucent multi-layer ocean column,
// swaying kelp, seafloor topography, and the wooden skiff + angler renderer.

import { VIEW, depthMetersToY } from './config.js';

export function drawSkyAndCoast(ctx, state) {
  const tw = state.timeWindow;
  const spot = state.spot;
  const t = state.elapsed;

  // Painterly gradient sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, VIEW.waterlineY);
  skyGrad.addColorStop(0, tw.skyTop);
  skyGrad.addColorStop(0.56, tw.skyMid);
  skyGrad.addColorStop(1, tw.skyLow);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.waterlineY + 8);

  // Stars during dusk / dawn
  if (tw.starsAlpha > 0.02) {
    ctx.save();
    for (let i = 0; i < 48; i += 1) {
      const sx = ((i * 197 + 41) % VIEW.width);
      const sy = ((i * 89 + 17) % (VIEW.waterlineY - 68));
      const twinkle = 0.55 + 0.45 * Math.sin(t * 2.1 + i * 1.7);
      ctx.fillStyle = `rgba(244, 248, 255, ${(tw.starsAlpha * twinkle * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 5 === 0 ? 1.8 : 1.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun or Moon + atmospheric halo
  const celestialX = tw.id === 'dawn' ? 960 : tw.id === 'sun' ? 780 : tw.id === 'ebb' ? 910 : 980;
  const celestialY = VIEW.waterlineY - 38 - tw.sunElevation * 165;
  const haloRadius = tw.id === 'dusk' ? 78 : 128;
  const halo = ctx.createRadialGradient(celestialX, celestialY, 10, celestialX, celestialY, haloRadius);
  halo.addColorStop(0, tw.sunColor);
  halo.addColorStop(0.35, tw.id === 'dusk' ? 'rgba(205, 224, 255, 0.25)' : 'rgba(255, 214, 146, 0.32)');
  halo.addColorStop(1, 'rgba(255, 214, 146, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(celestialX, celestialY, haloRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = tw.sunColor;
  ctx.beginPath();
  ctx.arc(celestialX, celestialY, tw.id === 'dusk' ? 21 : 28, 0, Math.PI * 2);
  ctx.fill();

  // Soft feathered coastal cumulus clouds with warm lit under-rims (no hard flat seams)
  ctx.save();
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 238 + 85 + t * (3.2 + (i % 3) * 1.6)) % (VIEW.width + 260)) - 130;
    const cy = 62 + (i % 3) * 32;
    const puffs = [
      [-58, 4, 38, 13],
      [-26, -6, 46, 17],
      [16, -9, 52, 19],
      [54, 1, 38, 14],
    ];
    for (let p = 0; p < puffs.length; p += 1) {
      const [ox, oy, rx, ry] = puffs[p];
      const grad = ctx.createRadialGradient(cx + ox, cy + oy + ry * 0.25, 4, cx + ox, cy + oy, rx);
      if (tw.id === 'dusk') {
        grad.addColorStop(0, 'rgba(46, 72, 112, 0.32)');
        grad.addColorStop(1, 'rgba(20, 38, 64, 0)');
      } else if (tw.id === 'ebb') {
        grad.addColorStop(0, 'rgba(255, 196, 128, 0.44)');
        grad.addColorStop(0.55, 'rgba(184, 102, 92, 0.24)');
        grad.addColorStop(1, 'rgba(184, 102, 92, 0)');
      } else if (tw.id === 'dawn') {
        grad.addColorStop(0, 'rgba(252, 212, 184, 0.44)');
        grad.addColorStop(0.55, 'rgba(176, 168, 192, 0.22)');
        grad.addColorStop(1, 'rgba(176, 168, 192, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 255, 252, 0.52)');
        grad.addColorStop(0.6, 'rgba(222, 240, 248, 0.22)');
        grad.addColorStop(1, 'rgba(222, 240, 248, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx + ox, cy + oy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Distant coastal headlands (atmospheric perspective)
  const ridgeColorFar = tw.id === 'dusk' ? '#0e1e36' : tw.id === 'ebb' ? '#494256' : '#4a6b82';
  const ridgeColorNear = tw.id === 'dusk' ? '#0a1629' : tw.id === 'ebb' ? '#2c3042' : '#2a4a5e';

  ctx.fillStyle = ridgeColorFar;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterlineY);
  ctx.lineTo(0, VIEW.waterlineY - 52);
  ctx.quadraticCurveTo(180, VIEW.waterlineY - 108, 390, VIEW.waterlineY - 42);
  ctx.quadraticCurveTo(610, VIEW.waterlineY - 82, 850, VIEW.waterlineY - 38);
  ctx.quadraticCurveTo(1060, VIEW.waterlineY - 96, VIEW.width, VIEW.waterlineY - 56);
  ctx.lineTo(VIEW.width, VIEW.waterlineY);
  ctx.closePath();
  ctx.fill();

  // Spot-specific landmark silhouette
  drawSpotLandmark(ctx, spot, tw, t, ridgeColorNear);

  // Subtle sea birds
  if (tw.id !== 'dusk') {
    ctx.strokeStyle = tw.id === 'ebb' ? 'rgba(42, 34, 48, 0.55)' : 'rgba(24, 48, 66, 0.45)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i += 1) {
      const bx = ((i * 290 + 180 + t * (16 + i * 3)) % (VIEW.width + 120)) - 60;
      const by = 84 + i * 24 + Math.sin(t * 3 + i) * 7;
      const wing = Math.sin(t * 7 + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 10, by + wing);
      ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 5, bx + 10, by + wing);
      ctx.stroke();
    }
  }

  // Horizon water shimmer under sun/moon
  const shimmer = ctx.createLinearGradient(celestialX - 110, 0, celestialX + 110, 0);
  shimmer.addColorStop(0, 'rgba(255, 224, 160, 0)');
  shimmer.addColorStop(0.5, tw.id === 'dusk' ? 'rgba(210, 232, 255, 0.28)' : 'rgba(255, 224, 150, 0.34)');
  shimmer.addColorStop(1, 'rgba(255, 224, 160, 0)');
  ctx.fillStyle = shimmer;
  ctx.fillRect(celestialX - 110, VIEW.waterlineY - 3, 220, 14);
}

function drawSpotLandmark(ctx, spot, tw, t, ridgeColor) {
  const y0 = VIEW.waterlineY;
  ctx.save();
  ctx.fillStyle = ridgeColor;

  if (spot.landmark === 'lighthouse' || spot.landmark === 'bell') {
    const lx = spot.landmark === 'lighthouse' ? 724 : 1096;
    const ly = spot.landmark === 'lighthouse' ? y0 - 64 : y0 - 68;

    // Basalt headland + pine ridge silhouette
    ctx.beginPath();
    if (spot.landmark === 'lighthouse') {
      ctx.moveTo(540, y0);
      ctx.quadraticCurveTo(640, y0 - 76, 745, y0 - 64);
      ctx.quadraticCurveTo(820, y0 - 46, 895, y0);
    } else {
      ctx.moveTo(920, y0);
      ctx.quadraticCurveTo(1035, y0 - 78, 1140, y0 - 66);
      ctx.lineTo(VIEW.width, y0 - 44);
      ctx.lineTo(VIEW.width, y0);
    }
    ctx.closePath();
    ctx.fill();

    // Coastal pine silhouettes beside headland
    for (let p = 0; p < 5; p += 1) {
      const px = lx - 66 + p * 12;
      const py = ly + 10 + (p % 2) * 4;
      const ph = 18 + (p % 3) * 5;
      ctx.beginPath();
      ctx.moveTo(px, py - ph);
      ctx.lineTo(px - 6, py);
      ctx.lineTo(px + 6, py);
      ctx.closePath();
      ctx.fill();
    }

    // Lighthouse tower
    ctx.fillStyle = tw.id === 'dusk' ? '#cad6e6' : '#efe7d8';
    ctx.beginPath();
    ctx.moveTo(lx - 11, ly);
    ctx.lineTo(lx - 7, ly - 60);
    ctx.lineTo(lx + 7, ly - 60);
    ctx.lineTo(lx + 11, ly);
    ctx.closePath();
    ctx.fill();
    // Red daymark band
    ctx.fillStyle = '#b93f34';
    ctx.fillRect(lx - 9, ly - 39, 18, 12);
    // Warm glowing lantern room
    ctx.fillStyle = tw.id === 'dusk' ? '#ffe38c' : '#2a3848';
    ctx.fillRect(lx - 7, ly - 67, 14, 7);
    ctx.fillStyle = '#1b2633';
    ctx.beginPath();
    ctx.moveTo(lx - 11, ly - 67);
    ctx.lineTo(lx, ly - 78);
    ctx.lineTo(lx + 11, ly - 67);
    ctx.closePath();
    ctx.fill();

    // Sweeping lighthouse beam in dusk/dawn/ebb
    if (tw.id === 'dusk' || tw.id === 'ebb' || tw.id === 'dawn') {
      const beamAlpha = tw.id === 'dusk' ? 0.3 : 0.13;
      const sweep = Math.sin(t * 0.7) * 0.16 - 0.1;
      ctx.save();
      ctx.translate(lx, ly - 63);
      ctx.rotate(sweep);
      const beam = ctx.createLinearGradient(0, 0, -460, 0);
      beam.addColorStop(0, `rgba(255, 232, 160, ${beamAlpha})`);
      beam.addColorStop(1, 'rgba(255, 232, 160, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(-460, -52);
      ctx.lineTo(-460, 42);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Bell buoy bobbing on Sunken Bell Shoal
    if (spot.landmark === 'bell') {
      const bx = 865;
      const by = y0 - 2 + Math.sin(t * 2.2) * 3.5;
      ctx.fillStyle = '#993a2e';
      ctx.fillRect(bx - 12, by - 4, 24, 8);
      ctx.strokeStyle = '#c89b4b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by - 4);
      ctx.lineTo(bx, by - 26);
      ctx.lineTo(bx + 8, by - 4);
      ctx.stroke();
      ctx.fillStyle = '#f2c96b';
      ctx.beginPath();
      ctx.arc(bx, by - 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spot.landmark === 'jetty') {
    // Timber pier and harbor cottages on left-mid background
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.lineTo(0, y0 - 34);
    ctx.lineTo(220, y0 - 28);
    ctx.lineTo(310, y0);
    ctx.closePath();
    ctx.fill();
    // Wooden pilings
    ctx.fillStyle = '#332319';
    for (let x = 24; x <= 264; x += 48) {
      ctx.fillRect(x, y0 - 24, 7, 26);
    }
    ctx.fillRect(10, y0 - 20, 270, 5);
    // Harbor gable house
    ctx.fillStyle = tw.id === 'dusk' ? '#182538' : '#4a3d38';
    ctx.fillRect(46, y0 - 62, 52, 30);
    ctx.beginPath();
    ctx.moveTo(40, y0 - 62);
    ctx.lineTo(72, y0 - 82);
    ctx.lineTo(104, y0 - 62);
    ctx.closePath();
    ctx.fill();
    // Warm lit window
    ctx.fillStyle = '#ffd67d';
    ctx.fillRect(58, y0 - 50, 9, 10);
    ctx.fillRect(77, y0 - 50, 9, 10);
  } else if (spot.landmark === 'reeds') {
    // Marsh grass silhouettes along far bank
    ctx.fillStyle = tw.id === 'dusk' ? '#132421' : '#3d5438';
    for (let i = 0; i < 42; i += 1) {
      const rx = 680 + i * 14;
      const rh = 20 + ((i * 19) % 28);
      const sway = Math.sin(t * 1.9 + i * 0.5) * 3;
      ctx.beginPath();
      ctx.moveTo(rx, y0);
      ctx.quadraticCurveTo(rx + sway, y0 - rh * 0.6, rx + sway * 1.4, y0 - rh);
      ctx.lineTo(rx + 4, y0);
      ctx.fill();
    }
  } else if (spot.landmark === 'trench') {
    // Distant rocky sea stacks
    ctx.beginPath();
    ctx.moveTo(990, y0);
    ctx.lineTo(1018, y0 - 84);
    ctx.lineTo(1046, y0 - 68);
    ctx.lineTo(1062, y0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1110, y0);
    ctx.lineTo(1148, y0 - 110);
    ctx.lineTo(1188, y0 - 76);
    ctx.lineTo(1214, y0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawWaterColumn(ctx, state) {
  const tw = state.timeWindow;
  const spot = state.spot;
  const t = state.elapsed;
  const y0 = VIEW.waterlineY;

  // Translucent multi-layer ocean depth gradient
  const waterGrad = ctx.createLinearGradient(0, y0, 0, VIEW.height);
  waterGrad.addColorStop(0, tw.waterSurface);
  waterGrad.addColorStop(0.32, spot.waterTint);
  waterGrad.addColorStop(0.76, spot.deepTint);
  waterGrad.addColorStop(1, '#040c18');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, y0, VIEW.width, VIEW.height - y0);

  // Soft feathered underwater caustic light cones (smooth horizontal & vertical fade)
  ctx.save();
  for (let i = 0; i < 5; i += 1) {
    const sx = 240 + i * 215 + Math.sin(t * 0.5 + i * 1.1) * 20;
    const cone = ctx.createRadialGradient(sx, y0 - 10, 14, sx - 55, y0 + 170, 255);
    cone.addColorStop(0, tw.shaftColor);
    cone.addColorStop(0.55, tw.id === 'dusk' ? 'rgba(95, 165, 205, 0.04)' : 'rgba(240, 232, 198, 0.05)');
    cone.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(sx - 56, y0);
    ctx.lineTo(sx + 68, y0);
    ctx.lineTo(sx - 42, VIEW.height - 60);
    ctx.lineTo(sx - 210, VIEW.height - 60);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Warm lantern glow pool beneath skiff at dusk/dawn
  if (tw.lanternGlow > 0.05) {
    const lx = VIEW.boatX + 46;
    const ly = y0 + 18;
    const glow = ctx.createRadialGradient(lx, ly, 8, lx, ly, 165);
    glow.addColorStop(0, `rgba(255, 206, 118, ${(0.32 * tw.lanternGlow).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(255, 196, 95, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 165, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle horizontal thermocline contour & right-edge depth ticks (hidden behind modal cards)
  if (state.phase !== 'caught' && state.phase !== 'wharf') {
    ctx.save();
    ctx.font = '600 11px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    for (let m = 4; m <= spot.maxDepth; m += 4) {
      const dy = depthMetersToY(m);
      ctx.strokeStyle = 'rgba(218, 240, 248, 0.09)';
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.moveTo(VIEW.width - 140, dy);
      ctx.lineTo(VIEW.width - 14, dy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(222, 240, 248, 0.56)';
      ctx.fillText(`${m}m`, VIEW.width - 14, dy - 3);
    }
    ctx.restore();
  }

  // Seafloor rocks and swaying kelp forest
  drawSeafloorAndKelp(ctx, spot, t);
}

function drawSeafloorAndKelp(ctx, spot, t) {
  const floorY = depthMetersToY(spot.maxDepth);

  // Rocky benthic shelf silhouette
  ctx.fillStyle = '#091623';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  ctx.lineTo(0, floorY - 12);
  for (let x = 0; x <= VIEW.width; x += 64) {
    const bump = Math.sin(x * 0.017) * 14 + Math.cos(x * 0.041) * 8;
    const drop = x > 680 ? ((x - 680) / 600) * spot.rockHeight * 0.35 : 0;
    ctx.lineTo(x, Math.min(VIEW.height - 8, floorY + bump + drop));
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();

  // Sunken corroded bronze harbor bell with crown, clapper, and chain on Sunken Bell Shoal
  if (spot.landmark === 'bell') {
    const bx = 790;
    const by = Math.min(VIEW.height - 28, floorY - 2);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(-0.28);
    // Anchor chain resting along seabed
    ctx.strokeStyle = '#3b4e4c';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(0, -44);
    ctx.quadraticCurveTo(-36, -34, -76, 8);
    ctx.stroke();
    ctx.setLineDash([]);
    // Bell crown ring
    ctx.strokeStyle = '#6f8e7d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -44, 6, 0, Math.PI * 2);
    ctx.stroke();
    // Corroded verdigris bronze bell silhouette
    const bellGrad = ctx.createLinearGradient(-22, -40, 24, 2);
    bellGrad.addColorStop(0, '#6a8e7c');
    bellGrad.addColorStop(0.5, '#3b5c54');
    bellGrad.addColorStop(1, '#1d3230');
    ctx.fillStyle = bellGrad;
    ctx.beginPath();
    ctx.moveTo(-25, 2);
    ctx.quadraticCurveTo(-18, -10, -15, -28);
    ctx.quadraticCurveTo(-12, -40, 0, -40);
    ctx.quadraticCurveTo(12, -40, 15, -28);
    ctx.quadraticCurveTo(18, -10, 25, 2);
    ctx.closePath();
    ctx.fill();
    // Bell rim & clapper
    ctx.fillStyle = '#152524';
    ctx.beginPath();
    ctx.ellipse(0, 2, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8aa88e';
    ctx.beginPath();
    ctx.arc(3, 4, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Organic tapered swaying kelp ribbons (varied silhouettes, no rigid clone sticks)
  const count = Math.round(16 * spot.kelpDensity);
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const kx = 120 + ((i * 131 + 37) % (VIEW.width - 180));
    const kh = 68 + ((i * 43) % 116);
    const sway = Math.sin(t * 1.45 + i * 0.95) * 18;
    const kelpColor = i % 2 === 0 ? 'rgba(34, 96, 74, 0.56)' : 'rgba(50, 122, 92, 0.44)';

    // Curved tapered frond body
    ctx.fillStyle = kelpColor;
    ctx.beginPath();
    ctx.moveTo(kx - 4, VIEW.height);
    ctx.bezierCurveTo(kx - 9 + sway * 0.3, VIEW.height - kh * 0.4, kx - 5 + sway * 0.8, VIEW.height - kh * 0.78, kx + sway, VIEW.height - kh);
    ctx.bezierCurveTo(kx + 6 + sway * 0.75, VIEW.height - kh * 0.72, kx + 9 + sway * 0.25, VIEW.height - kh * 0.35, kx + 4, VIEW.height);
    ctx.closePath();
    ctx.fill();

    // Flowing side leaves
    ctx.fillStyle = 'rgba(64, 146, 108, 0.38)';
    for (let b = 1; b <= 3; b += 1) {
      const ratio = b * 0.25;
      const lx = kx + sway * ratio;
      const ly = VIEW.height - kh * ratio;
      const side = (b + i) % 2 === 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.quadraticCurveTo(lx + side * 14, ly - 10, lx + side * 22, ly - 2);
      ctx.quadraticCurveTo(lx + side * 12, ly + 4, lx, ly + 4);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawSurfaceWaves(ctx, state) {
  const amp = state.weather.waveAmp;
  const t = state.elapsed;
  const y0 = VIEW.waterlineY;
  const tw = state.timeWindow;

  ctx.save();
  // Shimmering sky/sun/moon reflection streaks just beneath waterline
  const reflectColor =
    tw.id === 'dusk'
      ? 'rgba(170, 210, 245, 0.14)'
      : tw.id === 'ebb'
        ? 'rgba(255, 204, 130, 0.2)'
        : 'rgba(232, 248, 252, 0.18)';
  ctx.fillStyle = reflectColor;
  for (let i = 0; i < 14; i += 1) {
    const rx = ((i * 112 + t * 18 * (i % 2 === 0 ? 1 : -0.6)) % (VIEW.width + 80)) - 40;
    const ry = y0 + 10 + (i % 3) * 8;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 26 + (i % 4) * 11, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Translucent crest wave band
  ctx.beginPath();
  ctx.moveTo(0, y0 + 20);
  for (let x = 0; x <= VIEW.width; x += 24) {
    const wy = y0 + Math.sin(x * 0.018 + t * 2.4) * (amp * 0.65) + Math.cos(x * 0.043 - t * 1.5) * (amp * 0.3);
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(VIEW.width, y0 + 28);
  ctx.closePath();
  ctx.fillStyle = 'rgba(225, 246, 250, 0.15)';
  ctx.fill();

  // Crisp sunlit foam waterline stroke
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 16) {
    const wy = y0 + Math.sin(x * 0.018 + t * 2.4) * (amp * 0.65) + Math.cos(x * 0.043 - t * 1.5) * (amp * 0.3);
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.strokeStyle = tw.id === 'dusk' ? 'rgba(176, 218, 240, 0.52)' : 'rgba(248, 249, 242, 0.76)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();
}

export function drawWeatherOverlay(ctx, state) {
  const weather = state.weather;
  if (weather.fog > 0.12) {
    const fogGrad = ctx.createLinearGradient(0, VIEW.waterlineY - 95, 0, VIEW.waterlineY + 24);
    fogGrad.addColorStop(0, 'rgba(220, 232, 238, 0)');
    fogGrad.addColorStop(0.65, `rgba(220, 232, 238, ${(weather.fog * 0.72).toFixed(3)})`);
    fogGrad.addColorStop(1, 'rgba(220, 232, 238, 0)');
    ctx.fillStyle = fogGrad;
    ctx.fillRect(0, VIEW.waterlineY - 95, VIEW.width, 120);
  }
  if (weather.rain > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(216, 236, 248, 0.36)';
    ctx.lineWidth = 1.2;
    const t = state.elapsed;
    for (let i = 0; i < 65; i += 1) {
      const rx = ((i * 83 + t * 240) % (VIEW.width + 100)) - 40;
      const ry = ((i * 59 + t * 540) % (VIEW.waterlineY + 12));
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 9, ry + 18);
      ctx.stroke();
    }
    ctx.restore();
  }
}
