/* eslint-disable @typescript-eslint/no-explicit-any */
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useUserStore } from "@/shared/store/user.store";
import { dateNow, dateToString } from "@/shared/lib/utils";

import {
  create,
  findTransactionById,
  removeByRelatedWalletId,
  update,
  updateMonthlyAllocations,
} from "../services/transactions.service";
import { TTransactionsPayload } from "../interfaces/transactions";

import {
  rollbackWalletBalance,
  applyNewWalletBalance,
  recreateMonthlyAllocations,
} from "../services/transaction-balance.service";

import { transactionSchema } from "../schemas/transaction.schema";
import type { z } from "zod";
import { getWalletByid } from "../../master/wallets/services/wallets.service";

const useTransactions = (data?: any, onClose?: () => void) => {
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();
  const { user } = useUserStore();

  // const categoryValue =
  //   data && data.category_id
  //     ? `${data.category_id}#${data.category.name}`
  //     : "";

  const form = useForm<z.infer<typeof transactionSchema>>({
    defaultValues: {
      wallet_id: data?.wallet_id ? String(data.wallet_id) : "",
      related_wallet_id: `${data?.related_wallet_id ?? ""}`,
      category_id: `${data?.category_id ?? ""}`,
      type: data?.type ?? "",
      name: data?.name ?? "",
      amount: `${data?.amount ?? ""}`,
      date: data?.date ?? dateNow(),
      description: data?.description ?? "",
      monthly_allocations: data?.monthly_allocations ?? false, 
    },
    resolver: zodResolver(transactionSchema),
  });

  const transactionId = data?.id ?? 0;


  const action = async (payload: TTransactionsPayload) => {
    if (transactionId !== 0) {
      const oldTransaction = (await findTransactionById(transactionId))[0];
      await rollbackWalletBalance(oldTransaction);
    }

    await applyNewWalletBalance(payload, user);

    if (payload.type === "income" && payload.monthly_allocations) {
      await recreateMonthlyAllocations(payload.amount, user);
      await updateMonthlyAllocations(user);
    }

    // const category_id = payload.category_id
    //   ? payload.category_id.split("#")[0]
    //   : null;

    let res;
    if (transactionId !== 0) {
      res = await update({
        id: transactionId,
        ...payload,
        // category_id,
        related_wallet_id: payload.related_wallet_id || null,
        date: dateToString(new Date(payload.date)),
      });
    } else {
      res = await create({
        ...payload,
        // category_id,
        user_id: user,
        related_wallet_id: payload.related_wallet_id || null,
        date: dateToString(new Date(payload.date)),
      });
    }
    console.log(res);
    if (res) {

      if (payload.type === 'transfer') { 
        removeByRelatedWalletId(res[0].id);

        const walletName = await getWalletByid(
            `${res[0].wallet_id}`
        );
        const relatedWalletName = await getWalletByid(
            `${res[0].related_wallet_id}`
        );
        
        create({
          user_id: user,
          wallet_id: res[0].related_wallet_id,
          related_wallet_id: res[0].id,
          category_id: null,
          type: "income",
          name: "",
          amount: res[0].amount,  
          date:  res[0].date,
          description: `Transfer from ${walletName[0].name} to ${relatedWalletName[0].name}`,
        });
      }
    }
    return res;
  };


  const { mutate: actionWallet } = useMutation({
    mutationFn: action,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["total-salary"] });
      queryClient.invalidateQueries({ queryKey: ["allocation"] });

      toast.success(
        transactionId !== 0
          ? "Transaction updated successfully"
          : "Transaction created successfully"
      );
      setIsLoading(false);
      if (onClose) onClose();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : String(error), {
        duration: 3000,
      });
      setIsLoading(false);
    },
  });


  const handleSubmit = (formData: z.infer<typeof transactionSchema>) => {
    setIsLoading(true);
    actionWallet(formData as TTransactionsPayload);
  };

  const dataDropdownType = [
    { value: "expense", label: "Expense" },
    { value: "income", label: "Income" },
    { value: "transfer", label: "Transfer" },
  ];

  return {
    handleSubmit,
    form,
    isLoading,
    dataDropdownType,
  };
};

export default useTransactions;
