const assert = require('node:assert/strict');
const test = require('node:test');
const express = require('express');
const authRoutes = require('../routes/authRoutes');

test('limits password reset requests by client IP', async (t) => {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  });

  const { port } = server.address();
  const statuses = [];
  for (let request = 0; request < 6; request++) {
    const response = await fetch(`http://127.0.0.1:${port}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'invalid-email' }),
    });
    statuses.push(response.status);
  }

  assert.deepEqual(statuses, [400, 400, 400, 400, 400, 429]);
});
