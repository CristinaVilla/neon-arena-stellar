
use soroban_sdk::{
    contracttype,
    xdr::ToXdr,
    Address,
    BytesN,
    Env,
};

/// Domain identifier for NEON ARENA commitment hashes.
const COMMITMENT_DOMAIN: u32 = 0x4E454F4E;

/// Version of the commitment format.
const COMMITMENT_VERSION: u32 = 1;

/// Canonical payload used to generate a player's commitment.
///
/// All fields are serialized together using Soroban XDR.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CommitmentPayload {
    pub domain: u32,
    pub version: u32,
    pub contract_id: Address,
    pub match_id: u64,
    pub round: u32,
    pub player: Address,
    pub action: u32,
    pub salt: BytesN<32>,
}

/// Generates a deterministic SHA-256 commitment.
///
/// The commitment is bound to:
/// - NEON ARENA domain and format version.
/// - Contract instance.
/// - Match and round.
/// - Player address.
/// - Selected action.
/// - Secret 32-byte salt.
pub fn calculate_commitment(
    env: &Env,
    contract_id: &Address,
    match_id: u64,
    round: u32,
    player: &Address,
    action: u32,
    salt: &BytesN<32>,
) -> BytesN<32> {
    let payload = CommitmentPayload {
        domain: COMMITMENT_DOMAIN,
        version: COMMITMENT_VERSION,
        contract_id: contract_id.clone(),
        match_id,
        round,
        player: player.clone(),
        action,
        salt: salt.clone(),
    };

    let serialized = payload.to_xdr(env);

    env.crypto().sha256(&serialized).to_bytes()
}


#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{
        testutils::Address as AddressTestUtils,
        String,
    };

    #[test]
    fn test_commitment_is_deterministic() {
        let env = Env::default();

        let contract_id = Address::generate(&env);
        let player = Address::generate(&env);
        let salt = BytesN::from_array(&env, &[7u8; 32]);

        let first = calculate_commitment(
            &env,
            &contract_id,
            1,
            1,
            &player,
            1,
            &salt,
        );

        let second = calculate_commitment(
            &env,
            &contract_id,
            1,
            1,
            &player,
            1,
            &salt,
        );

        assert_eq!(first, second);
    }

    #[test]
    fn test_commitment_changes_when_context_changes() {
        let env = Env::default();

        let contract_id = Address::generate(&env);
        let another_contract = Address::generate(&env);

        let player = Address::generate(&env);
        let another_player = Address::generate(&env);

        let salt = BytesN::from_array(&env, &[7u8; 32]);
        let another_salt = BytesN::from_array(&env, &[8u8; 32]);

        let original = calculate_commitment(
            &env,
            &contract_id,
            1,
            1,
            &player,
            1,
            &salt,
        );

        let different_match = calculate_commitment(
            &env,
            &contract_id,
            2,
            1,
            &player,
            1,
            &salt,
        );

        let different_round = calculate_commitment(
            &env,
            &contract_id,
            1,
            2,
            &player,
            1,
            &salt,
        );

        let different_player = calculate_commitment(
            &env,
            &contract_id,
            1,
            1,
            &another_player,
            1,
            &salt,
        );

        let different_action = calculate_commitment(
            &env,
            &contract_id,
            1,
            1,
            &player,
            2,
            &salt,
        );

        let different_salt = calculate_commitment(
            &env,
            &contract_id,
            1,
            1,
            &player,
            1,
            &another_salt,
        );

        let different_contract = calculate_commitment(
            &env,
            &another_contract,
            1,
            1,
            &player,
            1,
            &salt,
        );

        assert_ne!(original, different_match);
        assert_ne!(original, different_round);
        assert_ne!(original, different_player);
        assert_ne!(original, different_action);
        assert_ne!(original, different_salt);
        assert_ne!(original, different_contract);
    }

    #[test]
    fn test_commitment_matches_typescript_fixture() {
        let env = Env::default();

        let contract_id = Address::from_string(
            &String::from_str(
                &env,
                "CBIC775G7YIPAOZ63JVWNGDO3W2P4DW2H5AMTZ5KALG2K2LBWFIFXITV",
            ),
        );

        let player = Address::from_string(
            &String::from_str(
                &env,
                "CBIC775G7YIPAOZ63JVWNGDO3W2P4DW2H5AMTZ5KALG2K2LBWFIFXITV",
            ),
        );

        let salt = BytesN::from_array(
            &env,
            &[
                0, 1, 2, 3, 4, 5, 6, 7,
                8, 9, 10, 11, 12, 13, 14, 15,
                16, 17, 18, 19, 20, 21, 22, 23,
                24, 25, 26, 27, 28, 29, 30, 31,
            ],
        );

        let actual = calculate_commitment(
            &env,
            &contract_id,
            42,
            1,
            &player,
            1,
            &salt,
        );

        let expected = BytesN::from_array(
            &env,
            &[
                0xdc, 0x77, 0x9d, 0x09, 0xe7, 0x23, 0x77, 0x8e,
                0x08, 0xa2, 0xe7, 0xda, 0x4c, 0xf6, 0x11, 0xd7,
                0x70, 0x7b, 0x44, 0xe2, 0x4b, 0x4a, 0x00, 0x0d,
                0xda, 0x8c, 0x09, 0xe5, 0x91, 0xe3, 0x57, 0x4d,
            ],
        );

        assert_eq!(actual, expected);
    }
}
