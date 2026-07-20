import { SplitType, ExpenseSplit, GroupMember } from '@/types';

export interface SplitInput {
  user_id: string;
  value: number; // exact amount, percentage, or share count
}

export function calculateSplits(
  totalAmount: number,
  splitType: SplitType,
  selectedMemberIds: string[],
  customInputs: Record<string, number> // user_id -> input value
): { splits: ExpenseSplit[]; isValid: boolean; errorMessage?: string } {
  if (!selectedMemberIds.length || totalAmount <= 0) {
    return { splits: [], isValid: false, errorMessage: 'Select at least one member and enter a valid amount.' };
  }

  const splits: ExpenseSplit[] = [];

  if (splitType === 'equal') {
    const perPerson = Math.floor((totalAmount / selectedMemberIds.length) * 100) / 100;
    const remainder = Math.round((totalAmount - perPerson * selectedMemberIds.length) * 100) / 100;

    selectedMemberIds.forEach((id, index) => {
      // Add remainder cents to first member
      const owed = index === 0 ? perPerson + remainder : perPerson;
      splits.push({ user_id: id, amount_owed: owed });
    });

    return { splits, isValid: true };
  }

  if (splitType === 'exact') {
    let sumExact = 0;
    selectedMemberIds.forEach((id) => {
      const val = Number(customInputs[id] || 0);
      sumExact += val;
      splits.push({ user_id: id, amount_owed: val });
    });

    sumExact = Math.round(sumExact * 100) / 100;
    const diff = Math.round((totalAmount - sumExact) * 100) / 100;

    if (Math.abs(diff) > 0.05) {
      return {
        splits,
        isValid: false,
        errorMessage: `Exact amounts sum to ${sumExact}, but expense total is ${totalAmount} (${diff > 0 ? `${diff} remaining` : `${Math.abs(diff)} over`}).`,
      };
    }

    return { splits, isValid: true };
  }

  if (splitType === 'percentage') {
    let sumPct = 0;
    selectedMemberIds.forEach((id) => {
      const pct = Number(customInputs[id] || 0);
      sumPct += pct;
      const owed = Math.round(((totalAmount * pct) / 100) * 100) / 100;
      splits.push({ user_id: id, amount_owed: owed });
    });

    sumPct = Math.round(sumPct * 100) / 100;

    if (Math.abs(100 - sumPct) > 0.1) {
      return {
        splits,
        isValid: false,
        errorMessage: `Percentages sum to ${sumPct}%. Must equal 100%.`,
      };
    }

    return { splits, isValid: true };
  }

  if (splitType === 'shares') {
    let totalShares = 0;
    selectedMemberIds.forEach((id) => {
      const share = Number(customInputs[id] || 1);
      totalShares += share;
    });

    if (totalShares <= 0) {
      return { splits: [], isValid: false, errorMessage: 'Total shares must be greater than 0.' };
    }

    selectedMemberIds.forEach((id) => {
      const share = Number(customInputs[id] || 1);
      const owed = Math.round(((totalAmount * share) / totalShares) * 100) / 100;
      splits.push({ user_id: id, amount_owed: owed });
    });

    return { splits, isValid: true };
  }

  return { splits: [], isValid: false, errorMessage: 'Invalid split mode.' };
}
