import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/ui/components/button';
import { Card } from '@/ui/components/card';
import { Badge } from '@/ui/components/badge';
import { useGameStore } from '@/store/gameStore';
import { PRODUCTS, getProduct } from '@/data/products';
import { SUPPLIERS, getSupplier } from '@/data/suppliers';
import {
  calculateSafetyStock,
  estimateDailyDemandStdDev,
  Z_VALUES,
} from '@/core/economy/safetyStock';

const LEVELS = Object.keys(Z_VALUES).map(Number).sort((a, b) => a - b);

export function SafetyStockCalculator() {
  const { t } = useTranslation();
  const markToolUsed = useGameStore((s) => s.markToolUsed);
  const [productId, setProductId] = useState(PRODUCTS[0]!.id);
  const [supplierId, setSupplierId] = useState(SUPPLIERS[0]!.id);
  const [sigma, setSigma] = useState(5);
  const [showSteps, setShowSteps] = useState(false);
  const [serviceLevel, setServiceLevel] = useState(95);

  const product = getProduct(productId);
  const supplier = getSupplier(supplierId);

  const eligibleSuppliers = useMemo(
    () => SUPPLIERS.filter((s) => s.productIds.includes(productId)),
    [productId],
  );

  const handleAutoFill = () => {
    if (!product) return;
    const std = estimateDailyDemandStdDev(useGameStore.getState(), product, 30);
    setSigma(Math.max(0.1, +std.toFixed(2)));
    markToolUsed('ss');
  };

  const L = supplier?.leadTimeDays ?? 3;
  const result = useMemo(
    () => calculateSafetyStock(serviceLevel, sigma, L),
    [serviceLevel, sigma, L],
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
              const elig = SUPPLIERS.filter((s) => s.productIds.includes(e.target.value));
              if (elig.length > 0) setSupplierId(elig[0]!.id);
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
                {s.name} ({s.leadTimeDays} дн)
              </option>
            ))}
          </select>
        </label>
      </div>

      <Button size="sm" variant="outline" onClick={handleAutoFill}>
        {t('tools.common.autoFill')}
      </Button>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-brand-blue/70">{t('tools.ssUi.sigma')}</span>
          <input
            type="number"
            min={0}
            step={0.1}
            value={sigma}
            onChange={(e) => setSigma(Math.max(0, Number(e.target.value) || 0))}
            className="rounded-md border border-brand-blue/20 bg-white px-2 py-1.5 text-sm tabular-nums focus:border-brand-orange focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-brand-blue/70">{t('tools.ssUi.L')}</span>
          <input
            type="number"
            min={0}
            value={L}
            readOnly
            className="rounded-md border border-brand-blue/20 bg-brand-cream/40 px-2 py-1.5 text-sm tabular-nums"
          />
        </label>
      </div>

      <div>
        <div className="mb-1 text-xs text-brand-blue/70">{t('tools.ssUi.service')}</div>
        <div className="flex gap-1">
          {LEVELS.map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setServiceLevel(lv)}
              className={`flex-1 rounded-md border px-2 py-1.5 text-xs font-semibold transition ${
                serviceLevel === lv
                  ? 'border-brand-orange bg-brand-orange/15 text-brand-orange'
                  : 'border-brand-blue/20 bg-white text-brand-blue/70 hover:bg-brand-cream/60'
              }`}
            >
              {lv}%
            </button>
          ))}
        </div>
      </div>

      <Card className="border-brand-orange/30 bg-brand-orange/5 p-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-blue/60">
          {t('tools.ssUi.result')}
        </div>
        <div className="mt-1 text-3xl font-bold tabular-nums text-brand-orange">
          {result.safetyStock} ед
        </div>
        <Badge variant="secondary" className="mt-2 text-[11px]">
          {t('tools.ssUi.explain', { z: result.zValue, sigma: result.demandStdDev.toFixed(2), L: result.leadTimeDays })}
        </Badge>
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
    </div>
  );
}
