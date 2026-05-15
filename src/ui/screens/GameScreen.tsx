import { useEffect, useState } from 'react';
import { HUD } from '@/ui/components/HUD';
import { PauseMenu } from '@/ui/components/PauseMenu';
import { GameOverModal } from '@/ui/components/GameOverModal';
import { BuildButton } from '@/ui/warehouse/BuildButton';
import { BuildSidebar } from '@/ui/warehouse/BuildSidebar';
import { CapacityBar } from '@/ui/warehouse/CapacityBar';
import { DebugPalletControls } from '@/ui/warehouse/DebugPalletControls';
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
  const buildActive = useGameStore((s) => s.buildMode.isActive);
  const enterBuild = useGameStore((s) => s.enterBuildMode);
  const exitBuild = useGameStore((s) => s.exitBuildMode);

  const [pauseOpen, setPauseOpen] = useState(false);

  useEffect(() => {
    gameClock.setSpeed(status === 'playing' ? speed : 'paused');
    return () => {
      gameClock.setSpeed('paused');
    };
  }, [status, speed]);

  useEffect(() => {
    if (pauseOpen) {
      gameClock.setSpeed('paused');
    } else if (status === 'playing') {
      gameClock.setSpeed(speed);
    }
  }, [pauseOpen, speed, status]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA)$/.test(target.tagName)) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (buildActive) {
          exitBuild();
          return;
        }
        setPauseOpen((open) => !open);
        return;
      }
      if (e.key === 'b' || e.key === 'B' || e.key === 'и' || e.key === 'И') {
        if (!buildActive && (status === 'playing' || status === 'paused')) {
          e.preventDefault();
          enterBuild();
          return;
        }
      }
      if (status !== 'playing' && status !== 'paused') return;
      if (buildActive) return; // suppress speed hotkeys in build mode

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
  }, [status, setSpeed, togglePause, buildActive, enterBuild, exitBuild]);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <div className="pointer-events-auto">
        <HUD onMenuClick={() => setPauseOpen(true)} />
      </div>
      <BuildButton />
      <BuildSidebar />
      <CapacityBar />
      <DebugPalletControls />
      <PauseMenu open={pauseOpen} onOpenChange={setPauseOpen} />
      <GameOverModal />
    </div>
  );
}
