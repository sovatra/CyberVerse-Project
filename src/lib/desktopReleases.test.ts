import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyReleaseAsset,
  detectDesktopOsKey,
  formatBytesMb,
  pickPrimaryAssetForOs,
  sortReleaseAssets,
} from './desktopReleases.ts';

test('formatBytesMb formats MB cleanly', () => {
  assert.equal(formatBytesMb(0), '—');
  assert.equal(formatBytesMb(250 * 1024 * 1024), '250 MB');
  assert.equal(formatBytesMb(4.5 * 1024 * 1024), '4.5 MB');
});

test('classifyReleaseAsset classifies all real desktop installer formats and rejects insecure URLs', () => {
  const winSetup = classifyReleaseAsset({
    name: 'CyberVerse-Setup-1.0.0-win-x64.exe',
    size: 120 * 1024 * 1024,
    browser_download_url: 'https://github.com/sovatra/CyberVerse-Project/releases/download/v1.0.0/CyberVerse-Setup-1.0.0-win-x64.exe',
  });
  assert.equal(winSetup?.platform, 'windows');
  assert.equal(winSetup?.format, 'exe-setup');
  assert.equal(winSetup?.recommended, true);

  const winPort = classifyReleaseAsset({
    name: 'CyberVerse-Portable-1.0.0-win-x64.exe',
    size: 118 * 1024 * 1024,
    browser_download_url: 'https://github.com/sovatra/CyberVerse-Project/releases/download/v1.0.0/CyberVerse-Portable-1.0.0-win-x64.exe',
  });
  assert.equal(winPort?.format, 'exe-portable');
  assert.equal(winPort?.recommended, false);

  const macArm = classifyReleaseAsset({
    name: 'CyberVerse-1.0.0-mac-arm64.dmg',
    size: 130 * 1024 * 1024,
    browser_download_url: 'https://github.com/sovatra/CyberVerse-Project/releases/download/v1.0.0/CyberVerse-1.0.0-mac-arm64.dmg',
  });
  assert.equal(macArm?.platform, 'macos');
  assert.equal(macArm?.arch, 'arm64');
  assert.equal(macArm?.recommended, true);

  const appImg = classifyReleaseAsset({
    name: 'CyberVerse-1.0.0-linux-x64.AppImage',
    size: 112 * 1024 * 1024,
    browser_download_url: 'https://github.com/sovatra/CyberVerse-Project/releases/download/v1.0.0/CyberVerse-1.0.0-linux-x64.AppImage',
  });
  assert.equal(appImg?.platform, 'linux');
  assert.equal(appImg?.format, 'appimage');

  const rpm = classifyReleaseAsset({
    name: 'CyberVerse-1.0.0-linux-x64.rpm',
    size: 105 * 1024 * 1024,
    browser_download_url: 'https://github.com/sovatra/CyberVerse-Project/releases/download/v1.0.0/CyberVerse-1.0.0-linux-x64.rpm',
  });
  assert.equal(rpm?.format, 'rpm');

  const rejected = classifyReleaseAsset({
    name: 'evil.exe',
    size: 100,
    browser_download_url: 'http://insecure.example/evil.exe',
  });
  assert.equal(rejected, null);

  const sorted = sortReleaseAssets([winPort!, winSetup!, rpm!, appImg!, macArm!]);
  assert.equal(pickPrimaryAssetForOs(sorted, 'windows')?.format, 'exe-setup');
  assert.equal(pickPrimaryAssetForOs(sorted, 'linux')?.format, 'appimage');
  assert.equal(pickPrimaryAssetForOs(sorted, 'macos')?.arch, 'arm64');
});

test('detectDesktopOsKey detects Windows, macOS, and Linux accurately', () => {
  assert.equal(detectDesktopOsKey('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'windows');
  assert.equal(detectDesktopOsKey('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5)'), 'macos');
  assert.equal(detectDesktopOsKey('Mozilla/5.0 (X11; Fedora; Linux x86_64)'), 'linux');
});
