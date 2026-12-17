import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { addressBits, createPlaceLookup, isPrivateAddress, MmdbReader, placeOf } from './geoip.js';

/* ── a minimal MaxMind DB writer, so the reader is tested against the format ── */

type V = string | number | V[] | { [k: string]: V };

function control(type: number, size: number): Buffer {
  const head = type <= 7 ? [(type << 5) | size] : [size, type - 7];
  return Buffer.from(head);
}

function encode(value: V): Buffer {
  if (typeof value === 'string') {
    const bytes = Buffer.from(value, 'utf8');
    return Buffer.concat([control(2, bytes.length), bytes]);
  }
  if (typeof value === 'number') {
    const bytes = Buffer.alloc(4);
    bytes.writeUInt32BE(value);
    return Buffer.concat([control(6, 4), bytes]);
  }
  if (Array.isArray(value)) return Buffer.concat([control(11, value.length), ...value.map(encode)]);
  const entries = Object.entries(value);
  return Buffer.concat([control(7, entries.length), ...entries.flatMap(([k, v]) => [encode(k), encode(v)])]);
}

/** An IPv4 database (record size 24) with one record per network. */
function buildDb(networks: { cidr: string; record: V }[]): Buffer {
  interface Node { left: number | Node | null; right: number | Node | null }
  const root: Node = { left: null, right: null };
  const data: Buffer[] = [];
  const offsets: number[] = [];
  let dataSize = 0;
  for (const { record } of networks) {
    offsets.push(dataSize);
    const bytes = encode(record);
    data.push(bytes);
    dataSize += bytes.length;
  }
  networks.forEach(({ cidr }, index) => {
    const [ip, bitsText] = cidr.split('/') as [string, string];
    const bits = addressBits(ip)!.slice(0, Number(bitsText));
    let node = root;
    bits.forEach((bit, i) => {
      const side = bit === 0 ? 'left' : 'right';
      if (i === bits.length - 1) {
        node[side] = -1 - index; // a leaf: record index, resolved below
      } else {
        if (typeof node[side] !== 'object' || node[side] === null) node[side] = { left: null, right: null };
        node = node[side] as Node;
      }
    });
  });
  const nodes: Node[] = [];
  const number = (n: Node): number => {
    nodes.push(n);
    const at = nodes.length - 1;
    for (const side of ['left', 'right'] as const) if (typeof n[side] === 'object' && n[side] !== null) number(n[side] as Node);
    return at;
  };
  number(root);
  const nodeCount = nodes.length;
  const ref = (value: number | Node | null): number => {
    if (value === null) return nodeCount;
    if (typeof value === 'number') return nodeCount + 16 + offsets[-1 - value]!;
    return nodes.indexOf(value);
  };
  const tree = Buffer.alloc(nodeCount * 6);
  nodes.forEach((n, i) => {
    tree.writeUIntBE(ref(n.left), i * 6, 3);
    tree.writeUIntBE(ref(n.right), i * 6 + 3, 3);
  });
  const metadata = encode({
    node_count: nodeCount,
    record_size: 24,
    ip_version: 4,
    database_type: 'Test-City',
    languages: ['en', 'fr'],
  });
  return Buffer.concat([
    tree,
    Buffer.alloc(16),
    ...data,
    Buffer.from([0xab, 0xcd, 0xef]),
    Buffer.from('MaxMind.com'),
    metadata,
  ]);
}

const dir = mkdtempSync(join(tmpdir(), 'geoip-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const file = join(dir, 'test.mmdb');
writeFileSync(
  file,
  buildDb([
    {
      cidr: '105.66.0.0/16',
      record: { city: { names: { en: 'Marrakesh', fr: 'Marrakech' } }, country: { iso_code: 'MA', names: { en: 'Morocco', fr: 'Maroc' } } },
    },
    { cidr: '8.8.8.0/24', record: { country: { iso_code: 'US', names: { en: 'United States' } } } },
  ]),
);

describe('R278 — country and city from an offline MaxMind DB, read in place', () => {
  it('reads the metadata', () => {
    const reader = MmdbReader.open(file);
    expect(reader.metadata).toMatchObject({ recordSize: 24, ipVersion: 4, databaseType: 'Test-City', languages: ['en', 'fr'] });
    reader.close();
  });

  it('finds the record of an address inside a network, French names first', () => {
    const reader = MmdbReader.open(file);
    expect(placeOf(reader.get('105.66.12.34'))).toEqual({ countryCode: 'MA', country: 'Maroc', city: 'Marrakech' });
    expect(placeOf(reader.get('8.8.8.8'))).toEqual({ countryCode: 'US', country: 'United States', city: null });
    reader.close();
  });

  it('answers nothing for an address outside every network', () => {
    const reader = MmdbReader.open(file);
    expect(reader.get('9.9.9.9')).toBeNull();
    reader.close();
  });

  it('a lookup never throws: a missing database, a private address, garbage', () => {
    expect(createPlaceLookup(join(dir, 'absent.mmdb'))('105.66.1.1')).toBeNull();
    const lookup = createPlaceLookup(file);
    expect(lookup('192.168.1.10')).toBeNull();
    expect(lookup('not an ip')).toBeNull();
    expect(lookup('::ffff:105.66.1.1')?.city).toBe('Marrakech');
  });

  it('parses IPv4, IPv6 and IPv4-mapped addresses into bits', () => {
    expect(addressBits('1.0.0.0')?.slice(0, 8)).toEqual([0, 0, 0, 0, 0, 0, 0, 1]);
    expect(addressBits('2a01:cb00::1')).toHaveLength(128);
    expect(addressBits('::ffff:8.8.8.8')).toHaveLength(32);
    expect(addressBits('bogus')).toBeNull();
    expect(isPrivateAddress('10.1.2.3')).toBe(true);
    expect(isPrivateAddress('::1')).toBe(true);
    expect(isPrivateAddress('41.250.1.1')).toBe(false);
  });

  // The real database (~125 MB) is not in the repository; set GEOIP_TEST_DB to
  // a downloaded DB-IP City Lite to check the reader against it.
  it.runIf(Boolean(process.env['GEOIP_TEST_DB']))('reads the real DB-IP City Lite', () => {
    const lookup = createPlaceLookup(process.env['GEOIP_TEST_DB']!);
    expect(lookup('196.200.130.5')?.countryCode).toBe('MA');
    expect(lookup('2a01:cb00::1')?.countryCode).toBe('FR');
  });
});
