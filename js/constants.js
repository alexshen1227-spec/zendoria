// A true 16:9 gameplay stage. 384x216 preserves the existing 16 px world
// grid and vertical composition while revealing 50% more authored geography
// to the left and right of the player.
export const NATIVE_WIDTH = 384;
export const NATIVE_HEIGHT = 216;
export const SCALE = 3;

export const TILE = 16;

export const PLAYER_SPEED = 72;
export const PLAYER_FRAME_W = 32;
export const PLAYER_FRAME_H = 40;

export const ENEMY_FRAME_W = 32;
export const ENEMY_FRAME_H = 24;

export const DIR = Object.freeze({
    DOWN: 0,
    LEFT: 1,
    RIGHT: 2,
    UP: 3,
});
