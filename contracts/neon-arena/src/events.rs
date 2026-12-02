use soroban_sdk::{contractevent, Address};

/// Emitted when a new match is created.
#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MatchCreated {
    #[topic]
    pub match_id: u64,
    pub creator: Address,
}

/// Emitted when a player joins a match.
#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PlayerJoined {
    #[topic]
    pub match_id: u64,
    pub player: Address,
}

/// Emitted when a match starts.
#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MatchStarted {
    #[topic]
    pub match_id: u64,
}

/// Emitted when a player submits a commitment for the current round.
#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CommitSubmitted {
    #[topic]
    pub match_id: u64,
    pub player: Address,
    pub round: u32,
}

/// Emitted when a round is completed.
#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RoundCompleted {
    #[topic]
    pub match_id: u64,
    pub round: u32,
}

/// Emitted when a match is completed.
#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MatchCompleted {
    #[topic]
    pub match_id: u64,
    pub winner: Option<Address>,
}

/// Emitted when a match is cancelled.
#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MatchCancelled {
    #[topic]
    pub match_id: u64,
}
