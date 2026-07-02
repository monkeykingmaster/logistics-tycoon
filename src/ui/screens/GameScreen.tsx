import { useEffect, useState } from 'react';
import { HUD } from '@/ui/components/HUD';
import { PauseMenu } from '@/ui/components/PauseMenu';
import { GameOverModal } from '@/ui/components/GameOverModal';
import { BuildButton } from '@/ui/warehouse/BuildButton';
import { BuildSidebar } from '@/ui/warehouse/BuildSidebar';
import { CapacityBar } from '@/ui/warehouse/CapacityBar';
import { WarehouseLegend } from '@/ui/warehouse/WarehouseLegend';
import { ViewTabs } from '@/ui/map/ViewTabs';
import { CityModal } from '@/ui/map/CityModal';
import { RouteModal } from '@/ui/map/RouteModal';
import { ShipmentsList } from '@/ui/map/ShipmentsList';
import { TopBarButtons } from '@/ui/common/TopBarButtons';
import { DailyAlertFeed } from '@/ui/common/DailyAlertFeed';
import { ProcurementPanel } from '@/ui/procurement/ProcurementPanel';
import { ContractsPanel } from '@/ui/contracts/ContractsPanel';
import { InventoryPanel } from '@/ui/inventory/InventoryPanel';
import { HRPanel } from '@/ui/hr/HRPanel';
import { FleetPanel } from '@/ui/fleet/FleetPanel';
import { AlertsPanel } from '@/ui/alerts/AlertsPanel';
import { QuestWidget } from '@/ui/quests/QuestWidget';
import { ToolsPanel } from '@/ui/tools/ToolsPanel';
import { EventModal } from '@/ui/events/EventModal';
import { TutorialOverlay } from '@/ui/tutorial/TutorialOverlay';
import { Button } from '@/ui/components/button';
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
  const view = useGameStore((s) => s.activeView);
  const setView = useGameStore((s) => s.setActiveView);

  const [pauseOpen, setPauseOpen] = useState(false);
  const [procurementOpen, setProcurementOpen] = useState(false);
  const [contractsOpen, setContractsOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [hrOpen, setHrOpen] = useState(false);
  const [fleetOpen, setFleetOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const triggerEvent = useGameStore((s) => s.triggerEvent);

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
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      // Any open Radix dialog / alert-dialog short-circuits hotkeys so M/W/Space
      // don't accidentally fire while the user is interacting with a modal.
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      if (document.querySelector('[role="alertdialog"][data-state="open"]')) return;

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
        if (!buildActive && view === 'warehouse' && (status === 'playing' || status === 'paused')) {
          e.preventDefault();
          enterBuild();
          return;
        }
      }

      if (e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') {
        e.preventDefault();
        setView('map');
        return;
      }
      if (e.key === 'w' || e.key === 'W' || e.key === 'ц' || e.key === 'Ц') {
        e.preventDefault();
        setView('warehouse');
        return;
      }

      if (status !== 'playing' && status !== 'paused') return;
      if (buildActive) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePause();
        return;
      }
      const t2 = SPEED_HOTKEYS[e.key];
      if (t2) {
        e.preventDefault();
        setSpeed(t2);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status, setSpeed, togglePause, buildActive, enterBuild, exitBuild, view, setView]);

  const isWarehouse = view === 'warehouse';
  const isMap = view === 'map';

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <div className="pointer-events-auto">
        <HUD onMenuClick={() => setPauseOpen(true)} onAlertsClick={() => setAlertsOpen(true)} />
      </div>
      <ViewTabs />

      <DailyAlertFeed
        onOpenAlerts={() => setAlertsOpen(true)}
        onOpenContracts={() => setContractsOpen(true)}
        onOpenFleet={() => setFleetOpen(true)}
        onOpenHR={() => setHrOpen(true)}
      />

      <TopBarButtons
        onOpenProcurement={() => setProcurementOpen(true)}
        onOpenContracts={() => setContractsOpen(true)}
        onOpenInventory={() => setInventoryOpen(true)}
        onOpenTools={() => setToolsOpen(true)}
        onOpenHR={() => setHrOpen(true)}
        onOpenFleet={() => setFleetOpen(true)}
      />
      {import.meta.env.DEV && (
        <div className="pointer-events-auto fixed bottom-4 left-4 z-20">
          <Button size="sm" variant="outline" onClick={() => triggerEvent()} className="shadow-md">
            🎲 Dev: Случайное событие
          </Button>
        </div>
      )}

      {isWarehouse && (
        <>
          <BuildButton />
          <BuildSidebar />
          <CapacityBar />
          <WarehouseLegend onOpenProcurement={() => setProcurementOpen(true)} />
        </>
      )}

      {isMap && <ShipmentsList />}

      <CityModal />
      <RouteModal />
      <ProcurementPanel open={procurementOpen} onOpenChange={setProcurementOpen} />
      <ContractsPanel open={contractsOpen} onOpenChange={setContractsOpen} />
      <InventoryPanel open={inventoryOpen} onOpenChange={setInventoryOpen} />
      <HRPanel open={hrOpen} onOpenChange={setHrOpen} />
      <FleetPanel open={fleetOpen} onOpenChange={setFleetOpen} />
      <AlertsPanel
        open={alertsOpen}
        onOpenChange={setAlertsOpen}
        onOpenProcurement={() => {
          setAlertsOpen(false);
          setProcurementOpen(true);
        }}
      />
      <ToolsPanel
        open={toolsOpen}
        onOpenChange={setToolsOpen}
        onApplyEOQ={() => {
          setToolsOpen(false);
          setProcurementOpen(true);
        }}
      />
      <EventModal />
      <PauseMenu open={pauseOpen} onOpenChange={setPauseOpen} />
      <GameOverModal />
      <TutorialOverlay />
      <QuestWidget />
    </div>
  );
}
