use soroban_sdk::contracterror;

/// Errors returned by the NEON ARENA contract.
#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum GameError {
    MatchNotFound = 1,
    MatchAlreadyExists = 2,
    MatchNotWaiting = 3,
    MatchNotActive = 4,
    MatchAlreadyCompleted = 5,
    Unauthorized = 6,
    InvalidPlayer = 7,
    InvalidGameMode = 8,
    InvalidAction = 9,
    InsufficientEnergy = 10,
    InvalidRound = 11,
    MatchFull = 12,
    MatchNotFull = 13,
    MatchExpired = 14,
    InvalidConfiguration = 15,
    AlreadyInitialized = 16,
    NotInitialized = 17,
    CounterOverflow = 18,
}
