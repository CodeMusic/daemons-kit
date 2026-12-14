// A daemon's sprite as React Native wants it: a static require, from the table the copy tool writes. Kept apart from the
// cast's data so that what runs in Node (the tests, a server) never asks for a PNG.
import { SPRITES } from "./data/sprites";

/** the image source of a daemon's 64x64 sprite, or null for a number that is no daemon */
export const spriteOf = (id: number): number | null => SPRITES[id] ?? null;
