import {
  getBase64Encoder,
  getCompiledTransactionMessageDecoder,
  getTransactionDecoder,
  type ReadonlyUint8Array,
} from '@solana/kit';

export const LAMPORTS_PER_SIGNATURE = 5_000n;

const COMPUTE_BUDGET_PROGRAM_ADDRESS = 'ComputeBudget111111111111111111111111111111';
const SIGNATURE_VERIFY_PROGRAM_ADDRESSES = new Set([
  'Ed25519SigVerify111111111111111111111111111',
  'KeccakSecp256k11111111111111111111111111111',
  'Secp256r1SigVerify1111111111111111111111111',
]);

// Builtin programs that are not migrating to on-chain BPF programs. Each of their instructions reserves
// only 3,000 compute units by default (SIMD-0170). Any other program reserves 200,000.
const BUILTIN_PROGRAM_ADDRESSES = new Set([
  '11111111111111111111111111111111',
  COMPUTE_BUDGET_PROGRAM_ADDRESS,
  'Vote111111111111111111111111111111111111111',
  'BPFLoader1111111111111111111111111111111111',
  'BPFLoader2111111111111111111111111111111111',
  'BPFLoaderUpgradeab1e11111111111111111111111',
  'Ed25519SigVerify111111111111111111111111111',
  'KeccakSecp256k11111111111111111111111111111',
]);

const SET_COMPUTE_UNIT_LIMIT = 2;
const SET_COMPUTE_UNIT_PRICE = 3;

const DEFAULT_COMPUTE_UNITS_PER_INSTRUCTION = 200_000n;
const DEFAULT_COMPUTE_UNITS_PER_BUILTIN_INSTRUCTION = 3_000n;
const MAX_COMPUTE_UNIT_LIMIT = 1_400_000n;
const MICRO_LAMPORTS_PER_LAMPORT = 1_000_000n;

const readU32 = (data: ReadonlyUint8Array, offset: number) =>
  BigInt(new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(offset, true));

const readU64 = (data: ReadonlyUint8Array, offset: number) =>
  new DataView(data.buffer, data.byteOffset, data.byteLength).getBigUint64(offset, true);

const max = (a: bigint | undefined, b: bigint) => (a === undefined || b > a ? b : a);

/**
 * Returns the highest fee, in lamports, the fee payer can be charged for the transaction:
 * the base fee for every signature plus the priority fee set by its ComputeBudget instructions.
 *
 * The priority fee is charged on the requested compute unit limit, not on the units used,
 * so it is known before the transaction runs.
 */
export const calculateTransactionFee = (transactionBase64: string): bigint => {
  const { messageBytes } = getTransactionDecoder().decode(getBase64Encoder().encode(transactionBase64));
  const { header, staticAccounts, instructions } = getCompiledTransactionMessageDecoder().decode(messageBytes);

  let signatureCount = BigInt(header.numSignerAccounts);
  let computeUnitLimit: bigint | undefined;
  let computeUnitPrice: bigint | undefined;
  let defaultComputeUnitLimit = 0n;

  for (const { programAddressIndex, data } of instructions) {
    const programAddress = staticAccounts[programAddressIndex];

    defaultComputeUnitLimit +=
      programAddress && BUILTIN_PROGRAM_ADDRESSES.has(programAddress)
        ? DEFAULT_COMPUTE_UNITS_PER_BUILTIN_INSTRUCTION
        : DEFAULT_COMPUTE_UNITS_PER_INSTRUCTION;

    if (programAddress === COMPUTE_BUDGET_PROGRAM_ADDRESS && data && data.length > 0) {
      if (data[0] === SET_COMPUTE_UNIT_LIMIT && data.length >= 5) {
        computeUnitLimit = max(computeUnitLimit, readU32(data, 1));
      } else if (data[0] === SET_COMPUTE_UNIT_PRICE && data.length >= 9) {
        computeUnitPrice = max(computeUnitPrice, readU64(data, 1));
      }
      continue;
    }

    if (programAddress && SIGNATURE_VERIFY_PROGRAM_ADDRESSES.has(programAddress) && data && data.length > 0) {
      signatureCount += BigInt(data[0]!);
    }
  }

  const baseFee = signatureCount * LAMPORTS_PER_SIGNATURE;

  if (!computeUnitPrice) {
    return baseFee;
  }

  const requestedLimit = computeUnitLimit ?? defaultComputeUnitLimit;
  const limit = requestedLimit < MAX_COMPUTE_UNIT_LIMIT ? requestedLimit : MAX_COMPUTE_UNIT_LIMIT;
  const priorityFee = (computeUnitPrice * limit + MICRO_LAMPORTS_PER_LAMPORT - 1n) / MICRO_LAMPORTS_PER_LAMPORT;

  return baseFee + priorityFee;
};
