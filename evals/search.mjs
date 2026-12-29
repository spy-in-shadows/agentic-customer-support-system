import fs from "node:fs";
import { parseFaqs } from "../search/faqs.mjs";
import { keywordSearch } from "../search/keyword.mjs";

const repoFile = (name) => new URL(`../${name}`, import.meta.url);

const faqs = parseFaqs(fs.readFileSync(repoFile("data/faq.csv"), "utf8"));
const questions = JSON.parse(fs.readFileSync(repoFile("evals/questions.json"), "utf8"));
const withFaq = questions.filter((item) => item.faq_ids.length > 0);

function score(name, search) {
  const missed = [];
  let first = 0;
  let topThree = 0;

  for (const item of withFaq) {
    const found = search(item).map((faq) => faq.id);
    if (item.faq_ids.includes(found[0])) first += 1;
    if (found.some((id) => item.faq_ids.includes(id))) topThree += 1;
    else missed.push({ question: item.question, wanted: item.faq_ids, got: found });
  }

  return { name, first, topThree, missed };
}

function describe(ids) {
  return ids.map((id) => `${id} (${faqs.find((faq) => faq.id === id).question})`).join(", ");
}

const result = score("Keyword search", (item) => keywordSearch(item.question, item.category, faqs));

const report = [
  "# Search results",
  "",
  `${withFaq.length} of the ${questions.length} test questions have an answer in the FAQs. Only those are scored here.`,
  "",
  "| Search | Right FAQ first | Right FAQ in top three |",
  "| --- | --- | --- |",
  `| ${result.name} | ${result.first} of ${withFaq.length} | ${result.topThree} of ${withFaq.length} |`,
  "",
  `## Missed by ${result.name.toLowerCase()}: ${result.missed.length}`,
  "",
  ...result.missed.flatMap((miss) => [
    `- "${miss.question}"`,
    `  - wanted: ${describe(miss.wanted)}`,
    `  - got: ${describe(miss.got)}`,
  ]),
].join("\n");

fs.mkdirSync(repoFile("evals/results/"), { recursive: true });
fs.writeFileSync(repoFile("evals/results/search.md"), `${report}\n`);
console.log(report);
