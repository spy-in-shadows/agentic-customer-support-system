import fs from "node:fs";
import { embed } from "../search/embed.mjs";
import { parseFaqs } from "../search/faqs.mjs";
import { keywordSearch } from "../search/keyword.mjs";
import { buildMeaningSearch } from "../search/meaning.mjs";

const FILLER_WORDS = new Set(
  ("a an and any are as at be but by can cant do does dont for from get has have havent how i if im in is isnt it its " +
    "ive just me my not of on or our so that the their them there these they this to was we what whats when where " +
    "which who why will with you your").split(" "),
);
const CUTOFFS = [0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6];

const repoFile = (name) => new URL(`../${name}`, import.meta.url);

const faqs = parseFaqs(fs.readFileSync(repoFile("data/faq.csv"), "utf8"));
const questions = JSON.parse(fs.readFileSync(repoFile("evals/questions.json"), "utf8"));
const withFaq = questions.filter((item) => item.faq_ids.length > 0);
const withoutFaq = questions.filter((item) => item.faq_ids.length === 0);
const meaningSearch = await buildMeaningSearch(faqs, embed);

function withoutFiller(text) {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter((word) => !FILLER_WORDS.has(word)).join(" ");
}

async function score(name, search) {
  const missed = [];
  let first = 0;
  let topThree = 0;

  for (const item of withFaq) {
    const found = (await search(item)).map((faq) => faq.id);
    if (item.faq_ids.includes(found[0])) first += 1;
    if (found.some((id) => item.faq_ids.includes(id))) topThree += 1;
    else missed.push({ question: item.question, wanted: item.faq_ids, got: found });
  }

  return { name, first, topThree, missed };
}

async function countByCutoff() {
  const rightScores = [];
  const bestWrongScores = [];

  for (const item of withFaq) {
    const right = (await meaningSearch(item.question)).find((faq) => item.faq_ids.includes(faq.id));
    if (right) rightScores.push(right.score);
  }

  for (const item of withoutFaq) {
    const [best] = await meaningSearch(item.question);
    bestWrongScores.push(best.score);
  }

  return CUTOFFS.map((cutoff) => ({
    cutoff,
    kept: rightScores.filter((value) => value >= cutoff).length,
    found: rightScores.length,
    stopped: bestWrongScores.filter((value) => value < cutoff).length,
  }));
}

function describe(ids) {
  return ids.map((id) => `${id} (${faqs.find((faq) => faq.id === id).question})`).join(", ");
}

function listMissed(result) {
  return [
    "",
    `## Missed by ${result.name.toLowerCase()}: ${result.missed.length}`,
    "",
    ...result.missed.flatMap((miss) => [
      `- "${miss.question}"`,
      `  - wanted: ${describe(miss.wanted)}`,
      `  - got: ${describe(miss.got)}`,
    ]),
  ];
}

function missedOnlyBy(result, other) {
  const otherMissed = new Set(other.missed.map((miss) => miss.question));
  return result.missed.map((miss) => miss.question).filter((question) => !otherMissed.has(question));
}

const keyword = await score("Keyword search", (item) => keywordSearch(item.question, item.category, faqs));
const noFiller = await score("Keyword search without filler words", (item) =>
  keywordSearch(withoutFiller(item.question), item.category, faqs),
);
const meaning = await score("Search by meaning", (item) => meaningSearch(item.question));

const fixed = missedOnlyBy(keyword, meaning);
const broken = missedOnlyBy(meaning, keyword);

const report = [
  "# Search results",
  "",
  `${withFaq.length} of the ${questions.length} test questions have an answer in the FAQs. Only those are scored in the first table.`,
  "",
  "| Search | Right FAQ first | Right FAQ in top three |",
  "| --- | --- | --- |",
  ...[keyword, noFiller, meaning].map(
    (result) => `| ${result.name} | ${result.first} of ${withFaq.length} | ${result.topThree} of ${withFaq.length} |`,
  ),
  "",
  "Both keyword searches are given the right category. The search by meaning is not.",
  "",
  `## Fixed by the search by meaning: ${fixed.length}`,
  "",
  ...fixed.map((question) => `- "${question}"`),
  "",
  `## Broken by the search by meaning: ${broken.length}`,
  "",
  ...broken.map((question) => `- "${question}"`),
  "",
  "## Choosing the cut-off",
  "",
  "| Cut-off | Right FAQs kept | Questions with no FAQ stopped |",
  "| --- | --- | --- |",
  ...(await countByCutoff()).map(
    (row) => `| ${row.cutoff.toFixed(2)} | ${row.kept} of ${row.found} | ${row.stopped} of ${withoutFaq.length} |`,
  ),
  ...listMissed(keyword),
  ...listMissed(meaning),
].join("\n");

fs.mkdirSync(repoFile("evals/results/"), { recursive: true });
fs.writeFileSync(repoFile("evals/results/search.md"), `${report}\n`);
console.log(report);
