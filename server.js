require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const HINDSIGHT_API_KEY = process.env.HINDSIGHT_API_KEY;
const BANK_ID = process.env.HINDSIGHT_BANK_ID || "hackathon-bank";
const GROQ_API_KEY = process.env.GROQ_API_KEY;

async function recallMemories(query) {
  if (!HINDSIGHT_API_KEY) return [];
  const url = `https://api.hindsight.ai/v1/default/banks/${encodeURIComponent(BANK_ID)}/memories/recall`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${HINDSIGHT_API_KEY}`,
    },
    body: JSON.stringify({ query, max_tokens: 800 }),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.memories || data.results || data.items || [];
}

async function retainMemory(content) {
  if (!HINDSIGHT_API_KEY) return;
  const url = `https://api.hindsight.ai/v1/default/banks/${encodeURIComponent(BANK_ID)}/memories`;
  await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${HINDSIGHT_API_KEY}`,
    },
    body: JSON.stringify({
      items: [{ content, context: "customer_support_agent" }],
    }),
  });
}

async function askGroq(message, memories, useMemory) {
  const memoryText = useMemory && memories.length
    ? memories.map((m) => (typeof m === "string" ? m : m.text || m.content || JSON.stringify(m))).join("\n- ")
    : "No past memories used.";

  const systemPrompt = useMemory
    ? `You are a helpful Customer Support Memory Agent. Use these recalled customer memories to personalize your answer and never ask the user to repeat already-known facts:\n- ${memoryText}`
    : `You are a basic customer support assistant with no memory of past interactions. Answer helpfully and briefly.`;

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-20b",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
      temperature: 0.3,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || "Groq API error");
  }
  return data.choices?.[0]?.message?.content || "No response";
}

app.post("/api/chat", async (req, res) => {
  try {
    const { message, useMemory = true } = req.body;
    const memories = useMemory ? await recallMemories(message) : [];
    const reply = await askGroq(message, memories, useMemory);
    if (useMemory) {
      await retainMemory(`User said: ${message} | Agent replied: ${reply}`);
    }
    res.json({ reply, memoriesCount: memories.length, memories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});