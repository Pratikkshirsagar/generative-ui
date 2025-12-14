import { DatabaseSync } from "node:sqlite";
import { tool } from "langchain";
import z from "zod";

export function initTools(database: DatabaseSync) {
  const createExpense = tool(
    ({ title, amount }) => {
      const date = new Date().toISOString().slice(0, 10);

      const stmt = database.prepare(
        `INSERT INTO expenses (title, amount, date) VALUES(?, ?, ?)`,
      );

      stmt.run(title, amount, date);

      return JSON.stringify({ status: "success" });
    },
    {
      name: "add_expense",
      description: "add the given expense to database",
      schema: z.object({
        title: z.string().describe("The expense title"),
        amount: z.number().describe("The amount spend"),
      }),
    },
  );

  return [createExpense];
}
