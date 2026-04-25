const express = require('express');
const app = express();

const PORT = 5050;

app.use(express.json());

console.log("SERVER STARTING...");

app.get('/', (req, res) => {
  console.log("ROOT HIT");
  res.send('Bedrock proxy is running.');
});

app.post('/v1/chat/completions', (req, res) => {
  console.log("Incoming request:", req.body);

  res.json({
    id: "chatcmpl-123",
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model: "claude-3-sonnet",
    choices: [
      {
        index: 0,
        message: {
          role: "assistant",
          content: "Hello from proxy"
        },
        finish_reason: "stop"
      }
    ],
    usage: {
      prompt_tokens: 10,
      completion_tokens: 10,
      total_tokens: 20
    }
  });
});

app.listen(PORT, () => {
  console.log(`SERVER RUNNING ON http://localhost:${PORT}`);
});

// Force keep-alive debug
setInterval(() => {
  console.log("Still alive...");
}, 5000);
