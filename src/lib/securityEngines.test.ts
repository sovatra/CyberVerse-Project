import test from 'node:test';
import assert from 'node:assert/strict';
import { auditHttpHeaders, auditPackageManifest, runPassiveVulnerabilityScan } from './vulnScanner';
import { auditPortManifest } from './portAuditor';
import { auditTlsProfile, parseTlsConfigSnippet } from './tlsAnalyzer';
import { analyzeForSqlInjection } from './sqliDetector';
import { evaluateEventAgainstRules, matchesAlertRule } from './alertEngine';
import {
  buildSvgSeriesGeometry,
  generateBandwidthSeries,
  getInterfaceUtilizations,
  summarizeBandwidthSeries,
} from './bandwidthTelemetry';
import {
  createNextGeoVector,
  interpolateArcPoint,
  latLonToGlobePoint,
} from './geoTelemetry';
import {
  authenticateLocalAccount,
  canPerformProtectedAction,
  createGuestSession,
  DEFAULT_ACCOUNTS,
  migrateDemoAccounts,
  registerLocalAccount,
} from './authSession';
import {
  calculateByteEntropy,
  evaluateLocalFileSignals,
  summarizeEndpointFindings,
} from './endpointEngine';
import { getTranslations } from './i18n';
import type { AlertRule, EndpointFileFinding, HostTlsProfile, ThreatEvent } from './types';

test('vulnScanner flags missing headers, unsafe CORS, and vulnerable packages', () => {
  const rawHeaders = [
    'Server: nginx/1.24.0',
    'Access-Control-Allow-Origin: *',
    'Access-Control-Allow-Credentials: true',
    'Set-Cookie: session=abc123; Path=/',
  ].join('\n');

  const rawPkg = JSON.stringify({
    dependencies: {
      lodash: '4.17.19',
      minimist: '1.2.5',
    },
  });

  const headerFindings = auditHttpHeaders(rawHeaders, 'web-01');
  assert.ok(headerFindings.some((f) => f.id.includes('HDR-CORS-CRIT')));
  assert.ok(headerFindings.some((f) => f.id.includes('HDR-CSP')));
  assert.ok(headerFindings.some((f) => f.id.includes('HDR-COOKIE')));

  const depFindings = auditPackageManifest(rawPkg, 'web-01');
  assert.equal(depFindings.length, 2);
  assert.ok(depFindings.some((f) => f.cve === 'CVE-2021-44906'));

  const report = runPassiveVulnerabilityScan({
    targetName: 'web-01',
    rawHeaders,
    rawPackageJson: rawPkg,
  });
  assert.ok(report.score < 50);
  assert.ok(report.counts.critical >= 2);
});

test('portAuditor parses port manifests and generates defensive firewall rules', () => {
  const manifest = `
    22/tcp open ssh
    23/tcp open telnet
    443/tcp open https
    6379/tcp open redis
    127.0.0.1:5432 open postgres
  `;
  const result = auditPortManifest(manifest);
  assert.equal(result.totalParsed, 5);
  assert.equal(result.criticalCount, 2); // 23 + 6379
  assert.ok(result.firewallRules.some((r) => r.includes('port 23')));
  assert.ok(result.firewallRules.some((r) => r.includes('port 6379')));
});

test('tlsAnalyzer grades hardened TLS 1.3 profile as A+ and weak legacy profile as F', () => {
  const strongProfile: HostTlsProfile = {
    host: 'secure.example.internal',
    protocols: ['TLSv1.2', 'TLSv1.3'],
    ciphers: ['TLS_AES_256_GCM_SHA384', 'ECDHE-ECDSA-AES256-GCM-SHA384'],
    keyType: 'ECDSA-P384',
    issuer: 'DigiCert',
    expiresInDays: 180,
    hstsEnabled: true,
    hstsMaxAge: 31536000,
    ocspStapling: true,
    sanList: ['secure.example.internal'],
  };
  const strongAudit = auditTlsProfile(strongProfile);
  assert.equal(strongAudit.grade, 'A+');
  assert.equal(strongAudit.issues.length, 0);

  const weakProfile = parseTlsConfigSnippet(
    'legacy.example.internal',
    `ssl_protocols SSLv3 TLSv1.0;
     ssl_ciphers RC4-SHA:3DES;
     key: RSA-1024;
     expires_in_days: -5;`
  );
  const weakAudit = auditTlsProfile(weakProfile);
  assert.equal(weakAudit.grade, 'F');
  assert.ok(weakAudit.deprecatedProtocols.includes('SSLv3'));
  assert.ok(weakAudit.weakCiphers.length >= 2);
});

test('sqliDetector catches log probes and unsafe SQL concatenation while passing clean queries', () => {
  const maliciousSample = [
    "GET /api/users?id=10' OR 1=1-- HTTP/1.1",
    'GET /api/items?cat=books UNION SELECT username, password FROM users HTTP/1.1',
    'const q = "SELECT * FROM orders WHERE id = " + req.query.id;',
  ].join('\n');

  const detected = analyzeForSqlInjection(maliciousSample);
  assert.equal(detected.verdict, 'Critical Detection');
  assert.ok(detected.matches.some((m) => m.ruleId === 'SQLI-001'));
  assert.ok(detected.matches.some((m) => m.ruleId === 'SQLI-002'));
  assert.ok(detected.matches.some((m) => m.ruleId === 'SQLI-007'));

  const cleanSample = `
    GET /api/orders?page=2&sort=created_at HTTP/1.1
    const res = await db.query('SELECT id, total FROM orders WHERE org_id = $1', [orgId]);
  `;
  const cleanResult = analyzeForSqlInjection(cleanSample);
  assert.equal(cleanResult.verdict, 'Clean');
  assert.equal(cleanResult.matches.length, 0);
});

test('alertEngine matches enabled rules by severity, category, and keyword', () => {
  const event: ThreatEvent = {
    id: 'INC-1',
    timestamp: '2026-12-19T14:00:00Z',
    severity: 'critical',
    category: 'SQL Injection',
    title: 'Blocked UNION SELECT on invoices API',
    sourceIp: '203.0.113.10',
    targetAsset: 'api-core-01',
    sensor: 'WAF-01',
    status: 'open',
    assignee: 'Elena Vance',
    summary: 'WAF blocked UNION SELECT attempt',
    recommendedAction: 'Check prepared statements',
  };

  const ruleMatch: AlertRule = {
    id: 'R1',
    name: 'SQLi Invoices',
    enabled: true,
    minSeverity: 'high',
    category: 'SQL Injection',
    keyword: 'invoices',
    channel: 'PagerDuty On-Call',
    autoEscalate: true,
    createdAt: '2026-12-19T00:00:00Z',
    triggerCount: 0,
  };

  const ruleDisabled: AlertRule = { ...ruleMatch, id: 'R2', enabled: false };
  const ruleWrongCategory: AlertRule = { ...ruleMatch, id: 'R3', category: 'TLS Policy' };

  assert.equal(matchesAlertRule(event, ruleMatch), true);
  assert.equal(matchesAlertRule(event, ruleDisabled), false);
  assert.equal(matchesAlertRule(event, ruleWrongCategory), false);
  assert.equal(evaluateEventAgainstRules(event, [ruleMatch, ruleDisabled, ruleWrongCategory]).length, 1);
});

test('geoTelemetry projects front/back hemisphere coordinates and interpolates elevated arcs', () => {
  const front = latLonToGlobePoint(11.55, 104.92, 104.92, 11.55, 150, 200, 200);
  assert.equal(front.visible, true);
  assert.ok(Math.abs(front.x - 200) < 0.01);
  assert.ok(Math.abs(front.y - 200) < 0.01);

  const antipode = latLonToGlobePoint(-11.55, -75.08, 104.92, 11.55, 150, 200, 200);
  assert.equal(antipode.visible, false);

  const mid = interpolateArcPoint(52.36, 4.9, 11.55, 104.92, 0.5);
  assert.ok(mid.altitudeScale > 1.1);

  const critVec = createNextGeoVector(0, true);
  assert.equal(critVec.severity, 'critical');
  assert.ok(critVec.throughputMbps > 0);
});

test('bandwidthTelemetry generates valid throughput series, utilization metrics, and SVG paths', () => {
  const series = generateBandwidthSeries('5m', 'all', 2);
  assert.equal(series.length, 16);
  const summary = summarizeBandwidthSeries(series);
  assert.ok(summary.peakInboundMbps >= summary.latestInboundMbps);
  assert.ok(summary.avgPacketRateKpps > 0);

  const geom = buildSvgSeriesGeometry(
    series.map((p) => p.inboundMbps),
    600,
    180,
    4000
  );
  assert.ok(geom.linePath.startsWith('M '));
  assert.ok(geom.areaPath.endsWith(' Z'));
  assert.equal(geom.coords.length, 16);

  const ifaces = getInterfaceUtilizations(1);
  assert.equal(ifaces.length, 3);
  assert.ok(ifaces.every((i) => i.utilizationPct >= 0 && i.utilizationPct <= 100));
});

test('i18n returns complete English and Khmer translation dictionaries', () => {
  const en = getTranslations('en');
  const km = getTranslations('km');
  assert.equal(en.langLabel, 'English');
  assert.equal(km.langLabel, 'ភាសាខ្មែរ');
  assert.ok(km.navItems.network.length > 0);
  assert.ok(km.bandwidth.title.includes('Bandwidth'));
});

test('authSession enforces guest read-only gate and validates local sign-in and registration', () => {
  const guest = createGuestSession();
  assert.equal(canPerformProtectedAction(guest), false);
  assert.equal(canPerformProtectedAction(null), false);

  const badLogin = authenticateLocalAccount(DEFAULT_ACCOUNTS, 'analyst@cyberverse.sec', 'wrongpass');
  assert.equal(badLogin.ok, false);

  const goodLogin = authenticateLocalAccount(
    DEFAULT_ACCOUNTS,
    'analyst@cyberverse.sec',
    'CyberVerse2026!'
  );
  assert.equal(goodLogin.ok, true);
  if (goodLogin.ok) {
    assert.equal(canPerformProtectedAction(goodLogin.session), true);
  }

  const reg = registerLocalAccount(
    DEFAULT_ACCOUNTS,
    'Sovatra Reth',
    'sovatra@cyberverse.sec',
    'StrongPass123',
    'Endpoint Engineer'
  );
  assert.equal(reg.ok, true);

  const migrated = migrateDemoAccounts([
    {
      id: 'USR-DEMO-01',
      name: 'Elena Vance',
      email: 'admin@cyberverse.sec',
      role: 'Security Admin',
      passwordHash: 'legacy',
      createdAt: '2026-12-01T00:00:00Z',
    },
  ]);
  assert.equal(
    migrated.some((a) => a.email === 'admin@cyberverse.sec'),
    false
  );
  assert.equal(
    migrated.some((a) => a.email === 'analyst@cyberverse.sec' && a.role === 'SOC Analyst'),
    true
  );
});

test('endpointEngine summarizes risk tiers and scores local files cleanly', () => {
  const sampleFindings: EndpointFileFinding[] = [
    {
      id: 'F1',
      deviceId: 'D1',
      fileName: 'dropper.exe',
      filePath: 'C:\\Temp\\dropper.exe',
      fileSizeKb: 420,
      riskLevel: 'critical',
      threatType: 'Trojan',
      detectionLayer: 'kernel',
      signature: 'Test.Crit',
      sha256: 'abc',
      reason: 'Unsigned service',
      recommendation: 'Delete',
      status: 'active',
      detectedAt: '2026-12-24T00:00:00Z',
    },
    {
      id: 'F2',
      deviceId: 'D1',
      fileName: 'helper.ps1',
      filePath: 'C:\\Temp\\helper.ps1',
      fileSizeKb: 18,
      riskLevel: 'high',
      threatType: 'Script',
      detectionLayer: 'filesystem',
      signature: 'Test.High',
      sha256: 'def',
      reason: 'Encoded script',
      recommendation: 'Quarantine',
      status: 'active',
      detectedAt: '2026-12-24T00:00:00Z',
    },
  ];
  const summary = summarizeEndpointFindings(sampleFindings);
  assert.equal(summary.critical, 1);
  assert.equal(summary.high, 1);
  assert.equal(summary.medium, 0);
  assert.equal(summary.low, 0);
  assert.ok(summary.healthScore < 100);

  const payload = new TextEncoder().encode('powershell -encodedcommand ZQBjAGgAbwA=');
  assert.ok(calculateByteEntropy(payload) > 0);
  const analysis = evaluateLocalFileSignals({
    fileName: 'statement.pdf.exe',
    fileSizeBytes: payload.length,
    mimeType: 'application/octet-stream',
    sha256: 'abc123',
    bytes: payload,
  });
  assert.equal(analysis.riskLevel, 'critical');
  assert.ok(analysis.indicators.length >= 2);
});


