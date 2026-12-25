import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_PACKAGER_CONFIG,
  buildDebianScript,
  buildElectronBuilderYaml,
  buildFedoraQuickCommand,
  buildFedoraRpmSteps,
  buildFedoraScript,
  buildGithubWorkflowYaml,
  buildTargetDownloadBundles,
  generateAllPackagerFiles,
  normalizePackagerConfig,
  sanitizeAppId,
  sanitizeExecutableName,
  sanitizeProductName,
  sanitizeRepoSlug,
  sanitizeSemver,
} from './desktopPackagerEngine.ts';

test('sanitizers strip shell/YAML injection characters cleanly', () => {
  assert.equal(sanitizeProductName('CyberVerse; rm -rf /'), 'CyberVerse rm -rf');
  assert.equal(sanitizeAppId('Com.Evil;Inject'), 'com.evilinject');
  assert.equal(sanitizeAppId('no-dot-id'), 'com.cyberverse.desktop');
  assert.equal(sanitizeSemver('2.1.0-beta.1'), '2.1.0-beta.1');
  assert.equal(sanitizeSemver('bad;ver'), '1.0.0');
  assert.equal(sanitizeExecutableName('My App!'), 'my-app');
  assert.equal(sanitizeRepoSlug('https://github.com/sovatra/CyberVerse-Project.git'), 'sovatra/CyberVerse-Project');
  assert.equal(sanitizeRepoSlug('evil;rm -rf /'), 'sovatra/CyberVerse-Project');
});

test('normalizePackagerConfig enforces safe defaults when target arrays are empty', () => {
  const norm = normalizePackagerConfig({
    ...DEFAULT_PACKAGER_CONFIG,
    winTargets: [],
    macTargets: [],
    macArchs: [],
    linuxTargets: [],
  });
  assert.deepEqual(norm.winTargets, ['nsis']);
  assert.deepEqual(norm.macTargets, ['dmg']);
  assert.deepEqual(norm.macArchs, ['arm64']);
  assert.deepEqual(norm.linuxTargets, ['rpm', 'AppImage']);
});

test('buildElectronBuilderYaml includes embedded server bundle and Fedora rpm target', () => {
  const yaml = buildElectronBuilderYaml(DEFAULT_PACKAGER_CONFIG);
  assert.ok(yaml.includes('electron/server.bundle.cjs'));
  assert.ok(yaml.includes('target: rpm'));
  assert.ok(yaml.includes('target: AppImage'));
  assert.ok(yaml.includes('target: deb'));
  assert.ok(yaml.includes('target: nsis'));
  assert.ok(yaml.includes('target: portable'));
  assert.ok(yaml.includes('target: dmg'));
  assert.ok(!yaml.includes('${target}'));
  assert.ok(yaml.includes('name: cyberverse'));
  assert.ok(yaml.includes('artifactName: "${productName}-Setup-${version}-win-${arch}.${ext}"'));
});

test('buildFedoraScript includes rpm-build check and dnf install instruction', () => {
  const sh = buildFedoraScript(DEFAULT_PACKAGER_CONFIG);
  assert.ok(sh.includes('rpm-build'));
  assert.ok(sh.includes('sudo dnf install -y ./${RPM_FILE}'));
  assert.ok(sh.includes('npm run build:desktop-server'));
});

test('buildGithubWorkflowYaml and generateAllPackagerFiles emit all 5 clean artifacts', () => {
  const wf = buildGithubWorkflowYaml(DEFAULT_PACKAGER_CONFIG);
  assert.ok(wf.includes('windows-latest'));
  assert.ok(wf.includes('ubuntu-latest'));
  assert.ok(wf.includes('macos-15-intel'));
  assert.ok(wf.includes('release/*.rpm'));
  assert.ok(wf.includes('actions/checkout@v7'));
  assert.ok(wf.includes('actions/upload-artifact@v7'));
  assert.ok(wf.includes('AllowDevelopmentWithoutDevLicense'));
  assert.ok(wf.includes('winCodeSign-2.6.0'));
  assert.ok(wf.includes("continue-on-error: ${{ matrix.platform == 'macos' }}"));
  assert.ok(wf.includes('always()'));
  assert.ok(wf.includes('fail_on_unmatched_files: false'));
  assert.ok(wf.includes('check_files'));

  const files = generateAllPackagerFiles(DEFAULT_PACKAGER_CONFIG);
  assert.equal(files.length, 5);
  assert.ok(buildFedoraQuickCommand(DEFAULT_PACKAGER_CONFIG).includes('build-fedora.sh'));
});

test('buildFedoraRpmSteps emits complete sanitized dnf and rpm commands', () => {
  const steps = buildFedoraRpmSteps({
    ...DEFAULT_PACKAGER_CONFIG,
    productName: 'CyberVerse;evil',
    version: '2.3.4',
    executableName: 'My App!',
  });
  assert.equal(steps.length, 5);
  assert.ok(steps[0].command.includes('rpm-build'));
  assert.ok(steps[1].command.includes('scripts/build-fedora.sh'));
  assert.ok(steps[2].command.includes('--linux rpm'));
  assert.ok(steps[3].command.includes('sudo dnf install -y ./release/CyberVerseevil-2.3.4-linux-x64.rpm'));
  assert.ok(steps[3].command.includes('which my-app'));
  assert.ok(steps[4].command.includes('AppImage'));
});

test('buildTargetDownloadBundles and buildDebianScript provide all platform downloads', () => {
  const bundles = buildTargetDownloadBundles(DEFAULT_PACKAGER_CONFIG);
  assert.equal(bundles.length, 6);
  const fedora = bundles.find((b) => b.id === 'target-fedora-rpm');
  const ubuntu = bundles.find((b) => b.id === 'target-ubuntu-deb');
  const win = bundles.find((b) => b.id === 'target-windows-exe');
  const mac = bundles.find((b) => b.id === 'target-macos-dmg');
  assert.equal(fedora?.filename, 'build-fedora.sh');
  assert.equal(ubuntu?.filename, 'build-ubuntu-deb.sh');
  assert.equal(win?.filename, 'build-windows.ps1');
  assert.equal(mac?.filename, 'build-macos.sh');
  assert.ok(buildDebianScript(DEFAULT_PACKAGER_CONFIG).includes('apt install -y ./release/'));
});
