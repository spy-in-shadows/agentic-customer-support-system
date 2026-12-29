import fs from "node:fs";
import { embed } from "../search/embed.mjs";
import { parseFaqs } from "../search/faqs.mjs";
import { buildMeaningSearch } from "../search/meaning.mjs";
import { decide } from "../workflow/decide.mjs";
import { ANSWER_MODEL, TRIAGE_MODEL } from "../workflow/model.mjs";
import { collectReplies } from "../workflow/run.mjs";

// Groq's free plan allows 10 requests a minute for each model.
const PAUSE_MS = 6500;

const repoFile = (name) => new URL(`../${name}`, import.meta.url);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const repliesFile = repoFile("evals/results/replies.json");
const faqs = parseFaqs(fs.readFileSync(repoFile("data/faq.csv"), "utf8"));
const questions = JSON.parse(fs.readFileSync(repoFile("evals/questions.json"), "utf8"));
const saved = fs.existsSync(repliesFile) ? JSON.parse(fs.readFileSync(repliesFile, "utf8")) : [];

async function askMissing() {
  const missing = questions.filter((item) => !saved.some((reply) => reply.question === item.question));
  if (missing.length === 0) return;

  const search = await buildMeaningSearch(faqs, embed);
  for (const [index, { question }] of missing.entries()) {
    if (index > 0) await wait(PAUSE_MS);
    console.log(`Asking ${index + 1} of ${missing.length}: ${question}`);
    saved.push({ question, ...(await collectReplies(question, search)) });
    fs.writeFileSync(repliesFile, `${JSON.stringify(saved, null, 2)}\n`);
  }
}

function score(name, rules) {
  const results = questions.map((item) => {
    const { triage, answer } = saved.find((reply) => reply.question === item.question);
    return { ...item, triage, answer, decision: rules({ question: item.question, triage, answer }) };
  });
  const answered = results.filter((item) => item.decision.reply === "faq");

  return {
    name,
    answered,
    right: results.filter((item) => item.decision.reply === item.expected),
    neededPerson: answered.filter((item) => item.expected === "person"),
    sentForNothing: results.filter((item) => item.decision.reply === "person" && item.expected === "faq"),
    wrongFaq: answered.filter((item) => !item.faq_ids.includes(item.answer.faq_id)),
    rightCategory: results.filter((item) => item.triage.category === item.category),
  };
}

function describe(id) {
  const faq = faqs.find((item) => item.id === id);
  return faq ? `${id} (${faq.question})` : "no FAQ";
}

function listMistakes(result) {
  return [
    "",
    `## ${result.name}: answered but needed a person: ${result.neededPerson.length}`,
    "",
    ...result.neededPerson.map((item) => `- "${item.question}"\n  - answered from ${describe(item.answer.faq_id)}`),
    "",
    `## ${result.name}: sent to a person although an FAQ answers it: ${result.sentForNothing.length}`,
    "",
    ...result.sentForNothing.map((item) => `- "${item.question}"\n  - reason: ${item.decision.reason}`),
    "",
    `## ${result.name}: answered from the wrong FAQ: ${result.wrongFaq.length}`,
    "",
    ...result.wrongFaq.map(
      (item) =>
        `- "${item.question}"\n  - wanted: ${item.faq_ids.map(describe).join(", ") || "no FAQ"}\n  - used: ${describe(item.answer.faq_id)}`,
    ),
  ];
}

await askMissing();

const results = [score("Current rules", decide)];

const report = [
  "# Workflow results",
  "",
  `${questions.length} questions. Sorted by ${TRIAGE_MODEL}, answered by ${ANSWER_MODEL}.`,
  "",
  "| Rules | Right decisions | Answered but needed a person | Sent to a person although an FAQ answers it | Answered from the right FAQ |",
  "| --- | --- | --- | --- | --- |",
  ...results.map(
    (result) =>
      `| ${result.name} | ${result.right.length} of ${questions.length} | ${result.neededPerson.length} | ` +
      `${result.sentForNothing.length} | ${result.answered.length - result.wrongFaq.length} of ${result.answered.length} |`,
  ),
  "",
  `The category was right for ${results[0].rightCategory.length} of ${questions.length} questions.`,
  ...results.flatMap(listMistakes),
].join("\n");

fs.writeFileSync(repoFile("evals/results/workflow.md"), `${report}\n`);
console.log(report);
