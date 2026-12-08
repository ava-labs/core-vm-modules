import { base64 } from '@scure/base';
import { isTransactionBytes } from './is-transaction-bytes';

const LEGACY_TRANSFER =
  'AQABA+pKbGPinFIKvvVQexMuxfmVR3auvr57kkIe6mkURtIs/RckOFqgx1tk+3jNYC+h2ZH96/drE8WO1wLqyDXp9hgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQICAAEMAgAAAOgDAAAAAAAA';
const V0_TRANSFER =
  'gAEAAQNPAVKo0doHY8oS/vZ018d8Fd7uABsPsU4d9a8tA3Hb0QqEpfYzPGQw9mpl1Xxbk6uIEt604LAGkj/XmZyITucxAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsdqW9XERUw+73+mjQFregnod5ljulod+8/5B1hbHJdgECAgABDAIAAACAlpgAAAAAAAA=';
const V1_TRANSFER =
  'gQEAAR8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAED6kpsY+KcUgq+9VB7Ey7F+ZVHdq6+vnuSQh7qaRRG0iz9FyQ4WqDHW2T7eM1gL6HZkf3r92sTxY7XAurINen2GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAiBMAAAAAAAAgTgAAAAABAAAAAQACAgwAAAECAAAAgJaYAAAAAAA=';

const withFirstByte = (payload: string, firstByte: number): string =>
  base64.encode(Uint8Array.from([firstByte, ...base64.decode(payload).slice(1)]));

const encodeText = (text: string): string => base64.encode(new TextEncoder().encode(text));

describe('src/utils/is-transaction-bytes', () => {
  it('detects legacy transactions', () => {
    expect(isTransactionBytes(LEGACY_TRANSFER)).toBe(true);
  });

  it('detects v0 transactions', () => {
    expect(isTransactionBytes(V0_TRANSFER)).toBe(true);
  });

  it('detects v1 transactions the decoder does not support', () => {
    expect(isTransactionBytes(V1_TRANSFER)).toBe(true);
  });

  it('detects unknown future transaction versions', () => {
    expect(isTransactionBytes(withFirstByte(V1_TRANSFER, 0x82))).toBe(true);
    expect(isTransactionBytes(withFirstByte(V1_TRANSFER, 0xfe))).toBe(true);
  });

  it('allows plain text messages', () => {
    expect(isTransactionBytes(encodeText('Hello there'))).toBe(false);
  });

  it('allows off-chain messages', () => {
    const offchainMessage = Uint8Array.from([
      0xff,
      ...new TextEncoder().encode('solana offchain'),
      0,
      0,
      5,
      0,
      ...new TextEncoder().encode('hello'),
    ]);

    expect(isTransactionBytes(base64.encode(offchainMessage))).toBe(false);
  });

  it('rejects a 0xff prefix that is not the off-chain signing domain', () => {
    expect(isTransactionBytes(withFirstByte(V1_TRANSFER, 0xff))).toBe(true);
  });

  it('allows empty messages', () => {
    expect(isTransactionBytes('')).toBe(false);
  });
});
