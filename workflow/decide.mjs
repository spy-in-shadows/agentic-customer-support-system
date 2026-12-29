const NEGATIVE_SIGNALS = [
  "angry",
  "frustrated",
  "refund",
  "complaint",
  "charged twice",
  "urgent",
  "not working",
  "terrible",
  "bad service",
  "cancel immediately",
  "money deducted",
  "scammed",
  "fraud",
];

export function decide({ question, triage, answer }) {
  const text = question.toLowerCase();
  const signal = NEGATIVE_SIGNALS.find((word) => text.includes(word));

  if (!answer.matched || !answer.answer) return { reply: "person", reason: "no FAQ answers this" };
  if (triage.urgency === "high") return { reply: "person", reason: "the urgency is high" };
  if (triage.sentiment === "negative") return { reply: "person", reason: "the sentiment is negative" };
  if (signal) return { reply: "person", reason: `the question contains "${signal}"` };

  return { reply: "faq", reason: `answered from ${answer.faq_id}` };
}
