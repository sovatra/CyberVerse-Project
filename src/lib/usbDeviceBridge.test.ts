import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeUsbDeviceIssues,
  classifyUsbVidPid,
  maskSerial,
  parseAdbBatteryOutput,
  parseAdbDevicesOutput,
  parseAdbDevicesWithSerials,
  parseFastbootDevicesOutput,
  parseIdeviceInfoOutput,
  parseLsusbOutput,
  parseMacUsbProfilerJson,
  parseWindowsPnpUsbJson,
} from './usbDeviceBridge.ts';

test('classifyUsbVidPid recognizes Apple iPhone, iPad, DFU, Recovery, Samsung, and Fastboot', () => {
  const iphone = classifyUsbVidPid(0x05ac, 0x12a8, 'iPhone');
  assert.equal(iphone.osFamily, 'ios');
  assert.equal(iphone.mode, 'normal');
  assert.equal(iphone.isPhoneOrTablet, true);

  const dfu = classifyUsbVidPid('05ac', '1227');
  assert.equal(dfu.osFamily, 'ios');
  assert.equal(dfu.mode, 'dfu');

  const recovery = classifyUsbVidPid('05AC', '1281');
  assert.equal(recovery.mode, 'recovery');

  const ipad = classifyUsbVidPid('05AC', '12AB', 'iPad');
  assert.equal(ipad.osFamily, 'ios');
  assert.equal(ipad.isPhoneOrTablet, true);

  const fastboot = classifyUsbVidPid('18D1', 'D00D');
  assert.equal(fastboot.osFamily, 'android');
  assert.equal(fastboot.mode, 'fastboot');

  const edl = classifyUsbVidPid('05C6', '9008');
  assert.equal(edl.mode, 'edl');

  const serial = classifyUsbVidPid('10C4', 'EA60', 'CP2102 USB to UART Bridge');
  assert.equal(serial.osFamily, 'serial');
  assert.equal(serial.mode, 'serial');
  assert.equal(serial.isPhoneOrTablet, false);
});

test('maskSerial protects device identifiers', () => {
  assert.equal(maskSerial('ABCDEF123456'), 'ABC•••456');
  assert.equal(maskSerial('1234'), '***');
  assert.equal(maskSerial(undefined), undefined);
});

test('parseAdbDevicesOutput extracts real ADB states and models', () => {
  const raw = [
    '* daemon started successfully',
    'List of devices attached',
    'R58N123456A device usb:1-2 product:y2sxxx model:SM_G985F device:y2s',
    'PIXEL8XYZ unauthorized transport_id:4',
    'XIAOMI99 recovery transport_id:7',
  ].join('\n');

  const parsed = parseAdbDevicesOutput(raw);
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].mode, 'adb');
  assert.equal(parsed[0].productName, 'SM G985F');
  assert.equal(parsed[1].mode, 'unauthorized');
  assert.equal(parsed[2].mode, 'recovery');
  assert.ok(!('rawSerial' in parsed[0]));

  const withSerials = parseAdbDevicesWithSerials(raw);
  assert.equal(withSerials[0].rawSerial, 'R58N123456A');

  const fb = parseFastbootDevicesOutput('ZX223344\tfastboot\n');
  assert.equal(fb.length, 1);
  assert.equal(fb[0].mode, 'fastboot');
  assert.equal(fb[0].serialMasked, 'ZX2•••344');
});

test('parseIdeviceInfoOutput extracts battery, cycles, OS version, and storage honestly', () => {
  const raw = [
    'DeviceClass: iPad',
    'DeviceName: Workshop iPad',
    'ProductType: iPad13,1',
    'ProductVersion: 18.2',
    'SerialNumber: DMPQ12345678',
    'BatteryCurrentCapacity: 78',
    'CycleCount: 540',
    'BatteryIsCharging: false',
    'TotalDiskCapacity: 64000000000',
    'TotalDataAvailable: 3000000000',
  ].join('\n');

  const info = parseIdeviceInfoOutput(raw);
  assert.equal(info.osVersion, 'iPadOS 18.2');
  assert.equal(info.batteryPct, 78);
  assert.equal(info.batteryCycles, 540);
  assert.equal(info.batteryCharging, false);
  assert.equal(info.storageTotalGb, 64);
  assert.equal(info.storageUsedGb, 61);
});

test('parseAdbBatteryOutput reads level, temp, and charging state', () => {
  const raw = `
    level: 14
    temperature: 415
    status: 3
  `;
  const b = parseAdbBatteryOutput(raw);
  assert.equal(b.batteryPct, 14);
  assert.equal(b.temperatureC, 41.5);
  assert.equal(b.batteryCharging, false);
});

test('parseLsusbOutput filters root hubs and classifies phones', () => {
  const raw = [
    'Bus 001 Device 001: ID 1d6b:0002 Linux Foundation 2.0 root hub',
    'Bus 001 Device 009: ID 05ac:1227 Apple, Inc. Mobile Device (DFU Mode)',
    'Bus 002 Device 004: ID 04e8:6860 Samsung Electronics Co., Ltd Galaxy series, misc. (MTP mode)',
  ].join('\n');

  const list = parseLsusbOutput(raw);
  assert.equal(list.length, 2);
  assert.equal(list[0].mode, 'dfu');
  assert.equal(list[1].osFamily, 'android');
});

test('parseMacUsbProfilerJson and parseWindowsPnpUsbJson handle valid output', () => {
  const macJson = JSON.stringify({
    SPUSBDataType: [
      {
        _name: 'USB3.1 Bus',
        _items: [
          {
            _name: 'iPhone',
            vendor_id: '0x05ac (Apple Inc.)',
            product_id: '0x12a8',
            serial_num: '0000811000123456',
          },
        ],
      },
    ],
  });
  const macRes = parseMacUsbProfilerJson(macJson);
  assert.equal(macRes.length, 1);
  assert.equal(macRes[0].osFamily, 'ios');

  const winJson = JSON.stringify([
    { FriendlyName: 'USB Root Hub (USB 3.0)', InstanceId: 'USB\\ROOT_HUB30\\4&123', Status: 'OK' },
    { FriendlyName: 'Apple iPad', InstanceId: 'USB\\VID_05AC&PID_12AB\\XYZ123', Status: 'OK' },
  ]);
  const winRes = parseWindowsPnpUsbJson(winJson);
  assert.equal(winRes.length, 1);
  assert.equal(winRes[0].vendorIdHex, '0x05AC');
  assert.equal(winRes[0].osFamily, 'ios');
});

test('analyzeUsbDeviceIssues raises real actionable findings only', () => {
  const devices = [
    {
      id: 'd1',
      source: 'adb' as const,
      vendorName: 'Android',
      productName: 'Pixel 8',
      osFamily: 'android' as const,
      mode: 'unauthorized' as const,
      batteryPct: 12,
      batteryCharging: false,
      temperatureC: 42,
      storageTotalGb: 128,
      storageUsedGb: 124,
      batteryCycles: 610,
      isPhoneOrTablet: true,
      rawSummary: 'test',
    },
  ];

  const issues = analyzeUsbDeviceIssues(devices, {
    adb: true,
    ideviceId: false,
    ideviceInfo: false,
    lsusb: true,
    systemProfiler: false,
    powershell: false,
  });

  const ids = issues.map((i) => i.id);
  assert.ok(ids.includes('unauth-d1'));
  assert.ok(ids.includes('batlow-d1'));
  assert.ok(ids.includes('temp-d1'));
  assert.ok(ids.includes('storage-d1'));
  assert.ok(ids.includes('cycle-d1'));

  const appleIssues = analyzeUsbDeviceIssues(
    [
      {
        id: 'ios1',
        source: 'lsusb',
        vendorName: 'Apple Inc.',
        productName: 'iPad (USB-C)',
        osFamily: 'ios',
        mode: 'normal',
        isPhoneOrTablet: true,
        rawSummary: 'test',
      },
    ],
    {
      adb: false,
      fastboot: false,
      ideviceId: true,
      ideviceInfo: true,
      lsusb: true,
      systemProfiler: false,
      powershell: false,
      usbmuxd: false,
    }
  );
  assert.ok(appleIssues.some((i) => i.id === 'usbmuxd-stopped'));
});
