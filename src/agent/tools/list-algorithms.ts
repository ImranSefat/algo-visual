import { z } from "zod";
import { algorithmList } from "@/algorithms/registry";
import { counterNames } from "../counters";
import { requireAlgorithm } from "../input";
import { defineTool } from "../tool";

/**
 * Tells the model which algorithms exist and what each one counts, for when it is not sure of a slug. The description
 * does not say "call this first": with one round (#12), a model that lists first never reaches run_algorithm.
 * Counters are names only: run_algorithm returns what each one means. `stable` and `inPlace` appear only when the
 * algorithm declares them.
 */
export const listAlgorithmsTool = defineTool({
  name: "list_algorithms",
  description:
    "Lists the algorithms the visualizer has, with the input kind each one takes, its complexity, and the names of the " +
    "counters it reports. Call this when you are not sure of an algorithm's slug.",
  input: z.object({
    category: z.enum(["sorting", "searching", "structures", "graphs", "dp"]).optional().describe("Only this category. Omit for all."),
  }),
  run({ category }) {
    return algorithmList
      .filter((meta) => !category || meta.category === category)
      .map((meta) => ({
        slug: meta.slug,
        name: meta.name,
        category: meta.category,
        inputKind: meta.defaultInput.kind,
        complexity: { ...meta.complexity, time: { ...meta.complexity.time } },
        counters: counterNames(requireAlgorithm(meta.slug)),
      }));
  },
});
