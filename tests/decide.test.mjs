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

test("an unsure answer goes to a person", () => {
  assert.equal(decide({ question, triage, answer: { ...answer, confidence: "low" } }).reply, "person");
});

test("money and security phrases go to a person", () => {
  for (const text of ["You CHARGED ME TWICE", "is this a scam?", "my account was hacked"]) {
    assert.equal(decide({ question: text, triage, answer }).reply, "person", text);
  }
});

test("an ordinary refund question gets the FAQ answer", () => {
  assert.equal(decide({ question: "What is your refund policy?", triage, answer }).reply, "faq");
});

test("the first rule that applies gives the reason", () => {
  const upset = { ...triage, urgency: "high", sentiment: "negative" };
  assert.equal(decide({ question, triage: upset, answer: { ...answer, matched: false } }).reason, "no FAQ answers this");
  assert.equal(decide({ question, triage: upset, answer }).reason, "the urgency is high");
});
