import fs from "node:fs";
import { embed } from "../search/embed.mjs";
import { parseFaqs } from "../search/faqs.mjs";
import { buildMeaningSearch } from "../search/meaning.mjs";
import { handleQuestion } from "./run.mjs";

const question = process.argv.slice(2).join(" ").trim();
if (!question) {
  console.error('Usage: npm run ask -- "how do i turn on 2fa"');
  process.exit(1);
}

const faqs = parseFaqs(fs.readFileSync(new URL("../data/faq.csv", import.meta.url), "utf8"));
const search = await buildMeaningSearch(faqs, embed);
const { triage, answer, decision } = await handleQuestion(question, search);

console.log(`Category: ${triage.category}`);
console.log(`Urgency: ${triage.urgency}`);
console.log(`Mood: ${triage.sentiment}`);
console.log(`Decision: ${decision.reply} (${decision.reason})`);
console.log(`Reply: ${decision.reply === "faq" ? answer.answer : "A person will reply to this question."}`);
