// Test AWS Bedrock API directly - Fixed version
const AWS_REGION = 'ap-southeast-2';
const MODEL_ID = 'anthropic.claude-3-sonnet-20240229-v1:0';
const BEDROCK_ENDPOINT = `https://bedrock-runtime.${AWS_REGION}.amazonaws.com`;
const API_KEY = process.env.AWS_BEARER_TOKEN_BEDROCK || 'YOUR_API_KEY_HERE';

async function testBedrockAPI() {
  console.log('?? Testing AWS Bedrock API Connection...\n');
  console.log('Configuration:');
  console.log(`- Region: ${AWS_REGION}`);
  console.log(`- Model: ${MODEL_ID}`);
  console.log(`- Endpoint: ${BEDROCK_ENDPOINT}`);
  console.log(`- API Key: ${API_KEY.substring(0, 15)}...`);
  console.log('');

  const requestBody = {
    modelId: MODEL_ID,
    messages: [
      {
        role: 'user',
        content: [{ text: 'Hello, can you hear me?' }]
      }
    ],
    inferenceConfig: {
      maxTokens: 100,
      temperature: 0.7
    }
  };

  const url = `${BEDROCK_ENDPOINT}/model/${MODEL_ID}/converse`;
  console.log(`?? Calling: ${url}\n`);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
        'Accept': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    console.log(`?? Response Status: ${response.status} ${response.statusText}`);
    console.log(`?? Response Headers:`, JSON.stringify(Object.fromEntries(response.headers.entries()), null, 2));
    console.log('');

    const responseText = await response.text();
    console.log(`?? Response Body:\n${responseText}\n`);

    if (response.ok) {
      const data = JSON.parse(responseText);
      const reply = data.output?.message?.content?.[0]?.text;
      console.log('? SUCCESS!');
      console.log(`?? Sia replied: ${reply}`);
    } else {
      console.log('? ERROR: AWS Bedrock returned an error');
      console.log('Check if:');
      console.log('1. Your API key is valid and not expired');
      console.log('2. The key was generated in ap-southeast-2 region');
      console.log('3. You have access to Claude 3 Sonnet model');
      console.log('4. The model ID is correct for your region');
    }
  } catch (error) {
    console.log('? NETWORK ERROR:', error.message);
    console.log(error);
    console.log('');
    console.log('This could mean:');
    console.log('- No internet connection');
    console.log('- Firewall blocking AWS endpoints');
    console.log('- DNS resolution issue');
  }
}

testBedrockAPI();
