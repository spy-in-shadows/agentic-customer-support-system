const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export const TRIAGE_MODEL = process.env.TRIAGE_MODEL || "openai/gpt-oss-20b";
export const ANSWER_MODEL = process.env.ANSWER_MODEL || "openai/gpt-oss-120b";

const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

export async function askModel({ model, system, user, schema }) {
  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      reasoning_effort: "low",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_schema", json_schema: { name: "reply", strict: true, schema } },
    }),
  });

  if (response.status === 429) {
    const seconds = Number(response.headers.get("retry-after")) || 10;
    if (seconds > 60) throw new Error(`Groq's limit for ${model} is used up. Try again in ${Math.ceil(seconds / 60)} minutes.`);
    await wait(seconds);
    return askModel({ model, system, user, schema });
  }

  if (!response.ok) throw new Error(`Groq returned ${response.status}: ${await response.text()}`);

  const data = await response.json();
  return JSON.parse(data.choices[0].message.content);
}
