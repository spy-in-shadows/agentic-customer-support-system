// Placeholder until a cut-off is chosen from evals/results/search.md.
export const MIN_MATCH = 0.4;

// The vectors have length 1, so this sum is their cosine similarity.
function similarity(a, b) {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

export async function buildMeaningSearch(faqs, embed) {
  const faqVectors = await embed(faqs.map((faq) => faq.question));

  return async function meaningSearch(question, limit = 3) {
    const [questionVector] = await embed([question]);

    return faqs
      .map((faq, index) => ({ ...faq, score: similarity(questionVector, faqVectors[index]) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  };
}
