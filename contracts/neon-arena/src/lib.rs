
#![no_std]

mod errors;
mod events;
mod game;
mod storage;
pub mod types;

pub use errors::GameError;
pub use types::{GameMode, MatchStatus};

use soroban_sdk::{contract, contractimpl, vec, Address, Env};

use crate::events::{MatchCreated, MatchStarted, PlayerJoined};
use crate::game::{INITIAL_ENERGY, MAX_ROUNDS};
use crate::storage::{
    get_admin,
    get_match as load_match,
    get_match_counter,
    save_match,
    set_admin,
    set_match_counter,
};
use crate::types::{GameMatch, PlayerState};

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

        save_match(&env, &game_match);

        PlayerJoined { match_id, player }.publish(&env);

        MatchStarted { match_id }.publish(&env);

        Ok(())
    }

    /// Retrieves the current state of a match.
    pub fn get_match(env: Env, match_id: u64) -> Result<GameMatch, GameError> {
        load_match(&env, match_id).ok_or(GameError::MatchNotFound)
    }
}

#[cfg(test)]
mod test;

#[cfg(test)]
mod game_test;
