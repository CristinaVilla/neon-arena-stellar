/* eslint-disable @typescript-eslint/no-unsafe-declaration-merging */
import type {
  GameMatch,
  GameError,
  GameAction,
  ContractEvent,
} from './types.js';

import {
  Spec,
  AssembledTransaction,
  Client as ContractClient,
} from '@stellar/stellar-sdk/contract';

import type {
  Result,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  ExternalExecutableRef,
} from '@stellar/stellar-sdk/contract';

import { Address, xdr } from '@stellar/stellar-sdk';
export interface Client {
  /**
   * Retrieves the current state of a match.
   */
  get_match(args: { match_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<GameMatch, GameError>>>;
  /**
   * Initializes the contract and establishes its administrator.
   */
  initialize(args: { admin: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, GameError>>>;
  /**
   * Allows a second player to join a waiting PvP match.
   */
  join_match(args: { match_id: bigint; player: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, GameError>>>;
  /**
   * Expires the current phase and applies cancellation or inactivity forfeits.
   * Anyone can call this function after the phase deadline.
   */
  expire_phase(args: { match_id: bigint }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, GameError>>>;
  /**
   * Submits a player's commitment for the current round.
   */
  commit_action(args: { match_id: bigint; player: string | Address; commitment: Uint8Array }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, GameError>>>;
  /**
   * Reveals a player's action and verifies the previously submitted commitment.
   */
  reveal_action(args: { match_id: bigint; player: string | Address; action: GameAction; salt: Uint8Array }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, GameError>>>;
  /**
   * Creates a new PvP match waiting for a second player.
   */
  create_pvp_match(args: { creator: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<bigint, GameError>>>;
  create_pve_match(args: { creator: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<bigint, GameError>>>;
}

export class Client extends ContractClient {
  constructor(options: ContractClientOptions) {
    super(
      new Spec([
      "AAAAAAAAACdSZXRyaWV2ZXMgdGhlIGN1cnJlbnQgc3RhdGUgb2YgYSBtYXRjaC4AAAAACWdldF9tYXRjaAAAAAAAAAEAAAAAAAAACG1hdGNoX2lkAAAABgAAAAEAAAPpAAAH0AAAAAlHYW1lTWF0Y2gAAAAAAAfQAAAACUdhbWVFcnJvcgAAAA==",
      "AAAAAAAAADtJbml0aWFsaXplcyB0aGUgY29udHJhY3QgYW5kIGVzdGFibGlzaGVzIGl0cyBhZG1pbmlzdHJhdG9yLgAAAAAKaW5pdGlhbGl6ZQAAAAAAAQAAAAAAAAAFYWRtaW4AAAAAAAATAAAAAQAAA+kAAAACAAAH0AAAAAlHYW1lRXJyb3IAAAA=",
      "AAAAAAAAADNBbGxvd3MgYSBzZWNvbmQgcGxheWVyIHRvIGpvaW4gYSB3YWl0aW5nIFB2UCBtYXRjaC4AAAAACmpvaW5fbWF0Y2gAAAAAAAIAAAAAAAAACG1hdGNoX2lkAAAABgAAAAAAAAAGcGxheWVyAAAAAAATAAAAAQAAA+kAAAACAAAH0AAAAAlHYW1lRXJyb3IAAAA=",
      "AAAAAAAAAIJFeHBpcmVzIHRoZSBjdXJyZW50IHBoYXNlIGFuZCBhcHBsaWVzIGNhbmNlbGxhdGlvbiBvciBpbmFjdGl2aXR5IGZvcmZlaXRzLgpBbnlvbmUgY2FuIGNhbGwgdGhpcyBmdW5jdGlvbiBhZnRlciB0aGUgcGhhc2UgZGVhZGxpbmUuAAAAAAAMZXhwaXJlX3BoYXNlAAAAAQAAAAAAAAAIbWF0Y2hfaWQAAAAGAAAAAQAAA+kAAAACAAAH0AAAAAlHYW1lRXJyb3IAAAA=",
      "AAAAAAAAADRTdWJtaXRzIGEgcGxheWVyJ3MgY29tbWl0bWVudCBmb3IgdGhlIGN1cnJlbnQgcm91bmQuAAAADWNvbW1pdF9hY3Rpb24AAAAAAAADAAAAAAAAAAhtYXRjaF9pZAAAAAYAAAAAAAAABnBsYXllcgAAAAAAEwAAAAAAAAAKY29tbWl0bWVudAAAAAAD7gAAACAAAAABAAAD6QAAAAIAAAfQAAAACUdhbWVFcnJvcgAAAA==",
      "AAAAAAAAAEtSZXZlYWxzIGEgcGxheWVyJ3MgYWN0aW9uIGFuZCB2ZXJpZmllcyB0aGUgcHJldmlvdXNseSBzdWJtaXR0ZWQgY29tbWl0bWVudC4AAAAADXJldmVhbF9hY3Rpb24AAAAAAAAEAAAAAAAAAAhtYXRjaF9pZAAAAAYAAAAAAAAABnBsYXllcgAAAAAAEwAAAAAAAAAGYWN0aW9uAAAAAAfQAAAACkdhbWVBY3Rpb24AAAAAAAAAAAAEc2FsdAAAA+4AAAAgAAAAAQAAA+kAAAACAAAH0AAAAAlHYW1lRXJyb3IAAAA=",
      "AAAAAAAAADRDcmVhdGVzIGEgbmV3IFB2UCBtYXRjaCB3YWl0aW5nIGZvciBhIHNlY29uZCBwbGF5ZXIuAAAAEGNyZWF0ZV9wdnBfbWF0Y2gAAAABAAAAAAAAAAdjcmVhdG9yAAAAABMAAAABAAAD6QAAAAYAAAfQAAAACUdhbWVFcnJvcgAAAA==",
      "AAAAAgAAABVBdmFpbGFibGUgZ2FtZSBtb2Rlcy4AAAAAAAAAAAAACEdhbWVNb2RlAAAAAgAAAAAAAAAAAAAAA1B2cAAAAAAAAAAAAAAAAANQdmUA",
      "AAAAAQAAABdNYWluIG1hdGNoIGluZm9ybWF0aW9uLgAAAAAAAAAACUdhbWVNYXRjaAAAAAAAAAoAAAAAAAAADWN1cnJlbnRfcm91bmQAAAAAAAAEAAAAAAAAAAhtYXRjaF9pZAAAAAYAAAAAAAAACm1heF9yb3VuZHMAAAAAAAQAAAAAAAAABG1vZGUAAAfQAAAACEdhbWVNb2RlAAAAM0xlZGdlciBzZXF1ZW5jZSBhdCB3aGljaCB0aGUgY3VycmVudCBwaGFzZSBleHBpcmVzLgAAAAAOcGhhc2VfZGVhZGxpbmUAAAAAAAQAAAAAAAAAB3BsYXllcnMAAAAD6gAAB9AAAAALUGxheWVyU3RhdGUAAAAAJ1BlcnNpc3RlbnQgaGlzdG9yeSBvZiBjb21wbGV0ZWQgcm91bmRzLgAAAAANcm91bmRfaGlzdG9yeQAAAAAAA+oAAAfQAAAAC1JvdW5kUmVzdWx0AAAAAAAAAAALcm91bmRfcGhhc2UAAAAH0AAAAApSb3VuZFBoYXNlAAAAAAAAAAAABnN0YXR1cwAAAAAH0AAAAAtNYXRjaFN0YXR1cwAAAAAAAAAABndpbm5lcgAAAAAD6AAAABM=",
      "AAAAAgAAAB1BY3Rpb25zIGF2YWlsYWJsZSB0byBwbGF5ZXJzLgAAAAAAAAAAAAAKR2FtZUFjdGlvbgAAAAAAAwAAAAAAAAAAAAAAB0NhcHR1cmUAAAAAAAAAAAAAAAAGU2hpZWxkAAAAAAAAAAAAAAAAAAhSZWNoYXJnZQ==",
      "AAAAAgAAAB5DdXJyZW50IHBoYXNlIG9mIGEgZ2FtZSByb3VuZC4AAAAAAAAAAAAKUm91bmRQaGFzZQAAAAAAAgAAAAAAAAAAAAAABkNvbW1pdAAAAAAAAAAAAAAAAAAGUmV2ZWFsAAA=",
      "AAAAAgAAABhDdXJyZW50IG1hdGNoIGxpZmVjeWNsZS4AAAAAAAAAC01hdGNoU3RhdHVzAAAAAAQAAAAAAAAAAAAAAAdXYWl0aW5nAAAAAAAAAAAAAAAABkFjdGl2ZQAAAAAAAAAAAAAAAAAJQ29tcGxldGVkAAAAAAAAAAAAAAAAAAAJQ2FuY2VsbGVkAAAA",
      "AAAAAQAAADFQZXJzaXN0ZW50IGluZm9ybWF0aW9uIGFib3V0IGEgcGxheWVyIGluIGEgbWF0Y2guAAAAAAAAAAAAAAtQbGF5ZXJTdGF0ZQAAAAAFAAAAAAAAAAdhZGRyZXNzAAAAABMAAAAAAAAACmNvbW1pdG1lbnQAAAAAA+gAAAPuAAAAIAAAAAAAAAAGZW5lcmd5AAAAAAAEAAAAODAgPSBub3QgcmV2ZWFsZWQsIDEgPSBDYXB0dXJlLCAyID0gU2hpZWxkLCAzID0gUmVjaGFyZ2UuAAAAD3JldmVhbGVkX2FjdGlvbgAAAAAEAAAAAAAAAApyb3VuZHNfd29uAAAAAAAE",
      "AAAAAQAAABxSZXN1bHQgb2YgYSBjb21wbGV0ZWQgcm91bmQuAAAAAAAAAAtSb3VuZFJlc3VsdAAAAAAIAAAAAAAAABFwbGF5ZXJfb25lX2FjdGlvbgAAAAAAB9AAAAAKR2FtZUFjdGlvbgAAAAAAAAAAABFwbGF5ZXJfb25lX2VuZXJneQAAAAAAAAQAAAAAAAAAEHBsYXllcl9vbmVfdmFsaWQAAAABAAAAAAAAABFwbGF5ZXJfdHdvX2FjdGlvbgAAAAAAB9AAAAAKR2FtZUFjdGlvbgAAAAAAAAAAABFwbGF5ZXJfdHdvX2VuZXJneQAAAAAAAAQAAAAAAAAAEHBsYXllcl90d29fdmFsaWQAAAABAAAAAAAAAAVyb3VuZAAAAAAAAAQAAAAXTm9uZSByZXByZXNlbnRzIGEgZHJhdy4AAAAABndpbm5lcgAAAAAD6AAAABM=",
      "AAAABAAAACtFcnJvcnMgcmV0dXJuZWQgYnkgdGhlIE5FT04gQVJFTkEgY29udHJhY3QuAAAAAAAAAAAJR2FtZUVycm9yAAAAAAAAGQAAAAAAAAANTWF0Y2hOb3RGb3VuZAAAAAAAAAEAAAAAAAAAEk1hdGNoQWxyZWFkeUV4aXN0cwAAAAAAAgAAAAAAAAAPTWF0Y2hOb3RXYWl0aW5nAAAAAAMAAAAAAAAADk1hdGNoTm90QWN0aXZlAAAAAAAEAAAAAAAAABVNYXRjaEFscmVhZHlDb21wbGV0ZWQAAAAAAAAFAAAAAAAAAAxVbmF1dGhvcml6ZWQAAAAGAAAAAAAAAA1JbnZhbGlkUGxheWVyAAAAAAAABwAAAAAAAAAPSW52YWxpZEdhbWVNb2RlAAAAAAgAAAAAAAAADUludmFsaWRBY3Rpb24AAAAAAAAJAAAAAAAAABJJbnN1ZmZpY2llbnRFbmVyZ3kAAAAAAAoAAAAAAAAADEludmFsaWRSb3VuZAAAAAsAAAAAAAAACU1hdGNoRnVsbAAAAAAAAAwAAAAAAAAADE1hdGNoTm90RnVsbAAAAA0AAAAAAAAADE1hdGNoRXhwaXJlZAAAAA4AAAAAAAAAFEludmFsaWRDb25maWd1cmF0aW9uAAAADwAAAAAAAAASQWxyZWFkeUluaXRpYWxpemVkAAAAAAAQAAAAAAAAAA5Ob3RJbml0aWFsaXplZAAAAAAAEQAAAAAAAAAPQ291bnRlck92ZXJmbG93AAAAABIAAAAAAAAAFU1hdGNoTm90SW5Db21taXRQaGFzZQAAAAAAABMAAAAAAAAAFkNvbW1pdEFscmVhZHlTdWJtaXR0ZWQAAAAAABQAAAAAAAAADFBoYXNlRXhwaXJlZAAAABUAAAAAAAAAFU1hdGNoTm90SW5SZXZlYWxQaGFzZQAAAAAAABYAAAAAAAAAD0FscmVhZHlSZXZlYWxlZAAAAAAXAAAAAAAAABFJbnZhbGlkQ29tbWl0bWVudAAAAAAAABgAAAAAAAAAD1BoYXNlTm90RXhwaXJlZAAAAAAZ",
      "AAAABQAAACRFbWl0dGVkIHdoZW4gYSBuZXcgbWF0Y2ggaXMgY3JlYXRlZC4AAAAAAAAADE1hdGNoQ3JlYXRlZAAAAAEAAAANbWF0Y2hfY3JlYXRlZAAAAAAAAAIAAAAAAAAACG1hdGNoX2lkAAAABgAAAAEAAAAAAAAAB2NyZWF0b3IAAAAAEwAAAAAAAAAC",
      "AAAABQAAABxFbWl0dGVkIHdoZW4gYSBtYXRjaCBzdGFydHMuAAAAAAAAAAxNYXRjaFN0YXJ0ZWQAAAABAAAADW1hdGNoX3N0YXJ0ZWQAAAAAAAABAAAAAAAAAAhtYXRjaF9pZAAAAAYAAAABAAAAAg==",
      "AAAABQAAACRFbWl0dGVkIHdoZW4gYSBwbGF5ZXIgam9pbnMgYSBtYXRjaC4AAAAAAAAADFBsYXllckpvaW5lZAAAAAEAAAANcGxheWVyX2pvaW5lZAAAAAAAAAIAAAAAAAAACG1hdGNoX2lkAAAABgAAAAEAAAAAAAAABnBsYXllcgAAAAAAEwAAAAAAAAAC",
      "AAAABQAAACJFbWl0dGVkIHdoZW4gYSBtYXRjaCBpcyBjYW5jZWxsZWQuAAAAAAAAAAAADk1hdGNoQ2FuY2VsbGVkAAAAAAABAAAAD21hdGNoX2NhbmNlbGxlZAAAAAABAAAAAAAAAAhtYXRjaF9pZAAAAAYAAAABAAAAAg==",
      "AAAABQAAACJFbWl0dGVkIHdoZW4gYSBtYXRjaCBpcyBjb21wbGV0ZWQuAAAAAAAAAAAADk1hdGNoQ29tcGxldGVkAAAAAAABAAAAD21hdGNoX2NvbXBsZXRlZAAAAAACAAAAAAAAAAhtYXRjaF9pZAAAAAYAAAABAAAAAAAAAAZ3aW5uZXIAAAAAA+gAAAATAAAAAAAAAAI=",
      "AAAABQAAACJFbWl0dGVkIHdoZW4gYSByb3VuZCBpcyBjb21wbGV0ZWQuAAAAAAAAAAAADlJvdW5kQ29tcGxldGVkAAAAAAABAAAAD3JvdW5kX2NvbXBsZXRlZAAAAAACAAAAAAAAAAhtYXRjaF9pZAAAAAYAAAABAAAAAAAAAAVyb3VuZAAAAAAAAAQAAAAAAAAAAg==",
      "AAAABQAAAEFFbWl0dGVkIHdoZW4gYSBwbGF5ZXIgc3VibWl0cyBhIGNvbW1pdG1lbnQgZm9yIHRoZSBjdXJyZW50IHJvdW5kLgAAAAAAAAAAAAAPQ29tbWl0U3VibWl0dGVkAAAAAAEAAAAQY29tbWl0X3N1Ym1pdHRlZAAAAAMAAAAAAAAACG1hdGNoX2lkAAAABgAAAAEAAAAAAAAABnBsYXllcgAAAAAAEwAAAAAAAAAAAAAABXJvdW5kAAAAAAAABAAAAAAAAAAC",
      "AAAAAAAAADRDcmVhdGVzIGEgbmV3IFB2UCBtYXRjaCB3YWl0aW5nIGZvciBhIHNlY29uZCBwbGF5ZXIuAAAAEGNyZWF0ZV9wdmVfbWF0Y2gAAAABAAAAAAAAAAdjcmVhdG9yAAAAABMAAAABAAAD6QAAAAYAAAfQAAAACUdhbWVFcnJvcgAAAA=="
    ]),
      options
    );
  }

   static deploy<T = Client>(options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options);
  }
  public readonly fromJson = {
    get_match : this.txFromJson<Result<GameMatch, GameError>>,  initialize : this.txFromJson<Result<null, GameError>>,  join_match : this.txFromJson<Result<null, GameError>>,  expire_phase : this.txFromJson<Result<null, GameError>>,  commit_action : this.txFromJson<Result<null, GameError>>,  reveal_action : this.txFromJson<Result<null, GameError>>,  create_pvp_match : this.txFromJson<Result<bigint, GameError>>, create_pve_match : this.txFromJson<Result<bigint, GameError>>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

  /**
   * Parse a raw contract event (topics + data) into a typed {@link ContractEvent}.
   */
  parseEvent(topics: xdr.ScVal[] | string[], data: xdr.ScVal | string): ContractEvent | undefined {
    return this.spec.parseEvent(topics, data) as ContractEvent | undefined;
  }
  /**
   * Build a topics filter row for the "MatchCreated" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  matchCreatedEventFilter(topicValues?: { match_id?: bigint }): string[] {
    return this.spec.eventTopicFilter("MatchCreated", topicValues);
  }
  /**
   * Build a topics filter row for the "MatchStarted" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  matchStartedEventFilter(topicValues?: { match_id?: bigint }): string[] {
    return this.spec.eventTopicFilter("MatchStarted", topicValues);
  }
  /**
   * Build a topics filter row for the "PlayerJoined" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  playerJoinedEventFilter(topicValues?: { match_id?: bigint }): string[] {
    return this.spec.eventTopicFilter("PlayerJoined", topicValues);
  }
  /**
   * Build a topics filter row for the "MatchCancelled" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  matchCancelledEventFilter(topicValues?: { match_id?: bigint }): string[] {
    return this.spec.eventTopicFilter("MatchCancelled", topicValues);
  }
  /**
   * Build a topics filter row for the "MatchCompleted" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  matchCompletedEventFilter(topicValues?: { match_id?: bigint }): string[] {
    return this.spec.eventTopicFilter("MatchCompleted", topicValues);
  }
  /**
   * Build a topics filter row for the "RoundCompleted" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  roundCompletedEventFilter(topicValues?: { match_id?: bigint }): string[] {
    return this.spec.eventTopicFilter("RoundCompleted", topicValues);
  }
  /**
   * Build a topics filter row for the "CommitSubmitted" event, for use in `Api.EventFilter.topics` when calling `server.getEvents`. Omitted fields match any value.
   */
  commitSubmittedEventFilter(topicValues?: { match_id?: bigint }): string[] {
    return this.spec.eventTopicFilter("CommitSubmitted", topicValues);
  }
}