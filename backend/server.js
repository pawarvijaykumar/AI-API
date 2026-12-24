import "dotenv/config";
import express from "express";
import { z } from "zod";
import { MODELS } from "./src/data/models.js";
import { calculateCost } from "./src/services/cost.js";

const app = express();
app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "ok" }));

const calculateSchema = z.object({
  model: z.string().min(1),
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  thinkingTokens: z.number().int().nonnegative().default(0),
});

app.post("/calculate", (req, res) => {
  const parsed = calculateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
  }

  const { model, inputTokens, outputTokens, thinkingTokens } = parsed.data;
  const prices = MODELS[model];
  if (!prices) {
    return res.status(404).json({ error: `Unknown model: ${model}` });
  }

  const costUSD = calculateCost(prices, inputTokens, outputTokens, thinkingTokens);
  res.json({ model, inputTokens, outputTokens, thinkingTokens, costUSD });
});

// 404 handler
app.use((req, res) => res.status(404).json({ error: "Route not found" }));

// Error handler (4 arguments zaroori hain)
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));