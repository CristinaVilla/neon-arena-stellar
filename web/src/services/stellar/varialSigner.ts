
import { signTransaction as varialSignTransaction } from '@stellar/varial-sdk';
import type { Signer } from '@stellar/stellar-sdk/contract';

export function createVarialSigner(address: string): Signer {
  return {
    address,

    async signTransaction(xdr, options) {
      const response = await varialSignTransaction(xdr, {
        networkPassphrase: options?.networkPassphrase,
        address: options?.address ?? address,
      });

      if (response.error) {
        throw new Error(String(response.error));
      }

      return {
        signedTxXdr: response.signedTxXdr,
        signerAddress: response.signerAddress ?? address,
      };
    },
  };
}
