use soroban_sdk::{contracttype, Address, Env};

use crate::types::GameMatch;

/// Storage keys used by the contract.
#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Admin,
    Match(u64),
    MatchCounter,
}

/// TTL renewal policy. Values are measured in ledgers, not seconds or days.
pub const INSTANCE_TTL_THRESHOLD: u32 = 100_000;
pub const INSTANCE_TTL_EXTEND_TO: u32 = 120_000;

pub const MATCH_TTL_THRESHOLD: u32 = 100_000;
pub const MATCH_TTL_EXTEND_TO: u32 = 120_000;

/// Keeps the contract's shared configuration and counter available.
pub fn extend_instance_ttl(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_EXTEND_TO);
}

/// Stores the contract administrator in instance storage.
pub fn set_admin(env: &Env, admin: &Address) {
    env.storage().instance().set(&DataKey::Admin, admin);
    extend_instance_ttl(env);
}

/// Retrieves the contract administrator and renews shared instance storage.
pub fn get_admin(env: &Env) -> Option<Address> {
    let admin = env.storage().instance().get(&DataKey::Admin);

    if admin.is_some() {
        extend_instance_ttl(env);
    }

    admin
}

/// Stores a match using persistent storage and extends its TTL.
pub fn save_match(env: &Env, game_match: &GameMatch) {
    let key = DataKey::Match(game_match.match_id);

    env.storage().persistent().set(&key, game_match);
    env.storage()
        .persistent()
        .extend_ttl(&key, MATCH_TTL_THRESHOLD, MATCH_TTL_EXTEND_TO);
}

/// Retrieves a match and extends its TTL when it exists.
pub fn get_match(env: &Env, match_id: u64) -> Option<GameMatch> {
    let key = DataKey::Match(match_id);
    let game_match = env.storage().persistent().get(&key);

    if game_match.is_some() {
        env.storage()
            .persistent()
            .extend_ttl(&key, MATCH_TTL_THRESHOLD, MATCH_TTL_EXTEND_TO);
    }

    game_match
}

/// Stores the current match counter.
pub fn set_match_counter(env: &Env, counter: u64) {
    env.storage()
        .instance()
        .set(&DataKey::MatchCounter, &counter);
}

/// Retrieves the current match counter.
pub fn get_match_counter(env: &Env) -> u64 {
    env.storage()
        .instance()
        .get(&DataKey::MatchCounter)
        .unwrap_or(0)
}
