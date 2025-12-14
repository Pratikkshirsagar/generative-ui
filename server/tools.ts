import { DatabaseSync } from "node:sqlite";
import { tool } from "langchain";
import z from "zod";

export function initTools(database: DatabaseSync) {
  const createExpense = tool(
    ({ title, amount }) => {
      console.log(title, amount);
      return JSON.stringify({ status: "success" });
    },
    {
      name: "add_expence",
      description: "add the given expense to database",
      schema: z.object({
        title: z.string().describe("The expense title"),
        amount: z.number().describe("The amount spend"),
      }),
    },
  );

  return [createExpense];
}
