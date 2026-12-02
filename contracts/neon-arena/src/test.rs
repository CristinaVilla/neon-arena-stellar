use soroban_sdk::{
    testutils::{Address as AddressTestUtils, Ledger},
    Address, BytesN, Env,
};

use crate::{
    commitment::calculate_commitment,
    Contract,
    ContractClient,
    GameAction,
    GameError,
    GameMode,
    MatchStatus,
};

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

#[test]
fn test_complete_commit_reveal_round() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let player_one = Address::generate(&env);
    let player_two = Address::generate(&env);

    let match_id = client.create_pvp_match(&player_one);
    client.join_match(&match_id, &player_two);

    // Generate a different secret salt for each player.
    let salt_one = BytesN::from_array(&env, &[1u8; 32]);
    let salt_two = BytesN::from_array(&env, &[2u8; 32]);

    // Calculate commitments using the contract's canonical format.
    let commitment_one = env.as_contract(&contract_id, || {
        calculate_commitment(
            &env,
            &contract_id,
            match_id,
            1,
            &player_one,
            1,
            &salt_one,
        )
    });

    let commitment_two = env.as_contract(&contract_id, || {
        calculate_commitment(
            &env,
            &contract_id,
            match_id,
            1,
            &player_two,
            3,
            &salt_two,
        )
    });

    // Both players commit their actions.
    client.commit_action(&match_id, &player_one, &commitment_one);

    let after_first_commit = client.get_match(&match_id);
    assert_eq!(after_first_commit.round_phase, crate::types::RoundPhase::Commit);

    client.commit_action(&match_id, &player_two, &commitment_two);

    let after_commits = client.get_match(&match_id);
    assert_eq!(after_commits.round_phase, crate::types::RoundPhase::Reveal);

    // Both players reveal their actions.
    client.reveal_action(
        &match_id,
        &player_one,
        &GameAction::Capture,
        &salt_one,
    );

    client.reveal_action(
        &match_id,
        &player_two,
        &GameAction::Recharge,
        &salt_two,
    );

    // Capture beats Recharge.
    let game_match = client.get_match(&match_id);

    assert_eq!(game_match.current_round, 2);
    assert_eq!(game_match.round_phase, crate::types::RoundPhase::Commit);

    assert_eq!(game_match.players.get(0).unwrap().rounds_won, 1);
    assert_eq!(game_match.players.get(1).unwrap().rounds_won, 0);

    assert_eq!(game_match.players.get(0).unwrap().energy, 4);
    assert_eq!(game_match.players.get(1).unwrap().energy, 9);

    assert_eq!(game_match.status, MatchStatus::Active);
}

#[test]
fn test_reveal_rejects_invalid_commitment() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let player_one = Address::generate(&env);
    let player_two = Address::generate(&env);

    let match_id = client.create_pvp_match(&player_one);
    client.join_match(&match_id, &player_two);

    let salt_one = BytesN::from_array(&env, &[1u8; 32]);
    let salt_two = BytesN::from_array(&env, &[2u8; 32]);

    let commitment_one = env.as_contract(&contract_id, || {
        calculate_commitment(
            &env,
            &contract_id,
            match_id,
            1,
            &player_one,
            1,
            &salt_one,
        )
    });

    let commitment_two = env.as_contract(&contract_id, || {
        calculate_commitment(
            &env,
            &contract_id,
            match_id,
            1,
            &player_two,
            3,
            &salt_two,
        )
    });

    client.commit_action(&match_id, &player_one, &commitment_one);
    client.commit_action(&match_id, &player_two, &commitment_two);

    // Player one committed to Capture but attempts to reveal Shield.
    let result = client.try_reveal_action(
        &match_id,
        &player_one,
        &GameAction::Shield,
        &salt_one,
    );

    assert_eq!(result, Err(Ok(GameError::InvalidCommitment)));

    // The failed reveal must not modify the stored match.
    let game_match = client.get_match(&match_id);

    assert_eq!(game_match.players.get(0).unwrap().revealed_action, 0);
    assert_eq!(game_match.players.get(1).unwrap().revealed_action, 0);
    assert_eq!(game_match.round_phase, crate::types::RoundPhase::Reveal);
}

#[test]
fn test_match_completes_after_five_rounds() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let player_one = Address::generate(&env);
    let player_two = Address::generate(&env);

    let match_id = client.create_pvp_match(&player_one);
    client.join_match(&match_id, &player_two);

    // Player one alternates between Capture and Recharge.
    // Player two always chooses Recharge.
    let actions = [
        GameAction::Capture,
        GameAction::Recharge,
        GameAction::Capture,
        GameAction::Recharge,
        GameAction::Capture,
    ];

    for round in 1u32..=5 {
        let action_one = &actions[(round - 1) as usize];
        let action_two = &GameAction::Recharge;

        let code_one = match action_one {
            GameAction::Capture => 1,
            GameAction::Shield => 2,
            GameAction::Recharge => 3,
        };

        let salt_one = BytesN::from_array(&env, &[round as u8; 32]);
        let salt_two = BytesN::from_array(&env, &[(round + 10) as u8; 32]);

        let commitment_one = env.as_contract(&contract_id, || {
            calculate_commitment(
                &env,
                &contract_id,
                match_id,
                round,
                &player_one,
                code_one,
                &salt_one,
            )
        });

        let commitment_two = env.as_contract(&contract_id, || {
            calculate_commitment(
                &env,
                &contract_id,
                match_id,
                round,
                &player_two,
                3,
                &salt_two,
            )
        });

        client.commit_action(&match_id, &player_one, &commitment_one);
        client.commit_action(&match_id, &player_two, &commitment_two);

        client.reveal_action(
            &match_id,
            &player_one,
            action_one,
            &salt_one,
        );

        client.reveal_action(
            &match_id,
            &player_two,
            action_two,
            &salt_two,
        );
    }

    let game_match = client.get_match(&match_id);

    assert_eq!(game_match.status, MatchStatus::Completed);
    assert_eq!(game_match.current_round, 5);
    assert_eq!(game_match.players.get(0).unwrap().rounds_won, 3);
    assert_eq!(game_match.players.get(1).unwrap().rounds_won, 0);
    assert_eq!(game_match.winner, Some(player_one));
}

#[test]
fn test_expired_commit_phase_awards_win_to_active_player() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let player_one = Address::generate(&env);
    let player_two = Address::generate(&env);

    let match_id = client.create_pvp_match(&player_one);
    client.join_match(&match_id, &player_two);

    // Expiration must not be allowed before the deadline.
    let early_result = client.try_expire_phase(&match_id);
    assert_eq!(early_result, Err(Ok(GameError::PhaseNotExpired)));

    // Player one submits a commitment.
    let commitment = BytesN::from_array(&env, &[7u8; 32]);
    client.commit_action(&match_id, &player_one, &commitment);

    // Move the ledger beyond the phase deadline.
    let deadline = client.get_match(&match_id).phase_deadline;

    env.ledger()
        .with_mut(|ledger| ledger.sequence_number = deadline + 1);

    client.expire_phase(&match_id);

    let game_match = client.get_match(&match_id);

    assert_eq!(game_match.status, MatchStatus::Completed);
    assert_eq!(game_match.winner, Some(player_one));
}

#[test]
fn test_expired_commit_phase_cancels_match_when_no_player_commits() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let player_one = Address::generate(&env);
    let player_two = Address::generate(&env);

    let match_id = client.create_pvp_match(&player_one);
    client.join_match(&match_id, &player_two);

    let deadline = client.get_match(&match_id).phase_deadline;

    env.ledger()
        .with_mut(|ledger| ledger.sequence_number = deadline + 1);

    client.expire_phase(&match_id);

    let game_match = client.get_match(&match_id);

    assert_eq!(game_match.status, MatchStatus::Cancelled);
    assert_eq!(game_match.winner, None);
}

#[test]
fn test_expired_reveal_phase_cancels_match_when_no_player_reveals() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let player_one = Address::generate(&env);
    let player_two = Address::generate(&env);

    let match_id = client.create_pvp_match(&player_one);
    client.join_match(&match_id, &player_two);

    let commitment_one = BytesN::from_array(&env, &[1u8; 32]);
    let commitment_two = BytesN::from_array(&env, &[2u8; 32]);

    client.commit_action(&match_id, &player_one, &commitment_one);
    client.commit_action(&match_id, &player_two, &commitment_two);

    let game_match = client.get_match(&match_id);
    assert_eq!(game_match.round_phase, crate::types::RoundPhase::Reveal);

    let deadline = game_match.phase_deadline;

    env.ledger()
        .with_mut(|ledger| ledger.sequence_number = deadline + 1);

    client.expire_phase(&match_id);

    let game_match = client.get_match(&match_id);

    assert_eq!(game_match.status, MatchStatus::Cancelled);
    assert_eq!(game_match.winner, None);
}

#[test]
fn test_expired_reveal_phase_awards_win_to_player_who_revealed() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let admin = Address::generate(&env);
    client.initialize(&admin);

    let player_one = Address::generate(&env);
    let player_two = Address::generate(&env);

    let match_id = client.create_pvp_match(&player_one);
    client.join_match(&match_id, &player_two);

    let salt_one = BytesN::from_array(&env, &[1u8; 32]);
    let salt_two = BytesN::from_array(&env, &[2u8; 32]);

    let commitment_one = env.as_contract(&contract_id, || {
        calculate_commitment(
            &env,
            &contract_id,
            match_id,
            1,
            &player_one,
            1,
            &salt_one,
        )
    });

    let commitment_two = env.as_contract(&contract_id, || {
        calculate_commitment(
            &env,
            &contract_id,
            match_id,
            1,
            &player_two,
            3,
            &salt_two,
        )
    });

    client.commit_action(&match_id, &player_one, &commitment_one);
    client.commit_action(&match_id, &player_two, &commitment_two);

    // Player one reveals their action.
    client.reveal_action(
        &match_id,
        &player_one,
        &GameAction::Capture,
        &salt_one,
    );

    let deadline = client.get_match(&match_id).phase_deadline;

    env.ledger()
        .with_mut(|ledger| ledger.sequence_number = deadline + 1);

    client.expire_phase(&match_id);

    let game_match = client.get_match(&match_id);

    assert_eq!(game_match.status, MatchStatus::Completed);
    assert_eq!(game_match.winner, Some(player_one));
}