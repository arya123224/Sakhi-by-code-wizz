# Bugfix Requirements Document

## Introduction

This bugfix addresses a critical failure in the Sakhi chatbot where OpenRouter API returns a 404 error because the configured model `google/gemini-2.0-flash-exp:free` is no longer available. This prevents users from receiving any responses from the AI chatbot, rendering the core chatbot functionality completely broken. The fix requires updating the model identifier to a valid, currently-available model from OpenRouter's model catalog.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a user sends any message to the chatbot (e.g., "hi sia") THEN the backend calls OpenRouter API with model `google/gemini-2.0-flash-exp:free` and receives a 404 error with message "OpenRouter no longer serves this model"

1.2 WHEN OpenRouter returns a 404 error for an invalid model THEN the backend throws a 502 error and the frontend displays "Could not fetch a reply: Backend responded with status 502"

1.3 WHEN the chatbot service attempts to use the configured `OPENROUTER_MODEL` environment variable THEN it uses the outdated model identifier that is no longer supported by OpenRouter

### Expected Behavior (Correct)

2.1 WHEN a user sends any message to the chatbot THEN the backend SHALL call OpenRouter API with a valid, currently-available model identifier and receive a successful 200 response with AI-generated content

2.2 WHEN OpenRouter processes the request with a valid model THEN the backend SHALL return the AI response to the frontend and the user SHALL see the chatbot's reply displayed correctly

2.3 WHEN the chatbot service uses the configured `OPENROUTER_MODEL` environment variable THEN it SHALL use a valid model identifier that is actively served by OpenRouter (verified against https://openrouter.ai/models)

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the OpenRouter API key is valid and configured THEN the system SHALL CONTINUE TO authenticate successfully with OpenRouter using the Bearer token authorization

3.2 WHEN conversation history is provided in the request THEN the system SHALL CONTINUE TO include the last 10 messages in the API call to maintain conversation context

3.3 WHEN the system prompt defines Sia's personality and behavior THEN the system SHALL CONTINUE TO include the same system message defining Sia as "a caring and knowledgeable AI health companion for women"

3.4 WHEN OpenRouter returns a successful response THEN the system SHALL CONTINUE TO extract the reply from `data.choices[0].message.content` and return it with the same response structure

3.5 WHEN API parameters like max_tokens (2048), temperature (0.7), and top_p (0.9) are set THEN the system SHALL CONTINUE TO use these same parameter values for consistent response quality

3.6 WHEN the request headers include HTTP-Referer and X-Title THEN the system SHALL CONTINUE TO send these headers for OpenRouter analytics and attribution

3.7 WHEN any network or API errors occur (other than invalid model) THEN the system SHALL CONTINUE TO handle them with appropriate AppError instances and error codes
