import { Expense, Settlement, GroupMember, PairwiseBalance, SimplifiedDebt } from '@/types';

/**
 * Calculates net balance for every member in the group.
 * Positive balance = group owes them money (net creditor)
 * Negative balance = they owe the group money (net debtor)
 */
export function calculateMemberNetBalances(
  members: GroupMember[],
  expenses: Expense[],
  settlements: Settlement[]
): Record<string, number> {
  const netBalances: Record<string, number> = {};

  // Initialize net balance for all members to 0
  members.forEach((m) => {
    netBalances[m.user_id] = 0;
  });

  // Process expenses
  expenses.forEach((expense) => {
    // Add amounts paid by members
    if (Array.isArray(expense.paid_by)) {
      expense.paid_by.forEach((payer) => {
        if (netBalances[payer.user_id] !== undefined) {
          netBalances[payer.user_id] += Number(payer.amount || 0);
        }
      });
    }

    // Subtract amounts owed by members
    if (Array.isArray(expense.splits)) {
      expense.splits.forEach((split) => {
        if (netBalances[split.user_id] !== undefined) {
          netBalances[split.user_id] -= Number(split.amount_owed || 0);
        }
      });
    }
  });

  // Process settlements
  settlements.forEach((settlement) => {
    const amount = Number(settlement.amount || 0);
    // Paid by from_user -> increases from_user's net balance
    if (netBalances[settlement.from_user] !== undefined) {
      netBalances[settlement.from_user] += amount;
    }
    // Received by to_user -> decreases to_user's net balance
    if (netBalances[settlement.to_user] !== undefined) {
      netBalances[settlement.to_user] -= amount;
    }
  });

  // Round balances to 2 decimal places to avoid floating point inaccuracies
  Object.keys(netBalances).forEach((userId) => {
    netBalances[userId] = Math.round(netBalances[userId] * 100) / 100;
  });

  return netBalances;
}

/**
 * Group-level debt simplification algorithm (Greedy Minimum Cash Flow).
 * Reduces N pairwise debts to the minimum number of payments.
 */
export function calculateSimplifiedDebts(
  members: GroupMember[],
  expenses: Expense[],
  settlements: Settlement[]
): SimplifiedDebt[] {
  const netBalances = calculateMemberNetBalances(members, expenses, settlements);

  // Map user IDs to names for friendly output
  const userNameMap: Record<string, string> = {};
  members.forEach((m) => {
    userNameMap[m.user_id] = m.profile?.full_name || 'Group Member';
  });

  // Separate debtors and creditors
  const debtors: { user_id: string; amount: number }[] = [];
  const creditors: { user_id: string; amount: number }[] = [];

  Object.entries(netBalances).forEach(([userId, balance]) => {
    if (balance < -0.01) {
      debtors.push({ user_id: userId, amount: Math.abs(balance) });
    } else if (balance > 0.01) {
      creditors.push({ user_id: userId, amount: balance });
    }
  });

  // Sort descending by amount
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const simplified: SimplifiedDebt[] = [];

  let i = 0; // debtor index
  let j = 0; // creditor index

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];

    const settledAmount = Math.min(debtor.amount, creditor.amount);
    const roundedAmount = Math.round(settledAmount * 100) / 100;

    if (roundedAmount > 0) {
      simplified.push({
        from_user: debtor.user_id,
        from_name: userNameMap[debtor.user_id] || 'Member',
        to_user: creditor.user_id,
        to_name: userNameMap[creditor.user_id] || 'Member',
        amount: roundedAmount,
      });
    }

    debtor.amount -= settledAmount;
    creditor.amount -= settledAmount;

    if (debtor.amount < 0.01) i++;
    if (creditor.amount < 0.01) j++;
  }

  return simplified;
}

/**
 * Calculates net pairwise relationship between current user and every other group member.
 */
export function calculatePairwiseBalances(
  currentUserId: string,
  members: GroupMember[],
  expenses: Expense[],
  settlements: Settlement[]
): PairwiseBalance[] {
  // Pairwise debt matrix: debtMatrix[userA][userB] = amount A owes B
  const debtMatrix: Record<string, Record<string, number>> = {};

  members.forEach((m1) => {
    debtMatrix[m1.user_id] = {};
    members.forEach((m2) => {
      debtMatrix[m1.user_id][m2.user_id] = 0;
    });
  });

  // Process expenses: for each expense, each split member owes each payer proportionally
  expenses.forEach((expense) => {
    const totalPaid = expense.paid_by.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    if (totalPaid <= 0 || !expense.splits || expense.splits.length === 0) return;

    expense.splits.forEach((split) => {
      const owed = Number(split.amount_owed || 0);
      if (owed <= 0) return;

      // Distribute owed amount among payers proportionally to what they paid
      expense.paid_by.forEach((payer) => {
        const payerRatio = Number(payer.amount || 0) / totalPaid;
        const owedToThisPayer = owed * payerRatio;
        if (split.user_id !== payer.user_id && debtMatrix[split.user_id]?.[payer.user_id] !== undefined) {
          debtMatrix[split.user_id][payer.user_id] += owedToThisPayer;
        }
      });
    });
  });

  // Process settlements: settlement from A to B reduces A's debt to B
  settlements.forEach((settlement) => {
    const amount = Number(settlement.amount || 0);
    if (debtMatrix[settlement.from_user]?.[settlement.to_user] !== undefined) {
      debtMatrix[settlement.from_user][settlement.to_user] -= amount;
    }
  });

  // Now calculate net relationship for current user vs other members
  const results: PairwiseBalance[] = [];

  members.forEach((member) => {
    if (member.user_id === currentUserId) return;

    const userOwesOther = debtMatrix[currentUserId]?.[member.user_id] || 0;
    const otherOwesUser = debtMatrix[member.user_id]?.[currentUserId] || 0;

    // net > 0 means other owes current user; net < 0 means current user owes other
    const netAmount = Math.round((otherOwesUser - userOwesOther) * 100) / 100;

    results.push({
      other_user_id: member.user_id,
      other_user_name: member.profile?.full_name || 'Member',
      net_amount: netAmount,
    });
  });

  return results;
}
