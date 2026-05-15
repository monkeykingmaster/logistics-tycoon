import { useEffect, useState } from 'react';
import { HUD } from '@/ui/components/HUD';
import { PauseMenu } from '@/ui/components/PauseMenu';
import { GameOverModal } from '@/ui/components/GameOverModal';
import { useGameStore } from '@/store/gameStore';
import { gameClock } from '@/core/time/GameClock';
import type { GameSpeed } from '@/core/types';

const SPEED_HOTKEYS: Record<string, GameSpeed> = {
  '1': 'normal',
  '2': 'fast',
  '3': 'ultra',
};

export function GameScreen() {
  const status = useGameStore((s) => s.status);
  const speed = useGameStore((s) => s.speed);
  const setSpeed = useGameStore((s) => s.setSpeed);
  const togglePause = useGameStore((s) => s.togglePause);

  const [pauseOpen, setPauseOpen] = useState(false);

  // Drive the clock from store status/speed
  useEffect(() => {
    gameClock.setSpeed(status === 'playing' ? speed : 'paused');
    return () => {
      gameClock.setSpeed('paused');
    };
  }, [status, speed]);

  // Pause the running clock while pause menu is open
  useEffect(() => {
    if (pauseOpen) {
      gameClock.setSpeed('paused');
    } else if (status === 'playing') {
      gameClock.setSpeed(speed);
    }
  }, [pauseOpen, speed, status]);

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // Don't capture when modal/menu is open & user is typing
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA)$/.test(target.tagName)) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        setPauseOpen((open) => !open);
        return;
      }
      if (status !== 'playing' && status !== 'paused') return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePause();
        return;
      }
      const target2 = SPEED_HOTKEYS[e.key];
      if (target2) {
        e.preventDefault();
        setSpeed(target2);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, setSpeed, togglePause]);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <div className="pointer-events-auto">
        <HUD onMenuClick={() => setPauseOpen(true)} />
      </div>
      <PauseMenu open={pauseOpen} onOpenChange={setPauseOpen} />
      <GameOverModal />
    </div>
  );
}
