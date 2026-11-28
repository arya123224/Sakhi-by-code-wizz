# Groq API Integration - Dr. Maya AI Doctor

## Overview
Successfully integrated Groq LLM as the primary AI provider for Dr. Maya persona, replacing OpenRouter to avoid rate limits. The system now uses a hybrid approach:

- **Dr. Maya** → Groq LLM (high-speed inference, root-cause analysis)
- **Sia** → OpenRouter (general wellness chatbot)
- **Automatic Fallback** → If Groq fails, Maya falls back to OpenRouter

## Changes Made

### 1. Created Groq Service (`src/modules/chatbot/groq.service.ts`)
- OpenAI-compatible API client for Groq
- Base URL: `https://api.groq.com/openai/v1`
- 30-second timeout with AbortController
- Automatic model fallback to `llama-3.3-70b-versatile`
- Detailed error handling (429, 401, 400, 502, 504)
- Token usage tracking

### 2. Updated Environment Configuration
**`.env` additions:**
```env
GROQ_API_KEY=your_groq_api_key_here  # ⚠️ NEEDS REAL KEY
GROQ_MODEL=llama-3.3-70b-versatile
```

**`src/config/env.ts` additions:**
```typescript
GROQ_API_KEY: z.string().optional(),
GROQ_MODEL: z.string().default('llama-3.3-70b-versatile'),
```

### 3. Updated Chatbot Service (`src/modules/chatbot/chatbot.service.ts`)
- Added Groq routing logic for Maya persona
- Maintains OpenRouter for Sia persona
- Multi-layer fallback chain:
  1. Try Groq (for Maya)
  2. Fall back to OpenRouter (if Groq fails)
  3. Return graceful offline response (if both fail)
- Updated service header to reflect hybrid architecture

### 4. Upgraded Maya's System Prompt (`src/modules/chatbot/personas/maya-doctor.prompt.ts`)
- **80% Clinical Physician + 20% Psychiatrist persona**
- Root-cause analysis approach (not just symptom diagnosis)
- Multi-turn investigation strategy:
  - Gather context (physical + emotional + lifestyle)
  - Connect patterns (watch data + user report)
  - Synthesize root-cause analysis
- **Never ignores wearable data, never invents missing metrics**
- Asks 2-3 focused follow-up questions
- Provides structured `ROOT-CAUSE ANALYSIS` when sufficient context gathered

## Technical Specifications

### Groq Configuration
```typescript
{
  model: 'llama-3.3-70b-versatile',
  temperature: 0.4,  // Clinical precision + empathy balance
  max_tokens: 2048,
  top_p: 0.9,
  timeout: 30000ms
}
```

### API Flow
```
User Message
    ↓
Fetch Wearable Vitals (if user_id provided)
    ↓
Clinical Analysis (450+ line analyzer)
    ↓
Persona Routing (Maya vs Sia)
    ↓
LLM Provider Selection:
    - Maya + Groq Configured → Groq
    - Maya + Groq Failed → OpenRouter (fallback)
    - Sia → OpenRouter
    - Both Failed → Graceful offline response
    ↓
Return Response + Clinical Metadata
```

### Response Metadata (Unchanged)
```json
{
  "reply": "...",
  "activePersona": "maya",
  "model": "Groq - llama-3.3-70b-versatile",
  "vitals_used": true,
  "clinical_flags": ["High heart rate detected"],
  "risk_level": "moderate",
  "emergency_alert": false,
  "data_freshness": "5 minutes ago"
}
```

## Testing Required

### 1. Add Real Groq API Key
⚠️ **BLOCKER**: Current `.env` has placeholder `your_groq_api_key_here`

**How to get Groq API key:**
1. Visit https://console.groq.com
2. Sign up / Log in
3. Navigate to API Keys
4. Create new API key
5. Copy and replace in `.env`:
   ```env
   GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

### 2. Restart Backend Server
```bash
cd C:\temp\sakhi-prototype\Backend
npm run dev
```

### 3. Test Multi-Turn Conversation
```powershell
# Test 1: First message (Maya gathers context)
curl -X POST http://localhost:3001/api/chatbot/chat `
  -H "Content-Type: application/json" `
  -d '{
    "message": "I have been feeling tired lately",
    "user_id": "1234567890400",
    "personaPref": "maya"
  }'

# Test 2: Follow-up (Maya asks diagnostic questions)
curl -X POST http://localhost:3001/api/chatbot/chat `
  -H "Content-Type: application/json" `
  -d '{
    "message": "Yes, I have been sleeping poorly and feeling stressed at work",
    "user_id": "1234567890400",
    "personaPref": "maya",
    "history": [
      {"role": "user", "text": "I have been feeling tired lately"},
      {"role": "assistant", "text": "...previous Maya response..."}
    ]
  }'

# Test 3: Root-cause synthesis (Maya provides analysis)
# Continue conversation with more follow-ups...
```

### 4. Verify Expected Behaviors
- ✅ Maya references live wearable data (HR, SpO2, steps, sleep)
- ✅ Maya asks 2-3 focused follow-up questions
- ✅ Maya provides root-cause analysis (not just symptom matching)
- ✅ Maya acknowledges limitations (doesn't invent missing metrics)
- ✅ Emergency detection still triggers (critical vitals)
- ✅ Fallback to OpenRouter works if Groq fails
- ✅ Sia still uses OpenRouter (unchanged)

## Deployment Checklist

### Environment Variables
- [ ] Add real `GROQ_API_KEY` to production `.env`
- [ ] Verify `GROQ_MODEL` is `llama-3.3-70b-versatile`
- [ ] Keep `OPENROUTER_API_KEY` for Sia + Maya fallback

### Infrastructure
- [ ] Ensure outbound HTTPS access to `api.groq.com`
- [ ] Monitor Groq API rate limits (console.groq.com)
- [ ] Set up error alerting for LLM failures
- [ ] Track token usage (returned in Groq response metadata)

### Testing
- [ ] Run E2E test suite (`test_wearable_maya_e2e.ps1`)
- [ ] Test multi-turn conversation (3+ exchanges)
- [ ] Test with real user vitals (synced from boAt Lunar Oasis)
- [ ] Test emergency detection with critical vitals
- [ ] Test Groq → OpenRouter fallback (simulate Groq failure)
- [ ] Test Sia persona (should still use OpenRouter)

## Rollback Plan
If Groq integration causes issues:

1. **Temporary**: Comment out Groq routing in `chatbot.service.ts`
   ```typescript
   // if (selectedPersona === 'maya' && groqService.isConfigured()) {
   if (false) {  // Force OpenRouter for now
   ```

2. **Permanent**: Remove Groq service and revert to OpenRouter-only
   ```bash
   git revert <commit-hash>  # Revert Groq integration commit
   ```

## Performance Expectations

### Groq (Maya)
- **Latency**: 500-1500ms (10x faster than OpenRouter)
- **Rate Limits**: 30 req/min (free tier) | 6,000 req/min (paid)
- **Context Window**: 128k tokens (llama-3.3-70b-versatile)

### OpenRouter (Sia + Fallback)
- **Latency**: 3,000-8,000ms
- **Rate Limits**: Variable (depends on selected model)
- **Models**: meta-llama/llama-3.2-3b-instruct

## Security Considerations
- API keys stored in `.env` (never committed to git)
- Request timeouts prevent hanging connections
- Error messages don't expose API key details
- Graceful fallback prevents service denial

## Monitoring
Watch for these log entries:
```
[Chatbot] 🚀 Routing to Groq for Dr. Maya...
[Groq] 🚀 Calling Groq API with model: llama-3.3-70b-versatile
[Groq] ✅ Success! Tokens: 1234 | Reply length: 567
[Chatbot] ✅ Groq response received | Length: 567
```

If Groq fails:
```
[Chatbot] ⚠️ Groq failed, falling back to OpenRouter: <error>
[OpenRouter] ✅ Success! Reply length: 567
```

If both fail:
```
[Chatbot] ❌ All LLM providers failed: <error>
# Returns graceful fallback response with vitals summary
```

## Next Steps
1. ✅ Groq service created (`groq.service.ts`)
2. ✅ Chatbot service updated (hybrid routing)
3. ✅ Maya system prompt upgraded (root-cause psychiatrist)
4. ✅ Environment configuration updated
5. ⚠️ **ADD REAL GROQ API KEY** (blocker)
6. ⏭️ Restart backend server
7. ⏭️ Test multi-turn conversation with real vitals
8. ⏭️ Update `IMPLEMENTATION_SUMMARY.md`
9. ⏭️ Document in `DEPLOYMENT_CHECKLIST.md`

## Related Files
- `Backend/src/modules/chatbot/groq.service.ts` (NEW)
- `Backend/src/modules/chatbot/chatbot.service.ts` (MODIFIED)
- `Backend/src/modules/chatbot/personas/maya-doctor.prompt.ts` (REWRITTEN)
- `Backend/src/config/env.ts` (MODIFIED)
- `Backend/.env` (MODIFIED)

## Questions?
See existing documentation:
- `IMPLEMENTATION_SUMMARY.md` - Parts 1-4 implementation details
- `DEPLOYMENT_CHECKLIST.md` - Production readiness checklist
- `QUICK_START.md` - Local development setup
