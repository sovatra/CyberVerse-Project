import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLegalAbuseReportDraft, parseRdapAbuseInfo } from './abuseReport';

test('parseRdapAbuseInfo extracts abuse-role email over general contact email and CIDR', () => {
  const sampleRdap = {
    handle: 'NET-203-0-113-0-1',
    name: 'EXAMPLE-ISP-NET',
    country: 'US',
    cidr0_cidrs: [{ v4prefix: '203.0.113.0', length: 24 }],
    entities: [
      {
        roles: ['registrant'],
        vcardArray: ['vcard', [['email', {}, 'text', 'noc@example.net']]],
        entities: [
          {
            roles: ['abuse'],
            vcardArray: [
              'vcard',
              [
                ['email', {}, 'text', 'mailto:ABUSE@example.net'],
                ['tel', {}, 'uri', 'tel:+1-555-0100'],
              ],
            ],
          },
        ],
      },
    ],
  };

  const result = parseRdapAbuseInfo('203.0.113.42', sampleRdap, 'host.example.net');
  assert.equal(result.networkHandle, 'NET-203-0-113-0-1');
  assert.equal(result.networkName, 'EXAMPLE-ISP-NET');
  assert.equal(result.country, 'US');
  assert.equal(result.cidr, '203.0.113.0/24');
  assert.deepEqual(result.abuseEmails, ['abuse@example.net']);
  assert.equal(result.abusePhone, '+1-555-0100');
  assert.equal(result.reverseDns, 'host.example.net');
  assert.ok(result.reportBody.includes('zero retaliatory traffic sent'));
});

test('buildLegalAbuseReportDraft neutralizes CRLF header injection attempts', () => {
  const draft = buildLegalAbuseReportDraft({
    ip: '198.51.100.7\r\nBcc: evil@attacker.example',
    networkName: 'ISP',
    reverseDns: null,
    checkedAt: '2026-12-27T00:00:00.000Z',
    incidentNote: 'Line1\r\nLine2',
  });
  assert.equal(draft.subject.includes('\r'), false);
  assert.equal(draft.subject.includes('\n'), false);
});
