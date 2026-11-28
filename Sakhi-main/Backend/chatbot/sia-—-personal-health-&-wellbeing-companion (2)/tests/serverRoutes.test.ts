import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';

process.env.SIA_NO_LISTEN = '1';

const { createApp } = await import('../server');

async function withServer(fn: (baseUrl: string) => Promise<void>) {
  const app = createApp();
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const { port } = server.address() as AddressInfo;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

test('GET /api/health responds with ok: true', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
  });
});

test('POST /api/chat validates empty input and preserves urgent safety guidance even if API key is missing', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';

  try {
    await withServer(async (baseUrl) => {
      const badRes = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: '   ' }),
      });
      assert.equal(badRes.status, 400);

      const urgentRes = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Someone is following me and I am scared.',
          personaPref: 'playful',
          isAdultConfirmed: true,
        }),
      });
      assert.equal(urgentRes.status, 503);
      const urgentJson = await urgentRes.json();
      assert.equal(urgentJson.activePersona, 'safety_advocate');
      assert.equal(urgentJson.urgentSafety.level, 'safety_danger');
      assert.ok(Array.isArray(urgentJson.urgentSafety.immediateSteps));
    });
  } finally {
    process.env.GEMINI_API_KEY = prevKey;
  }
});

test('POST /api/report/analyze validates missing report content', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/report/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reportText: '' }),
    });
    assert.equal(res.status, 400);
  });
});
