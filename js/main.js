// ============ main: global keys + boot ============
'use strict';

// Global key handling (runs every frame via wrapper around GAME.update)
const _origUpdate = GAME.update.bind(GAME);
GAME.update = function (dt) {
  if (Input.pressed('KeyM')) AUDIO.toggleMute();
  _origUpdate(dt);
};

boot();