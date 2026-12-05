
    /**
 * Available game modes.
 */
 export type GameMode =
  { tag: "Pvp"; values: void } |
  { tag: "Pve"; values: void };

  /**
 * Result of a completed round.
 */
export interface RoundResult {
  round: number;
  player_one_action: GameAction;
  player_two_action: GameAction;
  player_one_valid: boolean;
  player_two_valid: boolean;
  winner: string | null;
  player_one_energy: number;
  player_two_energy: number;
}
/**
 * Main match information.
 */
export interface GameMatch {
  current_round: number;
  match_id: bigint;
  max_rounds: number;
  mode: GameMode;
  /**
   * Ledger sequence at which the current phase expires.
   */
  phase_deadline: number;
  players: Array<PlayerState>;
  round_history: Array<RoundResult>;
  round_phase: RoundPhase;
  status: MatchStatus;
  winner: string | null;
}

/**
 * Actions available to players.
 */
 export type GameAction =
  { tag: "Capture"; values: void } |
  { tag: "Shield"; values: void } |
  { tag: "Recharge"; values: void };

/**
 * Current phase of a game round.
 */
 export type RoundPhase =
  { tag: "Commit"; values: void } |
  { tag: "Reveal"; values: void };

/**
 * Current match lifecycle.
 */
 export type MatchStatus =
  { tag: "Waiting"; values: void } |
  { tag: "Active"; values: void } |
  { tag: "Completed"; values: void } |
  { tag: "Cancelled"; values: void };

/**
 * Persistent information about a player in a match.
 */
export interface PlayerState {
  address: string;
  commitment: Uint8Array | null;
  energy: number;
  /**
   * 0 = not revealed, 1 = Capture, 2 = Shield, 3 = Recharge.
   */
  revealed_action: number;
  rounds_won: number;
}

/**
 * Errors returned by the NEON ARENA contract.
 */

export interface GameError {
  message: string;
}

export const GameError = {
  1 : { message: "MatchNotFound" },
  2 : { message: "MatchAlreadyExists" },
  3 : { message: "MatchNotWaiting" },
  4 : { message: "MatchNotActive" },
  5 : { message: "MatchAlreadyCompleted" },
  6 : { message: "Unauthorized" },
  7 : { message: "InvalidPlayer" },
  8 : { message: "InvalidGameMode" },
  9 : { message: "InvalidAction" },
  10 : { message: "InsufficientEnergy" },
  11 : { message: "InvalidRound" },
  12 : { message: "MatchFull" },
  13 : { message: "MatchNotFull" },
  14 : { message: "MatchExpired" },
  15 : { message: "InvalidConfiguration" },
  16 : { message: "AlreadyInitialized" },
  17 : { message: "NotInitialized" },
  18 : { message: "CounterOverflow" },
  19 : { message: "MatchNotInCommitPhase" },
  20 : { message: "CommitAlreadySubmitted" },
  21 : { message: "PhaseExpired" },
  22 : { message: "MatchNotInRevealPhase" },
  23 : { message: "AlreadyRevealed" },
  24 : { message: "InvalidCommitment" },
  25 : { message: "PhaseNotExpired" }
}

/**
 * Emitted when a new match is created.
 */
export interface MatchCreatedEvent {
  name: "MatchCreated";
  data: {
    match_id: bigint;
    creator?: string;
  };
}

/**
 * Emitted when a match starts.
 */
export interface MatchStartedEvent {
  name: "MatchStarted";
  data: {
    match_id: bigint;
  };
}

/**
 * Emitted when a player joins a match.
 */
export interface PlayerJoinedEvent {
  name: "PlayerJoined";
  data: {
    match_id: bigint;
    player?: string;
  };
}

/**
 * Emitted when a match is cancelled.
 */
export interface MatchCancelledEvent {
  name: "MatchCancelled";
  data: {
    match_id: bigint;
  };
}

/**
 * Emitted when a match is completed.
 */
export interface MatchCompletedEvent {
  name: "MatchCompleted";
  data: {
    match_id: bigint;
    winner?: string | null;
  };
}

/**
 * Emitted when a round is completed.
 */
export interface RoundCompletedEvent {
  name: "RoundCompleted";
  data: {
    match_id: bigint;
    round?: number;
  };
}

/**
 * Emitted when a player submits a commitment for the current round.
 */
export interface CommitSubmittedEvent {
  name: "CommitSubmitted";
  data: {
    match_id: bigint;
    player?: string;
    round?: number;
  };
}
    export type ContractEvent = MatchCreatedEvent | MatchStartedEvent | PlayerJoinedEvent | MatchCancelledEvent | MatchCompletedEvent | RoundCompletedEvent | CommitSubmittedEvent;
    