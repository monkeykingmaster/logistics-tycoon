import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/ui/components/alert-dialog';
import { Button } from '@/ui/components/button';
import { Card } from '@/ui/components/card';
import { Badge } from '@/ui/components/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { useGameStore } from '@/store/gameStore';
import { findCity } from '@/data/cities';
import { findRoute } from '@/data/routes';
import { getProduct } from '@/data/products';
import { SUPPLIERS } from '@/data/suppliers';
import { TRANSPORT_ICONS } from '@/data/transportModes';
import { formatMoney, formatGameDateShort } from '@/lib/format';
import { cancelOfferedDelta, failDelta } from '@/core/reputation/reputation';
import { getUnlockedSupplierIds } from '@/core/unlocks/unlocks';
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
          <DialogTitle>{t('contracts.title')}</DialogTitle>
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
  // D.1: feasibility data — total stock across warehouses + nearest supplier lead.
  const totalStock = useGameStore((s) =>
    s.warehouses.reduce((sum, w) => {
      const inv = w.inventory.find((i) => i.productId === contract.productId);
      return sum + (inv?.quantity ?? 0);
    }, 0),
  );
  const nearestSupplierLead = useGameStore((s) => {
    const unlocked = getUnlockedSupplierIds(s);
    const allowed = unlocked === null ? null : new Set(unlocked);
    const candidates = SUPPLIERS.filter((sup) =>
      sup.productIds.includes(contract.productId)
      && (allowed === null || allowed.has(sup.id))
    );
    if (candidates.length === 0) return null;
    return Math.min(...candidates.map((sup) => sup.leadTimeDays));
  });
  const [mode, setMode] = useState<TransportModeType>('truck');
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const isAccepted = contract.status === 'accepted';
  const cancelPenalty = isAccepted ? Math.round(contract.penaltyForFailure * 0.5) : 0;
  const cancelRepDelta = isAccepted ? failDelta(contract.penaltyForFailure) : cancelOfferedDelta();

  if (!product || !city) return null;
  const riskBucket = city.riskLevel < 0.18 ? '🟢' : city.riskLevel < 0.32 ? '🟡' : '🔴';

  const route = wh ? findRoute(wh.city, city.id) : undefined;
  const modesAvailable = route?.availableModes ?? [];
  const effMode = modesAvailable.includes(mode) ? mode : modesAvailable[0];

  return (
    <Card
      className={
        contract.isOnboarding
          ? 'p-3 border-brand-blue/40 bg-brand-blue/5 ring-1 ring-brand-blue/30'
          : contract.isUrgent
            ? 'p-3 border-brand-red/40 bg-brand-red/5 ring-1 ring-brand-red/30'
            : contract.isPremium
              ? 'p-3 border-amber-300 bg-amber-50/40 ring-1 ring-amber-200'
              : 'p-3'
      }
    >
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
        <div className="flex flex-col items-end gap-1">
          {contract.isOnboarding && (
            <Badge className="bg-brand-blue/15 text-brand-blue text-[10px]">
              🎓 {t('contracts.onboarding')}
            </Badge>
          )}
          {contract.isUrgent && (
            <Badge className="bg-brand-red/15 text-brand-red text-[10px]">
              ❗ {t('contracts.urgent')}
            </Badge>
          )}
          {contract.isPremium && (
            <Badge className="bg-amber-100 text-amber-700 text-[10px]">
              ⭐ {t('contracts.premium')}
            </Badge>
          )}
          <Badge variant="outline" className="text-[10px]">
            {product.category}
          </Badge>
        </div>
      </div>
      <div className="mt-2 text-sm text-brand-blue">
        {formatMoney(contract.pricePerUnit)} / шт ={' '}
        <span className="font-bold text-brand-green">{formatMoney(contract.totalRevenue)}</span>
      </div>
      <div className="mt-1 text-[11px] text-brand-blue/60">
        {t('contracts.penalty', { amount: formatMoney(contract.penaltyForFailure) })}
      </div>
      {contract.status === 'available' && (
        <>
          <div className="mt-1 text-[11px] text-brand-blue/60">
            {t('contracts.acceptIn', {
              date: formatGameDateShort(new Date(contract.acceptDeadline)),
            })}
          </div>
          <FeasibilityBadge
            need={contract.quantity}
            stock={totalStock}
            supplierLead={nearestSupplierLead}
            deadlineDays={contract.fulfillDays}
          />
        </>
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
              onClick={() => setConfirmCancelOpen(true)}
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
            <Button size="sm" variant="outline" onClick={() => setConfirmCancelOpen(true)}>
              {t('contracts.cancel')}
            </Button>
          </>
        )}

        <AlertDialog open={confirmCancelOpen} onOpenChange={setConfirmCancelOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {isAccepted ? t('contracts.confirmCancelAcceptedTitle') : t('contracts.confirmCancelOfferedTitle')}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {isAccepted
                  ? t('contracts.confirmCancelAccepted', {
                      penalty: formatMoney(cancelPenalty),
                      rep: cancelRepDelta,
                    })
                  : t('contracts.confirmCancelOffered', { rep: cancelRepDelta })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  cancelContract(contract.id);
                  setConfirmCancelOpen(false);
                }}
              >
                {t('contracts.confirmCancelAction')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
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

/**
 * D.1: shows whether the player can realistically fulfill this contract.
 *   🟢 — enough stock on hand
 *   🟡 — need to buy, but a supplier can deliver before deadline
 *   🔴 — must have pre-stocked; supplier lead exceeds the fulfill window
 */
function FeasibilityBadge({
  need,
  stock,
  supplierLead,
  deadlineDays,
}: {
  need: number;
  stock: number;
  supplierLead: number | null;
  deadlineDays: number;
}) {
  const { t } = useTranslation();
  let verdict: 'haveStock' | 'canBuy' | 'mustStock' | 'noSupplier';
  if (stock >= need) verdict = 'haveStock';
  else if (supplierLead === null) verdict = 'noSupplier';
  else if (supplierLead + 1 <= deadlineDays) verdict = 'canBuy';
  else verdict = 'mustStock';
  const cls =
    verdict === 'haveStock'
      ? 'bg-brand-green/15 border-brand-green/40 text-brand-green'
      : verdict === 'canBuy'
        ? 'bg-amber-100 border-amber-300 text-amber-800'
        : 'bg-brand-red/15 border-brand-red/40 text-brand-red';
  const icon =
    verdict === 'haveStock' ? '🟢' : verdict === 'canBuy' ? '🟡' : '🔴';
  return (
    <div className={`mt-2 rounded-md border px-2 py-1 text-[11px] ${cls}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">
          {icon} {t(`contracts.feasibility.${verdict}`)}
        </span>
        <span className="tabular-nums">
          {t('contracts.feasibility.stockNeed', { stock, need })}
        </span>
      </div>
      <div className="mt-0.5 text-[10px] opacity-80">
        {supplierLead !== null
          ? t('contracts.feasibility.supplierLead', { lead: supplierLead, deadline: deadlineDays })
          : t('contracts.feasibility.noSupplierShort', { deadline: deadlineDays })}
      </div>
    </div>
  );
}
