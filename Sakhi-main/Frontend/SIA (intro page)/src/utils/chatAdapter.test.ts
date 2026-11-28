import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBackendRequestBody,
  extractReplyByPath,
  generateDemoReply,
  validateBackendConfig,
} from './chatAdapter';

test('validateBackendConfig accepts demo mode regardless of empty URL', () => {
  const res = validateBackendConfig({
    mode: 'demo',
    endpointUrl: '',
    authToken: '',
    requestMessageField: 'message',
    responseReplyPath: 'reply',
  });
  assert.equal(res.valid, true);
});

test('validateBackendConfig rejects empty or invalid URL in custom mode', () => {
  const emptyRes = validateBackendConfig({
    mode: 'custom',
    endpointUrl: '   ',
    authToken: '',
    requestMessageField: 'message',
    responseReplyPath: 'reply',
  });
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.error);

  const badProtocol = validateBackendConfig({
    mode: 'custom',
    endpointUrl: 'ftp://example.com/chat',
    authToken: '',
    requestMessageField: 'message',
    responseReplyPath: 'reply',
  });
  assert.equal(badProtocol.valid, false);

  const validCustom = validateBackendConfig({
    mode: 'custom',
    endpointUrl: 'https://api.example.com/v1/chat',
    authToken: 'secret-token',
    requestMessageField: 'prompt',
    responseReplyPath: 'data.reply',
  });
  assert.equal(validCustom.valid, true);
});

test('extractReplyByPath resolves flat, nested, and array JSON paths', () => {
  assert.equal(extractReplyByPath({ reply: 'Hello' }, 'reply'), 'Hello');
  assert.equal(
    extractReplyByPath({ data: { message: 'Nested answer' } }, 'data.message'),
    'Nested answer'
  );
  assert.equal(
    extractReplyByPath(
      { choices: [{ message: { content: 'OpenAI style reply' } }] },
      'choices.0.message.content'
    ),
    'OpenAI style reply'
  );
  assert.equal(extractReplyByPath({ reply: 42 }, 'reply'), null);
  assert.equal(extractReplyByPath({ other: 'x' }, 'missing.path'), null);
});

test('buildBackendRequestBody maps custom field and preserves history', () => {
  const body = buildBackendRequestBody(
    {
      mode: 'custom',
      endpointUrl: 'https://api.example.com/chat',
      authToken: '',
      requestMessageField: 'prompt',
      responseReplyPath: 'reply',
    },
    'Hi there',
    [{ id: '1', role: 'user', content: 'Previous', timestamp: '8:00 PM' }]
  );
  assert.equal(body.prompt, 'Hi there');
  assert.deepEqual(body.history, [{ role: 'user', content: 'Previous' }]);
});

test('generateDemoReply returns deterministic non-empty preview text', () => {
  const story = generateDemoReply('Tell me a bedtime story about a star', 0);
  assert.ok(story.length > 30);
  const fallback = generateDemoReply('What is the weather on Mars?', 1);
  assert.ok(fallback.includes('What is the weather on Mars?'));
});
