/**
 * Bluetooth devices via the standard GATT profiles: Heart Rate (0x180D) and Weight Scale (0x181D).
 * shortcut: uses Web Bluetooth (Chrome on Android/desktop only); the Android APK build must swap
 * navigator.bluetooth for @capacitor-community/bluetooth-le, because Android WebView has no Web Bluetooth.
 * The parsers and UUIDs below stay the same.
 */
import { useSyncExternalStore } from "react";

/* ---------- parsers (pure, unit-checked) ---------- */

/** Heart Rate Measurement 0x2A37: flags bit0 picks uint8 or uint16 BPM. */
export function parseHeartRate(v: DataView): number {
  return v.getUint8(0) & 1 ? v.getUint16(1, true) : v.getUint8(1);
}

/** Weight Measurement 0x2A9D: flags bit0 = imperial (0.01 lb) else SI (0.005 kg). Returns kg. */
export function parseWeight(v: DataView): number {
  const raw = v.getUint16(1, true);
  return v.getUint8(0) & 1 ? raw * 0.01 * 0.45359237 : raw * 0.005;
}

/** Body Composition Measurement 0x2A9C: uint16 flags, then body fat % in 0.1 units. */
export const parseBodyFat = (v: DataView): number => v.getUint16(2, true) / 10;

/* ---------- minimal Web Bluetooth types (lib.dom has none) ---------- */

type Char = EventTarget & { value?: DataView; startNotifications(): Promise<Char> };
type Service = { getCharacteristic(uuid: string): Promise<Char> };
type Server = { connected: boolean; getPrimaryService(uuid: string): Promise<Service>; disconnect(): void };
type Device = EventTarget & { name?: string; gatt?: { connect(): Promise<Server> } };
type Bt = { requestDevice(o: { filters: { services: string[] }[]; optionalServices?: string[] }): Promise<Device> };

const uuid = (short: number) => `0000${short.toString(16).padStart(4, "0")}-0000-1000-8000-00805f9b34fb`;
const HR_SERVICE = uuid(0x180d);
const HR_MEASURE = uuid(0x2a37);
const SCALE_SERVICE = uuid(0x181d);
const WEIGHT = uuid(0x2a9d);
const BODY_SERVICE = uuid(0x181b);
const BODY_MEASURE = uuid(0x2a9c);

const bt = (): Bt | null => (typeof navigator !== "undefined" && "bluetooth" in navigator ? (navigator as unknown as { bluetooth: Bt }).bluetooth : null);
export const bleSupported = () => !!bt();

/* ---------- shared state (survives page changes) ---------- */

export type Status = "off" | "connecting" | "on" | "error";
export interface Devices {
  hr: { status: Status; name?: string; bpm?: number; error?: string };
  scale: { status: Status; name?: string; kg?: number; fat?: number; error?: string };
}
let state: Devices = { hr: { status: "off" }, scale: { status: "off" } };
const subs = new Set<() => void>();
const set = (p: Partial<Devices>) => {
  state = { ...state, ...p };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => (subs.add(f), () => subs.delete(f));
export const useDevices = () => useSyncExternalStore(subscribe, () => state, () => state);

/** BPM samples with timestamps, so a workout or run can summarise its own time window. */
const samples: { t: number; bpm: number }[] = [];
const MAX_SAMPLES = 6 * 3600; // ~6 h at 1 Hz

export function hrSummary(since: number): { avgHr: number; maxHr: number } | null {
  const s = samples.filter((x) => x.t >= since);
  if (s.length < 5) return null;
  return { avgHr: Math.round(s.reduce((a, x) => a + x.bpm, 0) / s.length), maxHr: Math.max(...s.map((x) => x.bpm)) };
}

const why = (e: unknown) =>
  e instanceof DOMException && e.name === "NotFoundError" ? "Batal memilih perangkat" : e instanceof DOMException && e.name === "NotSupportedError" ? "Perangkat ini tidak memakai profil Bluetooth standar" : "Gagal tersambung, pastikan Bluetooth menyala dan perangkat dekat";

let hrServer: Server | null = null;
export async function connectHr() {
  const b = bt();
  if (!b) return;
  set({ hr: { status: "connecting" } });
  try {
    const dev = await b.requestDevice({ filters: [{ services: [HR_SERVICE] }] });
    hrServer = await dev.gatt!.connect();
    const ch = await (await hrServer.getPrimaryService(HR_SERVICE)).getCharacteristic(HR_MEASURE);
    ch.addEventListener("characteristicvaluechanged", () => {
      if (!ch.value) return;
      const bpm = parseHeartRate(ch.value);
      if (bpm < 25 || bpm > 240) return; // sensor noise while the strap settles
      samples.push({ t: Date.now(), bpm });
      if (samples.length > MAX_SAMPLES) samples.shift();
      set({ hr: { ...state.hr, status: "on", bpm } });
    });
    dev.addEventListener("gattserverdisconnected", () => set({ hr: { status: "off", name: dev.name } }));
    await ch.startNotifications();
    set({ hr: { status: "on", name: dev.name ?? "Sensor detak jantung" } });
  } catch (e) {
    set({ hr: { status: "error", error: why(e) } });
  }
}
export function disconnectHr() {
  hrServer?.disconnect();
  hrServer = null;
  set({ hr: { status: "off" } });
}

let scaleServer: Server | null = null;
/** Connect to a scale; `onWeight` fires for every measurement the scale sends (usually once, when stable). */
export async function connectScale(onWeight?: (kg: number) => void) {
  const b = bt();
  if (!b) return;
  set({ scale: { status: "connecting" } });
  try {
    const dev = await b.requestDevice({ filters: [{ services: [SCALE_SERVICE] }, { services: [BODY_SERVICE] }], optionalServices: [SCALE_SERVICE, BODY_SERVICE] });
    scaleServer = await dev.gatt!.connect();
    const name = dev.name ?? "Timbangan";
    let listening = false;
    try {
      const w = await (await scaleServer.getPrimaryService(SCALE_SERVICE)).getCharacteristic(WEIGHT);
      w.addEventListener("characteristicvaluechanged", () => {
        if (!w.value) return;
        const kg = Math.round(parseWeight(w.value) * 10) / 10;
        if (kg < 10 || kg > 300) return;
        set({ scale: { ...state.scale, status: "on", kg } });
        onWeight?.(kg);
      });
      await w.startNotifications();
      listening = true;
    } catch {
      /* scale without the weight service: body composition only */
    }
    try {
      const bc = await (await scaleServer.getPrimaryService(BODY_SERVICE)).getCharacteristic(BODY_MEASURE);
      bc.addEventListener("characteristicvaluechanged", () => bc.value && set({ scale: { ...state.scale, fat: parseBodyFat(bc.value) } }));
      await bc.startNotifications();
      listening = true;
    } catch {
      /* optional */
    }
    if (!listening) throw new DOMException("no standard service", "NotSupportedError");
    dev.addEventListener("gattserverdisconnected", () => set({ scale: { ...state.scale, status: "off" } }));
    set({ scale: { status: "on", name } });
  } catch (e) {
    scaleServer?.disconnect();
    set({ scale: { status: "error", error: why(e) } });
  }
}
export function disconnectScale() {
  scaleServer?.disconnect();
  scaleServer = null;
  set({ scale: { status: "off" } });
}
