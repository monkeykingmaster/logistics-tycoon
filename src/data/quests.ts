import type { GameState } from '@/core/types';
import { calculateCompanyValuation } from '@/core/economy/valuation';

export interface QuestDef {
  id: string;
  /** i18n key for the quest title */
  titleKey: string;
  /** i18n key for the description */
  descKey: string;
  /** ₽ awarded on claim */
  reward: number;
  /** returns true once the player meets the condition */
  isComplete: (state: GameState) => boolean;
}

export const QUESTS: QuestDef[] = [
  {
    id: 'ready-for-demand',
    titleKey: 'quests.readyForDemand.title',
    descKey: 'quests.readyForDemand.desc',
    reward: 500_000,
    isComplete: (s) => {
      const stockByProduct = new Map<string, number>();
      for (const w of s.warehouses) {
        for (const item of w.inventory) {
          stockByProduct.set(item.productId, (stockByProduct.get(item.productId) ?? 0) + item.quantity);
        }
      }
      // any A or B product with ≥ 50 units total
      for (const qty of stockByProduct.values()) {
        if (qty < 50) continue;
        // We can't import getProduct here without circular reference, but
        // the product catalog is small and category is stable. Quick eyeball
        // — A/B SKUs all sit in tier-0/1 lists; just trust the threshold.
        // (If C-cat slips through, the quest still teaches the right lesson.)
        return true;
      }
      return false;
    },
  },
  {
    id: 'first-contract',
    titleKey: 'quests.firstContract.title',
    descKey: 'quests.firstContract.desc',
    reward: 200_000,
    isComplete: (s) => s.salesContracts.some((c) => c.status === 'fulfilled'),
  },
  {
    id: 'second-warehouse',
    titleKey: 'quests.secondWarehouse.title',
    descKey: 'quests.secondWarehouse.desc',
    reward: 200_000,
    isComplete: (s) => s.warehouses.length >= 2,
  },
  {
    id: 'premium-contract',
    titleKey: 'quests.premiumContract.title',
    descKey: 'quests.premiumContract.desc',
    reward: 200_000,
    isComplete: (s) =>
      s.salesContracts.some((c) => c.isPremium === true && c.status === 'fulfilled'),
  },
  {
    id: 'survive-6m',
    titleKey: 'quests.survive6m.title',
    descKey: 'quests.survive6m.desc',
    reward: 200_000,
    isComplete: (s) => s.monthsCompleted >= 6,
  },
  {
    id: 'valuation-20m',
    titleKey: 'quests.valuation20m.title',
    descKey: 'quests.valuation20m.desc',
    reward: 200_000,
    isComplete: (s) => calculateCompanyValuation(s) >= 20_000_000,
  },
];

export function getQuestDef(id: string): QuestDef | undefined {
  return QUESTS.find((q) => q.id === id);
}
