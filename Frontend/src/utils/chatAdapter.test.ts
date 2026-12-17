import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBackendRequestBody,
  detectConversationPersona,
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

test('generateDemoReply keeps Sia warm/playful on brunch stories and switches cleanly to Dr. Maya when specified', () => {
  const story = generateDemoReply('Tell me a bedtime story about a star', 0);
  assert.ok(story.length > 30);

  const brunch = generateDemoReply(
    'Today i went out for brunch with my friends and it was so fun !had loads of food and clicked a ocean of pics!felt happy after a long time',
    0,
    'sia'
  );
  assert.ok(!brunch.toLowerCase().includes('follicular'));
  assert.ok(brunch.toLowerCase().includes('brunch') || brunch.toLowerCase().includes('gorgeous') || brunch.toLowerCase().includes('happy'));

  const doctor = generateDemoReply('I have fever 101F and chills', 0, 'maya');
  assert.ok(doctor.includes('Dr. Maya'));
});

test('detectConversationPersona keeps Sia as pure Sia by default and allows explicit/auto Dr. Maya switching', () => {
  const brunchDefault = detectConversationPersona('Had loads of food at brunch with friends!', []);
  assert.equal(brunchDefault.persona, 'sia');

  const casualAuto = detectConversationPersona('Hey, tell me something uplifting today!', [], 'sia', 'auto');
  assert.equal(casualAuto.persona, 'sia');

  const clinicalAuto = detectConversationPersona('I have a high fever and headache since morning', [], 'sia', 'auto');
  assert.equal(clinicalAuto.persona, 'maya');
  assert.equal(clinicalAuto.switched, true);

  const explicitMaya = detectConversationPersona('Ask Dr. Maya what I should do', [], 'sia', 'auto');
  assert.equal(explicitMaya.persona, 'maya');
});

test('generateDemoReply validates distress when user mentions feeling left out by friends instead of celebrating', () => {
  const msg = "Sometimes I feel too leftout. Am I too difficult to be there with!didn't expect this from my friends";
  const reply1 = generateDemoReply(msg, 0, 'sia');
  assert.ok(!reply1.toLowerCase().includes('glowing, gorgeous'));
  assert.ok(/left out|too difficult|stings|hurt|sidelined/i.test(reply1));

  const reply2 = generateDemoReply(msg, 0, 'sia', [
    { id: 'a1', role: 'assistant', content: reply1, timestamp: '8:02 AM' },
  ]);
  assert.notEqual(reply2, reply1);
});

test('generateDemoReply analyzes compound mood + topic prompts seriously (sad + gorgeous, food)', () => {
  const sadGlow = generateDemoReply('when i am sad how can i look gorgeous', 0, 'sia');
  assert.ok(!sadGlow.toLowerCase().includes('aww look at you glowing, gorgeous'));
  assert.ok(/sad|heavy|cold water|cool water|lip/i.test(sadGlow));

  const pizza = generateDemoReply('i ate pizza', 0, 'sia');
  assert.ok(/pizza/i.test(pizza));
  assert.ok(!pizza.toLowerCase().includes('okay wait—i ate pizza?!'));
});
