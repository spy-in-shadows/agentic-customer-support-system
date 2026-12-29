function tokenize(value) {
  return (value || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function scoreFaq(questionTokens, category, faq) {
  const faqTokens = tokenize(`${faq.question} ${faq.answer} ${faq.category}`);
  const overlap = questionTokens.filter((token) => faqTokens.includes(token)).length;
  const categoryBonus = category && category === faq.category ? 1.5 : 0;
  return overlap + categoryBonus;
}

export function keywordSearch(question, category, faqs, limit = 3) {
  const questionTokens = tokenize(question);

  return faqs
    .map((faq) => ({ ...faq, score: scoreFaq(questionTokens, category, faq) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
