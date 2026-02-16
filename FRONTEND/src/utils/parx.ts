// Simple .parx serializer: stores JSON as a small custom binary blob with header
// Format: 4 bytes ASCII 'PARX', 1 byte version, 4 bytes little-endian payload length, payload (UTF-8 JSON)
import { logger } from '../core/logger';
function uint8ToBase64(u8: Uint8Array) {
  let CHUNK_SIZE = 0x8000;
  let index = 0;
  let res = '';
  while (index < u8.length) {
    res += String.fromCharCode.apply(null, Array.prototype.slice.call(u8, index, Math.min(index + CHUNK_SIZE, u8.length)));
    index += CHUNK_SIZE;
  }
  return btoa(res);
}

function base64ToUint8(b64: string) {
  const bin = atob(b64);
  const len = bin.length;
  const u8 = new Uint8Array(len);
  for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}

export function serializeParx(obj: unknown): string {
  const json = JSON.stringify(obj);
  const encoder = new TextEncoder();
  const payload = encoder.encode(json);

  const header = new Uint8Array(4);
  header[0] = 0x50; // 'P'
  header[1] = 0x41; // 'A'
  header[2] = 0x52; // 'R'
  header[3] = 0x58; // 'X'

  const version = new Uint8Array([1]);

  const lenBuf = new Uint8Array(4);
  const dv = new DataView(lenBuf.buffer);
  dv.setUint32(0, payload.length, true);

  const out = new Uint8Array(header.length + version.length + lenBuf.length + payload.length);
  let offset = 0;
  out.set(header, offset); offset += header.length;
  out.set(version, offset); offset += version.length;
  out.set(lenBuf, offset); offset += lenBuf.length;
  out.set(payload, offset);

  return uint8ToBase64(out);
}

export function deserializeParx(b64: string): unknown | null {
  try {
    const u8 = base64ToUint8(b64);
    if (u8.length < 9) return null;
    if (u8[0] !== 0x50 || u8[1] !== 0x41 || u8[2] !== 0x52 || u8[3] !== 0x58) return null;
    const len = new DataView(u8.buffer, 5, 4).getUint32(0, true);
    const start = 9;
    if (u8.length < start + len) return null;
    const payload = u8.slice(start, start + len);
    const decoder = new TextDecoder();
    const json = decoder.decode(payload);
    return JSON.parse(json);
  } catch (e) {
    return null;
  }
}

export function saveParx(key: string, obj: unknown) {
  try {
    const b64 = serializeParx(obj);
    localStorage.setItem('parx:' + key, b64);
  } catch (e) {
    logger.warn('saveParx failed', e);
  }
}

export function loadParx(key: string): unknown | null {
  try {
    const b64 = localStorage.getItem('parx:' + key);
    if (!b64) return null;
    return deserializeParx(b64);
  } catch (e) {
    return null;
  }
}

export function removeParx(key: string) {
  localStorage.removeItem('parx:' + key);
}

// keep ParxHandler as the single default export below
/**
 * PARX Binary Format Handler
 * Custom binary format for storing user state persistently in browser
 * Format: [MAGIC:4][VERSION:1][SCHEMA:1][DATA_LENGTH:4][DATA:N][CHECKSUM:4]
 */

const PARX_MAGIC = 0x50415258; // 'PARX' in hex
const PARX_VERSION = 1;
const PARX_SCHEMA_V1 = 1;

export interface ParxData {
  theme?: string;
  formInputs?: Record<string, unknown>;
  preferences?: Record<string, unknown>;
  timestamp?: number;
}

class ParxHandler {
  /**
   * Serialize data to PARX binary format
   */
  static serialize(data: ParxData): ArrayBuffer {
    const jsonString = JSON.stringify(data);
    const jsonBytes = this.stringToBytes(jsonString);

    // Calculate total length: magic(4) + version(1) + schema(1) + length(4) + data + checksum(4)
    const totalLength = 4 + 1 + 1 + 4 + jsonBytes.length + 4;

    // Create buffer
    const buffer = new ArrayBuffer(totalLength);
    const view = new DataView(buffer);
    let offset = 0;

    // Write magic number (4 bytes, big-endian)
    view.setUint32(offset, PARX_MAGIC, false);
    offset += 4;

    // Write version (1 byte)
    view.setUint8(offset, PARX_VERSION);
    offset += 1;

    // Write schema (1 byte)
    view.setUint8(offset, PARX_SCHEMA_V1);
    offset += 1;

    // Write data length (4 bytes, big-endian)
    view.setUint32(offset, jsonBytes.length, false);
    offset += 4;

    // Write JSON data
    const dataView = new Uint8Array(buffer, offset, jsonBytes.length);
    dataView.set(jsonBytes);
    offset += jsonBytes.length;

    // Calculate and write checksum (simple CRC32-like checksum)
    const checksum = this.calculateChecksum(buffer, 0, offset);
    view.setUint32(offset, checksum, false);

    return buffer;
  }

  /**
   * Deserialize PARX binary format to data
   */
  static deserialize(buffer: ArrayBuffer): ParxData | null {
    if (buffer.byteLength < 14) {
      logger.error('PARX: Buffer too small');
      return null;
    }

    const view = new DataView(buffer);
    let offset = 0;

    // Read magic number
    const magic = view.getUint32(offset, false);
    offset += 4;

    if (magic !== PARX_MAGIC) {
      logger.error('PARX: Invalid magic number');
      return null;
    }

    // Read version
    const version = view.getUint8(offset);
    offset += 1;

    if (version !== PARX_VERSION) {
      logger.error(`PARX: Unsupported version ${version}`);
      return null;
    }

    // Read schema
    const schema = view.getUint8(offset);
    offset += 1;

    if (schema !== PARX_SCHEMA_V1) {
      logger.error(`PARX: Unsupported schema ${schema}`);
      return null;
    }

    // Read data length
    const dataLength = view.getUint32(offset, false);
    offset += 4;

    // Validate buffer has enough data
    if (offset + dataLength + 4 > buffer.byteLength) {
      logger.error('PARX: Buffer corrupted - insufficient data');
      return null;
    }

    // Read JSON data
    const jsonBytes = new Uint8Array(buffer, offset, dataLength);
    const jsonString = this.bytesToString(jsonBytes);
    offset += dataLength;

    // Read and verify checksum
    const storedChecksum = view.getUint32(offset, false);
    const calculatedChecksum = this.calculateChecksum(buffer, 0, offset);

    if (storedChecksum !== calculatedChecksum) {
      logger.error('PARX: Checksum mismatch - data may be corrupted');
      return null;
    }

    // Parse JSON
    try {
      const data = JSON.parse(jsonString) as ParxData;
      return data;
    } catch (error) {
      logger.error('PARX: Failed to parse JSON data', error);
      return null;
    }
  }

  /**
   * Save data to localStorage in base64-encoded PARX format
   */
  static saveToLocalStorage(key: string, data: ParxData): boolean {
    try {
      const buffer = this.serialize(data);
      const base64 = this.bufferToBase64(buffer);
      localStorage.setItem(`parx:${key}`, base64);
      return true;
    } catch (error) {
      logger.error('PARX: Failed to save to localStorage', error);
      return false;
    }
  }

  /**
   * Load data from localStorage in PARX format
   */
  static loadFromLocalStorage(key: string): ParxData | null {
    try {
      const base64 = localStorage.getItem(`parx:${key}`);
      if (!base64) return null;

      const buffer = this.base64ToBuffer(base64);
      return this.deserialize(buffer);
    } catch (error) {
      logger.error('PARX: Failed to load from localStorage', error);
      return null;
    }
  }

  /**
   * Remove data from localStorage
   */
  static removeFromLocalStorage(key: string): boolean {
    try {
      localStorage.removeItem(`parx:${key}`);
      return true;
    } catch (error) {
      logger.error('PARX: Failed to remove from localStorage', error);
      return false;
    }
  }

  /**
   * Simple checksum calculator
   */
  private static calculateChecksum(buffer: ArrayBuffer, start: number, end: number): number {
    const view = new Uint8Array(buffer, start, end - start);
    let checksum = 0;

    for (let i = 0; i < view.length; i++) {
      checksum = ((checksum << 5) + checksum) ^ view[i];
      checksum = checksum & checksum; // Convert to 32-bit integer
    }

    return Math.abs(checksum);
  }

  /**
   * Convert string to bytes
   */
  private static stringToBytes(str: string): Uint8Array {
    const encoder = new TextEncoder();
    return encoder.encode(str);
  }

  /**
   * Convert bytes to string
   */
  private static bytesToString(bytes: Uint8Array): string {
    const decoder = new TextDecoder();
    return decoder.decode(bytes);
  }

  /**
   * Convert ArrayBuffer to base64
   */
  private static bufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';

    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }

    return btoa(binary);
  }

  /**
   * Convert base64 to ArrayBuffer
   */
  private static base64ToBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    return bytes.buffer;
  }
}

export default ParxHandler;
