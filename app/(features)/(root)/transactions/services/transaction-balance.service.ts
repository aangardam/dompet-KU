/* eslint-disable @typescript-eslint/no-explicit-any */
import { dateNow } from "@/shared/lib/utils";
import {
  getWalletByid,
  updateBalance,
} from "../../master/wallets/services/wallets.service";
import { getBudgetingByUser } from "../../master/budgeting/services/budgeting.service";
import { findCategoryById } from "../../master/category/services/category.service";

import {
  createMonthlyAllocations,
  deleteMonthlyAllocationsByMonthAndUser,
  getMonthlyExpense,
  updateMonthlyExpense,
} from "@/shared/service/monthly-allocation.service";

import { TTransactionsPayload } from "../interfaces/transactions";


export const rollbackWalletBalance = async (transaction: any) => {
    const oldWallet = await getWalletByid(`${transaction.wallet_id}`);

    if (transaction.type === "income") {
        await updateBalance(
            oldWallet[0].id,
            `${oldWallet[0].balance - Number(transaction.amount)}`
        );
    }

    if (transaction.type === "expense") {
        await updateBalance(
            oldWallet[0].id,
            oldWallet[0].balance + Number(transaction.amount)
        );

        await updateMonthlyAllocationExpense(
            transaction.user_id,
            dateNow().slice(0, 7),
            Number(transaction.category_id),
            -Number(transaction.amount)
        );
    }

    if (transaction.type === "transfer") {
        const oldRelatedWallet = await getWalletByid(
            `${transaction.related_wallet_id}`
        );
            
        await updateBalance(
            oldWallet[0].id,
            oldWallet[0].balance + Number(transaction.amount)
        );
        await updateBalance(
            oldRelatedWallet[0].id,
            `${oldRelatedWallet[0].balance - Number(transaction.amount)}`
        );
    }
};


export const applyNewWalletBalance = async (
    payload: TTransactionsPayload,
    user: string
) => {
    const wallet = await getWalletByid(`${payload.wallet_id}`);

    if (payload.type === "income") {
        await updateBalance(wallet[0].id, wallet[0].balance + Number(payload.amount));
    }

    const categoryId = payload.category_id?.split("#")[0];
    if (payload.type === "expense") {
        await updateBalance(
            wallet[0].id,
            `${wallet[0].balance - Number(payload.amount)}`
        );
        await updateMonthlyAllocationExpense(
            user,
            dateNow().slice(0, 7),
            Number(categoryId),
            Number(payload.amount)
        );
    }

    if (payload.type === "transfer") {
      
        await updateBalance(
            wallet[0].id,
            `${wallet[0].balance - Number(payload.amount)}`
        );
        const relatedWallet = await getWalletByid(`${payload.related_wallet_id}`);
        await updateBalance(
            relatedWallet[0].id,
            relatedWallet[0].balance + Number(payload.amount)
        );
    }
};


export const recreateMonthlyAllocations = async (amount: string, user: string) => {
    const month = dateNow().slice(0, 7);
    const budgetings = await getBudgetingByUser(user);

    const oldExpenses: Record<number, number> = {};
    for (const b of budgetings) {
        const monthlyExpense = await getMonthlyExpense(user, month, Number(b.id));
        oldExpenses[b.id] = Number(monthlyExpense[0]?.total_expense ?? 0);
    }

    await deleteMonthlyAllocationsByMonthAndUser(month, user);

    const allocationsPayload = budgetings.map((b) => ({
        user_id: user,
        budget_id: b.id,
        month,
        percentage: `${b.percentage}`,
        amount: `${(Number(amount) * b.percentage) / 100}`,
    }));
    await createMonthlyAllocations(allocationsPayload);

    for (const b of budgetings) {
        await updateMonthlyExpense(user, month, b.id, oldExpenses[b.id]);
    }
};

export const updateMonthlyAllocationExpense = async (
    user: string,
    month: string,
    categoryId: number,
    amount: number
) => {
    const category = await findCategoryById(categoryId);
    const budgetId = category[0].budget_id;

    const monthlyExpense = await getMonthlyExpense(user, month, budgetId);
    const totalExpense = Number(monthlyExpense[0]?.total_expense ?? 0) + amount;

    await updateMonthlyExpense(user, month, budgetId, totalExpense);
};
