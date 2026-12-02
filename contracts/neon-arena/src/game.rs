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

/// Resolves a round and returns:
/// 0 = draw, 1 = player one wins, 2 = player two wins.
pub fn resolve_round(player_one_action: &GameAction, player_two_action: &GameAction) -> u32 {
    match (player_one_action, player_two_action) {
        (GameAction::Capture, GameAction::Shield) => 2,
        (GameAction::Shield, GameAction::Capture) => 1,

        (GameAction::Capture, GameAction::Recharge) => 1,
        (GameAction::Recharge, GameAction::Capture) => 2,

        _ => 0,
    }
}

/// Determines the match winner based on rounds won.
/// None represents a draw.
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
