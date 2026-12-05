
import { createStellarClient } from '../../../services/stellar/stellarClient';

import type {
  GameAction,
  GameMatch,
} from '../../../services/stellar/bindings/src/index.js';

function validateMatchRequest(address: string, matchId: string): void {
  if (!address) {
    throw new Error('La dirección de la wallet es obligatoria.');
  }

  if (!/^\d+$/.test(matchId)) {
    throw new Error('El identificador de la partida no es válido.');
  }
}

export async function createPvpMatch(address: string): Promise<string> {
  if (!address) {
    throw new Error('La dirección de la wallet es obligatoria.');
  }

  const client = createStellarClient(address);

  const transaction = await client.create_pvp_match({
    creator: address,
  });

  const sentTransaction = await transaction.signAndSend();
  const result = sentTransaction.result;

  if (result.isErr()) {
    throw new Error(result.unwrapErr().message);
  }

  return result.unwrap().toString();
}

export async function createPveMatch(address: string): Promise<string> {
  if (!address) {
    throw new Error('La dirección de la wallet es obligatoria.');
  }

  const client = createStellarClient(address);
  const transaction = await client.create_pve_match({ creator: address });
  const sentTransaction = await transaction.signAndSend();
  const result = sentTransaction.result;

  if (result.isErr()) {
    throw new Error(result.unwrapErr().message);
  }

  return result.unwrap().toString();
}

export async function getGameMatch(
  address: string,
  matchId: string,
): Promise<GameMatch> {
  validateMatchRequest(address, matchId);

  const client = createStellarClient(address);

  const transaction = await client.get_match({
    match_id: BigInt(matchId),
  });

  const result = transaction.result;

  if (result.isErr()) {
    throw new Error(result.unwrapErr().message);
  }

  return result.unwrap();
}

export async function joinPvpMatch(
  address: string,
  matchId: string,
): Promise<void> {
  validateMatchRequest(address, matchId);

  const client = createStellarClient(address);

  const transaction = await client.join_match({
    match_id: BigInt(matchId),
    player: address,
  });

  const sentTransaction = await transaction.signAndSend();
  const result = sentTransaction.result;

  if (result.isErr()) {
    throw new Error(result.unwrapErr().message);
  }
}

export async function commitGameAction(
  address: string,
  matchId: string,
  commitment: Uint8Array,
): Promise<void> {
  validateMatchRequest(address, matchId);

  if (commitment.length !== 32) {
    throw new Error('El commitment debe contener exactamente 32 bytes.');
  }

  const client = createStellarClient(address);

  const transaction = await client.commit_action({
    match_id: BigInt(matchId),
    player: address,
    commitment,
  });

  const sentTransaction = await transaction.signAndSend();
  const result = sentTransaction.result;

  if (result.isErr()) {
    throw new Error(result.unwrapErr().message);
  }
}

export async function revealGameAction(
  address: string,
  matchId: string,
  action: GameAction,
  salt: Uint8Array,
): Promise<void> {
  validateMatchRequest(address, matchId);

  if (salt.length !== 32) {
    throw new Error('El salt debe contener exactamente 32 bytes.');
  }

  const client = createStellarClient(address);

  const transaction = await client.reveal_action({
    match_id: BigInt(matchId),
    player: address,
    action,
    salt,
  });

  const sentTransaction = await transaction.signAndSend();
  const result = sentTransaction.result;

  if (result.isErr()) {
    throw new Error(result.unwrapErr().message);
  }
}

/**
 * Expires the current match phase after its ledger deadline.
 *
 * This operation is permissionless in the contract:
 * any connected wallet can submit it.
 */
export async function expireGamePhase(
  address: string,
  matchId: string,
): Promise<void> {
  validateMatchRequest(address, matchId);

  const client = createStellarClient(address);

  const transaction = await client.expire_phase({
    match_id: BigInt(matchId),
  });

  const sentTransaction = await transaction.signAndSend();
  const result = sentTransaction.result;

  if (result.isErr()) {
    throw new Error(result.unwrapErr().message);
  }
}
