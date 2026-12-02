
#![no_std]

mod commitment;
mod errors;
mod events;
mod game;
mod storage;
pub mod types;

pub use errors::GameError;
pub use types::{GameMode, MatchStatus};

use soroban_sdk::{contract, contractimpl, vec, Address, Env};
use crate::commitment::calculate_commitment;

use crate::events::{
    CommitSubmitted,
    MatchCancelled,
    MatchCompleted,
    MatchCreated,
    MatchStarted,
    PlayerJoined,
    RoundCompleted,
};
use crate::game::{
    action_to_code,
    apply_energy,
    code_to_action,
    determine_winner,
    resolve_round,
    validate_action,
    INITIAL_ENERGY,
    MAX_ROUNDS,
};
use crate::storage::{
    get_admin,
    get_match as load_match,
    get_match_counter,
    save_match,
    set_admin,
    set_match_counter,
};
use crate::types::{GameAction, GameMatch, PlayerState, RoundPhase};

/// Maximum number of ledgers allowed for the commit phase.
const COMMIT_WINDOW_LEDGERS: u32 = 120;

/// Maximum number of ledgers allowed for the reveal phase.
const REVEAL_WINDOW_LEDGERS: u32 = 120;

#[contract]
pub struct Contract;

#[contractimpl]
impl Contract {
    /// Initializes the contract and establishes its administrator.
    pub fn initialize(env: Env, admin: Address) -> Result<(), GameError> {
        admin.require_auth();

        if get_admin(&env).is_some() {
            return Err(GameError::AlreadyInitialized);
        }

        set_admin(&env, &admin);
        set_match_counter(&env, 0);

        Ok(())
    }

    /// Creates a new PvP match waiting for a second player.
    pub fn create_pvp_match(env: Env, creator: Address) -> Result<u64, GameError> {
        creator.require_auth();

        if get_admin(&env).is_none() {
            return Err(GameError::NotInitialized);
        }

        let next_id = get_match_counter(&env)
            .checked_add(1)
            .ok_or(GameError::CounterOverflow)?;

        let player = PlayerState {
            address: creator.clone(),
            rounds_won: 0,
            energy: INITIAL_ENERGY,
            commitment: None,
            revealed_action: 0,
        };

        let game_match = GameMatch {
            match_id: next_id,
            mode: GameMode::Pvp,
            status: MatchStatus::Waiting,
            players: vec![&env, player],
            current_round: 1,
            max_rounds: MAX_ROUNDS,
            winner: None,
            round_phase: RoundPhase::Commit,
            phase_deadline: 0,
        };

        save_match(&env, &game_match);
        set_match_counter(&env, next_id);

        MatchCreated {
            match_id: next_id,
            creator,
        }
        .publish(&env);

        Ok(next_id)
    }

    /// Allows a second player to join a waiting PvP match.
    pub fn join_match(env: Env, match_id: u64, player: Address) -> Result<(), GameError> {
        player.require_auth();

        if get_admin(&env).is_none() {
            return Err(GameError::NotInitialized);
        }

        let mut game_match =
            load_match(&env, match_id).ok_or(GameError::MatchNotFound)?;

        if game_match.status != MatchStatus::Waiting {
            return Err(GameError::MatchNotWaiting);
        }

        if game_match.players.len() >= 2 {
            return Err(GameError::MatchFull);
        }

        let creator = game_match
            .players
            .get(0)
            .ok_or(GameError::InvalidPlayer)?;

        if creator.address == player {
            return Err(GameError::InvalidPlayer);
        }

        let new_player = PlayerState {
            address: player.clone(),
            rounds_won: 0,
            energy: INITIAL_ENERGY,
            commitment: None,
            revealed_action: 0,
        };

        game_match.players.push_back(new_player);
        game_match.status = MatchStatus::Active;
        game_match.round_phase = RoundPhase::Commit;
        game_match.phase_deadline = env
            .ledger()
            .sequence()
            .saturating_add(COMMIT_WINDOW_LEDGERS);

        save_match(&env, &game_match);

        PlayerJoined { match_id, player }.publish(&env);

        MatchStarted { match_id }.publish(&env);

        Ok(())
    }

    /// Retrieves the current state of a match.
    pub fn get_match(env: Env, match_id: u64) -> Result<GameMatch, GameError> {
        load_match(&env, match_id).ok_or(GameError::MatchNotFound)
    }

    /// Submits a player's commitment for the current round.
    pub fn commit_action(
        env: Env,
        match_id: u64,
        player: Address,
        commitment: soroban_sdk::BytesN<32>,
    ) -> Result<(), GameError> {
        player.require_auth();

        if get_admin(&env).is_none() {
            return Err(GameError::NotInitialized);
        }

        let mut game_match =
            load_match(&env, match_id).ok_or(GameError::MatchNotFound)?;

        if game_match.status != MatchStatus::Active {
            return Err(GameError::MatchNotActive);
        }

        if game_match.round_phase != RoundPhase::Commit {
            return Err(GameError::MatchNotInCommitPhase);
        }

        let current_ledger = env.ledger().sequence();

        if current_ledger > game_match.phase_deadline {
            return Err(GameError::PhaseExpired);
        }

        let mut player_found = false;

        for index in 0..game_match.players.len() {
            let mut state = game_match
                .players
                .get(index)
                .ok_or(GameError::InvalidPlayer)?;

            if state.address == player {
                player_found = true;

                if state.commitment.is_some() {
                    return Err(GameError::CommitAlreadySubmitted);
                }

                state.commitment = Some(commitment.clone());
                game_match.players.set(index, state);
                break;
            }
        }

        if !player_found {
            return Err(GameError::InvalidPlayer);
        }

        CommitSubmitted {
            match_id,
            player,
            round: game_match.current_round,
        }
        .publish(&env);

        let first_player = game_match
            .players
            .get(0)
            .ok_or(GameError::InvalidPlayer)?;

        let second_player = game_match
            .players
            .get(1)
            .ok_or(GameError::InvalidPlayer)?;

        if first_player.commitment.is_some() && second_player.commitment.is_some() {
            game_match.round_phase = RoundPhase::Reveal;
            game_match.phase_deadline =
                current_ledger.saturating_add(REVEAL_WINDOW_LEDGERS);
        }

        save_match(&env, &game_match);

        Ok(())
    }

    /// Reveals a player's action and verifies the previously submitted commitment.
    pub fn reveal_action(
        env: Env,
        match_id: u64,
        player: Address,
        action: GameAction,
        salt: soroban_sdk::BytesN<32>,
    ) -> Result<(), GameError> {
        player.require_auth();

        if get_admin(&env).is_none() {
            return Err(GameError::NotInitialized);
        }

        let mut game_match =
            load_match(&env, match_id).ok_or(GameError::MatchNotFound)?;

        if game_match.status != MatchStatus::Active {
            return Err(GameError::MatchNotActive);
        }

        if game_match.round_phase != RoundPhase::Reveal {
            return Err(GameError::MatchNotInRevealPhase);
        }

        let current_ledger = env.ledger().sequence();

        if current_ledger > game_match.phase_deadline {
            return Err(GameError::PhaseExpired);
        }

        let action_code = action_to_code(&action);
        let contract_id = env.current_contract_address();

        let mut player_found = false;

        for index in 0..game_match.players.len() {
            let mut state = game_match
                .players
                .get(index)
                .ok_or(GameError::InvalidPlayer)?;

            if state.address == player {
                player_found = true;

                let stored_commitment = state
                    .commitment
                    .clone()
                    .ok_or(GameError::InvalidCommitment)?;

                if state.revealed_action != 0 {
                    return Err(GameError::AlreadyRevealed);
                }

                let calculated = calculate_commitment(
                    &env,
                    &contract_id,
                    match_id,
                    game_match.current_round,
                    &player,
                    action_code,
                    &salt,
                );

                if calculated != stored_commitment {
                    return Err(GameError::InvalidCommitment);
                }

                validate_action(&state, &action)?;

                state.revealed_action = action_code;
                game_match.players.set(index, state);

                break;
            }
        }

                if !player_found {
                    return Err(GameError::InvalidPlayer);
                }

        // Check whether both players have revealed their actions.
        let mut player_one = game_match
            .players
            .get(0)
            .ok_or(GameError::InvalidPlayer)?;

        let mut player_two = game_match
            .players
            .get(1)
            .ok_or(GameError::InvalidPlayer)?;

        if player_one.revealed_action != 0 && player_two.revealed_action != 0 {
            let action_one = code_to_action(player_one.revealed_action)?;
            let action_two = code_to_action(player_two.revealed_action)?;

            // Apply energy costs and recovery.
            apply_energy(&mut player_one, &action_one)?;
            apply_energy(&mut player_two, &action_two)?;

            // Resolve the round.
            let round_result = resolve_round(&action_one, &action_two);

            match round_result {
                1 => player_one.rounds_won += 1,
                2 => player_two.rounds_won += 1,
                _ => {}
            }

            game_match.players.set(0, player_one.clone());
            game_match.players.set(1, player_two.clone());

            RoundCompleted {
                match_id,
                round: game_match.current_round,
            }
            .publish(&env);

            // Check whether the match has reached its final round.
            if game_match.current_round >= game_match.max_rounds {
                let winner_index = determine_winner(
                    player_one.rounds_won,
                    player_two.rounds_won,
                );

                game_match.winner = match winner_index {
                    1 => Some(player_one.address.clone()),
                    2 => Some(player_two.address.clone()),
                    _ => None,
                };

                game_match.status = MatchStatus::Completed;

                MatchCompleted {
                    match_id,
                    winner: game_match.winner.clone(),
                }
                .publish(&env);
            } else {
                // Prepare the next round.
                game_match.current_round += 1;
                game_match.round_phase = RoundPhase::Commit;
                game_match.phase_deadline =
                    current_ledger.saturating_add(COMMIT_WINDOW_LEDGERS);

                player_one.commitment = None;
                player_one.revealed_action = 0;

                player_two.commitment = None;
                player_two.revealed_action = 0;

                game_match.players.set(0, player_one);
                game_match.players.set(1, player_two);
            }
        }

        save_match(&env, &game_match);

        Ok(())
            }

            /// Expires the current phase and applies cancellation or inactivity forfeits.
/// Anyone can call this function after the phase deadline.
pub fn expire_phase(env: Env, match_id: u64) -> Result<(), GameError> {
    if get_admin(&env).is_none() {
        return Err(GameError::NotInitialized);
    }

    let mut game_match =
        load_match(&env, match_id).ok_or(GameError::MatchNotFound)?;

    if game_match.status != MatchStatus::Active {
        return Err(GameError::MatchNotActive);
    }

    let current_ledger = env.ledger().sequence();

    if current_ledger <= game_match.phase_deadline {
        return Err(GameError::PhaseNotExpired);
    }

    let player_one = game_match
        .players
        .get(0)
        .ok_or(GameError::InvalidPlayer)?;

    let player_two = game_match
        .players
        .get(1)
        .ok_or(GameError::InvalidPlayer)?;

    let winner = match game_match.round_phase {
        RoundPhase::Commit => {
            match (
                player_one.commitment.is_some(),
                player_two.commitment.is_some(),
            ) {
                (false, false) => None,
                (true, false) => Some(player_one.address.clone()),
                (false, true) => Some(player_two.address.clone()),
                (true, true) => return Err(GameError::InvalidRound),
            }
        }
        RoundPhase::Reveal => {
            match (
                player_one.revealed_action != 0,
                player_two.revealed_action != 0,
            ) {
                (false, false) => None,
                (true, false) => Some(player_one.address.clone()),
                (false, true) => Some(player_two.address.clone()),
                (true, true) => return Err(GameError::InvalidRound),
            }
        }
    };

    match winner {
        Some(winner_address) => {
            game_match.winner = Some(winner_address.clone());
            game_match.status = MatchStatus::Completed;

            MatchCompleted {
                match_id,
                winner: Some(winner_address),
            }
            .publish(&env);
        }
        None => {
            game_match.winner = None;
            game_match.status = MatchStatus::Cancelled;

            MatchCancelled { match_id }.publish(&env);
        }
    }

    save_match(&env, &game_match);

    Ok(())
}

}

#[cfg(test)]
mod test;

#[cfg(test)]
mod game_test;
