import { PhaserGame } from '@/game/PhaserGame';
import { MainMenu } from '@/ui/screens/MainMenu';
import { GameScreen } from '@/ui/screens/GameScreen';
import { TeacherCabinet } from '@/ui/screens/TeacherCabinet';
import { ToastContainer } from '@/ui/components/ToastContainer';
import { useGameStore } from '@/store/gameStore';

export default function App() {
  const screen = useGameStore((s) => s.currentScreen);

  return (
    <div className="relative h-full min-h-screen w-full overflow-hidden bg-brand-cream">
      {/* Phaser canvas stays mounted across menu↔game transitions; we just
          switch the active scene from PhaserGame.tsx. */}
      <PhaserGame />

      {screen === 'menu' && <MainMenu />}
      {screen === 'game' && <GameScreen />}
      {screen === 'teacher' && <TeacherCabinet />}

      <ToastContainer />
    </div>
  );
}
