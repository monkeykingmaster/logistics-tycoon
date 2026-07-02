import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Bell, Calendar, Truck, Users, Zap } from 'lucide-react';
import { useGameStore } from '@/store/gameStore';
import { cn } from '@/lib/utils';

interface FeedItem {
  id: string;
  icon: React.ReactNode;
  text: string;
  color: 'red' | 'orange' | 'blue';
  onClick: () => void;
}

interface Props {
  onOpenAlerts: () => void;
  onOpenContracts: () => void;
  onOpenFleet: () => void;
  onOpenHR: () => void;
}

const DUE_SOON_HOURS = 48;

const COLOR_CLASS: Record<FeedItem['color'], string> = {
  red: 'border-brand-red/30 bg-brand-red/5 text-brand-red hover:bg-brand-red/10',
  orange:
    'border-brand-orange/30 bg-brand-orange/10 text-brand-orange hover:bg-brand-orange/20',
  blue: 'border-brand-blue/20 bg-white/80 text-brand-blue hover:bg-white',
};

export function DailyAlertFeed({ onOpenAlerts, onOpenContracts, onOpenFleet, onOpenHR }: Props) {
  const { t } = useTranslation();
  const alerts = useGameStore((s) => s.alerts);
  const salesContracts = useGameStore((s) => s.salesContracts);
  const activeEffects = useGameStore((s) => s.activeEffects);
  const employees = useGameStore((s) => s.employees);
  const vehicles = useGameStore((s) => s.vehicles);
  const shipments = useGameStore((s) => s.shipments);
  const gameDate = useGameStore((s) => s.gameDate);

  const items = useMemo<FeedItem[]>(() => {
    const out: FeedItem[] = [];

    // Contract due in <48 game hours
    const cutoff = gameDate.getTime() + DUE_SOON_HOURS * 60 * 60 * 1000;
    const dueSoon = salesContracts.filter(
      (c) =>
        c.status === 'accepted' &&
        c.fulfillDeadline &&
        new Date(c.fulfillDeadline).getTime() <= cutoff,
    );
    if (dueSoon.length > 0) {
      out.push({
        id: 'contracts-due',
        icon: <Calendar className="h-3.5 w-3.5" />,
        text: t('feed.contractsDueSoon', { count: dueSoon.length }),
        color: 'red',
        onClick: onOpenContracts,
      });
    }

    // SS-low alerts
    const ssLow = alerts.filter((a) => a.kind === 'belowSS');
    if (ssLow.length > 0) {
      out.push({
        id: 'ss-low',
        icon: <Bell className="h-3.5 w-3.5" />,
        text: t('feed.ssLow', { count: ssLow.length }),
        color: 'orange',
        onClick: onOpenAlerts,
      });
    }

    // No drivers free while accepted contracts exist
    const drivers = employees.filter((e) => e.role === 'driver').length;
    const inflightOutbound = shipments.filter(
      (sh) => sh.status === 'in-transit' && sh.purpose !== 'procurement',
    ).length;
    const freeDrivers = Math.max(0, drivers - inflightOutbound);
    const hasAcceptedContracts = salesContracts.some((c) => c.status === 'accepted');
    if (freeDrivers === 0 && hasAcceptedContracts) {
      out.push({
        id: 'no-driver',
        icon: <Users className="h-3.5 w-3.5" />,
        text: t('feed.noDriver'),
        color: 'red',
        onClick: onOpenHR,
      });
    }

    // Vehicle in poor condition
    const broken = vehicles.filter((v) => v.conditionPct < 30 && v.status !== 'enroute');
    if (broken.length > 0) {
      out.push({
        id: 'vehicle-broken',
        icon: <Truck className="h-3.5 w-3.5" />,
        text: t('feed.vehicleBroken', { count: broken.length }),
        color: 'orange',
        onClick: onOpenFleet,
      });
    }

    // Active event effects
    if (activeEffects.length > 0) {
      out.push({
        id: 'event-active',
        icon: <Zap className="h-3.5 w-3.5" />,
        text: t('feed.eventsActive', { count: activeEffects.length }),
        color: 'blue',
        onClick: onOpenAlerts,
      });
    }

    return out.slice(0, 4);
  }, [
    alerts,
    salesContracts,
    activeEffects,
    employees,
    vehicles,
    shipments,
    gameDate,
    t,
    onOpenAlerts,
    onOpenContracts,
    onOpenFleet,
    onOpenHR,
  ]);

  if (items.length === 0) return null;

  return (
    <div
      data-tutorial="daily-alert-feed"
      className="pointer-events-auto fixed left-1/2 top-[128px] z-20 flex max-w-[min(96vw,1100px)] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 px-2"
    >
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={it.onClick}
          className={cn(
            'flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium shadow-sm transition',
            COLOR_CLASS[it.color],
          )}
        >
          {it.icon}
          <span>{it.text}</span>
        </button>
      ))}
      {items.length > 0 && (
        <AlertTriangle className="hidden h-3 w-3 text-brand-blue/30 sm:block" />
      )}
    </div>
  );
}
