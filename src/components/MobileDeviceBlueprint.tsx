import React from 'react';
import {
  BatteryCharging,
  Cpu,
  HardDrive,
  Radio,
  ShieldCheck,
  Usb,
} from 'lucide-react';

export type BlueprintFormFactor = 'iphone' | 'ipad' | 'android';

export type HardwareNodeId =
  | 'battery'
  | 'baseband'
  | 'enclave'
  | 'storage'
  | 'usb';

export type HardwareNodeStatus = 'ok' | 'warn' | 'critical' | 'standby';

export interface BlueprintSensorNode {
  id: HardwareNodeId;
  label: string;
  shortLabel: string;
  status: HardwareNodeStatus;
  metric: string;
  detail: string;
  /** Relative coordinates within viewBox="0 0 220 340" */
  xPhone: number;
  yPhone: number;
  xPad: number;
  yPad: number;
  xAndroid: number;
  yAndroid: number;
}

interface MobileDeviceBlueprintProps {
  formFactor: BlueprintFormFactor;
  nodes: BlueprintSensorNode[];
  selectedNodeId: HardwareNodeId;
  onSelectNode: (id: HardwareNodeId) => void;
  accentHex: string;
  isConnected: boolean;
  deviceLabel?: string;
}

function statusStroke(status: HardwareNodeStatus, accentHex: string): string {
  if (status === 'critical') return '#FB7185';
  if (status === 'warn') return '#FBBF24';
  if (status === 'ok') return '#34D399';
  return accentHex;
}

function statusBadgeText(status: HardwareNodeStatus): { label: string; colorClass: string } {
  if (status === 'critical') return { label: 'ALERT', colorClass: 'text-rose-400' };
  if (status === 'warn') return { label: 'CHECK', colorClass: 'text-amber-300' };
  if (status === 'ok') return { label: 'VERIFIED', colorClass: 'text-emerald-400' };
  return { label: 'STANDBY', colorClass: 'text-slate-300' };
}

function nodeIcon(id: HardwareNodeId) {
  switch (id) {
    case 'battery':
      return BatteryCharging;
    case 'baseband':
      return Radio;
    case 'enclave':
      return ShieldCheck;
    case 'storage':
      return HardDrive;
    case 'usb':
      return Usb;
    default:
      return Cpu;
  }
}

export function MobileDeviceBlueprint({
  formFactor,
  nodes,
  selectedNodeId,
  onSelectNode,
  accentHex,
  isConnected,
  deviceLabel,
}: MobileDeviceBlueprintProps) {
  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? nodes[0];
  const SelectedIcon = selectedNode ? nodeIcon(selectedNode.id) : Cpu;

  const getCoords = (node: BlueprintSensorNode) => {
    if (formFactor === 'ipad') return { x: node.xPad, y: node.yPad };
    if (formFactor === 'android') return { x: node.xAndroid, y: node.yAndroid };
    return { x: node.xPhone, y: node.yPhone };
  };

  return (
    <div className="flex h-full flex-col justify-between gap-3">
      {/* Interactive SVG Blueprint Stage */}
      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] px-2 py-3"
        style={{
          boxShadow: isConnected
            ? `inset 0 0 38px -18px ${accentHex}`
            : 'inset 0 0 28px -20px rgba(255,255,255,0.2)',
        }}
      >
        {/* Subtle blueprint grid lines */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
        >
          <defs>
            <pattern
              id="bp-grid"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#ffffff"
                strokeWidth="0.6"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bp-grid)" />
        </svg>

        {/* Radial core glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-48 w-48 rounded-full blur-3xl transition-opacity duration-500"
          style={{
            backgroundColor: accentHex,
            opacity: isConnected ? 0.16 : 0.08,
          }}
        />

        <svg
          viewBox="0 0 220 330"
          className="relative z-10 h-[250px] w-full max-w-[230px] select-none sm:h-[268px]"
          role="img"
          aria-label={`Interactive ${formFactor} hardware blueprint`}
        >
          <defs>
            <linearGradient id="chassisStroke" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.46)" />
              <stop offset="50%" stopColor={accentHex} stopOpacity="0.65" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.22)" />
            </linearGradient>
            <linearGradient id="chassisFill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(15,23,42,0.55)" />
              <stop offset="100%" stopColor="rgba(2,6,23,0.72)" />
            </linearGradient>
          </defs>

          {/* Device Wireframe Chassis */}
          {formFactor === 'iphone' && (
            <g>
              {/* Outer Titanium Frame */}
              <rect
                x="52"
                y="18"
                width="116"
                height="244"
                rx="22"
                fill="url(#chassisFill)"
                stroke="url(#chassisStroke)"
                strokeWidth="1.5"
              />
              {/* Inner Screen Bezel */}
              <rect
                x="58"
                y="24"
                width="104"
                height="232"
                rx="17"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="0.9"
              />
              {/* Dynamic Island */}
              <rect
                x="92"
                y="31"
                width="36"
                height="9"
                rx="4.5"
                fill="rgba(255,255,255,0.08)"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="0.7"
              />
              {/* Internal PCB / MagSafe Wireframe */}
              <rect
                x="72"
                y="62"
                width="76"
                height="96"
                rx="8"
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeDasharray="3 3"
                strokeWidth="0.8"
              />
              <circle
                cx="110"
                cy="154"
                r="26"
                fill="none"
                stroke={accentHex}
                strokeOpacity="0.24"
                strokeWidth="0.9"
                strokeDasharray="4 3"
              />
              {/* Side Buttons */}
              <line x1="49" y1="74" x2="49" y2="92" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
              <line x1="49" y1="100" x2="49" y2="118" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
              <line x1="171" y1="88" x2="171" y2="122" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
              {/* USB-C / Lightning Port */}
              <rect
                x="99"
                y="260"
                width="22"
                height="4"
                rx="2"
                fill={accentHex}
                fillOpacity="0.55"
              />
            </g>
          )}

          {formFactor === 'ipad' && (
            <g>
              {/* Outer Aluminum Chassis */}
              <rect
                x="26"
                y="26"
                width="168"
                height="232"
                rx="16"
                fill="url(#chassisFill)"
                stroke="url(#chassisStroke)"
                strokeWidth="1.5"
              />
              {/* Inner Display */}
              <rect
                x="35"
                y="35"
                width="150"
                height="214"
                rx="10"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="0.9"
              />
              {/* Camera dot */}
              <circle cx="110" cy="30.5" r="1.8" fill="rgba(255,255,255,0.4)" />
              {/* Dual Battery Cell Schematic */}
              <rect
                x="48"
                y="62"
                width="54"
                height="136"
                rx="6"
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeDasharray="3 3"
                strokeWidth="0.8"
              />
              <rect
                x="118"
                y="62"
                width="54"
                height="136"
                rx="6"
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeDasharray="3 3"
                strokeWidth="0.8"
              />
              {/* Logic board spine */}
              <rect
                x="105"
                y="54"
                width="10"
                height="156"
                rx="3"
                fill="none"
                stroke={accentHex}
                strokeOpacity="0.28"
                strokeWidth="0.9"
              />
              {/* USB-C port */}
              <rect
                x="98"
                y="256"
                width="24"
                height="4"
                rx="2"
                fill={accentHex}
                fillOpacity="0.55"
              />
            </g>
          )}

          {formFactor === 'android' && (
            <g>
              {/* Outer Frame */}
              <rect
                x="50"
                y="16"
                width="120"
                height="248"
                rx="12"
                fill="url(#chassisFill)"
                stroke="url(#chassisStroke)"
                strokeWidth="1.5"
              />
              {/* Inner Display */}
              <rect
                x="55"
                y="21"
                width="110"
                height="238"
                rx="9"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="0.9"
              />
              {/* Punch-hole camera */}
              <circle
                cx="110"
                cy="31"
                r="3.2"
                fill="rgba(255,255,255,0.08)"
                stroke="rgba(255,255,255,0.32)"
                strokeWidth="0.8"
              />
              {/* Rear camera bar / SoC wireframe */}
              <rect
                x="62"
                y="52"
                width="96"
                height="24"
                rx="6"
                fill="none"
                stroke={accentHex}
                strokeOpacity="0.25"
                strokeWidth="0.8"
              />
              <rect
                x="68"
                y="92"
                width="84"
                height="118"
                rx="6"
                fill="none"
                stroke="rgba(255,255,255,0.1)"
                strokeDasharray="3 3"
                strokeWidth="0.8"
              />
              {/* Side Buttons */}
              <line x1="173" y1="74" x2="173" y2="108" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
              <line x1="173" y1="120" x2="173" y2="138" stroke="rgba(255,255,255,0.35)" strokeWidth="2" strokeLinecap="round" />
              {/* USB-C Port */}
              <rect
                x="98"
                y="262"
                width="24"
                height="4"
                rx="2"
                fill={accentHex}
                fillOpacity="0.55"
              />
            </g>
          )}

          {/* Schematic Bus Traces Connecting Nodes */}
          {nodes.map((node, idx) => {
            const p1 = getCoords(node);
            const next = nodes[idx + 1];
            if (!next) return null;
            const p2 = getCoords(next);
            return (
              <line
                key={`trace-${node.id}-${next.id}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={accentHex}
                strokeOpacity="0.22"
                strokeWidth="0.8"
                strokeDasharray="2 3"
              />
            );
          })}

          {/* Label Callout Base */}
          <text
            x="110"
            y="294"
            textAnchor="middle"
            className="fill-slate-400 font-mono text-[8.5px] uppercase tracking-[0.18em]"
          >
            {formFactor === 'ipad'
              ? 'IPADOS SCHEMATIC'
              : formFactor === 'android'
                ? 'ANDROID HARDWARE BUS'
                : 'IOS HARDWARE BUS'}
          </text>
          {deviceLabel && (
            <text
              x="110"
              y="309"
              textAnchor="middle"
              className="fill-slate-200 font-mono text-[9px] font-medium"
            >
              {deviceLabel.length > 26 ? `${deviceLabel.slice(0, 25)}…` : deviceLabel}
            </text>
          )}

          {/* Pulsing Sensor Nodes */}
          {nodes.map((node) => {
            const { x, y } = getCoords(node);
            const color = statusStroke(node.status, accentHex);
            const isSelected = node.id === selectedNodeId;
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={`${node.label}: ${node.metric}`}
                onClick={() => onSelectNode(node.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectNode(node.id);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                {/* Pulsing Halo */}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 14 : 10}
                  fill={color}
                  fillOpacity={isSelected ? 0.22 : 0.12}
                  className={
                    node.status === 'critical' || node.status === 'warn' || isSelected
                      ? 'animate-ping'
                      : ''
                  }
                  style={{ transformOrigin: `${x}px ${y}px`, animationDuration: '2.4s' }}
                />
                {/* Outer Ring */}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 11 : 8}
                  fill="rgba(7,12,24,0.85)"
                  stroke={color}
                  strokeWidth={isSelected ? 1.8 : 1.15}
                />
                {/* Core LED */}
                <circle cx={x} cy={y} r={isSelected ? 3.8 : 2.8} fill={color} />
                {/* Compact Tag */}
                <text
                  x={x > 110 ? x + 15 : x < 110 ? x - 15 : x}
                  y={x === 110 ? y - 14 : y + 3}
                  textAnchor={x > 110 ? 'start' : x < 110 ? 'end' : 'middle'}
                  className={`font-mono text-[8.5px] font-semibold tracking-wider ${
                    isSelected ? 'fill-white' : 'fill-slate-300'
                  }`}
                >
                  {node.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspection Readout */}
      {selectedNode && (() => {
        const badge = statusBadgeText(selectedNode.status);
        const color = statusStroke(selectedNode.status, accentHex);
        return (
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5"
                  style={{ color }}
                >
                  <SelectedIcon className="h-3.5 w-3.5" />
                </span>
                <span className="font-mono text-[10.5px] font-semibold leading-tight text-slate-100">
                  {selectedNode.label}
                </span>
              </div>
              <span className={`shrink-0 font-mono text-[10px] font-bold tracking-wider ${badge.colorClass}`}>
                {badge.label}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-[11.5px] font-medium text-white tabular-nums">
              {selectedNode.metric}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
              {selectedNode.detail}
            </p>
          </div>
        );
      })()}

      {/* Quick Sensor Selector Row */}
      <div className="grid grid-cols-5 gap-1">
        {nodes.map((node) => {
          const isSelected = node.id === selectedNodeId;
          const color = statusStroke(node.status, accentHex);
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => onSelectNode(node.id)}
              className={`flex flex-col items-center justify-center rounded-lg border px-1 py-1.5 font-mono text-[9px] transition ${
                isSelected
                  ? 'border-white/25 bg-white/12 text-white'
                  : 'border-white/8 bg-white/[0.02] text-slate-400 hover:border-white/18 hover:text-slate-200'
              }`}
              title={node.label}
            >
              <span
                className="mb-1 h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
              />
              <span className="truncate max-w-full">{node.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
