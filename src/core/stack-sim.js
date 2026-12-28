// The tower machine (no DOM): the claw always lets go just behind the lip, so
// plushies pile up there until the pile topples over it. What falls is yours,
// and one grab can bring down several.
import { LedgeSim } from './ledge-sim.js';
import { PIT } from './claw3d.js';

export const STACK = { z: 1.1, lip: 0.5 };
export const STACK_GRIP = { shut: 75, lift: 40, carry: 14, w: 0.5 };
export const STACK_HOME = { x: 0, z: 0.55 };
export const STACK_FULL = 22;

export class StackSim extends LedgeSim {
  constructor(opts) { super({ grip: STACK_GRIP, home: STACK_HOME, ledge: STACK, ...opts }); this.trap = true; }
  // A heap at the back and a first row along the lip.
  heap(list) {
    list.forEach((kind, i) => {
      if (i < 5) this.add(kind, -2.6 + i * 1.3, 1, this.ledge.z - 0.8);
      else this.add(kind, (this.rand() - 0.5) * (PIT.w - 1.6), 1 + (i - 5) * 0.42, -PIT.d / 2 + 0.8 + this.rand() * 2.2);
    });
  }
}
