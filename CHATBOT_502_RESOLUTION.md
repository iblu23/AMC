# Chatbot 502 Error - Resolution Guide

## Issue Summary
The chatbot is returning **502 Bad Gateway** errors when users try to send messages.

## Root Cause ✅ CONFIRMED
The OpenAI API key is **not configured** in Vercel's environment variables.

**Test Result:**
```bash
curl -X POST https://artmedicalcenter-vision.vercel.app/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "X-Requested-With: XMLHttpRequest" \
  -d '{"message":"Hello","conversationHistory":[{"role":"user","content":"Hello"}]}'

Response:
{"success":false,"error":"Failed to get response from AI service. Please verify your OpenAI API key is valid."}
HTTP Status: 502
```

## Solution - Two Options

### Option 1: Configure in Vercel Dashboard (Recommended for Production)

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your project: `artmedicalcenter-vision`
3. Go to **Settings** → **Environment Variables**
4. Add new variable:
   - **Name:** `OPENAI_API_KEY`
   - **Value:** `sk-proj-...` (your OpenAI API key)
   - **Environment:** Production (and Preview if needed)
5. Click **Save**
6. **Redeploy** the application (Settings → Deployments → click "..." on latest → Redeploy)

### Option 2: Configure via Admin Dashboard (Database-stored)

1. Go to https://artmedicalcenter-vision.vercel.app/admin
2. Log in with admin credentials
3. Navigate to **AI Chatbot** tab
4. Enter your OpenAI API key in the configuration form
5. Select model (e.g., `gpt-4o-mini`)
6. Click **Save Configuration**
7. Test the chatbot

**Note:** Database-stored keys take precedence over environment variables.

## How to Get an OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Sign up or log in
3. Click **Create new secret key**
4. Copy the key (starts with `sk-proj-...`)
5. **Important:** Save it securely - you won't be able to see it again

## Verification

After configuring the API key, test the chatbot:

```bash
# Should return a proper AI response
curl -X POST https://artmedicalcenter-vision.vercel.app/api/chatbot/message \
  -H "Content-Type: application/json" \
  -H "X-Requested-With: XMLHttpRequest" \
  -d '{"message":"Hello","conversationHistory":[{"role":"user","content":"Hello"}]}'
```

Expected response:
```json
{
  "success": true,
  "data": {
    "reply": "Hi! 👋 How can I help you today?",
    "model": "gpt-4o-mini"
  }
}
```

## Alternative Providers

If you prefer not to use OpenAI, the chatbot also supports:

### Google Gemini
- Set `GEMINI_API_KEY` environment variable
- Or configure in admin dashboard
- Free tier available at https://ai.google.dev/

### Hugging Face
- Set `HUGGINGFACE_API_KEY` environment variable  
- Or configure in admin dashboard
- Free tier available at https://huggingface.co/settings/tokens

## Current Status

✅ **Fixed Issues:**
- Service Worker CORS errors (removed custom header)
- Service Worker installation failures (graceful asset caching)
- Font preload warnings (removed unnecessary preloads)
- Chatbot timeout handling (25s timeout prevents hanging)
- Better error messages (clearly states which API key is missing)

⚠️ **Requires Action:**
- Configure OpenAI API key in Vercel or admin dashboard

## Technical Details

The chatbot backend (`server/controllers/chatbotController.js`) checks for API keys in this order:
1. Database-stored key (from admin dashboard)
2. Environment variable (`OPENAI_API_KEY`, `GEMINI_API_KEY`, or `HUGGINGFACE_API_KEY`)

If neither is found, it returns a 503 error with a clear message.
