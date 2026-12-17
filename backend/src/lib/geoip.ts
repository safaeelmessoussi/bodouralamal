/**
 * **R278 — a visitor's country and city, from an offline database on our own
 * server** (the Owner, 2026-12-17: country and city, «worked out from the IP
 * at the moment of the visit … with the IP itself never stored»).
 *
 * The database is DB-IP's free «IP to City Lite» (CC BY 4.0 — «IP Geolocation
 * by DB-IP», credited on «الإحصائيات»), a MaxMind DB file of ~125 MB. It is
 * **read from disk, never loaded into memory**: the API runs under a 1 GB
 * ceiling on a 4 GB machine, and a lookup happens once per visit, so a few
 * dozen small reads (served from the page cache) cost less than holding the
 * whole file. No network call is made to look an address up.
 *
 * The reader follows the MaxMind DB format specification 2.0: a binary search
 * tree over the address bits, then a data section of typed values.
 */
import { closeSync, openSync, readSync, statSync } from 'node:fs';
import { isIP } from 'node:net';

const METADATA_MARKER = Buffer.from([0xab, 0xcd, 0xef, ...Buffer.from('MaxMind.com')]);
const DATA_SEPARATOR = 16;

type Value = string | number | boolean | bigint | Buffer | Value[] | { [key: string]: Value } | null;

/** Positioned reads from an open file — the whole of the I/O. */
class FileBytes {
  constructor(private readonly fd: number) {}

  read(position: number, length: number): Buffer {
    const buffer = Buffer.alloc(length);
    let done = 0;
    while (done < length) {
      const n = readSync(this.fd, buffer, done, length - done, position + done);
      if (n === 0) throw new Error('mmdb: read past the end of the file');
      done += n;
    }
    return buffer;
  }
}

/**
 * Decodes one value of the data section. `base` is where pointer offsets are
 * counted from: the data section for a record, the metadata block for the
 * metadata (the specification's two rules).
 */
class Decoder {
  constructor(
    private readonly bytes: FileBytes,
    private readonly base: number,
  ) {}

  decode(offset: number): { value: Value; next: number } {
    const control = this.bytes.read(this.base + offset, 1)[0]!;
    let cursor = offset + 1;
    let type = control >> 5;

    if (type === 1) {
      const size = (control >> 3) & 0x3;
      const low = control & 0x7;
      const raw = this.bytes.read(this.base + cursor, size + 1);
      cursor += size + 1;
      let pointer: number;
      if (size === 0) pointer = (low << 8) | raw[0]!;
      else if (size === 1) pointer = ((low << 16) | raw.readUInt16BE(0)) + 2048;
      else if (size === 2) pointer = (low * 0x1000000 + raw.readUIntBE(0, 3)) + 526336;
      else pointer = raw.readUInt32BE(0);
      // A pointer's target is decoded in place; reading continues AFTER the
      // pointer, not after what it points to.
      return { value: this.decode(pointer).value, next: cursor };
    }

    if (type === 0) {
      type = 7 + this.bytes.read(this.base + cursor, 1)[0]!;
      cursor += 1;
    }

    let size = control & 0x1f;
    if (size >= 29) {
      const extra = size - 28;
      const raw = this.bytes.read(this.base + cursor, extra);
      cursor += extra;
      if (size === 29) size = 29 + raw[0]!;
      else if (size === 30) size = 285 + raw.readUInt16BE(0);
      else size = 65821 + raw.readUIntBE(0, 3);
    }

    switch (type) {
      case 2:
        return { value: this.bytes.read(this.base + cursor, size).toString('utf8'), next: cursor + size };
      case 3:
        return { value: this.bytes.read(this.base + cursor, 8).readDoubleBE(0), next: cursor + 8 };
      case 4:
        return { value: this.bytes.read(this.base + cursor, size), next: cursor + size };
      case 5:
      case 6:
        return { value: size === 0 ? 0 : this.bytes.read(this.base + cursor, size).readUIntBE(0, size), next: cursor + size };
      case 8: {
        if (size === 0) return { value: 0, next: cursor };
        const raw = Buffer.alloc(4);
        this.bytes.read(this.base + cursor, size).copy(raw, 4 - size);
        return { value: raw.readInt32BE(0), next: cursor + size };
      }
      case 9:
      case 10: {
        let big = 0n;
        for (const byte of this.bytes.read(this.base + cursor, size)) big = (big << 8n) | BigInt(byte);
        return { value: big, next: cursor + size };
      }
      case 7: {
        const map: { [key: string]: Value } = {};
        for (let i = 0; i < size; i += 1) {
          const key = this.decode(cursor);
          const value = this.decode(key.next);
          map[String(key.value)] = value.value;
          cursor = value.next;
        }
        return { value: map, next: cursor };
      }
      case 11: {
        const list: Value[] = [];
        for (let i = 0; i < size; i += 1) {
          const item = this.decode(cursor);
          list.push(item.value);
          cursor = item.next;
        }
        return { value: list, next: cursor };
      }
      case 14:
        return { value: size !== 0, next: cursor };
      case 15:
        return { value: this.bytes.read(this.base + cursor, 4).readFloatBE(0), next: cursor + 4 };
      default:
        throw new Error(`mmdb: unsupported data type ${type}`);
    }
  }
}

export interface MmdbMetadata {
  nodeCount: number;
  recordSize: number;
  ipVersion: number;
  databaseType: string;
  languages: string[];
}

/** A MaxMind DB file, read in place. */
export class MmdbReader {
  readonly metadata: MmdbMetadata;
  private readonly bytes: FileBytes;
  private readonly data: Decoder;
  private readonly nodeBytes: number;
  private ipv4Start = -1;

  constructor(private readonly fd: number, fileSize: number) {
    this.bytes = new FileBytes(fd);
    const tailLength = Math.min(fileSize, 128 * 1024);
    const tail = this.bytes.read(fileSize - tailLength, tailLength);
    const marker = tail.lastIndexOf(METADATA_MARKER);
    if (marker < 0) throw new Error('mmdb: no metadata marker');
    const metadataStart = fileSize - tailLength + marker + METADATA_MARKER.length;
    const raw = new Decoder(this.bytes, metadataStart).decode(0).value as { [key: string]: Value };
    this.metadata = {
      nodeCount: Number(raw['node_count']),
      recordSize: Number(raw['record_size']),
      ipVersion: Number(raw['ip_version']),
      databaseType: String(raw['database_type'] ?? ''),
      languages: Array.isArray(raw['languages']) ? raw['languages'].map(String) : [],
    };
    if (![24, 28, 32].includes(this.metadata.recordSize)) {
      throw new Error(`mmdb: unsupported record size ${this.metadata.recordSize}`);
    }
    this.nodeBytes = (this.metadata.recordSize * 2) / 8;
    const treeSize = this.nodeBytes * this.metadata.nodeCount;
    this.data = new Decoder(this.bytes, treeSize + DATA_SEPARATOR);
  }

  static open(path: string): MmdbReader {
    const fd = openSync(path, 'r');
    try {
      return new MmdbReader(fd, statSync(path).size);
    } catch (error) {
      closeSync(fd);
      throw error;
    }
  }

  close(): void {
    closeSync(this.fd);
  }

  private readNode(node: number, bit: 0 | 1): number {
    const raw = this.bytes.read(node * this.nodeBytes, this.nodeBytes);
    switch (this.metadata.recordSize) {
      case 24:
        return bit === 0 ? raw.readUIntBE(0, 3) : raw.readUIntBE(3, 3);
      case 28:
        return bit === 0
          ? ((raw[3]! & 0xf0) << 20) | raw.readUIntBE(0, 3)
          : ((raw[3]! & 0x0f) << 24) | raw.readUIntBE(4, 3);
      default:
        return bit === 0 ? raw.readUInt32BE(0) : raw.readUInt32BE(4);
    }
  }

  /** Where an IPv4 address starts in an IPv6 tree: after 96 zero bits. */
  private ipv4StartNode(): number {
    if (this.ipv4Start >= 0) return this.ipv4Start;
    let node = 0;
    if (this.metadata.ipVersion === 6) {
      for (let i = 0; i < 96 && node < this.metadata.nodeCount; i += 1) node = this.readNode(node, 0);
    }
    this.ipv4Start = node;
    return node;
  }

  /** The record for an address, or null when the database has none. */
  get(ip: string): Value {
    const bits = addressBits(ip);
    if (bits === null) return null;
    const { nodeCount } = this.metadata;
    let node = bits.length === 32 ? this.ipv4StartNode() : 0;
    if (bits.length === 128 && this.metadata.ipVersion === 4) return null;
    for (const bit of bits) {
      if (node >= nodeCount) break;
      node = this.readNode(node, bit);
    }
    if (node === nodeCount) return null;
    if (node < nodeCount) return null;
    const offset = node - nodeCount - DATA_SEPARATOR;
    return this.data.decode(offset).value;
  }
}

/** An address as its bits, most significant first (IPv4: 32, IPv6: 128). */
export function addressBits(ip: string): (0 | 1)[] | null {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  const address = mapped ? mapped[1]! : ip;
  const family = isIP(address);
  const bytes: number[] = [];
  if (family === 4) {
    bytes.push(...address.split('.').map(Number));
  } else if (family === 6) {
    const [head, tail] = address.split('::') as [string, string | undefined];
    const parse = (part: string | undefined): number[] =>
      part ? part.split(':').filter(Boolean).flatMap((h) => {
        const n = parseInt(h, 16);
        return [n >> 8, n & 0xff];
      }) : [];
    const left = parse(head);
    const right = parse(tail);
    const fill = tail === undefined ? 0 : 16 - left.length - right.length;
    bytes.push(...left, ...new Array<number>(fill).fill(0), ...right);
    if (bytes.length !== 16) return null;
  } else {
    return null;
  }
  const bits: (0 | 1)[] = [];
  for (const byte of bytes) for (let i = 7; i >= 0; i -= 1) bits.push(((byte >> i) & 1) as 0 | 1);
  return bits;
}

/** Addresses that never name a place: loopback, private, link-local. */
export function isPrivateAddress(ip: string): boolean {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  const address = mapped ? mapped[1]! : ip;
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number) as [number, number];
    return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) || a === 0;
  }
  const lower = address.toLowerCase();
  return lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80');
}

export interface Place {
  countryCode: string | null;
  country: string | null;
  city: string | null;
}

/** The names a record carries, French first (Moroccan place names), then English. */
function nameOf(entry: Value): string | null {
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry) || Buffer.isBuffer(entry)) return null;
  const names = (entry as { [key: string]: Value })['names'];
  if (names === null || typeof names !== 'object' || Array.isArray(names) || Buffer.isBuffer(names)) return null;
  const table = names as { [key: string]: Value };
  const name = table['fr'] ?? table['en'];
  return typeof name === 'string' ? name : null;
}

export function placeOf(record: Value): Place | null {
  if (record === null || typeof record !== 'object' || Array.isArray(record) || Buffer.isBuffer(record)) return null;
  const r = record as { [key: string]: Value };
  const country = r['country'];
  const code =
    country !== null && typeof country === 'object' && !Array.isArray(country) && !Buffer.isBuffer(country)
      ? (country as { [key: string]: Value })['iso_code']
      : null;
  return {
    countryCode: typeof code === 'string' ? code.slice(0, 2).toUpperCase() : null,
    country: nameOf(country ?? null),
    city: nameOf(r['city'] ?? null),
  };
}

/**
 * The place an address is in, from the database at `path` — or null when the
 * address names none, or the database is not there (yet). Never throws: a
 * visit is recorded with or without its place.
 *
 * The file is re-opened when it changes (the monthly refresh replaces it), at
 * most once a minute.
 */
export function createPlaceLookup(path: string): (ip: string) => Place | null {
  let reader: MmdbReader | null = null;
  let openedMtime = 0;
  let checkedAt = 0;

  const current = (): MmdbReader | null => {
    const now = Date.now();
    if (reader !== null && now - checkedAt < 60_000) return reader;
    checkedAt = now;
    try {
      const mtime = statSync(path).mtimeMs;
      if (reader === null || mtime !== openedMtime) {
        const next = MmdbReader.open(path);
        reader?.close();
        reader = next;
        openedMtime = mtime;
      }
    } catch {
      reader?.close();
      reader = null;
    }
    return reader;
  };

  return (ip: string) => {
    if (!ip || isPrivateAddress(ip)) return null;
    try {
      const db = current();
      if (db === null) return null;
      return placeOf(db.get(ip));
    } catch {
      return null;
    }
  };
}
