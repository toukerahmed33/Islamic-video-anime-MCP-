import test from 'node:test';
import assert from 'node:assert/strict';
import { createMcpHandler } from '@modelcontextprotocol/server';
import {
  createHiwsMcpServer,
  isOriginAllowed,
  normalizeOriginHostname,
  verifyBearerToken,
} from './server';

test('normalizeOriginHostname accepts bare hostnames, URLs, and IPv6 while rejecting wildcards', () => {
  assert.equal(normalizeOriginHostname('studio.example.com'), 'studio.example.com');
  assert.equal(normalizeOriginHostname('https://Studio.Example.com:8443/path'), 'studio.example.com');
  assert.equal(normalizeOriginHostname('[::1]:3000'), '[::1]');
  assert.equal(normalizeOriginHostname('*.example.com'), null);
  assert.equal(normalizeOriginHostname('javascript:alert(1)'), null);
  assert.equal(normalizeOriginHostname('   '), null);
});

test('isOriginAllowed permits omitted Origin and allowlisted hosts only', () => {
  assert.equal(isOriginAllowed(undefined, ['localhost']), true);
  assert.equal(isOriginAllowed('http://localhost:3000', ['localhost']), true);
  assert.equal(isOriginAllowed('https://studio.example.com', ['https://studio.example.com']), true);
  assert.equal(isOriginAllowed('https://evil.example.com', ['localhost']), false);
  assert.equal(isOriginAllowed('javascript:alert(1)', ['localhost']), false);
  assert.equal(isOriginAllowed('not-a-url', ['localhost']), false);
});

test('verifyBearerToken enforces constant-time token when configured', () => {
  assert.equal(verifyBearerToken(undefined, '').authorized, true);
  assert.equal(verifyBearerToken(undefined, 'secret-token').authorized, false);
  assert.equal(verifyBearerToken('Bearer wrong', 'secret-token').authorized, false);
  assert.equal(verifyBearerToken('Bearer secret-token', 'secret-token').authorized, true);
});

test('createMcpHandler handles real MCP v2 tools/list and tools/call over Fetch Request', async () => {
  const handler = createMcpHandler(() => createHiwsMcpServer(), { legacy: 'stateless' });

  const listReq = new Request('http://localhost:3000/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 10,
      method: 'tools/list',
      params: {},
    }),
  });

  const listRes = await handler.fetch(listReq);
  assert.equal(listRes.status, 200);
  const listBody = await listRes.text();
  assert.ok(listBody.includes('list_historical_periods'));
  assert.ok(listBody.includes('get_city_profile'));
  assert.ok(listBody.includes('validate_skill_frontmatter'));
  assert.ok(listBody.includes('build_scene_spec_outline'));

  const callReq = new Request('http://localhost:3000/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 11,
      method: 'tools/call',
      params: {
        name: 'get_city_profile',
        arguments: { identifier: 'cordoba-10c' },
      },
    }),
  });

  const callRes = await handler.fetch(callReq);
  assert.equal(callRes.status, 200);
  const callBody = await callRes.text();
  assert.ok(callBody.includes('Cordoba'));
  assert.ok(callBody.includes('Al-Andalus'));
});
