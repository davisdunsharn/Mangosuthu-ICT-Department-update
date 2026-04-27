# MUT ICT Portal - Backend Setup

## Quick Start

### Prerequisites
- Node.js (v14 or higher)
- Ollama running locally on `http://localhost:11434`
- Ollama model: `llama3:latest`

### Installation & Running

1. **Install dependencies:**
```bash
npm install
```

2. **Start the backend server:**
```bash
npm start
```

The server will start on `http://localhost:3000`

You should see:
```
✅ MUT ICT Portal Server running on http://localhost:3000
🤖 Ollama AI Integration: http://localhost:11434
📡 Search API: http://localhost:3000/api/search
💬 Chat API: http://localhost:3000/api/chat
```

3. **Open your portal:**
- Navigate to `http://localhost:3000` in your browser

---

## API Endpoints

### 1. Search Suggestions
**GET** `/api/search?q=query`

Returns AI-powered search suggestions based on ICT topics.

Example:
```bash
curl "http://localhost:3000/api/search?q=diploma"
```

Response:
```json
{
  "suggestions": [
    "Diploma in Information Technology",
    "Diploma in IT (Extended Program)",
    "Advanced Diploma in ICT"
  ]
}
```

### 2. Chatbot
**POST** `/api/chat`

Send a message to the AI chatbot.

Example:
```bash
curl -X POST "http://localhost:3000/api/chat" \
  -H "Content-Type: application/json" \
  -d '{"message":"What courses do you offer?"}'
```

Response:
```json
{
  "reply": "MUT offers three ICT programs: Diploma in IT, Diploma in IT (Extended), and Advanced Diploma in ICT. For more details, call 031 907 7111."
}
```

### 3. Health Check
**GET** `/api/health`

Check if the server is running.

---

## Architecture

```
┌─────────────────────────────────────────┐
│  Frontend (HTML/CSS/JavaScript)         │
│  - Chatbot                              │
│  - Search with suggestions              │
└────────────────┬────────────────────────┘
                 │
                 │ fetch("/api/search", "/api/chat")
                 │
┌────────────────▼────────────────────────┐
│  Node.js/Express Backend (server.js)    │
│  - /api/search (search suggestions)     │
│  - /api/chat (chatbot responses)        │
└────────────────┬────────────────────────┘
                 │
                 │ fetch("http://localhost:11434/api/generate")
                 │
┌────────────────▼────────────────────────┐
│  Ollama (Local AI)                      │
│  - Model: llama3:latest                 │
│  - Port: 11434                          │
└─────────────────────────────────────────┘
```

## Benefits of Backend API

✅ **Security** - Ollama URL is hidden from frontend
✅ **Error Handling** - Backend handles API errors gracefully
✅ **Fallback Logic** - Local suggestions if AI is slow
✅ **Scalability** - Can add caching, rate limiting, logging
✅ **Maintainability** - Centralized AI logic
✅ **Performance** - Backend can optimize Ollama calls

## Troubleshooting

### "Cannot find module 'express'"
```bash
npm install
```

### "Connection refused" on Ollama
Make sure Ollama is running:
```bash
ollama serve
```

### Server won't start
Check if port 3000 is already in use:
```bash
lsof -i :3000  # Check what's using port 3000
```

### Slow search suggestions
The first request to Ollama takes longer as the model loads. Subsequent requests are faster.

---

## Files

- `server.js` - Express backend server
- `package.json` - Dependencies and scripts
- `index.html` - Frontend HTML
- `js/script.js` - Frontend JavaScript (updated to use `/api/search` and `/api/chat`)
- `css/style.css` - Styling

---

**Happy coding! 🚀**
