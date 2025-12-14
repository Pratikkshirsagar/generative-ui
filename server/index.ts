import {
  END,
  MemorySaver,
  MessagesAnnotation,
  START,
  StateGraph,
} from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { initDB } from "./db.ts";
import { initTools } from "./tools.ts";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import type { AIMessage } from "langchain";

// Init db
const database = initDB("./expenses.db");
const tools = initTools(database);

const llm = new ChatOpenAI({
  model: "gpt-5-mini",
});

/**
 *
 *  Tool Node
 */
const toolNode = new ToolNode(tools);

/**
 *
 *  Call Model Node
 */
async function callModel(state: typeof MessagesAnnotation.State) {
  const llmWithTools = llm.bindTools(tools);
  const response = await llmWithTools.invoke([
    {
      role: "system",
      content: `You are a helpful expense tracking assistant. Current datetime: ${new Date().toISOString()}.
      Call add_expense tool to add the expense to database.
      Call get_expenses tool to get the list of expenses for given date range.
      Call generate_expense_chart tool only when user needs to visualize the expenses.`,
    },
    ...state.messages,
  ]);
  return { messages: [response] };
}

/**
 * Conditonal Edge
 */
function shouldContinue(state: typeof MessagesAnnotation.State) {
  const messages = state.messages;
  const lastMessages = messages.at(-1) as AIMessage;

  if (lastMessages.tool_calls?.length) {
    return "tools";
  }

  return END;
}

/**
 * Graph
 */

const graph = new StateGraph(MessagesAnnotation)
  .addNode("callModel", callModel)
  .addNode("tools", toolNode)
  .addEdge(START, "callModel")
  .addConditionalEdges("callModel", shouldContinue, {
    [END]: END,
    tools: "tools",
  });

const agent = graph.compile({ checkpointer: new MemorySaver() });

async function main() {
  const response = await agent.invoke(
    {
      messages: [
        { role: "user", content: "Just bought a laptop for 40000 inr" },
      ],
    },
    { configurable: { thread_id: "1" } },
  );

  console.log(response);
}

main();
