// A backup in case the model misjudges a serious message.
const SERIOUS_PHRASES = [
  "charged twice",
  "charged me twice",
  "double charge",
  "money deducted",
  "fraud",
  "scam",
  "hacked",
  "stolen",
];

export function decide({ question, triage, answer }) {
  const text = question.toLowerCase();
  const phrase = SERIOUS_PHRASES.find((words) => text.includes(words));

  if (!answer.matched || !answer.answer) return { reply: "person", reason: "no FAQ answers this" };
  if (answer.confidence === "low") return { reply: "person", reason: "the model was not sure" };
  if (triage.urgency === "high") return { reply: "person", reason: "the urgency is high" };
  if (triage.sentiment === "negative") return { reply: "person", reason: "the sentiment is negative" };
  if (phrase) return { reply: "person", reason: `the question contains "${phrase}"` };

  return { reply: "faq", reason: `answered from ${answer.faq_id}` };
}
