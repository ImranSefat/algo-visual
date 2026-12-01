import { callTool, ToolError } from "../tool";
import { findTool, tools } from "../tools";
import { chat, type AssistantMessage, type Message, type ToolCall, type ToolMessage } from "./client";
import { SYSTEM_PROMPT } from "./prompt";
import { toOllamaTools } from "./to-ollama-tools";

/** The model's final answer, and the whole conversation so far so a follow-up question can continue it. */
export type AskResult = { answer: string; messages: Message[] };

/** The answer when the model's last reply has no words, so the user can see that something went wrong. */
export const NO_ANSWER = "The model gave no answer. Try again, or ask the question another way.";
/** The answer when the model still wants tools after the one round this version runs (#13 adds more rounds). */
export const MORE_TOOLS = "The model wanted to run more tools than this version allows for one question, so there is no answer yet.";

/**
 * Answers one question with the local model. `history` is the conversation so far (empty for a first question):
 * pass the `messages` of an earlier answer to continue it. The system prompt is always the current SYSTEM_PROMPT,
 * sent once at the start; any system message already in `history` is replaced rather than repeated.
 *
 * The model can call the working tools. When it does, each call runs and its result goes back to the model, which
 * then answers from it. A tool error goes back too, so the model can explain it; fixing the call needs another
 * round with the tools, which comes with #13. This is one round only, so the second request leaves the tools out.
 *
 * Context size matters here. The tool definitions alone take about 3,840 tokens on qwen3:8b, so with Ollama's
 * default num_ctx of 4096 a tool result pushed the system prompt and the question out, and the model replied empty
 * or answered something else. config.ts now sets num_ctx to 8192 (see OLLAMA.numCtx).
 *
 * TODO, one issue at a time. Each step has an `it.todo` in __tests__/ask.test.ts to turn into a real test.
 *
 * #11, ask one question (done): 1. build the messages, 2. one `chat` call, return the answer and the messages.
 *
 * #12, let the model call a tool (done): 3. pass the tools, 4. run each tool call and add its result, 5. call
 * `chat` again, without the tools, so the model answers from the results.
 *
 * #13, keep going until the model answers:
 *  6. Repeat steps 4 and 5 until a reply has no `tool_calls`, at most MAX_TURNS times (say 8). If it hits the
 *     limit, return an answer that says so instead of looping forever. Every round sends the tools (about 3,840
 *     tokens) plus the results so far, so check the total against OLLAMA.numCtx.
 */
export async function ask(question: string, history: Message[] = []): Promise<AskResult> {
  const messages: Message[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.filter((message) => message.role !== "system"),
    { role: "user", content: question },
  ];
  let reply = await chat({ messages, tools: toOllamaTools() });
  messages.push(reply);
  if (reply.tool_calls?.length) {
    messages.push(...reply.tool_calls.map(runToolCall));
    reply = await chat({ messages });
    messages.push(reply);
  }
  return { answer: answerFrom(reply), messages };
}

/** How many of a result's values the model sees. A question about counters doesn't need the rest. */
export const VALUES_SHOWN = 5;

/**
 * Shortens a long `result.values` list before it goes to the model, and says how many there were. Measured on
 * qwen3:8b: a 500-value run_algorithm result takes about 1,700 prompt tokens, and every follow-up question sends it
 * again, on top of about 3,840 tokens of tool definitions.
 *
 * Only for sorting and searching, where `values` is a copy of the data the counters already describe. For data
 * structures, `values` is the structure's contents (a heap, a stack), which can be the answer, so it is sent whole.
 * The full list is not kept: running the same input again gives the same values, and `link` shows them on the site.
 */
function forModel(output: unknown): unknown {
  if (!output || typeof output !== "object" || !("result" in output)) return output;
  if (!("category" in output) || (output.category !== "sorting" && output.category !== "searching")) return output;
  const result = output.result;
  if (!result || typeof result !== "object" || !("values" in result)) return output;
  const values = result.values;
  if (!Array.isArray(values) || values.length <= VALUES_SHOWN) return output;
  return { ...output, result: { ...result, values: values.slice(0, VALUES_SHOWN), valuesShown: `${VALUES_SHOWN} of ${values.length}` } };
}

/** The reply's words, or a message that says why there are none (empty reply, or it still wants tools). */
function answerFrom(reply: AssistantMessage): string {
  if (reply.tool_calls?.length) return MORE_TOOLS;
  return reply.content.trim() ? reply.content : NO_ANSWER;
}

/**
 * Runs one tool call and returns its result as a tool message. The model's mistakes (an unknown tool, bad
 * arguments, a ToolError) go back to it as the message's content instead of crashing, so it can explain them; any
 * other error is a bug and is thrown.
 */
function runToolCall(call: ToolCall): ToolMessage {
  const name = call.function.name;
  const tool = findTool(name);
  if (!tool) {
    const names = tools.map((known) => known.name).join(", ");
    return { role: "tool", tool_name: name, content: `Unknown tool "${name}". The tools are: ${names}.` };
  }
  try {
    return { role: "tool", tool_name: name, content: JSON.stringify(forModel(callTool(tool, call.function.arguments))) ?? "null" };
  } catch (error) {
    if (!(error instanceof ToolError)) throw error;
    return { role: "tool", tool_name: name, content: error.message };
  }
}
