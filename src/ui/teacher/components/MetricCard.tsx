import type { ReactNode } from 'react';
import { Card } from '@/ui/components/card';
import { cn } from '@/lib/utils';

interface Props {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  trend?: { direction: 'up' | 'down' | 'flat'; label: string };
  className?: string;
}

export function MetricCard({ icon, label, value, hint, trend, className }: Props) {
  return (
    <Card
      className={cn(
        'p-4 transition-transform hover:scale-[1.02] hover:shadow-md',
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <div className="text-3xl">{icon}</div>
        {trend && (
          <span
            className={cn(
              'text-[11px] font-semibold',
              trend.direction === 'up'
                ? 'text-brand-green'
                : trend.direction === 'down'
                  ? 'text-brand-red'
                  : 'text-brand-blue/60',
            )}
          >
            {trend.direction === 'up' ? '↑' : trend.direction === 'down' ? '↓' : '→'}{' '}
            {trend.label}
          </span>
        )}
      </div>
      <div className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-brand-blue/60">
        {label}
      </div>
      <div className="mt-1 text-3xl font-bold tabular-nums text-brand-blue">{value}</div>
      {hint && <div className="mt-1 text-xs text-brand-blue/60">{hint}</div>}
    </Card>
  );
}
