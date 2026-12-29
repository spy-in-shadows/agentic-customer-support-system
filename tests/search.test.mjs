import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { parseFaqs } from "../search/faqs.mjs";
import { keywordSearch } from "../search/keyword.mjs";

const readRepoFile = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

const faqs = parseFaqs(readRepoFile("data/faq.csv"));
const workflow = JSON.parse(readRepoFile("flows/n8n-workflow-export.json"));
const searchNode = workflow.nodes.find((node) => node.name === "Retrieve Support Knowledge");
const originalScript = new vm.Script(`(() => {${searchNode.parameters.jsCode}\n})()`);

function originalSearchIds(question, category) {
  const item = { customer_query: question, category };
  const [result] = originalScript.runInNewContext({ $input: { first: () => ({ json: item }) } });
  return Array.from(result.json.retrieved_documents, (doc) => doc.id);
}

test("the FAQ file has 210 entries", () => {
  assert.equal(faqs.length, 210);
});

test("keywordSearch returns the same top three as the n8n node for every FAQ question", () => {
  for (const { id, question, category } of faqs) {
    const ids = keywordSearch(question, category, faqs).map((faq) => faq.id);
    assert.deepEqual(ids, originalSearchIds(question, category), id);
  }
});
