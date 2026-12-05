
import { Client } from './bindings/src/index.js';
import { rpc } from '@stellar/stellar-sdk';

import { STELLAR_CONFIG } from './config.js';
import { createVarialSigner } from './varialSigner.js';

const rpcServer = new rpc.Server(STELLAR_CONFIG.rpcUrl);

/**
 * Creates a contract client authenticated with the connected wallet.
 */
export function createStellarClient(address: string): Client {
  return new Client({
    contractId: STELLAR_CONFIG.contractId,
    networkPassphrase: STELLAR_CONFIG.networkPassphrase,
    rpcUrl: STELLAR_CONFIG.rpcUrl,
    publicKey: address,
    signTransaction: createVarialSigner(address),
  });
}

/**
 * Returns the latest ledger sequence reported by Stellar RPC.
 *
 * This is used to compare the current ledger with a match phase deadline.
 */
export async function getLatestLedgerSequence(): Promise<number> {
  const response = await rpcServer.getLatestLedger();

  if (!Number.isSafeInteger(response.sequence) || response.sequence < 0) {
    throw new Error('Stellar RPC devolvió un número de ledger inválido.');
  }

  return response.sequence;
}
