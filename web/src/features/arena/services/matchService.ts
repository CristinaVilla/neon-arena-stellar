
import { createStellarClient } from '../../../services/stellar/stellarClient';
import type { GameMatch } from '../../../services/stellar/bindings/src/index.js';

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

  const matchId = result.unwrap();

  return matchId.toString();
}

export async function getPvpMatch(
  address: string,
  matchId: string,
): Promise<GameMatch> {
  if (!address) {
    throw new Error('La dirección de la wallet es obligatoria.');
  }

  if (!/^\d+$/.test(matchId)) {
    throw new Error('El identificador de la partida no es válido.');
  }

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
  if (!address) {
    throw new Error('La dirección de la wallet es obligatoria.');
  }

  if (!/^\d+$/.test(matchId)) {
    throw new Error('El identificador de la partida no es válido.');
  }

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