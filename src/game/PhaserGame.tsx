import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { createGameConfig } from './config/gameConfig';
import { useGameStore } from '@/store/gameStore';
import type { ActiveView, Screen } from '@/core/types';

function targetSceneFor(screen: Screen, view: ActiveView): string | null {
  if (screen === 'menu') return 'MenuScene';
  if (screen === 'game') return view === 'map' ? 'MapScene' : 'GameScene';
  return null;
}

export function PhaserGame() {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const activeSceneRef = useRef<string | null>(null);
  const currentScreen = useGameStore((s) => s.currentScreen);
  const activeView = useGameStore((s) => s.activeView);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;
    const game = new Phaser.Game(createGameConfig(containerRef.current));
    gameRef.current = game;
    return () => {
      game.destroy(true);
      gameRef.current = null;
      activeSceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const game = gameRef.current;
    if (!game) return;
    const target = targetSceneFor(currentScreen, activeView);
    if (!target || target === activeSceneRef.current) return;

    const swap = () => {
      if (activeSceneRef.current && activeSceneRef.current !== target) {
        if (game.scene.isActive(activeSceneRef.current)) {
          game.scene.stop(activeSceneRef.current);
        }
      }
      if (!game.scene.isActive(target) && game.scene.getScene(target)) {
        game.scene.start(target);
      }
      activeSceneRef.current = target;
    };

    if (game.isBooted) swap();
    else game.events.once(Phaser.Core.Events.READY, swap);
  }, [currentScreen, activeView]);

  return <div ref={containerRef} className="absolute inset-0 z-0" aria-hidden />;
}
