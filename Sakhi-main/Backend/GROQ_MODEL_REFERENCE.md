# 📚 Groq Model Reference Guide

**Last Updated**: January 29, 2026  
**Source**: https://console.groq.com/docs/models

---

## 🎯 Current Production Configuration

| Setting | Value |
|---------|-------|
| **Primary Model** | `openai/gpt-oss-120b` |
| **Fallback Model** | `openai/gpt-oss-20b` |
| **API Key Location** | `.env` → `GROQ_API_KEY` |
| **Model Config** | `.env` → `GROQ_MODEL` |

---

## 📋 Available Models (Developer Plan)

### Production Models
| Model ID | Speed (T/sec) | Context | Max Completion | Use Case |
|----------|--------------|---------|----------------|----------|
| `openai/gpt-oss-120b` | 500 | 131K | 65K | ⭐ **Primary** - Most capable |
| `openai/gpt-oss-20b` | 1000 | 131K | 65K | ⚡ **Fallback** - Fastest |
| `qwen/qwen3.8-27b` | 450 | 131K | 16K | Alternative (Alibaba) |

### Enterprise Models (Requires Contact Sales)
| Model ID | Speed (T/sec) | Context | Max Completion |
|----------|--------------|---------|----------------|
| `llama-3.3-70b-versatile` | 280 | 131K | 32K |
| `llama-3.1-8b-instant` | 560 | 131K | 131K |

### Specialized Models
| Model ID | Speed (T/sec) | Use Case |
|----------|--------------|----------|
| `whisper-large-v3` | - | Audio transcription |
| `whisper-large-v3-turbo` | - | Faster audio transcription |
| `meta-llama/llama-prompt-guard-2-22m` | - | Prompt injection detection |
| `openai/gpt-oss-safeguard-20b` | 1000 | Content safety filtering |

---

## 🔄 How to Change Models

### 1. Update Environment Variable
Edit `.env`:
```bash
GROQ_MODEL=openai/gpt-oss-20b  # Change to desired model
```

### 2. Update Fallback Model (Optional)
Edit `src/modules/chatbot/groq.service.ts`:
```typescript
this.fallbackModel = 'qwen/qwen3.8-27b'; // Change fallback
```

### 3. Restart Backend
If using `tsx watch`, it auto-reloads. Otherwise:
```bash
npm run dev
```

### 4. Test New Model
```bash
curl -X POST http://localhost:3001/api/chatbot/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Test message","personaPref":"maya"}'
```

Check response for `"model": "Groq - <your_model_name>"`

---

## 🧪 Model Selection Guide

### For Clinical AI (Dr. Maya)
- **Best**: `openai/gpt-oss-120b` (most capable for root-cause analysis)
- **Fast**: `openai/gpt-oss-20b` (quick responses for simple queries)
- **Alternative**: `qwen/qwen3.8-27b` (balanced performance)

### For General Chatbot (Sia)
- **Best**: `openai/gpt-oss-20b` (fastest, good for casual conversation)
- **Alternative**: `openai/gpt-oss-120b` (more thoughtful responses)

### Model Comparison
| Model | Pros | Cons |
|-------|------|------|
| `openai/gpt-oss-120b` | Most capable, best for complex reasoning | Slower (500 T/sec) |
| `openai/gpt-oss-20b` | Fastest (1000 T/sec), good for real-time | Less capable for deep analysis |
| `qwen/qwen3.8-27b` | Balanced speed/capability | Smaller context (16K completion) |

---

## 🔍 Fetching Active Models Programmatically

```bash
# PowerShell
$headers = @{
    "Authorization" = "Bearer $env:GROQ_API_KEY"
    "Content-Type" = "application/json"
}
Invoke-RestMethod -Uri "https://api.groq.com/openai/v1/models" -Headers $headers
```

```bash
# cURL
curl https://api.groq.com/openai/v1/models \
  -H "Authorization: Bearer $GROQ_API_KEY" \
  -H "Content-Type: application/json"
```

---

## ⚠️ Decommissioned Models (DO NOT USE)

These models are **no longer available** as of January 2026:
- ❌ `llama-3.3-70b-versatile` (now enterprise-only)
- ❌ `llama-3.1-70b-versatile` (deprecated)
- ❌ `llama3-70b-8192` (deprecated)
- ❌ `llama-3.1-8b-instant` (now enterprise-only)
- ❌ `mixtral-8x7b-32768` (deprecated)
- ❌ `gemma2-9b-it` (deprecated)
- ❌ `llama3-groq-70b-8192-tool-use-preview` (deprecated)

If you see `model_decommissioned` error, update to a current model from the **Available Models** table above.

---

## 📊 Performance Benchmarks

Based on SAKHI backend testing:

| Model | Avg Response Time | Use Case | Status |
|-------|------------------|----------|--------|
| `openai/gpt-oss-120b` | 1.5s | Clinical analysis with vitals | ✅ Production |
| `openai/gpt-oss-20b` | ~0.8s (estimated) | Quick responses | ✅ Fallback |
| `qwen/qwen3.8-27b` | ~1.2s (estimated) | Balanced use | Available |

---

## 🛠️ Troubleshooting

### Error: "model_decommissioned"
**Solution**: Model is deprecated. Check this guide for current models.

### Error: "Invalid model"
**Solution**: Check typo in model ID. Use exact format: `openai/gpt-oss-120b`

### Error: "Rate limit exceeded"
**Solution**: Groq has generous limits on Developer plan. If hitting limits:
1. Upgrade to paid plan
2. Add retry logic with exponential backoff
3. Use fallback model

### Slow Responses
**Solution**: 
1. Switch to `openai/gpt-oss-20b` (fastest)
2. Reduce `max_tokens` in request
3. Check network latency

---

## 📚 Additional Resources

- **Groq Docs**: https://console.groq.com/docs/models
- **API Reference**: https://console.groq.com/docs/api-reference
- **Dashboard**: https://console.groq.com/
- **Rate Limits**: 250K TPM, 1K RPM (Developer plan)

---

## 🔐 API Key Management

**Current Key** (in `.env`):
```
GROQ_API_KEY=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
```

**To Rotate Key**:
1. Generate new key at https://console.groq.com/keys
2. Update `.env` file
3. Backend auto-reloads (tsx watch)
4. Test with curl

**Security Best Practices**:
- ✅ Store in `.env` (never commit to git)
- ✅ Use environment variables in production
- ✅ Rotate keys periodically
- ✅ Monitor usage dashboard

---

## ✅ Quick Reference Commands

```bash
# Test Maya with Groq
curl -X POST http://localhost:3001/api/chatbot/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"I feel tired","personaPref":"maya"}'

# Check active model in response
# Look for: "model": "Groq - openai/gpt-oss-120b"

# View backend logs (Windows PowerShell)
Get-Process | Where-Object {$_.ProcessName -like "*node*"}

# Restart backend
npm run dev
```

---

**Last verified working**: January 29, 2026 ✅
