# AI Customer Support Agent with Persistent Memory (Hindsight + Groq)

Customer support assistant built with Node.js, Groq (`openai/gpt-oss-20b`), and Hindsight (`retain` and `recall`) for Hack With Hyderabad 4.0.

## Features
- **Retain:** Stores customer context (name, invoice ID, preferred channel) using Hindsight.
- **Recall:** Fetches past memories for follow-up answers using Groq (`openai/gpt-oss-20b`).
- **Memory ON / OFF:** Shows the difference between memory-enabled and memory-off responses.

## Run Locally
1. `npm install`
2. Add `GROQ_API_KEY` and `HINDSIGHT_API_KEY` in `.env` (do not commit `.env`)
3. `node server.js`
4. Open `http://localhost:3000`
