import { ANSWER_MODEL, askModel } from "./model.mjs";

const NOT_MATCHED = { matched: false, faq_id: "", answer: "", confidence: "low" };

const system = `You are a grounded FAQ responder for a customer support system.
Use only the retrieved context provided to you.
If the context is insufficient or does not safely answer the customer query, return matched=false and an empty answer.`;

export async function answerFromFaqs(question, faqs) {
  if (faqs.length === 0) return NOT_MATCHED;

  const context = faqs.map((faq) => `${faq.id}\nQuestion: ${faq.question}\nAnswer: ${faq.answer}`).join("\n\n");
  const schema = {
    type: "object",
    properties: {
      matched: { type: "boolean" },
      faq_id: { type: "string", enum: ["", ...faqs.map((faq) => faq.id)] },
      answer: { type: "string" },
      confidence: { type: "string", enum: ["low", "medium", "high"] },
    },
    required: ["matched", "faq_id", "answer", "confidence"],
    additionalProperties: false,
  };

  return askModel({
    model: ANSWER_MODEL,
    system,
    user: `Customer query: ${question}\n\nRetrieved context:\n${context}`,
    schema,
  });
}
