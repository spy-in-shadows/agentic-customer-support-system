import { MIN_MATCH } from "../search/meaning.mjs";
import { answerFromFaqs } from "./answer.mjs";
import { decide } from "./decide.mjs";
import { triageQuestion } from "./triage.mjs";

async function searchAndAnswer(question, search) {
  const faqs = await search(question);
  return answerFromFaqs(question, faqs.filter((faq) => faq.score >= MIN_MATCH));
}

export async function collectReplies(question, search) {
  const [triage, answer] = await Promise.all([triageQuestion(question), searchAndAnswer(question, search)]);
  return { triage, answer };
}

export async function handleQuestion(question, search) {
  const replies = await collectReplies(question, search);
  return { ...replies, decision: decide({ question, ...replies }) };
}
