use crate::errors::GameError;
use crate::types::{GameAction, PlayerState};

pub const INITIAL_ENERGY: u32 = 6;
pub const MAX_ENERGY: u32 = 10;
pub const MAX_ROUNDS: u32 = 5;

pub const CAPTURE_COST: u32 = 2;
pub const SHIELD_COST: u32 = 1;
pub const RECHARGE_AMOUNT: u32 = 3;

/// Validates an action and checks whether the player has enough energy.
pub fn validate_action(player: &PlayerState, action: &GameAction) -> Result<(), GameError> {
    let cost = match action {
        GameAction::Capture => CAPTURE_COST,
        GameAction::Shield => SHIELD_COST,
        GameAction::Recharge => 0,
    };

    if player.energy < cost {
        return Err(GameError::InsufficientEnergy);
    }

    Ok(())
}

/// Applies the energy cost or recovery of an action.
pub fn apply_energy(player: &mut PlayerState, action: &GameAction) -> Result<(), GameError> {
    validate_action(player, action)?;

    match action {
        GameAction::Capture => {
            player.energy -= CAPTURE_COST;
        }
        GameAction::Shield => {
            player.energy -= SHIELD_COST;
        }
        GameAction::Recharge => {
            player.energy = player
                .energy
                .saturating_add(RECHARGE_AMOUNT)
                .min(MAX_ENERGY);
        }
    }

    Ok(())
}

/// Resolves a round.
///
/// Returns:
/// 0 = draw
/// 1 = player one wins
/// 2 = player two wins
///
/// An unaffordable action loses the round.
/// If both actions are unaffordable, the round is a draw.
pub fn resolve_round_with_energy(
    player_one: &PlayerState,
    player_two: &PlayerState,
    player_one_action: &GameAction,
    player_two_action: &GameAction,
) -> u32 {
    let player_one_valid =
        validate_action(player_one, player_one_action).is_ok();

    let player_two_valid =
        validate_action(player_two, player_two_action).is_ok();

    match (player_one_valid, player_two_valid) {
        (false, false) => 0,
        (false, true) => 2,
        (true, false) => 1,
        (true, true) => resolve_round(player_one_action, player_two_action),
    }
}

/// Resolves a round using the action rules.
pub fn resolve_round(
    player_one_action: &GameAction,
    player_two_action: &GameAction,
) -> u32 {
    match (player_one_action, player_two_action) {
       (GameAction::Capture, GameAction::Shield) => 2,
        (GameAction::Shield, GameAction::Capture) => 1,

        (GameAction::Capture, GameAction::Recharge) => 1,
        (GameAction::Recharge, GameAction::Capture) => 2,

        _ => 0,
    }
}

/// Chooses a deterministic action for the PvE opponent.
///
/// The choice depends only on on-chain match state, so every validator
/// reaches the same result. The AI never selects an action it cannot afford.
pub fn choose_ai_action(ai: &PlayerState, match_id: u64, round: u32) -> GameAction {
    let strategy = match_id.wrapping_add(u64::from(round)) % 3;

    match strategy {
        0 if ai.energy >= CAPTURE_COST => GameAction::Capture,
        1 if ai.energy >= SHIELD_COST => GameAction::Shield,
        _ => GameAction::Recharge,
    }
}

/// Determines the match winner based on rounds won.
/// 0 represents a draw.
pub fn determine_winner(player_one_rounds: u32, player_two_rounds: u32) -> u32 {
    if player_one_rounds > player_two_rounds {
        1
    } else if player_two_rounds > player_one_rounds {
        2
    } else {
        0
    }
}

/// Converts a game action into its canonical commitment code.
pub fn action_to_code(action: &GameAction) -> u32 {
    match action {
        GameAction::Capture => 1,
        GameAction::Shield => 2,
        GameAction::Recharge => 3,
    }
}

/// Converts a commitment code into a game action.
pub fn code_to_action(code: u32) -> Result<GameAction, GameError> {
    match code {
        1 => Ok(GameAction::Capture),
        2 => Ok(GameAction::Shield),
        3 => Ok(GameAction::Recharge),
        _ => Err(GameError::InvalidAction),
    }
}