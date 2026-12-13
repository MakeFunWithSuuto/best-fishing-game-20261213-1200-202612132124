// Main browser entry point for Saltbell Sound: bootstraps canvas scaling, 60fps fixed-step
// simulation, keyboard + mouse input, WebAudio events, and deterministic ?shot= staging.

import { SIM, VIEW } from './config.js';
import { createWorld } from './world.js';
import { createInputController } from './input.js';
import { createAudioEngine } from './audio.js';
import { renderGameFrame } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 17;

const world = createWorld(seed);
const audio = createAudioEngine();

let lastAnnounced = '';

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function handleAudioEvents(events, dt) {
  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i];
    if (ev === 'cast') audio.playCast();
    else if (ev === 'splash') audio.playSplash(1.0);
    else if (ev === 'nibble') audio.playNibble();
    else if (ev === 'bite') audio.playBite();
    else if (ev === 'hookset') audio.playHookset();
    else if (ev === 'breach') audio.playSplash(1.35);
    else if (ev === 'reel') audio.playReelTick(world.state.tension, dt);
    else if (ev === 'snap') audio.playSnap();
    else if (ev === 'landed') audio.playLanded(false);
    else if (ev === 'trophy') audio.playLanded(true);
    else if (ev === 'coin') audio.playCoin();
  }
}

function updateAriaStatus() {
  const st = world.state;
  const msg = `Saltbell Sound: Day ${st.day}, ${st.spot.name}, ${st.timeWindow.label}, ${st.dayLog.length} fish caught, $${st.coins} coins.`;
  if (msg !== lastAnnounced && statusEl) {
    lastAnnounced = msg;
    statusEl.textContent = msg;
  }
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

const inputController = createInputController(canvas, {
  onCanvasClick(x, y) {
    audio.unlock();
    return world.handleCanvasClick(x, y);
  },
  onToggleWharf() {
    audio.unlock();
    world.toggleWharf();
  },
  onCycleSpot() {
    audio.unlock();
    world.cycleSpot();
  },
  onAdvanceTime() {
    audio.unlock();
    world.advanceTimeWindow();
  },
  onSelectLureIndex(idx) {
    audio.unlock();
    world.selectLureIndex(idx);
  },
  onToggleMute() {
    audio.toggleMute();
  },
  onCloseOverlay() {
    world.closeOverlay();
  },
});

if (shotName) {
  stageShot(shotName, world);
  renderGameFrame(ctx, world.state, world.getRig());
  updateAriaStatus();
} else {
  let lastTime = performance.now();
  let accumulator = 0;

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += dt;

    while (accumulator >= SIM.step) {
      const sampled = inputController.sample();
      const events = world.step(SIM.step, sampled);
      handleAudioEvents(events, SIM.step);
      inputController.clearTransient();
      accumulator -= SIM.step;
    }

    renderGameFrame(ctx, world.state, world.getRig());
    updateAriaStatus();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
