import { TRANSPORT_MODES } from '@/data/transportModes';
import { getTotalCapacity } from '@/core/warehouse/capacity';
import type { GameState, Product, Supplier } from '@/core/types';

export interface EOQInputs {
  /** D — annual demand, units/year */
  annualDemand: number;
  /** S — ordering cost, ₽/order */
  orderingCost: number;
  /** H — holding cost per unit per year, ₽/unit/year */
  holdingCostPerUnit: number;
}

export interface EOQResult {
  optimalQuantity: number;
  ordersPerYear: number;
  totalAnnualCost: number;
  cycleDays: number;
  workingSteps: string[];
}

export function calculateEOQ(inputs: EOQInputs): EOQResult {
  const D = Math.max(1, inputs.annualDemand);
  const S = Math.max(0, inputs.orderingCost);
  const H = Math.max(1, inputs.holdingCostPerUnit);
  const Q = Math.sqrt((2 * D * S) / H);
  const ordersPerYear = D / Q;
  const totalAnnualCost = ordersPerYear * S + (Q / 2) * H;
  const cycleDays = (Q / D) * 365;
  return {
    optimalQuantity: Math.max(1, Math.round(Q)),
    ordersPerYear,
    totalAnnualCost,
    cycleDays,
    workingSteps: [
      `D (годовой спрос) = ${D.toFixed(0)} ед/год`,
      `S (стоимость заказа) = ${S.toFixed(0)} ₽/заказ`,
      `H (стоимость хранения) = ${H.toFixed(0)} ₽/ед/год`,
      `Q* = √(2·D·S/H) = √(2·${D.toFixed(0)}·${S.toFixed(0)}/${H.toFixed(0)})`,
      `Q* = √(${((2 * D * S) / H).toFixed(0)}) ≈ ${Q.toFixed(1)}`,
      `Округляем: Q* ≈ ${Math.round(Q)} ед`,
      `Заказов в год: D/Q ≈ ${ordersPerYear.toFixed(1)}`,
      `Цикл между заказами: ≈ ${cycleDays.toFixed(1)} дн`,
      `Годовые издержки заказа+хранения ≈ ${totalAnnualCost.toFixed(0)} ₽`,
    ],
  };
}

function daysBetween(aIso: string, bIso: string): number {
  return (new Date(bIso).getTime() - new Date(aIso).getTime()) / (24 * 60 * 60 * 1000);
}

/**
 * Auto-fill EOQ inputs from current game state.
 * - D: extrapolate last 90 days of sales for this product to a year.
 * - S: truck fixed cost (placeholder for per-order overhead).
 * - H: share of yearly warehouse rent per stored unit.
 *
 * `warehouseId` selects which warehouse's rent / capacity feeds H. Defaults
 * to the active warehouse, falling back to warehouses[0] for legacy callers.
 */
export function estimateEOQInputsForProduct(
  state: GameState,
  product: Product,
  _supplier: Supplier,
  warehouseId?: string,
): EOQInputs {
  const now = state.gameDate.toISOString();
  const recent = state.salesHistory.filter(
    (s) => s.productId === product.id && daysBetween(s.date, now) < 90,
  );
  const totalRecent = recent.reduce((sum, s) => sum + s.quantity, 0);
  const annualDemand = Math.max(1, totalRecent * (365 / 90));

  const orderingCost = TRANSPORT_MODES.truck.fixedCost; // 5 000 ₽
  const targetId = warehouseId ?? state.activeWarehouseId;
  const warehouse =
    state.warehouses.find((w) => w.id === targetId) ?? state.warehouses[0];
  // Rent share per unit per year
  let rentSharePerUnit = 1;
  if (warehouse) {
    const annualRent = warehouse.monthlyRent * 12;
    const totalCapacityPallets = Math.max(1, getTotalCapacity(warehouse));
    rentSharePerUnit = annualRent / totalCapacityPallets / product.unitsPerPallet;
  }
  // Cost of capital: 15% annual on the average inventory value
  // — frozen money in inventory has an opportunity cost.
  const COST_OF_CAPITAL_RATE = 0.15;
  const costOfCapital = product.basePrice * COST_OF_CAPITAL_RATE;
  const holdingCostPerUnit = Math.max(1, Math.round(rentSharePerUnit + costOfCapital));
  return { annualDemand, orderingCost, holdingCostPerUnit };
}
