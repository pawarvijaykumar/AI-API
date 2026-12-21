import "dotenv/config";

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-3.8-flash"; // naam Google ke models page se verify karo

// Prices USD per 1M tokens. Official pricing page se bharo, abhi 0 hain.
// USD per 1 million tokens
const PRICE = {
  input: 0.75,
  output: 3.75
};

function calculateCost(inputTokens, outputTokens) {
  return (
    (inputTokens / 1_000_000) * PRICE.input +
    (outputTokens / 1_000_000) * PRICE.output
  );
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  const maxAttempts = 4;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY,
      },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });

    if (res.ok) return res.json();

    const body = await res.text();
    const retryable = [429, 500, 503].includes(res.status);

    if (!retryable || attempt === maxAttempts) {
      throw new Error(`API error ${res.status}: ${body}`);
    }

    const waitMs = 2000 * 2 ** (attempt - 1); // 2s, 4s, 8s
    console.log(`Attempt ${attempt} failed (${res.status}). Retrying in ${waitMs / 1000}s...`);
    await sleep(waitMs);
  }
}

async function main() {
  if (!API_KEY) {
    console.error("GEMINI_API_KEY .env me nahi mili");
    process.exitCode = 1;
    return;
  }

  const prompt = process.argv[2] || "Explain what a token is in 2 lines.";

  try {
    const data = await callGemini(prompt);
    const answer = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "(no text)";
    const usage = data.usageMetadata ?? {};

    const inputTokens = usage.promptTokenCount ?? 0;
    const thinkingTokens = usage.thoughtsTokenCount ?? 0;
    const outputTokens = (usage.candidatesTokenCount ?? 0) + thinkingTokens;

    console.log("Answer:", answer);
    console.log("Input tokens:", inputTokens);
    console.log("Output tokens:", outputTokens, `(thinking: ${thinkingTokens})`);
    console.log("Cost (USD):", calculateCost(inputTokens, outputTokens));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}

main();