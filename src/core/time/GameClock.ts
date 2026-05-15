import { SPEED_MULTIPLIERS, TICK_INTERVAL_MS } from '@/data/balance';
import type { GameSpeed } from '@/core/types';

/**
 * Engine-independent tick source. Calls onTick once per game hour.
 *
 * The store owns game time and game state; this class only fires callbacks.
 * speed=0 ⇒ no ticks. speed=N ⇒ N ticks per real-time second
 * (interval = TICK_INTERVAL_MS / N).
 */
export class GameClock {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private speed: GameSpeed = 'paused';
  private onTick: (() => void) | null = null;

  setOnTick(handler: () => void) {
    this.onTick = handler;
  }

  setSpeed(speed: GameSpeed) {
    if (this.speed === speed) return;
    this.speed = speed;
    this.restart();
  }

  start() {
    this.restart();
  }

  stop() {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  isRunning(): boolean {
    return this.intervalId !== null;
  }

  private restart() {
    this.stop();
    const multiplier = SPEED_MULTIPLIERS[this.speed];
    if (multiplier <= 0 || !this.onTick) return;
    const intervalMs = Math.max(16, Math.round(TICK_INTERVAL_MS / multiplier));
    this.intervalId = setInterval(() => {
      this.onTick?.();
    }, intervalMs);
  }
}

/** Process-wide singleton. The store owns the only reference. */
export const gameClock = new GameClock();
