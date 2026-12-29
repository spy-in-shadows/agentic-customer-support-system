# Agentic Customer Support System

This project answers customer support questions from a list of 210 FAQs. It finds the FAQs closest in meaning to the question, and a language model writes a reply using only those. Urgent, upset or unanswerable questions go to a person instead.

Live page: [agentic-customer-support-system.netlify.app](https://agentic-customer-support-system.netlify.app/). It runs only the search step, inside your browser, and shows the FAQ's own answer.

## How a question moves through it

1. Two things start at the same time. One model call sets the category, urgency and mood, while the search finds the three FAQs closest in meaning.
2. A second model call writes an answer from the FAQs found, or says that none of them fits. If no FAQ is close enough, this call is skipped.
3. A set of rules decides who replies. The question goes to a person if no FAQ answers it, the model's confidence is low, the urgency is high, the mood is negative, or it mentions a double charge, fraud or a stolen account.

More detail: [architecture](docs/architecture.md) and [prompts](docs/prompts.md).

## Results

The test set has 70 questions, written by Krishna Verma and friends. Each one is marked with the FAQs that answer it, if any, and whether it should get an FAQ answer or a person.

### Search

60 of the 70 questions have an answer in the FAQs. Only those are scored here.

| Search | Right FAQ first | Right FAQ in top three |
| --- | --- | --- |
| Keyword search | 12 of 60 | 22 of 60 |
| Keyword search without filler words | 28 of 60 | 37 of 60 |
| Search by meaning | 40 of 60 | 48 of 60 |

Both keyword searches are given the right category. The search by meaning is not.

### Full workflow

All 70 questions, sorted by `openai/gpt-oss-20b` and answered by `openai/gpt-oss-120b`. Both sets of rules were scored on the same saved replies.

| Rules | Right decisions | Answered but needed a person | Sent to a person although an FAQ answers it | Answered from the right FAQ |
| --- | --- | --- | --- | --- |
| Old rules | 46 of 70 | 0 | 24 | 26 of 31 |
| New rules | 47 of 70 | 0 | 23 | 26 of 32 |

The category was right for 54 of 70 questions.

The full lists of mistakes are in [search.md](evals/results/search.md) and [workflow.md](evals/results/workflow.md).

## What it gets wrong

- **It hands over too much.** 23 questions that an FAQ answers still go to a person, 11 of them because the model called them urgent. "when i open the dashboard all the charts and numbers are missing" is one.
- **The new rules barely helped.** They changed one decision: "we switched to a cheaper plan in the middle of this month. will we get a refund for the difference?" is now answered, but from the refund policy and not from the FAQ about downgrades.
- **It picks a neighbouring FAQ.** "can we pay the invoice directly from our bank account instead?" was answered from the FAQ about paying by invoice, not the one about bank transfers.
- **The search misses links that need a step of reasoning.** "im moving to dubai next month, will my account still work there" did not find "Can I use your service internationally?".

The test set is small, so a difference of one or two questions means little. The search cut-off was chosen on the same questions that are reported here, which makes the results a little optimistic. The model's replies were collected once, and another run could differ. The search in the browser gives slightly different match scores from the one in Node, so the live page can differ from the table.

## How to run it

You need Node 20.19 or newer.

```bash
npm install
npm test
npm run eval:search
```

The commands below call Groq. Put a key in a file named `.env` in this folder first:

```text
GROQ_API_KEY=your_key
```

```bash
npm run ask -- "how do i turn on 2fa"
npm run eval:workflow
```

`npm run eval:workflow` uses the saved replies in `evals/results/replies.json`. To ask the models again, delete that file.

To run the demo page, see [frontend/README.md](frontend/README.md).

## History

- **April 2026:** built by the four of us on n8n with Llama 3.3. The workflow is in [flows/n8n-workflow-export.json](flows/n8n-workflow-export.json). It no longer runs: the n8n Cloud instance is gone, and Groq switched off that model for free accounts in August 2026.
- **December 2026:** updated by Krishna Verma. The search now compares meaning instead of counting shared words. The model calls moved from n8n to Node, went from three to two, and use current models. The test questions, the scoring scripts and the new rules were added. The demo page runs the real search and has no backend.

## Team

- [Krishna Verma](https://github.com/spy-in-shadows)
- [Sambuddha Banerjee](https://github.com/SammyBanner45)
- [Aniruddha Dwivedi](https://github.com/Aniruddhadwivedi07)
- [Atharv Bind](https://github.com/atharvbind)

## License

This repository is intended for demo, portfolio, and reference use unless otherwise specified.
