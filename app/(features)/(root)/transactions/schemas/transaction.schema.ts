import z from "zod";

export const transactionSchema = z.object({
  wallet_id: z.string(),
  related_wallet_id: z.string().optional(),
  category_id: z.string().optional(),
  type: z.string(),
  name: z.string().optional(),
  amount: z.string(), 
  date: z.string(),
  description: z.string().optional(),
  monthly_allocations: z.boolean().optional(),
});
