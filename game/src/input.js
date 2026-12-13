// Keyboard and mouse input controller for Saltbell Sound.
// Supports mouse click/hold for cast & reel, Space/Enter, A/D or mouse horizontal drag to pump rod,
// W/E/RMB to twitch lure, 1-6 to quick-swap lures, M/Tab for Wharf Ledger & Outfitter.

import { VIEW } from './config.js';

export function createInputController(canvas, callbacks) {
  const keys = new Set();
  const state = {
    actionHeld: false,
    actionJustPressed: false,
    actionJustReleased: false,
    reelHeld: false,
    twitchJustPressed: false,
    pumpAxis: 0,
    pointerX: VIEW.width * 0.55,
    pointerY: VIEW.waterlineY + 60,
    pointerDown: false,
    canvasScaleX: 1,
    canvasScaleY: 1,
  };

  function toViewCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * VIEW.width;
    const y = ((event.clientY - rect.top) / Math.max(1, rect.height)) * VIEW.height;
    return { x, y };
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const code = event.code;
    keys.add(code);

    if (code === 'Space' || code === 'Enter') {
      event.preventDefault();
      state.actionHeld = true;
      state.actionJustPressed = true;
      state.reelHeld = true;
    } else if (code === 'KeyW' || code === 'ArrowUp' || code === 'KeyE') {
      event.preventDefault();
      state.twitchJustPressed = true;
    } else if (code === 'KeyM' || code === 'Tab') {
      event.preventDefault();
      callbacks.onToggleWharf?.();
    } else if (code === 'KeyB') {
      callbacks.onCycleSpot?.();
    } else if (code === 'KeyT') {
      callbacks.onAdvanceTime?.();
    } else if (code === 'KeyH') {
      callbacks.onToggleMute?.();
    } else if (code === 'Escape') {
      callbacks.onCloseOverlay?.();
    } else if (code.startsWith('Digit')) {
      const idx = Number(code.slice(5)) - 1;
      if (idx >= 0 && idx < 6) callbacks.onSelectLureIndex?.(idx);
    }
  }

  function onKeyUp(event) {
    const code = event.code;
    keys.delete(code);
    if (code === 'Space' || code === 'Enter') {
      state.actionHeld = state.pointerDown;
      state.reelHeld = state.pointerDown;
      state.actionJustReleased = true;
    }
  }

  function onPointerDown(event) {
    const pt = toViewCoords(event);
    state.pointerX = pt.x;
    state.pointerY = pt.y;

    if (event.button === 2) {
      state.twitchJustPressed = true;
      return;
    }

    if (callbacks.onCanvasClick?.(pt.x, pt.y)) {
      return;
    }

    state.pointerDown = true;
    state.actionHeld = true;
    state.actionJustPressed = true;
    state.reelHeld = true;
  }

  function onPointerMove(event) {
    const pt = toViewCoords(event);
    state.pointerX = pt.x;
    state.pointerY = pt.y;
  }

  function onPointerUp(event) {
    if (event.button === 2) return;
    if (state.pointerDown) {
      state.pointerDown = false;
      state.actionHeld = keys.has('Space') || keys.has('Enter');
      state.reelHeld = state.actionHeld;
      state.actionJustReleased = true;
    }
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  return {
    sample() {
      let axis = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) axis -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) axis += 1;
      if (axis === 0 && state.pointerDown) {
        if (state.pointerX < VIEW.width * 0.36) axis = -1;
        else if (state.pointerX > VIEW.width * 0.68) axis = 1;
      }
      state.pumpAxis = axis;
      return state;
    },
    clearTransient() {
      state.actionJustPressed = false;
      state.actionJustReleased = false;
      state.twitchJustPressed = false;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
    },
  };
}
