import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Button } from '@/ui/components/button';
import { Card } from '@/ui/components/card';
import { Badge } from '@/ui/components/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { useGameStore } from '@/store/gameStore';
import { findCity } from '@/data/cities';
import { findRoute } from '@/data/routes';
import { getProduct } from '@/data/products';
import { TRANSPORT_ICONS } from '@/data/transportModes';
import { formatMoney, formatGameDateShort } from '@/lib/format';
import type { ContractStatus, SalesContract, TransportModeType } from '@/core/types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const TABS: Array<{ key: ContractStatus | 'fulfilledOrFailed'; labelKey: string }> = [
  { key: 'available', labelKey: 'contracts.available' },
  { key: 'accepted', labelKey: 'contracts.accepted' },
  { key: 'fulfilledOrFailed', labelKey: 'contracts.fulfilled' },
];

function matchesTab(c: SalesContract, key: (typeof TABS)[number]['key']) {
  if (key === 'fulfilledOrFailed') {
    return c.status === 'fulfilled' || c.status === 'failed' || c.status === 'expired';
  }
  return c.status === key;
}

export function ContractsPanel({ open, onOpenChange }: Props) {
  const { t } = useTranslation();
  const contracts = useGameStore((s) => s.salesContracts);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>{t('contracts.title')}</span>
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="available" className="w-full">
          <TabsList>
            {TABS.map((tab) => {
              const count = contracts.filter((c) => matchesTab(c, tab.key)).length;
              return (
                <TabsTrigger key={tab.key} value={tab.key} className="text-xs">
                  {t(tab.labelKey)} {count > 0 && <span className="ml-1 text-brand-blue/50">({count})</span>}
                </TabsTrigger>
              );
            })}
          </TabsList>
          {TABS.map((tab) => (
            <TabsContent key={tab.key} value={tab.key} className="mt-4">
              <ContractList contracts={contracts.filter((c) => matchesTab(c, tab.key))} />
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function ContractList({ contracts }: { contracts: SalesContract[] }) {
  const { t } = useTranslation();
  if (contracts.length === 0) {
    return <p className="text-sm text-brand-blue/60">{t('contracts.empty')}</p>;
  }
  return (
    <div className="grid max-h-[60vh] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
      {contracts.map((c) => (
        <ContractCard key={c.id} contract={c} />
      ))}
    </div>
  );
}

function ContractCard({ contract }: { contract: SalesContract }) {
  const { t } = useTranslation();
  const product = getProduct(contract.productId);
  const city = findCity(contract.cityId);
  const acceptContract = useGameStore((s) => s.acceptSalesContract);
  const cancelContract = useGameStore((s) => s.cancelSalesContract);
  const fulfillContract = useGameStore((s) => s.fulfillContract);
  const wh = useGameStore((s) => s.warehouses.find((w) => w.id === s.activeWarehouseId));
  const [mode, setMode] = useState<TransportModeType>('truck');

  if (!product || !city) return null;
  const riskBucket = city.riskLevel < 0.18 ? '🟢' : city.riskLevel < 0.32 ? '🟡' : '🔴';

  const route = wh ? findRoute(wh.city, city.id) : undefined;
  const modesAvailable = route?.availableModes ?? [];
  const effMode = modesAvailable.includes(mode) ? mode : modesAvailable[0];

  return (
    <Card className="p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xl">{product.emoji}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-brand-blue">
                {product.name} × {contract.quantity}
              </div>
              <div className="text-xs text-brand-blue/70">
                {riskBucket} {city.name}
              </div>
            </div>
          </div>
        </div>
        <Badge variant="outline" className="text-[10px]">
          {product.category}
        </Badge>
      </div>
      <div className="mt-2 text-sm text-brand-blue">
        {formatMoney(contract.pricePerUnit)} / шт ={' '}
        <span className="font-bold text-brand-green">{formatMoney(contract.totalRevenue)}</span>
      </div>
      <div className="mt-1 text-[11px] text-brand-blue/60">
        {t('contracts.penalty', { amount: formatMoney(contract.penaltyForFailure) })}
      </div>
      {contract.status === 'available' && (
        <div className="mt-1 text-[11px] text-brand-blue/60">
          {t('contracts.acceptIn', {
            date: formatGameDateShort(new Date(contract.acceptDeadline)),
          })}
        </div>
      )}
      {contract.status === 'accepted' && contract.fulfillDeadline && (
        <div className="mt-1 text-[11px] text-brand-orange">
          {t('contracts.deadline', {
            date: formatGameDateShort(new Date(contract.fulfillDeadline)),
          })}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {contract.status === 'available' && (
          <>
            <Button size="sm" className="flex-1" onClick={() => acceptContract(contract.id)}>
              {t('contracts.accept')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => cancelContract(contract.id)}
            >
              {t('contracts.cancel')}
            </Button>
          </>
        )}
        {contract.status === 'accepted' && (
          <>
            <select
              value={effMode}
              onChange={(e) => setMode(e.target.value as TransportModeType)}
              className="rounded-md border border-brand-blue/20 bg-white px-2 py-1 text-xs"
            >
              {modesAvailable.map((m) => (
                <option key={m} value={m}>
                  {TRANSPORT_ICONS[m]} {m}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              className="flex-1"
              disabled={!wh || !effMode}
              onClick={() => wh && effMode && fulfillContract(contract.id, wh.id, effMode)}
            >
              {t('contracts.fulfill')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => cancelContract(contract.id)}>
              {t('contracts.cancel')}
            </Button>
          </>
        )}
        {(contract.status === 'fulfilled' ||
          contract.status === 'failed' ||
          contract.status === 'expired') && (
          <Badge
            variant="secondary"
            className={
              contract.status === 'fulfilled'
                ? 'bg-brand-green/15 text-brand-green'
                : 'bg-brand-red/15 text-brand-red'
            }
          >
            {contract.status}
          </Badge>
        )}
      </div>
    </Card>
  );
}
