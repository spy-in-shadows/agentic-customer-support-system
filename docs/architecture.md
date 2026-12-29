# Architecture

The December 2026 version is a set of small Node files. It makes two model calls and then applies a set of rules.

```text
Question
   |
   +--> Sort it: category, urgency, mood        (workflow/triage.mjs)
   |
   +--> Search the FAQs by meaning              (search/meaning.mjs)
   |        |
   |        v
   |    Answer from the FAQs found              (workflow/answer.mjs)
   |        |
   v        v
   Rules: FAQ answer or a person                (workflow/decide.mjs)
```

Sorting and searching start at the same time, because neither needs the other's result. `workflow/run.mjs` joins the steps.

## Sorting

`triageQuestion` sends the question to `openai/gpt-oss-20b` on Groq. The reply has a category (billing, technical, account or general), an urgency (low, medium or high) and a sentiment (positive, neutral or negative).

## Search

`search/embed.mjs` turns text into 384 numbers with the model `Xenova/all-MiniLM-L6-v2`, which runs on the machine and needs no key. `search/meaning.mjs` compares the question with all 210 FAQ questions by cosine similarity and returns the three closest. Matches below `MIN_MATCH` are dropped before the answer step. The cut-off was chosen from the table in [evals/results/search.md](../evals/results/search.md).

`search/keyword.mjs` is the April search, which counts shared words. It is kept for comparison.

## Answer

`answerFromFaqs` sends the question and the FAQs that were found to `openai/gpt-oss-120b`. The reply says whether an FAQ matched, which one, the answer text and a confidence. The reply format only allows the IDs of the FAQs that were sent, so the model can't name any other. If no FAQ was close enough, the model is not called.

## Rules

`decide` checks these in order and sends the question to a person at the first one that applies:

1. No FAQ answers it.
2. The model's confidence is low.
3. The urgency is high.
4. The sentiment is negative.
5. It contains a phrase about a double charge, fraud or a stolen account. The list is in `workflow/decide.mjs`.

Otherwise the customer gets the FAQ answer.

## Model settings

Both model names are in `workflow/model.mjs` and can be changed with the environment variables `TRIAGE_MODEL` and `ANSWER_MODEL`. When Groq returns 429, `askModel` waits for the time Groq gives and tries again. It stops if that is more than 60 seconds.

## Demo page

The page in `frontend/` runs only the search step, in the visitor's browser. It uses the same files in `search/` and shows the FAQ's own answer. No language model is called.

## April 2026 version

[flows/n8n-workflow-export.json](../flows/n8n-workflow-export.json) is the original n8n workflow. It made three model calls with Llama 3.3, used the keyword search, and wrote each conversation to a Google Sheet. The December version has no webhook and no log.
