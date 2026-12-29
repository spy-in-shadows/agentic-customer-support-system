import assert from "node:assert/strict";
import test from "node:test";
import { decide } from "../workflow/decide.mjs";

const question = "How do I enable two-factor authentication?";
const triage = { category: "account", urgency: "low", sentiment: "neutral" };
const answer = { matched: true, faq_id: "FAQ-007", answer: "Open security settings.", confidence: "high" };

test("a calm question with a matching FAQ gets the FAQ answer", () => {
  assert.equal(decide({ question, triage, answer }).reply, "faq");
});

test("a question without a matching FAQ goes to a person", () => {
  assert.equal(decide({ question, triage, answer: { ...answer, matched: false } }).reply, "person");
  assert.equal(decide({ question, triage, answer: { ...answer, answer: "" } }).reply, "person");
});

test("urgent and negative questions go to a person", () => {
  assert.equal(decide({ question, triage: { ...triage, urgency: "high" }, answer }).reply, "person");
  assert.equal(decide({ question, triage: { ...triage, sentiment: "negative" }, answer }).reply, "person");
});

test("a question with a listed word goes to a person", () => {
  assert.equal(decide({ question: "What is your REFUND policy?", triage, answer }).reply, "person");
});
