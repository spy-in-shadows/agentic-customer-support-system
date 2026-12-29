import { pipeline } from "@huggingface/transformers";

let model;

export async function embed(texts) {
  model ??= await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { dtype: "q8" });
  const output = await model(texts, { pooling: "mean", normalize: true });
  return output.tolist();
}
