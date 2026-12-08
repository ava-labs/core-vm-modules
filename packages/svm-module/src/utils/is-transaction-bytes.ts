import { base64 } from '@scure/base';
import { getCompiledTransactionMessageDecoder } from '@solana/kit';

const VERSIONED_TRANSACTION_BIT = 0x80;

// '\xffsolana offchain'
const OFFCHAIN_MESSAGE_SIGNING_DOMAIN = new Uint8Array([
  0xff, 0x73, 0x6f, 0x6c, 0x61, 0x6e, 0x61, 0x20, 0x6f, 0x66, 0x66, 0x63, 0x68, 0x61, 0x69, 0x6e,
]);

const isOffchainMessage = (bytes: Uint8Array): boolean =>
  bytes.length >= OFFCHAIN_MESSAGE_SIGNING_DOMAIN.length &&
  OFFCHAIN_MESSAGE_SIGNING_DOMAIN.every((byte, index) => bytes[index] === byte);

export const isTransactionBytes = (base64Payload: string): boolean => {
  let bytes: Uint8Array;
  try {
    bytes = base64.decode(base64Payload);
  } catch {
    return false;
  }

  const firstByte = bytes[0];
  if (firstByte === undefined) {
    return false;
  }

  if ((firstByte & VERSIONED_TRANSACTION_BIT) !== 0) {
    return !isOffchainMessage(bytes);
  }

  try {
    getCompiledTransactionMessageDecoder().decode(bytes);
    return true;
  } catch {
    return false;
  }
};
