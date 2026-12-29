import faqText from "../../data/faq.csv?raw";
import { embed } from "../../search/embed.mjs";
import { parseFaqs } from "../../search/faqs.mjs";
import { keywordSearch } from "../../search/keyword.mjs";
import { MIN_MATCH, buildMeaningSearch } from "../../search/meaning.mjs";

const faqs = parseFaqs(faqText);
let meaningSearch;

export async function findAnswer(question) {
  meaningSearch ??= await buildMeaningSearch(faqs, embed);

  const [best] = await meaningSearch(question);
  const [keywordPick] = keywordSearch(question, "", faqs);

  return { best, keywordPick, answered: best.score >= MIN_MATCH };
}
