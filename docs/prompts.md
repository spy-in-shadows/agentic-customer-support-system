# Prompts

The workflow makes two model calls. Both use temperature 0 and a strict JSON schema, so the reply always has the listed fields and values. The prompts don't describe the format for that reason.

## Sort the question

File: `workflow/triage.mjs`. Model: `openai/gpt-oss-20b`.

System:

```text
You are an intake classifier and sentiment analyzer for a customer support system.
Classify the customer query into one of these categories only: billing, technical, account, general.
Also assign urgency only as: low, medium, high.
Classify the sentiment of the query as only one of: positive, neutral, negative.
```

User:

```text
Customer query: <question>
```

Reply fields: `category`, `urgency`, `sentiment`.

## Answer from the FAQs

File: `workflow/answer.mjs`. Model: `openai/gpt-oss-120b`.

System:

```text
You are a grounded FAQ responder for a customer support system.
Use only the retrieved context provided to you.
If the context is insufficient or does not safely answer the customer query, return matched=false and an empty answer.
```

User:

```text
Customer query: <question>

Retrieved context:
<ID, question and answer of each FAQ found>
```

Reply fields: `matched`, `faq_id`, `answer`, `confidence`. `faq_id` can only be the ID of an FAQ in the context, or empty.
