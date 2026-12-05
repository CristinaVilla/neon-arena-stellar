
import { Address, nativeToScVal } from '@stellar/stellar-sdk';

const COMMITMENT_DOMAIN = 0x4E454F4E;
const COMMITMENT_VERSION = 1;

export type CommitmentAction = 'Capture' | 'Shield' | 'Recharge';

const ACTION_CODES: Record<CommitmentAction, number> = {
  Capture: 1,
  Shield: 2,
  Recharge: 3,
};

/**
 * Generates a cryptographically secure 32-byte salt.
 */
export function generateCommitmentSalt(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32));
}

/**
 * Generates the SHA-256 commitment expected by the Soroban contract.
 *
 * The payload mirrors the Rust CommitmentPayload struct:
 * - domain: u32
 * - version: u32
 * - contract_id: Address
 * - match_id: u64
 * - round: u32
 * - player: Address
 * - action: u32
 * - salt: BytesN<32>
 */
export async function createCommitment(
  contractId: string,
  matchId: bigint,
  round: number,
  player: string,
  action: CommitmentAction,
  salt: Uint8Array,
): Promise<Uint8Array> {
  if (salt.length !== 32) {
    throw new Error('Commitment salt must contain exactly 32 bytes.');
  }

  if (matchId < 0n) {
    throw new Error('Match ID cannot be negative.');
  }

  if (!Number.isInteger(round) || round < 1) {
    throw new Error('Invalid round number.');
  }

  const payload = {
    domain: COMMITMENT_DOMAIN,
    version: COMMITMENT_VERSION,
    contract_id: Address.fromString(contractId),
    match_id: matchId,
    round,
    player: Address.fromString(player),
    action: ACTION_CODES[action],
    salt,
  };

  const serialized = nativeToScVal(payload, {
    type: {
      domain: ['symbol', 'u32'],
      version: ['symbol', 'u32'],
      contract_id: ['symbol', 'address'],
      match_id: ['symbol', 'u64'],
      round: ['symbol', 'u32'],
      player: ['symbol', 'address'],
      action: ['symbol', 'u32'],
      salt: ['symbol', 'bytes'],
    },
  }).toXDR();

  // Copy into an ArrayBuffer-compatible Uint8Array for Web Crypto.
  const bytes = new Uint8Array(serialized);
  const digest = await crypto.subtle.digest(
    'SHA-256',
    bytes.buffer as ArrayBuffer,
  );

  return new Uint8Array(digest);
}