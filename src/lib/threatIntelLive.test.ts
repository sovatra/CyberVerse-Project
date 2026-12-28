import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeCisaKev,
  normalizeDshieldVectors,
  normalizeFeodoVectors,
  parseRssItems,
  sanitizeExternalUrl,
} from './threatIntelLive';

test('sanitizeExternalUrl enforces https only and rejects javascript/http URLs', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('http://example.com/news'), null);
  assert.equal(
    sanitizeExternalUrl('https://www.cisa.gov/known-exploited-vulnerabilities-catalog'),
    'https://www.cisa.gov/known-exploited-vulnerabilities-catalog'
  );
});

test('parseRssItems safely parses RSS items, decodes entities, and drops unsafe links', () => {
  const xml = `
    <rss><channel>
      <item>
        <title><![CDATA[Critical Zero-Day &amp; Patch Advisory&#x3f;]]></title>
        <link>https://isc.sans.edu/diary/12345</link>
        <pubDate>Sun, 27 Dec 2026 06:00:00 +0000</pubDate>
        <description><![CDATA[<p>I&&#x23&#x3b;x26&#x3b;&#x23&#x3b;39&#x3b;m patching &lt;immediately&gt;.&#xd;</p>]]></description>
      </item>
      <item>
        <title>Unsafe Link Item</title>
        <link>javascript:void(0)</link>
        <description>Should be skipped</description>
      </item>
    </channel></rss>`;
  const items = parseRssItems(xml, 'SANS ISC', 5);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Critical Zero-Day & Patch Advisory?');
  assert.equal(items[0].summary, "I'm patching .");
  assert.ok(!items[0].summary.includes('<p>'));
  assert.equal(items[0].category, 'advisory');
});

test('parseRssItems parses Atom <entry> blocks with href links', () => {
  const atomXml = `
    <feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <title>CISA Industrial Control Advisory</title>
        <link rel="alternate" href="https://www.cisa.gov/news-events/ics-advisories/icsa-26-01" />
        <updated>2026-12-27T08:15:00Z</updated>
        <summary>Patch firmware immediately.</summary>
      </entry>
    </feed>`;
  const items = parseRssItems(atomXml, 'CISA Advisories', 5);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'CISA Industrial Control Advisory');
  assert.equal(items[0].link, 'https://www.cisa.gov/news-events/ics-advisories/icsa-26-01');
  assert.equal(items[0].category, 'advisory');
});

test('normalizeFeodoVectors maps valid botnet C2 JSON rows with honest source attribution', () => {
  const rows = [
    {
      ip_address: '198.51.100.42',
      port: 8443,
      status: 'online',
      country: 'NL',
      as_number: 64500,
      as_name: 'TestHost',
      malware: 'QakBot',
      last_online: '2026-12-26',
    },
    { ip_address: 'not-an-ip' },
  ];
  const vecs = normalizeFeodoVectors(rows, 5);
  assert.equal(vecs.length, 1);
  assert.equal(vecs[0].originCountry, 'Netherlands');
  assert.equal(vecs[0].targetHost, 'feodotracker.abuse.ch');
  assert.equal(vecs[0].vectorType, 'Botnet C2');
  assert.equal(vecs[0].severity, 'critical');
});

test('normalizeDshieldVectors maps sensor attack rows cleanly', () => {
  const vecs = normalizeDshieldVectors([{ ip: '203.0.113.55', attacks: 640, mindate: '2026-12-26' }], {
    '203.0.113.55': 'DE',
  });
  assert.equal(vecs.length, 1);
  assert.equal(vecs[0].originCountry, 'Germany');
  assert.equal(vecs[0].vectorType, 'Sensor Scan');
  assert.equal(vecs[0].severity, 'critical');
});

test('normalizeCisaKev sorts newest entries first and reports total catalog count', () => {
  const payload = {
    vulnerabilities: [
      {
        cveID: 'CVE-2025-1111',
        vendorProject: 'VendorA',
        product: 'ProdA',
        vulnerabilityName: 'Older Bug',
        dateAdded: '2025-01-10',
        dueDate: '2025-01-31',
        shortDescription: 'Old desc',
        requiredAction: 'Patch',
        knownRansomwareCampaignUse: 'Unknown',
      },
      {
        cveID: 'CVE-2026-9999',
        vendorProject: 'VendorB',
        product: 'ProdB',
        vulnerabilityName: 'New Bug',
        dateAdded: '2026-12-23',
        dueDate: '2027-01-13',
        shortDescription: 'New desc',
        requiredAction: 'Update',
        knownRansomwareCampaignUse: 'Known',
      },
    ],
  };
  const out = normalizeCisaKev(payload, 5);
  assert.equal(out.total, 2);
  assert.equal(out.items[0].cveID, 'CVE-2026-9999');
});
