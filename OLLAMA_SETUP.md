# Ollama AI Chatbot Integration Setup Guide

## Overview
Your ICT Portal chatbot is now integrated with **Ollama** and the **llama3:latest** AI model for intelligent, context-aware responses about MUT's ICT Department.

## Prerequisites
- [Ollama](https://ollama.ai) installed on your machine
- The `qwen2.5-coder:7` model downloaded locally

## Setup Instructions

### 1. Install Ollama
If you haven't already, download and install Ollama from: https://ollama.ai

### 2. Pull the Llama3 Model
Open a terminal and run:
```bash
ollama pull llama3:latest
```
This will download the Llama3 model.

### 3. Launch Ollama Server
Start the Ollama server:
```bash
ollama serve
```
Or use the installed Ollama application from your applications menu.

By default, Ollama runs on `http://localhost:11434`

### 4. Verify Installation
Test your setup by running:
```bash
curl http://localhost:11434/api/generate -d '{"model":"qwen2.5-coder:7","prompt":"Hello"}'
```

You should receive a JSON response with generated text.

### 5. Open Your Portal
Open `index.html` in your browser and click the "Chat with ICT" button to start using the AI chatbot.

## How It Works

The chatbot:
- Sends your questions to the local Ollama API
- Uses the `qwen2.5-coder:7` model to generate intelligent responses
- Receives responses specifically trained on ICT and coding topics
- Displays a "Thinking..." indicator while processing

## Features

✨ **AI-Powered**: Uses Llama3 model for intelligent responses
📚 **Context-Aware**: Trained to understand ICT Department topics
⚡ **Instant**: Runs locally - no internet required for inference
🔧 **Customizable**: System prompt can be modified in `server.js`

## Troubleshooting

### "Connection refused" Error
- Make sure Ollama server is running: `ollama serve`
- Check that Ollama is listening on `http://localhost:11434`

### "Model not found" Error
- Pull the model: `ollama pull llama3:latest`
- Verify it's installed: `ollama list`

### Slow Responses
- Llama3 requires GPU for optimal performance
- Enable GPU acceleration in Ollama settings
- Check system resources (CPU/RAM)

### Want to Use a Different Model?
Edit `server.js` in the `/api/chat` endpoint:
```javascript
body: JSON.stringify({
    model: "your-model-name:tag",  // Change this
    ...
})
```

Other recommended models:
- `llama2:latest` - Popular alternative
- `mistral:latest` - General purpose
- `neural-chat:latest` - Optimized for chat

## Performance Tips

1. **First Run**: First inference takes longer as the model loads
2. **GPU Support**: Install CUDA/Metal for GPU acceleration
3. **Temperature**: Adjust `temperature` in `server.js` (0.6 default):
   - Lower (0.3) = More focused, deterministic
   - Higher (0.9) = More creative, varied

## System Prompt Customization

Edit the `SYSTEM_PROMPT` in `server.js` to:
- Add/modify department information
- Change tone and personality
- Add new conversation guidelines

## Browser Compatibility
- Chrome/Edge/Firefox (all modern versions)
- Works offline once Ollama server is running
- CORS is disabled for localhost by default

## Security Notes
- Ollama runs on localhost only by default
- No data is sent to external servers
- All processing happens locally on your machine

## Support
For Ollama documentation: https://ollama.ai/docs
For Qwen model info: https://qwenlm.github.io/

---

**Happy chatting! 🚀**
