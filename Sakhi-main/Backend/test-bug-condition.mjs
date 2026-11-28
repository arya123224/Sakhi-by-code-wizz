/**
 * Bug Condition Exploration Test for OpenRouter Invalid Model
 * 
 * **Property 1: Bug Condition** - Invalid Model Returns HTTP 502 Error
 * 
 * **Validates: Requirements 1.1, 2.1, 2.2**
 * 
 * This test MUST FAIL on unfixed code (failure confirms the bug exists).
 * When the backend is configured with the invalid model "google/gemini-2.0-flash-exp:free",
 * it should return HTTP 502 "AI_PROVIDER_ERROR" because OpenRouter no longer serves this model.
 * 
 * CRITICAL: DO NOT attempt to fix the test or the code when it fails.
 * The test encodes the expected behavior - it will pass after the fix is implemented.
 * 
 * Test Strategy:
 * - Send a valid chat message to the backend endpoint
 * - Verify that with the invalid model, we get HTTP 502 error
 * - Document the exact error codes and messages as counterexamples
 * 
 * Expected Outcome (on unfixed code): Test FAILS
 * Expected Outcome (after fix): Test PASSES
 */

import http from 'http';

const BACKEND_URL = 'http://localhost:3001';
const CHAT_ENDPOINT = '/api/chatbot/chat';

/**
 * Helper function to make HTTP POST requests
 */
function makeRequest(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = http.request(options, (res) => {
      let responseBody = '';
      
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseBody);
          resolve({
            status: res.statusCode,
            body: parsed
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            body: responseBody
          });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.write(data);
    req.end();
  });
}

/**
 * Test Case 1: Basic Chat Request with Invalid Model
 * 
 * Formal Specification (from design.md):
 * FUNCTION isBugCondition(input)
 *   INPUT: input of type ChatRequest
 *   OUTPUT: boolean
 *   
 *   RETURN input.message IS_DEFINED
 *          AND input.message.trim() != ""
 *          AND OPENROUTER_API_KEY IS_CONFIGURED
 *          AND OPENROUTER_MODEL == "google/gemini-2.0-flash-exp:free"
 *          AND MODEL_NOT_EXISTS_IN_OPENROUTER_CATALOG("google/gemini-2.0-flash-exp:free")
 * END FUNCTION
 */
async function testBugCondition() {
  console.log('\n========================================');
  console.log('Bug Condition Exploration Test');
  console.log('========================================\n');
  
  console.log('Test: Sending valid chat message with invalid model configuration');
  console.log('Input: { message: "Hello", history: [] }');
  console.log('Expected on UNFIXED code: HTTP 502 "AI_PROVIDER_ERROR"\n');

  try {
    const response = await makeRequest(CHAT_ENDPOINT, {
      message: 'Hello',
      history: []
    });

    console.log('Response Status:', response.status);
    console.log('Response Body:', JSON.stringify(response.body, null, 2));
    console.log();

    // Expected behavior after fix (encoded in the test):
    // - HTTP status should be 200
    // - Response should contain a valid AI-generated reply
    // - Reply should be non-empty string
    
    if (response.status === 200) {
      if (response.body.reply && typeof response.body.reply === 'string' && response.body.reply.length > 0) {
        console.log('✅ TEST PASSED: Chatbot returned successful response');
        console.log('   Reply length:', response.body.reply.length);
        console.log('   Model:', response.body.model);
        console.log('   Reply preview:', response.body.reply.substring(0, 100) + '...');
        console.log('\n🎉 Bug is FIXED! Valid model returns successful response.\n');
        return true;
      } else {
        console.log('❌ TEST FAILED: Got HTTP 200 but reply is missing or invalid');
        console.log('   This indicates an unexpected state.');
        return false;
      }
    } else if (response.status === 502) {
      console.log('❌ TEST FAILED (Expected on unfixed code): HTTP 502 error detected');
      console.log('\n📋 COUNTEREXAMPLE DOCUMENTATION:');
      console.log('   Backend Status Code:', response.status);
      console.log('   Backend Error Code:', response.body.code || 'N/A');
      console.log('   Backend Error Message:', response.body.message || 'N/A');
      console.log('\n   This confirms the bug exists:');
      console.log('   - OpenRouter model "google/gemini-2.0-flash-exp:free" is invalid');
      console.log('   - Backend correctly returns HTTP 502 "AI_PROVIDER_ERROR"');
      console.log('   - Users cannot interact with the chatbot');
      console.log('\n🔧 Next steps: Implement the fix (task 3) and re-run this test.\n');
      return false;
    } else {
      console.log('❌ TEST FAILED: Unexpected status code', response.status);
      console.log('   Expected: 502 (unfixed) or 200 (fixed)');
      console.log('   Got:', response.status);
      return false;
    }

  } catch (error) {
    console.log('❌ TEST ERROR: Failed to connect to backend');
    console.log('   Error:', error.message);
    console.log('\n   Make sure the backend server is running on http://localhost:3001');
    console.log('   Run: npm run dev (in Backend directory)\n');
    return false;
  }
}

/**
 * Test Case 2: Health Domain Query
 * Tests that domain-specific queries also fail with invalid model
 */
async function testHealthDomainQuery() {
  console.log('\n========================================');
  console.log('Additional Test: Health Domain Query');
  console.log('========================================\n');
  
  console.log('Test: Sending health-related question');
  console.log('Input: { message: "What is a healthy diet?", history: [] }');
  console.log('Expected on UNFIXED code: HTTP 502 "AI_PROVIDER_ERROR"\n');

  try {
    const response = await makeRequest(CHAT_ENDPOINT, {
      message: 'What is a healthy diet?',
      history: []
    });

    console.log('Response Status:', response.status);
    console.log();

    if (response.status === 200 && response.body.reply) {
      console.log('✅ Health domain query successful');
      console.log('   Reply length:', response.body.reply.length);
      return true;
    } else if (response.status === 502) {
      console.log('❌ Health domain query failed with HTTP 502 (expected on unfixed code)');
      return false;
    } else {
      console.log('❌ Unexpected status:', response.status);
      return false;
    }

  } catch (error) {
    console.log('❌ TEST ERROR:', error.message);
    return false;
  }
}

/**
 * Test Case 3: Conversation History Context
 * Tests that multi-turn conversations also fail with invalid model
 */
async function testConversationHistory() {
  console.log('\n========================================');
  console.log('Additional Test: Conversation with History');
  console.log('========================================\n');
  
  console.log('Test: Sending message with conversation history');
  console.log('Input: message with 2-turn history');
  console.log('Expected on UNFIXED code: HTTP 502 "AI_PROVIDER_ERROR"\n');

  try {
    const response = await makeRequest(CHAT_ENDPOINT, {
      message: 'What about exercise?',
      history: [
        { role: 'user', content: 'Tell me about health' },
        { role: 'assistant', content: 'Health is important for wellbeing.' }
      ]
    });

    console.log('Response Status:', response.status);
    console.log();

    if (response.status === 200 && response.body.reply) {
      console.log('✅ Conversation history handled successfully');
      console.log('   Reply length:', response.body.reply.length);
      return true;
    } else if (response.status === 502) {
      console.log('❌ Conversation history failed with HTTP 502 (expected on unfixed code)');
      return false;
    } else {
      console.log('❌ Unexpected status:', response.status);
      return false;
    }

  } catch (error) {
    console.log('❌ TEST ERROR:', error.message);
    return false;
  }
}

/**
 * Run all bug condition tests
 */
async function runAllTests() {
  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log('║   BUG CONDITION EXPLORATION TEST SUITE                        ║');
  console.log('║   OpenRouter Invalid Model Fix                                ║');
  console.log('╚════════════════════════════════════════════════════════════════╝');

  const test1 = await testBugCondition();
  const test2 = await testHealthDomainQuery();
  const test3 = await testConversationHistory();

  console.log('\n========================================');
  console.log('Test Summary');
  console.log('========================================\n');
  
  const passedCount = [test1, test2, test3].filter(Boolean).length;
  const totalCount = 3;

  console.log(`Tests Passed: ${passedCount}/${totalCount}`);
  
  if (passedCount === 0) {
    console.log('\n📋 RESULT: All tests FAILED (expected on unfixed code)');
    console.log('   This confirms the bug exists.');
    console.log('   Counterexamples documented above.');
    console.log('   Ready to proceed with fix implementation (task 3).\n');
    process.exit(1); // Exit with error code to indicate test failure
  } else if (passedCount === totalCount) {
    console.log('\n🎉 RESULT: All tests PASSED!');
    console.log('   The bug is FIXED!');
    console.log('   Valid OpenRouter model returns successful responses.\n');
    process.exit(0); // Exit with success code
  } else {
    console.log('\n⚠️  RESULT: Partial success');
    console.log('   Some tests passed, some failed.');
    console.log('   This indicates an inconsistent state.\n');
    process.exit(1); // Exit with error code
  }
}

// Run the tests
runAllTests().catch(error => {
  console.error('\n❌ FATAL ERROR:', error);
  process.exit(1);
});
