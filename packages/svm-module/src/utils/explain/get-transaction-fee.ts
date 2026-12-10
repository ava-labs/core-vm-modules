import {
  getBase64Decoder,
  getBase64Encoder,
  getTransactionDecoder,
  type TransactionMessageBytesBase64,
} from '@solana/kit';

import type { getProvider } from '../get-provider';

/**
 * Returns the fee, in lamports, the fee payer is charged for the transaction: the base fee for every
 * signature plus the priority fee set by its ComputeBudget instructions, as calculated by the cluster.
 */
export const getTransactionFee = async (
  transactionBase64: string,
  provider: ReturnType<typeof getProvider>,
): Promise<bigint> => {
  const { messageBytes } = getTransactionDecoder().decode(getBase64Encoder().encode(transactionBase64));
  const message = getBase64Decoder().decode(messageBytes) as TransactionMessageBytesBase64;
  const { value } = await provider.getFeeForMessage(message, { commitment: 'processed' }).send();

  if (value === null) {
    throw new Error('Could not calculate the network fee of this transaction');
  }

  return value;
};
