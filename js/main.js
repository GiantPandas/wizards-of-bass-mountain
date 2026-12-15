// ============ main: global keys + boot ============
'use strict';

// Global key handling (runs every frame via wrapper around GAME.update)
const _origUpdate = GAME.update.bind(GAME);
GAME.update = function (dt) {
  if (Input.anyPressed('KeyM', 'PadSelect')) AUDIO.toggleMute();
  _origUpdate(dt);
};

boot();