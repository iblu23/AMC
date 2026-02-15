# Chatbot Troubleshooting Guide

## AI Provider Options

The chatbot now supports **two AI providers**:
- **OpenAI** (GPT-4o, GPT-4o-mini, GPT-3.5 Turbo)
- **Google Gemini** (Gemini 1.5 Flash, Gemini 1.5 Pro, Gemini 1.0 Pro)

You can switch between providers in the admin dashboard at `/admin#chatbot`.

## Current Issues Identified

### 1. OpenAI API Rate Limiting (429 Error)

**Problem:** The OpenAI API key is hitting rate limits with "Too many requests" errors.

**Root Cause:** 
- The API key `sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` has exceeded OpenAI's rate limits
- Free tier OpenAI accounts have very low rate limits (3 requests/minute for GPT-4o-mini)
- Each chat message consumes 1 request

**Solutions:**

1. **Switch to Google Gemini (Recommended for Free Tier)**
   - Go to https://aistudio.google.com/app/apikey
   - Create a free Gemini API key (generous free tier: 15 requests/minute, 1M requests/day)
   - Configure it in the admin dashboard at `/admin#chatbot`
   - Select "Google Gemini" as provider
   - Choose "Gemini 1.5 Flash" model (fast & free)

2. **Upgrade OpenAI Account**
   - Go to https://platform.openai.com/account/billing
   - Add payment method and upgrade to paid tier
   - Paid tier gets 500+ requests/minute for GPT-4o-mini
   - Cost: ~$0.15 per 1M input tokens, ~$0.60 per 1M output tokens

3. **Use Different OpenAI API Key**
   - Create a new OpenAI account with a fresh API key
   - Configure it in the admin dashboard at `/admin#chatbot`

4. **Reduce Usage**
   - Limit chatbot availability to specific hours
   - Increase rate limiting on the backend (currently 15 msg/min per IP)

**Current Rate Limits:**
- Backend rate limit: 15 messages per minute per IP
- OpenAI free tier: ~3 requests per minute total (across all users)
- **Mismatch:** Backend allows 15 msg/min but OpenAI only allows 3 msg/min

### 2. Chatbot Not Enabled

**Problem:** The chatbot shows fallback message instead of AI responses.

**Root Cause:** The `enabled` flag in the database is set to `false`.

**Solution:**
1. Go to https://artmedicalcenter-vision.vercel.app/admin
2. Navigate to "AI Chatbot" tab
3. Toggle "Chatbot Status" to ON
4. Click "Save Configuration"

**Or via SQL:**
```sql
UPDATE site_settings 
SET setting_value = jsonb_set(
    setting_value::jsonb, 
    '{enabled}', 
    'true'::jsonb
)::text,
updated_at = CURRENT_TIMESTAMP
WHERE setting_key = 'chatbot_config';
```

### 3. Chat Logs Not Saving

**Problem:** Conversations are not being logged to the database.

**Fixes Applied:**
- Enhanced error logging in `logConversation()` function
- Added console output for successful logs
- Added detailed error messages when logging fails

**Possible Causes:**
- Database table `chatbot_conversations` doesn't exist (check with SQL below)
- Database connection issues
- Permission issues

**Verify Table Exists:**
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_name = 'chatbot_conversations';
```

**Check Logs:**
```sql
SELECT COUNT(*) FROM chatbot_conversations;
SELECT * FROM chatbot_conversations ORDER BY created_at DESC LIMIT 10;
```

## Files Modified

1. **server/controllers/chatbotController.js**
   - Enhanced `logConversation()` with detailed error logging
   - Added rate limit header inspection for 429 errors
   - Added retry-after information in error responses

## Testing Checklist

- [ ] Verify chatbot is enabled: `curl https://artmedicalcenter-vision.vercel.app/api/chatbot/status`
- [ ] Check OpenAI API key is valid and has credits
- [ ] Test sending a message through the widget
- [ ] Check server logs for conversation logging success/failure
- [ ] Verify conversations appear in database
- [ ] Monitor OpenAI usage at https://platform.openai.com/usage

## Recommended Next Steps

1. **Immediate:** Upgrade OpenAI account to paid tier or use a different API key
2. **Enable chatbot:** Set `enabled: true` via admin dashboard
3. **Monitor logs:** Check Vercel logs for conversation logging errors
4. **Adjust rate limits:** Consider reducing backend rate limit to match OpenAI limits

## Rate Limit Configuration

Current backend rate limit in `server/routes/chatbot.js`:
```javascript
const chatbotLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 15, // 15 messages per minute per IP
});
```

**Recommendation:** Reduce to 3 requests/minute if using free tier:
```javascript
max: 3, // Match OpenAI free tier limit
```
