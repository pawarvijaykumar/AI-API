const express = require("express");

const app = express();
const PORT = 5000;

app.use(express.json());

// 1. Logging middleware
function logger(req, res, next) {
  console.log(req.method, req.url);
  next();
}

app.use(logger);

// 2. Health API
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Backend is running",
  });
});

// 3. Models API
app.get("/models", (req, res) => {
  res.json({
    success: true,
    data: ["GPT", "Gemini", "Claude"],
  });
});

// 4. 404 HANDLER - WRITE HERE
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// 5. ERROR HANDLER - WRITE AFTER 404
app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

// 6. Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});