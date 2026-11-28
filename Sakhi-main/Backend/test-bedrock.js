/**
 * Quick Test Script for AWS Bedrock Integration
 * Run this after starting the server to verify everything works
 * 
 * Usage: node test-bedrock.js
 */

const BASE_URL = 'http://localhost:3001';

async function testChat(message, description) {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`Testing: ${description}`);
  console.log(`${'='.repeat(70)}`);
  console.log(`Message: "${message}"\n`);

  try {
    const response = await fetch(`${BASE_URL}/api/chatbot/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        history: [],
        languagePref: 'en',
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Error ${response.status}: ${errorText}`);
      return;
    }

    const data = await response.json();
    
    console.log(`✅ Success!`);
    console.log(`\nAI Provider: ${data.aiProvider || 'Not specified'}`);
    console.log(`Active Persona: ${data.personaLabel} (${data.activePersona})`);
    console.log(`Active Mode: ${data.activeMode}`);
    console.log(`\nResponse:\n${'-'.repeat(70)}`);
    console.log(data.reply);
    console.log(`${'-'.repeat(70)}`);
    
    if (data.urgentSafety) {
      console.log(`\n⚠️  URGENT SAFETY TRIGGERED`);
    }

    return data;
  } catch (error) {
    console.error(`❌ Request failed: ${error.message}`);
  }
}

async function runTests() {
  console.log('\n🚀 Starting AWS Bedrock Integration Tests\n');
  console.log(`Target Server: ${BASE_URL}`);
  console.log(`\nMake sure the backend server is running (npm run dev)\n`);

  // Wait a moment
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Test 1: Simple greeting
  await testChat(
    "Hello! Tell me about yourself",
    "Simple Greeting (General Companion)"
  );

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Test 2: Health question
  await testChat(
    "I have irregular periods. What should I know?",
    "Health Question (Health Guide Persona)"
  );

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Test 3: Fitness question
  await testChat(
    "Create a simple workout plan for a beginner",
    "Fitness Question (Fitness Coach Persona)"
  );

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Test 4: Technical question
  await testChat(
    "How do I fix a TypeError in JavaScript?",
    "Technical Question (Technical Expert Persona)"
  );

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Test 5: Safety situation
  await testChat(
    "Someone is sending me threatening messages online",
    "Safety Situation (Safety Advocate Persona)"
  );

  console.log(`\n${'='.repeat(70)}`);
  console.log(`✅ All tests completed!`);
  console.log(`${'='.repeat(70)}`);
  console.log(`\nCheck the responses above to verify:`);
  console.log(`  1. AI Provider shows "aws-bedrock-nova-lite"`);
  console.log(`  2. Different personas were activated appropriately`);
  console.log(`  3. Responses are relevant and helpful`);
  console.log(`  4. Safety guardrails triggered for threatening message`);
  console.log(`\nIf you see errors, check:`);
  console.log(`  • Backend server is running (npm run dev)`);
  console.log(`  • AWS_BEARER_TOKEN_BEDROCK is set in Backend/.env`);
  console.log(`  • No firewall blocking localhost:3001`);
  console.log(`\n`);
}

// Run tests
runTests().catch(error => {
  console.error(`\n❌ Test suite failed: ${error.message}`);
  process.exit(1);
});
