import { TRIAGE_MODEL, askModel } from "./model.mjs";

const system = `You are an intake classifier and sentiment analyzer for a customer support system.
Classify the customer query into one of these categories only: billing, technical, account, general.
Also assign urgency only as: low, medium, high.
Classify the sentiment of the query as only one of: positive, neutral, negative.`;

const schema = {
  type: "object",
  properties: {
    category: { type: "string", enum: ["billing", "technical", "account", "general"] },
    urgency: { type: "string", enum: ["low", "medium", "high"] },
    sentiment: { type: "string", enum: ["positive", "neutral", "negative"] },
  },
  required: ["category", "urgency", "sentiment"],
  additionalProperties: false,
};

export function triageQuestion(question) {
  return askModel({ model: TRIAGE_MODEL, system, user: `Customer query: ${question}`, schema });
}
