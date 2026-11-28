# OpenRouter Model Fix Bugfix Design

## Overview

The Sakhi chatbot is currently non-functional, returning HTTP 502 errors for all chat requests. The root cause is that the configured OpenRouter model `google/gemini-2.0-flash-exp:free` no longer exists in OpenRouter's free model catalog. This fix will identify and configure a valid, working free model from OpenRouter's current offerings to restore chatbot functionality. The fix is minimal and isolated—only the `OPENROUTER_MODEL` environment variable value needs to be updated, with no code changes required.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug - when any user attempts to send a chat message through the Sakhi companion chatbot
- **Property (P)**: The desired behavior when users send chat messages - the chatbot should successfully process the request and return an AI-generated response without HTTP 502 errors
- **Preservation**: Existing application functionality unrelated to the model name that must remain unchanged by the fix
- **handleChatRequest**: The function in `Backend/src/modules/chatbot/chatbot.service.ts` that processes chat requests and calls the OpenRouter API
- **OPENROUTER_MODEL**: The environment variable in `Backend/.env` that specifies which AI model to use for chat completions
- **OpenRouter API**: The unified AI model API service at `https://openrouter.ai/api/v1/chat/completions`

## Bug Details

### Bug Condition

The bug manifests when any user attempts to send a chat message through the Sakhi companion interface. The `handleChatRequest` function successfully builds the request payload and sends it to OpenRouter's API, but OpenRouter rejects the request because the specified model `google/gemini-2.0-flash-exp:free` does not exist in their current catalog. This results in an HTTP 502 error being returned to the user.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type ChatRequest
  OUTPUT: boolean
  
  RETURN input.message IS_DEFINED
         AND input.message.trim() != ""
         AND OPENROUTER_API_KEY IS_CONFIGURED
         AND OPENROUTER_MODEL == "google/gemini-2.0-flash-exp:free"
         AND MODEL_NOT_EXISTS_IN_OPENROUTER_CATALOG("google/gemini-2.0-flash-exp:free")
END FUNCTION
```

### Examples

- **Example 1**: User sends "Hello, I need health advice" → Backend sends request to OpenRouter with model "google/gemini-2.0-flash-exp:free" → OpenRouter returns HTTP 404/400 error "Model not found" → Backend returns HTTP 502 to frontend
- **Example 2**: User sends "Track my menstrual cycle" → Same failure pattern with HTTP 502 error
- **Example 3**: User sends any valid chat message → Consistent failure due to invalid model name
- **Edge Case**: User sends message when API key is missing → Should fail with HTTP 503 "AI_NOT_CONFIGURED" error (this is correct behavior and should be preserved)

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Error handling for missing API keys must continue to return HTTP 503 with "AI_NOT_CONFIGURED" code
- Request payload structure (messages array, system prompt, temperature, max_tokens) must remain unchanged
- Response parsing and extraction of reply text must continue to work exactly as before
- Logging statements and error reporting must remain unchanged
- All functionality unrelated to the model name specification must be completely unaffected

**Scope:**
All inputs and application behaviors that do NOT involve the OpenRouter model selection should be completely unaffected by this fix. This includes:
- API authentication and authorization flows
- Request building and message formatting
- Response parsing and error handling logic
- Other chatbot service features (report analysis endpoint)
- Other application modules (database, session management, etc.)

## Hypothesized Root Cause

Based on the bug description and research, the root cause is confirmed:

1. **Model Deprecation**: The model `google/gemini-2.0-flash-exp:free` was previously available on OpenRouter but has been removed from their free model catalog
   - Research confirms this model returns HTTP 404 when accessed directly
   - The free models page at https://openrouter.ai/collections/free-models does not list this model
   - OpenRouter's free model offerings change over time as providers add/remove capacity

2. **No Validation**: The application does not validate the model name against OpenRouter's current catalog before attempting to use it
   - The env.ts config uses a hardcoded default value
   - There is no startup check to verify the model exists

3. **Configuration-Only Issue**: This is NOT a code bug - the integration code is correct
   - The API endpoint, headers, request format, and response parsing are all correct
   - Only the model name value is incorrect

## Correctness Properties

Property 1: Bug Condition - Valid Model Returns Successful Response

_For any_ chat request where a valid message is provided and the OpenRouter API key is configured and the model name is a valid, existing free model in OpenRouter's catalog, the fixed chatbot service SHALL successfully call the OpenRouter API and return an AI-generated response without HTTP 502 errors, allowing users to interact with the Sakhi health companion.

**Validates: Requirements 2.1, 2.2**

Property 2: Preservation - Non-Model Configuration Behavior

_For any_ application behavior that does NOT depend on the specific model name value (such as error handling for missing API keys, request formatting, response parsing, logging), the fixed configuration SHALL produce exactly the same behavior as the original configuration, preserving all existing functionality for authentication, error handling, and message processing.

**Validates: Requirements 3.1, 3.2, 3.3**

## Fix Implementation

### Changes Required

Based on research of OpenRouter's current free model catalog (as of verification date), the fix requires updating the environment variable to use a valid, existing free model.

**File**: `Sakhi-main/Backend/.env`

**Environment Variable**: `OPENROUTER_MODEL`

**Specific Changes**:

1. **Replace Invalid Model Name**: Change from `google/gemini-2.0-flash-exp:free` to a valid free model
   - Current value: `OPENROUTER_MODEL=google/gemini-2.0-flash-exp:free`
   - Recommended options (in priority order):
     - `nvidia/nemotron-3-ultra-550b-a55b:free` (most popular, 550B MoE with 55B active, 1M context)
     - `google/gemma-4-31b-it:free` (Google model, good for conversational AI)
     - `baidu/ernie-5.5-flash-preview:free` (second most popular)

2. **Also Update Default in Code**: For consistency, update the default in env.ts
   - File: `Sakhi-main/Backend/src/config/env.ts`
   - Line 15: Change default value to match the .env selection
   - Current: `OPENROUTER_MODEL: z.string().default('google/gemini-2.0-flash-exp:free')`
   - New: `OPENROUTER_MODEL: z.string().default('nvidia/nemotron-3-ultra-550b-a55b:free')`

**Recommended Selection**: `nvidia/nemotron-3-ultra-550b-a55b:free`
- Most widely used free model on OpenRouter currently
- Large context window (1M tokens) suitable for conversation history
- Strong performance for general conversational AI tasks
- Specifically designed for instruction following and dialogue

**No Other Changes Required**:
- The API endpoint URL remains unchanged
- The request/response format is identical across all OpenRouter models
- The authentication headers remain unchanged
- No code logic modifications are needed

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code, then verify the fix works correctly and preserves existing behavior.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm that the current model name causes failures.

**Test Plan**: Send actual HTTP requests to the chatbot endpoint with the UNFIXED configuration and observe the HTTP 502 errors. Verify that OpenRouter is rejecting the model name.

**Test Cases**:
1. **Basic Chat Request Test**: Send a simple message like "Hello" (will fail with HTTP 502 on unfixed code)
2. **Health Query Test**: Send a health-related question like "What is a healthy diet?" (will fail with HTTP 502 on unfixed code)
3. **Conversation History Test**: Send a message with conversation history (will fail with HTTP 502 on unfixed code)
4. **Missing API Key Test**: Temporarily remove API key and verify it returns HTTP 503 "AI_NOT_CONFIGURED" (should work correctly - this is preservation)

**Expected Counterexamples**:
- OpenRouter API returns HTTP 400 or 404 error with message indicating model not found
- Backend logs will show "OpenRouter API error: 400" or "OpenRouter API error: 404"
- Frontend receives HTTP 502 "AI_PROVIDER_ERROR"

**Verification Method**:
```bash
# Test with curl or Postman
curl -X POST http://localhost:3001/api/chatbot/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello", "history": []}'
```

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds (valid chat messages), the fixed configuration produces the expected behavior (successful AI responses).

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := handleChatRequest_fixed(input)
  ASSERT result.status == 200
  ASSERT result.reply IS_DEFINED
  ASSERT result.reply.length > 0
  ASSERT result.model CONTAINS "nvidia/nemotron-3-ultra"
END FOR
```

**Test Cases**:
1. **Simple Message Test**: Send "Hello" and verify successful response
2. **Health Domain Test**: Send "I'm experiencing fatigue" and verify contextually appropriate response
3. **Multi-turn Conversation**: Send multiple messages with history and verify responses maintain context
4. **Long Message Test**: Send a detailed health question (200+ words) and verify successful processing
5. **Special Characters Test**: Send messages with emoji, Unicode characters, and verify handling

### Preservation Checking

**Goal**: Verify that for all inputs and behaviors where the bug condition does NOT apply, the fixed configuration produces the same result as the original configuration.

**Pseudocode:**
```
FOR ALL behavior WHERE NOT depends_on_model_name(behavior) DO
  ASSERT original_behavior() == fixed_behavior()
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across different input scenarios
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-model-name-dependent functionality

**Test Plan**: Verify that error handling, request formatting, and response parsing work identically before and after the fix.

**Test Cases**:
1. **Missing API Key Preservation**: Verify that removing OPENROUTER_API_KEY still returns HTTP 503 with "AI_NOT_CONFIGURED" error code
2. **Empty Message Preservation**: Verify that sending empty message still returns HTTP 400 with "MESSAGE_REQUIRED" error code
3. **Request Headers Preservation**: Verify that Authorization, Content-Type, HTTP-Referer, and X-Title headers are still sent correctly
4. **Response Parsing Preservation**: Verify that the reply extraction from `data.choices[0].message.content` still works
5. **Logging Preservation**: Verify that all log statements (message received, API call, success/error) still output correctly
6. **Model Display Preservation**: Verify that the returned model field shows "OpenRouter - {model_name}" format

### Unit Tests

- Test that environment variable loading works correctly with new model name
- Test that the model name is correctly passed to the OpenRouter API request body
- Test error handling for various HTTP status codes from OpenRouter
- Test that the model display name is formatted correctly in responses
- Test edge cases: very long messages, messages with special characters, empty history arrays

### Property-Based Tests

- Generate random valid chat messages (100+ test cases) and verify all receive successful responses
- Generate random conversation histories (various lengths, turn patterns) and verify context handling
- Generate random message content (different languages, emoji, formatting) and verify robust handling
- Verify that across all random inputs, the error handling paths (missing key, empty message) remain consistent

### Integration Tests

- **Full Chat Flow Test**: Start application, send chat request, verify response renders in frontend
- **Model Switching Test**: Verify that changing OPENROUTER_MODEL to different valid free models works correctly
- **Concurrent Request Test**: Send multiple chat requests simultaneously and verify all succeed
- **Backend Restart Test**: Restart backend server and verify chatbot continues working
- **API Key Rotation Test**: Update API key and verify chatbot continues working with new key
