import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { createGameConfig } from './config/gameConfig';
import { useGameStore } from '@/store/gameStore';
import type { Screen } from '@/core/types';

const SCREEN_TO_SCENE: Partial<Record<Screen, string>> = {
  menu: 'MenuScene',
  game: 'GameScene',
};

export function PhaserGame() {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const activeSceneRef = useRef<string | null>(null);
  const currentScreen = useGameStore((s) => s.currentScreen);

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
    const target = SCREEN_TO_SCENE[currentScreen];
    if (!target || target === activeSceneRef.current) return;

    const swap = () => {
      // Stop previous scene if it differs from target
      if (activeSceneRef.current && activeSceneRef.current !== target) {
        const prev = game.scene.getScene(activeSceneRef.current);
        if (prev && game.scene.isActive(activeSceneRef.current)) {
          game.scene.stop(activeSceneRef.current);
        }
      }
      // Start target if not already running
      if (!game.scene.isActive(target)) {
        if (game.scene.getScene(target)) {
          game.scene.start(target);
        }
      }
      activeSceneRef.current = target;
    };

    // BootScene runs first and transitions to MenuScene. Wait a tick to be safe.
    if (game.isBooted) swap();
    else game.events.once(Phaser.Core.Events.READY, swap);
  }, [currentScreen]);

  return <div ref={containerRef} className="absolute inset-0 z-0" aria-hidden />;
}
