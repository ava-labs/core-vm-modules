import {
  address,
  appendTransactionMessageInstructions,
  blockhash,
  compileTransaction,
  createTransactionMessage,
  getBase64Decoder,
  getBase64EncodedWireTransaction,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
} from '@solana/kit';

import type { getProvider } from '../get-provider';

import { getTransactionFee } from './get-transaction-fee';

const compiledTransaction = compileTransaction(
  appendTransactionMessageInstructions(
    [{ programAddress: address('ComputeBudget111111111111111111111111111111'), data: new Uint8Array([3, 1]) }],
    setTransactionMessageLifetimeUsingBlockhash(
      { blockhash: blockhash('11111111111111111111111111111111'), lastValidBlockHeight: 0n },
      setTransactionMessageFeePayer(
        address('3qbR1eZRqXUWroWKKYhbDmR3FfqTHfqSU8zZSxtANzYh'),
        createTransactionMessage({ version: 0 }),
      ),
    ),
  ),
);

const mockProvider = (value: bigint | null) => {
  const send = jest.fn().mockResolvedValue({ value });
  const getFeeForMessage = jest.fn().mockReturnValue({ send });

  return { getFeeForMessage } as unknown as ReturnType<typeof getProvider> & { getFeeForMessage: jest.Mock };
};

describe('getTransactionFee', () => {
  it('asks the cluster for the fee of the transaction message', async () => {
    const provider = mockProvider(21_000_005_000n);

    const fee = await getTransactionFee(getBase64EncodedWireTransaction(compiledTransaction), provider);

    expect(fee).toBe(21_000_005_000n);
    expect(provider.getFeeForMessage).toHaveBeenCalledWith(
      getBase64Decoder().decode(compiledTransaction.messageBytes),
      {
        commitment: 'processed',
      },
    );
  });

  it('throws when the cluster cannot calculate the fee', async () => {
    const provider = mockProvider(null);

    await expect(getTransactionFee(getBase64EncodedWireTransaction(compiledTransaction), provider)).rejects.toThrow(
      'Could not calculate the network fee of this transaction',
    );
  });
});
