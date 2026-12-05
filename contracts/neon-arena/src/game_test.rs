use soroban_sdk::{testutils::Address as AddressTestUtils, Address, Env};

use crate::game::{
    apply_energy, choose_ai_action, determine_winner, resolve_round,
    resolve_round_with_energy, validate_action, CAPTURE_COST, INITIAL_ENERGY,
    MAX_ENERGY, RECHARGE_AMOUNT, SHIELD_COST,
};
use crate::types::{GameAction, PlayerState};

fn create_player(env: &Env, energy: u32) -> PlayerState {
    PlayerState {
        address: Address::generate(env),
        rounds_won: 0,
        energy,
        commitment: None,
        revealed_action: 0,
    }
}

#[test]
fn test_initial_energy_and_action_costs() {
    let env = soroban_sdk::Env::default();
    let mut player = create_player(&env, INITIAL_ENERGY);

    assert_eq!(player.energy, 6);

    apply_energy(&mut player, &GameAction::Capture).unwrap();
    assert_eq!(player.energy, INITIAL_ENERGY - CAPTURE_COST);

    apply_energy(&mut player, &GameAction::Shield).unwrap();
    assert_eq!(player.energy, INITIAL_ENERGY - CAPTURE_COST - SHIELD_COST);
}

#[test]
fn test_recharge_respects_maximum_energy() {
    let env = soroban_sdk::Env::default();
    let mut player = create_player(&env, 9);

    apply_energy(&mut player, &GameAction::Recharge).unwrap();

    assert_eq!(player.energy, MAX_ENERGY);
}

#[test]
fn test_recharge_from_initial_energy() {
    let env = soroban_sdk::Env::default();
    let mut player = create_player(&env, INITIAL_ENERGY);

    apply_energy(&mut player, &GameAction::Recharge).unwrap();

    assert_eq!(player.energy, INITIAL_ENERGY + RECHARGE_AMOUNT);
}

#[test]
fn test_capture_requires_enough_energy() {
    let env = soroban_sdk::Env::default();
    let player = create_player(&env, CAPTURE_COST - 1);

    assert_eq!(
        validate_action(&player, &GameAction::Capture),
        Err(crate::errors::GameError::InsufficientEnergy)
    );
}

#[test]
fn test_shield_blocks_capture() {
    assert_eq!(resolve_round(&GameAction::Capture, &GameAction::Shield), 2);

    assert_eq!(resolve_round(&GameAction::Shield, &GameAction::Capture), 1);
}

#[test]
fn test_capture_beats_recharge() {
    assert_eq!(
        resolve_round(&GameAction::Capture, &GameAction::Recharge),
        1
    );

    assert_eq!(
        resolve_round(&GameAction::Recharge, &GameAction::Capture),
        2
    );
}

#[test]
fn test_equal_actions_result_in_draw() {
    assert_eq!(resolve_round(&GameAction::Capture, &GameAction::Capture), 0);

    assert_eq!(resolve_round(&GameAction::Shield, &GameAction::Shield), 0);

    assert_eq!(
        resolve_round(&GameAction::Recharge, &GameAction::Recharge),
        0
    );
}

#[test]
fn test_non_capture_actions_result_in_draw() {
    assert_eq!(resolve_round(&GameAction::Shield, &GameAction::Recharge), 0);

    assert_eq!(resolve_round(&GameAction::Recharge, &GameAction::Shield), 0);
}

#[test]
fn test_determine_match_winner() {
    assert_eq!(determine_winner(3, 2), 1);
    assert_eq!(determine_winner(1, 4), 2);
    assert_eq!(determine_winner(2, 2), 0);
}

#[test]
fn test_unaffordable_capture_loses_round_without_rejecting_reveal() {
    let env = soroban_sdk::Env::default();
    let player_one = create_player(&env, 1);
    let player_two = create_player(&env, 6);

    assert_eq!(
        resolve_round_with_energy(
            &player_one,
            &player_two,
            &GameAction::Capture,
            &GameAction::Recharge,
        ),
        2,
    );
}

#[test]
fn test_two_unaffordable_actions_result_in_draw() {
    let env = soroban_sdk::Env::default();
    let player_one = create_player(&env, 1);
    let player_two = create_player(&env, 1);

    assert_eq!(
        resolve_round_with_energy(
            &player_one,
            &player_two,
            &GameAction::Capture,
            &GameAction::Capture,
        ),
        0,
    );
}

#[test]
fn test_action_with_exact_energy_is_valid_before_cost_is_applied() {
    let env = soroban_sdk::Env::default();
    let player_one = create_player(&env, CAPTURE_COST);
    let player_two = create_player(&env, 6);

    assert_eq!(
        resolve_round_with_energy(
            &player_one,
            &player_two,
            &GameAction::Capture,
            &GameAction::Recharge,
        ),
        1,
    );
}

#[test]
fn test_ai_never_selects_unaffordable_action() {
    let env = soroban_sdk::Env::default();
    let ai = create_player(&env, 0);

    assert_eq!(choose_ai_action(&ai, 1, 1), GameAction::Recharge);
}

