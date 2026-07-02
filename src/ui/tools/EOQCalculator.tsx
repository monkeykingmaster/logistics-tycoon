import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Card,
} from '@/ui/components/card';
import { Button } from '@/ui/components/button';
import { Badge } from '@/ui/components/badge';
import { useGameStore } from '@/store/gameStore';
import { PRODUCTS, getProduct } from '@/data/products';
import { SUPPLIERS, getSupplier } from '@/data/suppliers';
import { calculateEOQ, estimateEOQInputsForProduct } from '@/core/economy/eoq';
import { formatMoney } from '@/lib/format';

interface Props {
  onApply?: (params: { supplierId: string; productId: string; quantity: number }) => void;
}

export function EOQCalculator({ onApply }: Props) {
  const { t } = useTranslation();
  const warehouses = useGameStore((s) => s.warehouses);
  const activeWarehouseId = useGameStore((s) => s.activeWarehouseId);

  const [productId, setProductId] = useState(PRODUCTS[0]!.id);
  const eligibleSuppliers = useMemo(
    () => SUPPLIERS.filter((s) => s.productIds.includes(productId)),
    [productId],
  );
  const [supplierId, setSupplierId] = useState(eligibleSuppliers[0]?.id ?? SUPPLIERS[0]!.id);
  const [warehouseId, setWarehouseId] = useState(activeWarehouseId);
  const [D, setD] = useState(1000);
  const [S, setS] = useState(5000);
  const [H, setH] = useState(50);
  const [showSteps, setShowSteps] = useState(false);

  const product = getProduct(productId);
  const supplier = getSupplier(supplierId);

  const markToolUsed = useGameStore((s) => s.markToolUsed);

  const handleAutoFill = () => {
    if (!product || !supplier) return;
    const inp = estimateEOQInputsForProduct(
      useGameStore.getState(),
      product,
      supplier,
      warehouseId,
    );
    setD(Math.round(inp.annualDemand));
    setS(Math.round(inp.orderingCost));
    setH(Math.round(inp.holdingCostPerUnit));
    markToolUsed('eoq');
  };

  const result = useMemo(
    () =>
      calculateEOQ({
        annualDemand: D,
        orderingCost: S,
        holdingCostPerUnit: H,
      }),
    [D, S, H],
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-brand-blue/70">{t('tools.common.product')}</span>
          <select
            value={productId}
            onChange={(e) => {
              setProductId(e.target.value);
              const newProduct = getProduct(e.target.value);
              if (newProduct) {
                const elig = SUPPLIERS.filter((s) => s.productIds.includes(e.target.value));
                if (elig.length > 0) setSupplierId(elig[0]!.id);
              }
            }}
            className="rounded-md border border-brand-blue/20 bg-white px-2 py-1.5 text-sm"
          >
            {PRODUCTS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.emoji} {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-brand-blue/70">{t('tools.common.supplier')}</span>
          <select
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            className="rounded-md border border-brand-blue/20 bg-white px-2 py-1.5 text-sm"
          >
            {eligibleSuppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {warehouses.length > 1 && (
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-brand-blue/70">{t('tools.common.warehouse')}</span>
          <select
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
            className="rounded-md border border-brand-blue/20 bg-white px-2 py-1.5 text-sm"
          >
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
      )}

      <Button size="sm" variant="outline" onClick={handleAutoFill}>
        {t('tools.common.autoFill')}
      </Button>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <NumberField label={t('tools.eoqUi.Dlabel')} value={D} onChange={setD} />
        <NumberField label={t('tools.eoqUi.Slabel')} value={S} onChange={setS} />
        <NumberField label={t('tools.eoqUi.Hlabel')} value={H} onChange={setH} />
      </div>

      <Card className="border-brand-orange/30 bg-brand-orange/5 p-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-blue/60">
          {t('tools.eoqUi.resultTitle')}
        </div>
        <div className="mt-1 text-3xl font-bold tabular-nums text-brand-orange">
          {result.optimalQuantity} ед
        </div>
        <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-brand-blue/70">
          <Badge variant="secondary">{t('tools.eoqUi.orderingPerYear', { n: result.ordersPerYear.toFixed(1) })}</Badge>
          <Badge variant="secondary">{t('tools.eoqUi.cycle', { days: result.cycleDays.toFixed(1) })}</Badge>
          <Badge variant="secondary">{t('tools.eoqUi.annualCost', { amount: formatMoney(result.totalAnnualCost) })}</Badge>
        </div>
      </Card>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => setShowSteps((v) => !v)}
        className="text-xs"
      >
        {showSteps ? t('tools.common.hideSteps') : t('tools.common.showSteps')}
      </Button>
      {showSteps && (
        <ol className="space-y-1 rounded-md border border-brand-blue/10 bg-brand-cream/40 p-3 font-mono text-[11px] text-brand-blue">
          {result.workingSteps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      )}

      {onApply && (
        <Button
          onClick={() => {
            markToolUsed('eoq');
            onApply({ productId, supplierId, quantity: result.optimalQuantity });
          }}
        >
          {t('tools.eoqUi.applyToProcurement')}
        </Button>
      )}
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs">
      <span className="text-brand-blue/70">{label}</span>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className="rounded-md border border-brand-blue/20 bg-white px-2 py-1.5 text-sm tabular-nums focus:border-brand-orange focus:outline-none"
      />
    </label>
  );
}
