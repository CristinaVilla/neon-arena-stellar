
import { Client } from './bindings/src/index.js';
import { STELLAR_CONFIG } from './config.js';
import { createVarialSigner } from './varialSigner.js';

export function createStellarClient(address: string): Client {
  return new Client({
    contractId: STELLAR_CONFIG.contractId,
    networkPassphrase: STELLAR_CONFIG.networkPassphrase,
    rpcUrl: STELLAR_CONFIG.rpcUrl,
    publicKey: address,
    signTransaction: createVarialSigner(address),
  });
}
