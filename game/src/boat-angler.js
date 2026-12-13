// Detailed weathered cedar skiff ("SALTBELL") and dynamic-posture coastal angler renderer.
// Adapts boat pitch and angler stance across idle, casting backswing, heavy fight pull, and landing hoist.

import { PHASE, VIEW } from './config.js';
import { getSpeciesById } from './species.js';

export function drawSkiffAndAngler(ctx, state, rig) {
  const bx = VIEW.boatX;
  const by = VIEW.boatY + state.boatBobY;
  const isFighting = state.phase === PHASE.FIGHTING;
  const isCaught = state.phase === PHASE.CAUGHT;
  const isCharging = state.phase === PHASE.CHARGING;

  // Dynamic hull pitch: dips toward bow when landing heavy catch or pulling against surging fish
  const wavePitch = Math.sin(state.elapsed * 1.9) * 0.022;
  const loadPitch = isCaught ? 0.048 : isFighting ? state.tension * 0.032 : 0;
  const pitch = wavePitch + loadPitch;

  // Angler posture lean: leans back strongly while fighting or charging cast, leans forward when netting
  const torsoLean = isFighting
    ? -0.22 - state.tension * 0.24 + state.rodLean * 0.12
    : isCharging
      ? -0.18 * state.castPower
      : isCaught
        ? 0.14
        : 0;

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(pitch);

  // Soft water-hull reflection shadow
  const shadowGrad = ctx.createRadialGradient(4, 24, 12, 4, 24, 96);
  shadowGrad.addColorStop(0, 'rgba(4, 14, 26, 0.52)');
  shadowGrad.addColorStop(1, 'rgba(4, 14, 26, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(4, 24, 96, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back interior gunwale & wooden thwarts
  ctx.fillStyle = '#331f13';
  ctx.beginPath();
  ctx.moveTo(-84, -8);
  ctx.quadraticCurveTo(4, -3, 94, -13);
  ctx.lineTo(86, 4);
  ctx.lineTo(-76, 4);
  ctx.closePath();
  ctx.fill();

  // Wooden livewell chest + coiled hemp rope on stern
  ctx.fillStyle = '#2b4d5e';
  ctx.beginPath();
  ctx.roundRect(-66, -21, 30, 18, 2);
  ctx.fill();
  ctx.strokeStyle = '#d4a652';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#d4a652';
  ctx.fillRect(-55, -14, 8, 3);

  // Coiled bow rope
  ctx.strokeStyle = '#bfa074';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(58, -9, 10, 4, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Angler drawn inside the boat before foreground sheer strake
  drawAnglerFigure(ctx, state, rig, torsoLean, isFighting, isCaught);

  // Curved cedar clinker-built hull exterior
  const hullGrad = ctx.createLinearGradient(0, -10, 0, 25);
  hullGrad.addColorStop(0, '#784c32');
  hullGrad.addColorStop(0.45, '#543321');
  hullGrad.addColorStop(0.85, '#351f14');
  hullGrad.addColorStop(1, '#23140d');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(-88, -7);
  ctx.quadraticCurveTo(4, -2, 98, -12);
  ctx.quadraticCurveTo(88, 17, 58, 23);
  ctx.lineTo(-68, 23);
  ctx.quadraticCurveTo(-86, 17, -88, -7);
  ctx.closePath();
  ctx.fill();

  // Lapstrake plank seams for maritime texture
  ctx.strokeStyle = 'rgba(26, 14, 8, 0.45)';
  ctx.lineWidth = 1.2;
  for (let row = 0; row < 3; row += 1) {
    const py = 2 + row * 6.5;
    ctx.beginPath();
    ctx.moveTo(-80 + row * 4, py);
    ctx.quadraticCurveTo(4, py + 3, 86 - row * 6, py - 3);
    ctx.stroke();
  }

  // Painted cream gunwale sheerline & bronze bow stem
  ctx.strokeStyle = '#ece3d2';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-88, -6);
  ctx.quadraticCurveTo(4, -1, 97, -11);
  ctx.stroke();

  ctx.strokeStyle = '#c89b4b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(97, -11);
  ctx.quadraticCurveTo(89, 12, 64, 22);
  ctx.stroke();

  // Hanging brass bow lantern on curved davit
  ctx.strokeStyle = '#241c17';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(76, -10);
  ctx.quadraticCurveTo(78, -32, 87, -34);
  ctx.lineTo(91, -30);
  ctx.stroke();

  const lanternLit = state.timeWindow.lanternGlow > 0.1;
  ctx.fillStyle = '#332920';
  ctx.fillRect(85, -31, 11, 3);
  ctx.fillRect(85, -17, 11, 3);
  ctx.fillStyle = lanternLit ? '#ffe184' : '#b89652';
  ctx.fillRect(86.5, -28, 8, 11);
  if (lanternLit) {
    const lGlow = ctx.createRadialGradient(90, -23, 2, 90, -23, 58);
    lGlow.addColorStop(0, 'rgba(255, 226, 138, 0.78)');
    lGlow.addColorStop(0.45, 'rgba(255, 198, 92, 0.28)');
    lGlow.addColorStop(1, 'rgba(255, 196, 92, 0)');
    ctx.fillStyle = lGlow;
    ctx.beginPath();
    ctx.arc(90, -23, 58, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp boat nameplate on weathered cedar hull
  ctx.fillStyle = '#efe1c1';
  ctx.font = '700 10px Georgia, serif';
  ctx.fillText('SALTBELL', -32, 13);

  ctx.restore();
}

function drawAnglerFigure(ctx, state, rig, torsoLean, isFighting, isCaught) {
  ctx.save();
  ctx.translate(14, -6);
  ctx.rotate(torsoLean);

  // Back shoulder & ochre oilskin slicker coat with shaded fold
  const coatGrad = ctx.createLinearGradient(-16, -38, 18, 4);
  coatGrad.addColorStop(0, '#d89b38');
  coatGrad.addColorStop(0.65, '#b67a24');
  coatGrad.addColorStop(1, '#8c5a18');
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.quadraticCurveTo(-15, -20, -11, -38);
  ctx.lineTo(13, -38);
  ctx.quadraticCurveTo(18, -18, 20, 4);
  ctx.closePath();
  ctx.fill();

  // Coat lapel & rainstorm collar
  ctx.strokeStyle = '#734712';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(2, -36);
  ctx.lineTo(4, 2);
  ctx.stroke();

  // Navy wool neck scarf
  ctx.fillStyle = '#1f3b52';
  ctx.beginPath();
  ctx.roundRect(-11, -41, 24, 7, 3);
  ctx.fill();

  // Weathered profile head & beard/jaw shadow
  ctx.fillStyle = '#e5be9b';
  ctx.beginPath();
  ctx.arc(2, -49, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4c38';
  ctx.beginPath();
  ctx.arc(3, -45, 7.5, 0.15, Math.PI * 0.88);
  ctx.fill();

  // Classic coastal sou'wester hat (long rain brim at back)
  ctx.fillStyle = '#c48628';
  ctx.beginPath();
  ctx.moveTo(-18, -51);
  ctx.quadraticCurveTo(-2, -57, 17, -54);
  ctx.quadraticCurveTo(2, -49, -18, -51);
  ctx.fill();
  ctx.fillStyle = '#d49532';
  ctx.beginPath();
  ctx.arc(1, -54, 10, Math.PI, 0);
  ctx.fill();

  if (isCaught && state.lastCatch) {
    // Proud landing pose: angler hoists a wooden landing net holding the glistening catch!
    const sp = getSpeciesById(state.lastCatch.speciesId);
    ctx.strokeStyle = '#c88c32';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, -30);
    ctx.lineTo(28, -38);
    ctx.stroke();

    // Wooden net handle & mesh hoop lifted over the gunwale
    ctx.strokeStyle = '#7b5230';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(16, -24);
    ctx.lineTo(54, -46);
    ctx.stroke();

    ctx.strokeStyle = '#d8c8a8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(64, -48, 18, 9, -0.25, 0, Math.PI * 2);
    ctx.stroke();

    // Net bag drooping under heavy fish weight
    ctx.fillStyle = 'rgba(215, 224, 228, 0.34)';
    ctx.beginPath();
    ctx.moveTo(47, -45);
    ctx.quadraticCurveTo(64, -10, 81, -50);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 232, 236, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Glistening tail/flank visible inside net bag
    ctx.fillStyle = sp.bodyMid;
    ctx.beginPath();
    ctx.ellipse(64, -32, 11, 16, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Two-handed rod grip: rear arm on cork handle, front hand cranking brass reel
    ctx.strokeStyle = '#c88c32';
    ctx.lineWidth = 7.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, -30);
    ctx.lineTo(28, isFighting ? -22 : -18);
    ctx.stroke();

    // Front glove gripping fore-grip / reel crank
    ctx.fillStyle = '#332419';
    ctx.beginPath();
    ctx.arc(29, isFighting ? -22 : -18, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
