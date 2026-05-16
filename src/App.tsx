import { useEffect, useRef, useState } from 'react';
import { PhaserGame } from '@/game/PhaserGame';
import { MainMenu } from '@/ui/screens/MainMenu';
import { GameScreen } from '@/ui/screens/GameScreen';
import { TeacherCabinet } from '@/ui/screens/TeacherCabinet';
import { ToastContainer } from '@/ui/components/ToastContainer';
import { LoadingScreen } from '@/ui/loading/LoadingScreen';
import { useGameStore } from '@/store/gameStore';
import type { Screen } from '@/core/types';

const LOADING_MIN_MS = 1500;

export default function App() {
  const screen = useGameStore((s) => s.currentScreen);
  const [loadingVisible, setLoadingVisible] = useState(false);
  const previousScreen = useRef<Screen>(screen);

  // Show LoadingScreen on menu↔game / game↔teacher transitions.
  useEffect(() => {
    const prev = previousScreen.current;
    if (prev !== screen) {
      // Only show loading on meaningful transitions, not first paint
      if (prev !== screen) {
        setLoadingVisible(true);
        const start = Date.now();
        const t = setTimeout(() => {
          const elapsed = Date.now() - start;
          const remaining = Math.max(0, LOADING_MIN_MS - elapsed);
          setTimeout(() => setLoadingVisible(false), remaining);
        }, 0);
        previousScreen.current = screen;
        return () => clearTimeout(t);
      }
    }
  }, [screen]);

  return (
    <div className="relative h-full min-h-screen w-full overflow-hidden bg-brand-cream">
      <PhaserGame />

      {screen === 'menu' && <MainMenu />}
      {screen === 'game' && <GameScreen />}
      {screen === 'teacher' && <TeacherCabinet />}

      <ToastContainer />
      <LoadingScreen isVisible={loadingVisible} />
    </div>
  );
}
