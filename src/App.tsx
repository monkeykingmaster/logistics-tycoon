import { PhaserGame } from '@/game/PhaserGame';
import { MainMenu } from '@/ui/screens/MainMenu';
import { GameScreen } from '@/ui/screens/GameScreen';
import { TeacherCabinet } from '@/ui/screens/TeacherCabinet';
import { useGameStore } from '@/store/gameStore';

export default function App() {
  const screen = useGameStore((s) => s.currentScreen);

  if (screen === 'menu') {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <PhaserGame />
        <MainMenu />
      </div>
    );
  }

  if (screen === 'game') return <GameScreen />;
  return <TeacherCabinet />;
}
