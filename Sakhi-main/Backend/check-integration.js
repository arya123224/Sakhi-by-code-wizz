#!/usr/bin/env node

/**
 * AWS Bedrock Integration Health Check
 * Quick diagnostic tool to verify the integration is working
 * 
 * Usage: node check-integration.js
 */

const fs = require('fs');
const path = require('path');

console.log('\n╔════════════════════════════════════════════════════════════════╗');
console.log('║  AWS Bedrock Integration Health Check                         ║');
console.log('╚════════════════════════════════════════════════════════════════╝\n');

let allChecks = true;

// Check 1: .env file exists
console.log('[ 1/7 ] Checking if .env file exists...');
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  console.log('        ✅ .env file found\n');
} else {
  console.log('        ❌ .env file NOT found');
  console.log('        → Create Backend/.env from .env.example\n');
  allChecks = false;
}

// Check 2: AWS token in .env
console.log('[ 2/7 ] Checking AWS_BEARER_TOKEN_BEDROCK...');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  if (envContent.includes('AWS_BEARER_TOKEN_BEDROCK')) {
    const match = envContent.match(/AWS_BEARER_TOKEN_BEDROCK=(.+)/);
    if (match && match[1] && match[1].trim() !== '') {
      const token = match[1].trim();
      console.log('        ✅ AWS token is configured');
      console.log(`        → Token preview: ${token.substring(0, 20)}...${token.substring(token.length - 10)}\n`);
    } else {
      console.log('        ❌ AWS token is empty');
      console.log('        → Add your AWS Bedrock API key to .env\n');
      allChecks = false;
    }
  } else {
    console.log('        ❌ AWS_BEARER_TOKEN_BEDROCK not found in .env');
    console.log('        → Add this line: AWS_BEARER_TOKEN_BEDROCK=your_token_here\n');
    allChecks = false;
  }
}

// Check 3: Bedrock client file
console.log('[ 3/7 ] Checking Bedrock client file...');
const bedrockClientPath = path.join(__dirname, 'src', 'lib', 'bedrock.ts');
if (fs.existsSync(bedrockClientPath)) {
  console.log('        ✅ bedrock.ts found\n');
} else {
  console.log('        ❌ bedrock.ts NOT found');
  console.log('        → File should be at: Backend/src/lib/bedrock.ts\n');
  allChecks = false;
}

// Check 4: Bedrock service file
console.log('[ 4/7 ] Checking Bedrock service file...');
const bedrockServicePath = path.join(__dirname, 'src', 'modules', 'chatbot', 'chatbot-bedrock.service.ts');
if (fs.existsSync(bedrockServicePath)) {
  console.log('        ✅ chatbot-bedrock.service.ts found\n');
} else {
  console.log('        ❌ chatbot-bedrock.service.ts NOT found');
  console.log('        → File should be at: Backend/src/modules/chatbot/chatbot-bedrock.service.ts\n');
  allChecks = false;
}

// Check 5: Updated routes file
console.log('[ 5/7 ] Checking updated routes file...');
const routesPath = path.join(__dirname, 'src', 'modules', 'chatbot', 'chatbot.routes.ts');
if (fs.existsSync(routesPath)) {
  const routesContent = fs.readFileSync(routesPath, 'utf8');
  if (routesContent.includes('handleBedrockChatRequest')) {
    console.log('        ✅ Routes updated to use Bedrock\n');
  } else {
    console.log('        ❌ Routes NOT updated');
    console.log('        → chatbot.routes.ts should import handleBedrockChatRequest\n');
    allChecks = false;
  }
} else {
  console.log('        ❌ chatbot.routes.ts NOT found\n');
  allChecks = false;
}

// Check 6: Updated env config
console.log('[ 6/7 ] Checking environment config...');
const envConfigPath = path.join(__dirname, 'src', 'config', 'env.ts');
if (fs.existsSync(envConfigPath)) {
  const envConfigContent = fs.readFileSync(envConfigPath, 'utf8');
  if (envConfigContent.includes('AWS_BEARER_TOKEN_BEDROCK')) {
    console.log('        ✅ Environment config includes AWS token\n');
  } else {
    console.log('        ❌ Environment config NOT updated');
    console.log('        → src/config/env.ts should include AWS_BEARER_TOKEN_BEDROCK\n');
    allChecks = false;
  }
} else {
  console.log('        ❌ env.ts NOT found\n');
  allChecks = false;
}

// Check 7: node_modules
console.log('[ 7/7 ] Checking dependencies...');
const nodeModulesPath = path.join(__dirname, 'node_modules');
if (fs.existsSync(nodeModulesPath)) {
  console.log('        ✅ Dependencies installed\n');
} else {
  console.log('        ❌ Dependencies NOT installed');
  console.log('        → Run: npm install\n');
  allChecks = false;
}

// Summary
console.log('\n╔════════════════════════════════════════════════════════════════╗');
if (allChecks) {
  console.log('║  ✅ ALL CHECKS PASSED                                          ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');
  console.log('Your AWS Bedrock integration is properly configured!\n');
  console.log('Next steps:');
  console.log('  1. Build TypeScript:    npm run build');
  console.log('  2. Start the server:    npm run dev');
  console.log('  3. Test the chatbot:    node test-bedrock.js\n');
} else {
  console.log('║  ❌ SOME CHECKS FAILED                                         ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');
  console.log('Please fix the issues above before starting the server.\n');
  console.log('For help, see:');
  console.log('  • BEDROCK_QUICKSTART.md');
  console.log('  • Backend/BEDROCK_INTEGRATION.md\n');
  process.exit(1);
}
