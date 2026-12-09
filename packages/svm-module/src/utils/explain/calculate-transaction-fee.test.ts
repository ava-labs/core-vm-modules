import {
  AccountRole,
  address,
  appendTransactionMessageInstructions,
  blockhash,
  compileTransaction,
  createTransactionMessage,
  getBase64EncodedWireTransaction,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
  type Address,
  type IInstruction,
} from '@solana/kit';

import { calculateTransactionFee } from './calculate-transaction-fee';

const SYSTEM_PROGRAM = address('11111111111111111111111111111111');
const COMPUTE_BUDGET_PROGRAM = address('ComputeBudget111111111111111111111111111111');
const ED25519_PROGRAM = address('Ed25519SigVerify111111111111111111111111111');
const TOKEN_PROGRAM = address('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const FEE_PAYER = address('3qbR1eZRqXUWroWKKYhbDmR3FfqTHfqSU8zZSxtANzYh');
const RECIPIENT = address('6k78AbasGMFFrhG95Pj6jQbqkVt7FQMhVgemxJovWKR6');
const SECOND_SIGNER = address('9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM');

const u32le = (value: number) => {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, true);
  return bytes;
};

const u64le = (value: bigint) => {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setBigUint64(0, value, true);
  return bytes;
};

const setComputeUnitLimit = (units: number): IInstruction => ({
  programAddress: COMPUTE_BUDGET_PROGRAM,
  data: new Uint8Array([2, ...u32le(units)]),
});

const setComputeUnitPrice = (microLamports: bigint): IInstruction => ({
  programAddress: COMPUTE_BUDGET_PROGRAM,
  data: new Uint8Array([3, ...u64le(microLamports)]),
});

const transferSol = (lamports: bigint, from: Address = FEE_PAYER): IInstruction => ({
  programAddress: SYSTEM_PROGRAM,
  accounts: [
    { address: from, role: AccountRole.WRITABLE_SIGNER },
    { address: RECIPIENT, role: AccountRole.WRITABLE },
  ],
  data: new Uint8Array([...u32le(2), ...u64le(lamports)]),
});

const buildTransaction = (instructions: IInstruction[]) => {
  const message = appendTransactionMessageInstructions(
    instructions,
    setTransactionMessageLifetimeUsingBlockhash(
      { blockhash: blockhash('11111111111111111111111111111111'), lastValidBlockHeight: 0n },
      setTransactionMessageFeePayer(FEE_PAYER, createTransactionMessage({ version: 0 })),
    ),
  );

  return getBase64EncodedWireTransaction(compileTransaction(message));
};

describe('calculateTransactionFee', () => {
  it('returns only the base fee when no compute unit price is set', () => {
    expect(calculateTransactionFee(buildTransaction([transferSol(1n)]))).toBe(5_000n);
  });

  it('includes the priority fee hidden behind a tiny transfer', () => {
    const transaction = buildTransaction([
      setComputeUnitLimit(1_400_000),
      setComputeUnitPrice(7_000_000_000n),
      transferSol(1n),
    ]);

    expect(calculateTransactionFee(transaction)).toBe(9_800_000_000n + 5_000n);
  });

  it('reserves 3,000 compute units per builtin instruction when only a price is set', () => {
    const transaction = buildTransaction([setComputeUnitPrice(1_000_000n), transferSol(1n), transferSol(2n)]);

    expect(calculateTransactionFee(transaction)).toBe(9_000n + 5_000n);
  });

  it('includes the priority fee of a transaction with only a compute unit price', () => {
    const transaction = buildTransaction([setComputeUnitPrice(7_000_000_000_000n)]);

    expect(calculateTransactionFee(transaction)).toBe(21_000_000_000n + 5_000n);
  });

  it('reserves 200,000 compute units per instruction of a non-builtin program', () => {
    const transaction = buildTransaction([
      setComputeUnitPrice(1_000_000n),
      { programAddress: TOKEN_PROGRAM, data: new Uint8Array([3]) },
    ]);

    expect(calculateTransactionFee(transaction)).toBe(203_000n + 5_000n);
  });

  it('caps the compute unit limit at the protocol maximum', () => {
    const transaction = buildTransaction([
      setComputeUnitLimit(5_000_000),
      setComputeUnitPrice(1_000_000n),
      transferSol(1n),
    ]);

    expect(calculateTransactionFee(transaction)).toBe(1_400_000n + 5_000n);
  });

  it('rounds the priority fee up to a whole lamport', () => {
    const transaction = buildTransaction([setComputeUnitLimit(1), setComputeUnitPrice(1n), transferSol(1n)]);

    expect(calculateTransactionFee(transaction)).toBe(1n + 5_000n);
  });

  it('charges the base fee for every signer', () => {
    const transaction = buildTransaction([transferSol(1n), transferSol(1n, SECOND_SIGNER)]);

    expect(calculateTransactionFee(transaction)).toBe(10_000n);
  });

  it('charges the base fee for signatures verified by precompiles', () => {
    const transaction = buildTransaction([
      { programAddress: ED25519_PROGRAM, data: new Uint8Array([2, 0]) },
      transferSol(1n),
    ]);

    expect(calculateTransactionFee(transaction)).toBe(15_000n);
  });
});
