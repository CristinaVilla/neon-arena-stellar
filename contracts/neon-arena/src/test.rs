
use soroban_sdk::{testutils::Address as AddressTestUtils, Address, Env};

use crate::{Contract, ContractClient, GameError, GameMode, MatchStatus};

#[test]
fn test_initialize_and_create_pvp_matches() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let creator = Address::generate(&env);

    let first_match = client.create_pvp_match(&creator);
    let second_match = client.create_pvp_match(&creator);

    assert_eq!(first_match, 1);
    assert_eq!(second_match, 2);

    let game_match = client.get_match(&first_match);

    assert_eq!(game_match.match_id, first_match);
    assert_eq!(game_match.mode, GameMode::Pvp);
    assert_eq!(game_match.status, MatchStatus::Waiting);
    assert_eq!(game_match.players.len(), 1);
    assert_eq!(game_match.players.get(0).unwrap().energy, 6);
}

#[test]
fn test_second_player_can_join_match() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let creator = Address::generate(&env);
    let second_player = Address::generate(&env);

    let match_id = client.create_pvp_match(&creator);

    client.join_match(&match_id, &second_player);

    let game_match = client.get_match(&match_id);

    assert_eq!(game_match.status, MatchStatus::Active);
    assert_eq!(game_match.players.len(), 2);
    assert_eq!(game_match.players.get(0).unwrap().energy, 6);
    assert_eq!(game_match.players.get(1).unwrap().energy, 6);
}

#[test]
fn test_creator_cannot_join_own_match() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let creator = Address::generate(&env);
    let match_id = client.create_pvp_match(&creator);

    let result = client.try_join_match(&match_id, &creator);

    assert_eq!(result, Err(Ok(GameError::InvalidPlayer)));
}

#[test]
fn test_cannot_join_nonexistent_match() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let player = Address::generate(&env);

    let result = client.try_join_match(&999, &player);

    assert_eq!(result, Err(Ok(GameError::MatchNotFound)));
}

#[test]
fn test_third_player_cannot_join_active_match() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let creator = Address::generate(&env);
    let second_player = Address::generate(&env);
    let third_player = Address::generate(&env);

    let match_id = client.create_pvp_match(&creator);

    client.join_match(&match_id, &second_player);

    let result = client.try_join_match(&match_id, &third_player);

    assert_eq!(result, Err(Ok(GameError::MatchNotWaiting)));
}
