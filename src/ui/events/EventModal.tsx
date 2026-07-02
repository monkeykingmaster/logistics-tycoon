import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
import { useGameStore } from '@/store/gameStore';
import { getEventTemplate } from '@/data/eventTemplates';
import { findCity } from '@/data/cities';
import { findRouteById } from '@/data/routes';
import type { EventEffect } from '@/core/types';
import { formatMoney } from '@/lib/format';

const CATEGORY_KEY: Record<string, string> = {
  natural: 'event.categoryNatural',
  political: 'event.categoryPolitical',
  operational: 'event.categoryOperational',
};

function affectedCityNames(eff: EventEffect): string[] {
  const names = new Set<string>();
  if (eff.target.routesToCity) {
    for (const cid of eff.target.routesToCity) {
      const c = findCity(cid);
      if (c) names.add(c.name);
    }
  }
  if (eff.target.ids) {
    for (const id of eff.target.ids) {
      const route = findRouteById(id);
      if (route) {
        const fromC = findCity(route.fromCityId);
        const toC = findCity(route.toCityId);
        if (fromC) names.add(fromC.name);
        if (toC) names.add(toC.name);
      }
    }
  }
  return [...names];
}

function describeStaticEffect(eff: EventEffect, t: (k: string) => string): string {
  const days = eff.durationDays > 0 ? `, ${eff.durationDays} дн` : '';
  switch (eff.type) {
    case 'price_increase':
      return `Цены ${eff.target.type === 'category' ? `(${eff.target.ids?.join(',')})` : eff.target.type === 'supplier' ? `(поставщик ${eff.target.ids?.join(',')})` : ''}: +${Math.round(eff.magnitude * 100)}%${days}`;
    case 'route_block': {
      const cities = affectedCityNames(eff);
      const where = cities.length > 0 ? ` (${cities.join(' ↔ ')})` : '';
      return `Маршрут заблокирован${where}${days}`;
    }
    case 'route_delay': {
      const cities = affectedCityNames(eff);
      const where = cities.length > 0 ? ` (${cities.join(' ↔ ')})` : '';
      return `Маршрут замедлен на +${Math.round(eff.magnitude * 100)}%${where}${days}`;
    }
    case 'supplier_delay':
      return `Поставщик: +${eff.magnitude} дн lead time${days}`;
    case 'reliability_drop':
      return `Надёжность −${Math.round(eff.magnitude * 100)}%${days}`;
    case 'capacity_loss': {
      const cities = affectedCityNames(eff);
      const where = cities.length > 0 ? ` (${cities.join(', ')})` : '';
      return `Вместимость склада −${Math.round(eff.magnitude * 100)}%${where}${days}`;
    }
    case 'demand_spike':
      return `Спрос ×${eff.magnitude.toFixed(1)}${days}`;
    case 'instant_cost':
      return `Разовый расход: ${formatMoney(eff.magnitude)}`;
    case 'instant_revenue':
      return `Разовый доход: +${formatMoney(eff.magnitude)}`;
    default:
      return t('event.noEffects');
  }
}

export function EventModal() {
  const { t } = useTranslation();
  const templateId = useGameStore((s) => s.pendingEventModal);
  const resolveEvent = useGameStore((s) => s.resolveEvent);
  const closeEventModal = useGameStore((s) => s.closeEventModal);
  const template = useMemo(() => (templateId ? getEventTemplate(templateId) : null), [templateId]);

  if (!template) return null;

  const isChoice = !!template.choices && template.choices.length > 0;

  return (
    <Dialog open onOpenChange={(o) => !o && !isChoice && closeEventModal()}>
      <DialogContent
        className="max-w-lg"
        onPointerDownOutside={(e) => isChoice && e.preventDefault()}
        onEscapeKeyDown={(e) => isChoice && e.preventDefault()}
      >
        <DialogHeader>
          <div className="mx-auto text-6xl">{template.emoji}</div>
          <DialogTitle className="text-center text-xl">{template.title}</DialogTitle>
          <DialogDescription className="text-center">
            <Badge variant="secondary">{t(CATEGORY_KEY[template.category] ?? '')}</Badge>
          </DialogDescription>
        </DialogHeader>

        <p className="text-sm leading-relaxed text-brand-blue">{template.description}</p>

        {!isChoice && template.effects.length > 0 && (
          <div className="rounded-md border border-brand-blue/10 bg-brand-cream/40 p-3">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-brand-blue/60">
              {t('event.effectsHeader')}
            </div>
            <ul className="space-y-1 text-sm text-brand-blue">
              {template.effects.map((eff, i) => (
                <li key={i}>• {describeStaticEffect(eff, t)}</li>
              ))}
            </ul>
          </div>
        )}

        {isChoice && (
          <div className="flex flex-col gap-2 pt-2">
            {template.choices!.map((choice) => (
              <Button
                key={choice.id}
                variant="outline"
                onClick={() => resolveEvent(template.id, choice.id)}
                className="h-auto justify-start whitespace-normal py-3 text-left"
              >
                <div>
                  <div className="font-semibold">{choice.label}</div>
                  <div className="mt-1 text-xs text-brand-blue/70">{choice.description}</div>
                </div>
              </Button>
            ))}
          </div>
        )}

        {!isChoice && (
          <DialogFooter>
            <Button onClick={closeEventModal}>{t('event.ok')}</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
