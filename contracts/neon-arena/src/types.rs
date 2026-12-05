use soroban_sdk::{contracttype, Address, BytesN, Vec};

/// Available game modes.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum GameMode {
    Pvp,
    Pve,
}

/// Current match lifecycle.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum MatchStatus {
    Waiting,
    Active,
    Completed,
    Cancelled,
}

/// Current phase of a game round.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum RoundPhase {
    Commit,
    Reveal,
}

/// Actions available to players.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum GameAction {
    Capture,
    Shield,
    Recharge,
}

/// Persistent information about a player in a match.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PlayerState {
    pub address: Address,
    pub rounds_won: u32,
    pub energy: u32,
    pub commitment: Option<BytesN<32>>,
    /// 0 = not revealed, 1 = Capture, 2 = Shield, 3 = Recharge.
    pub revealed_action: u32,
}

/// Result of a completed round.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RoundResult {
    pub round: u32,
    pub player_one_action: GameAction,
    pub player_two_action: GameAction,
    pub player_one_valid: bool,
    pub player_two_valid: bool,
    /// None represents a draw.
    pub winner: Option<Address>,
    pub player_one_energy: u32,
    pub player_two_energy: u32,
}

/// Main match information.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GameMatch {
    pub match_id: u64,
    pub mode: GameMode,
    pub status: MatchStatus,
    pub players: Vec<PlayerState>,
    pub current_round: u32,
    pub max_rounds: u32,
    pub round_phase: RoundPhase,
    /// Ledger sequence at which the current phase expires.
    pub phase_deadline: u32,
    pub winner: Option<Address>,
    /// Persistent history of completed rounds.
    pub round_history: Vec<RoundResult>,
}