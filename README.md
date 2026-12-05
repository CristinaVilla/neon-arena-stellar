# NEON ARENA — Stellar Arcade

NEON ARENA is a turn-based strategy game built on **Stellar Soroban**. Players connect their Varial Wallet, choose a character, and compete against another player in PvP matches or challenge the contract-controlled NEON AI in PvE matches.

The game is designed around strategic decisions, resource management, and verifiable on-chain outcomes. The Soroban smart contract is responsible for enforcing the game rules, resolving rounds, managing energy, and determining match results.

## Live Demo

**Play NEON ARENA:** https://neon-arena-stellar.vercel.app

| Deployment | Details |
|---|---|
| Frontend | Vercel |
| Blockchain network | Stellar Testnet |
| Smart contract | `CAOZRSMP4TKAN7AX6UHWAOWIGGJPPG43DO4L67TOXNBYULCZ37UPBB3O` |
| Wallet | Varial Wallet |
| Game modes | PvP and PvE |

## Features

- **Player vs. Player (PvP):** compete against another Stellar account.
- **Player vs. Environment (PvE):** challenge NEON AI, whose actions are selected by the smart contract.
- **Commit–reveal protocol:** prevents players from observing the opponent's selected action before both commitments are submitted.
- **On-chain game logic:** action validation, energy management, round resolution, and match results are enforced by Soroban.
- **Five-round matches:** matches have a maximum of five rounds.
- **Automatic phase deadlines:** inactive matches can be resolved through permissionless phase expiration.
- **Wallet integration:** connect Varial Wallet on Stellar Testnet.
- **Bilingual interface:** Spanish and English.
- **Four selectable characters:** Zara, Axel, Kira, and Orion.

Character selection is cosmetic. Characters do not provide competitive advantages or modify energy, action costs, probabilities, or game outcomes.

## Game Rules

Each match consists of a maximum of five rounds.

Both players start with **6 energy**, and the maximum energy capacity is **10**.

### Available Actions

| Action | Energy Cost | Effect |
|---|---:|---|
| Capture | 2 | Offensive action |
| Shield | 1 | Defensive action |
| Recharge | 0 | Restores 3 energy, up to the maximum of 10 |

### Round Resolution

The smart contract determines the winner of each round according to the following rules:

| Player 1 | Player 2 | Result |
|---|---|---|
| Capture | Shield | Shield wins |
| Capture | Recharge | Capture wins |
| Shield | Recharge | Draw |
| Same action | Same action | Draw |

Additional rules:

- If a player reveals an action they cannot afford, that player loses the round. The reveal is still accepted.
- If both players reveal unaffordable actions, the round ends in a draw.
- Energy is charged or restored only after action affordability and the round winner have been determined.
- Recharge cannot increase energy beyond the maximum capacity of 10.

After five rounds, the player with the most round victories wins the match. If both players have the same number of round victories, the match ends in a draw.

## Game Modes

### Player vs. Player (PvP)

PvP uses a commit–reveal mechanism to protect the fairness of each round.

1. Both players select an action.
2. Each player submits a commitment to the smart contract.
3. Neither player can reveal their action until both commitments have been submitted.
4. Both players reveal their original actions.
5. The smart contract validates the commitments and resolves the round.

The commitment is a SHA-256 hash generated from a canonical Soroban XDR payload containing:

- Domain identifier.
- Format version.
- Contract ID.
- Match ID.
- Round number.
- Player address.
- Action code.
- Random 32-byte salt.

The frontend temporarily stores the selected action and salt locally until the reveal transaction succeeds.

The contract validates the revealed action against the original commitment. This ensures that the action cannot be changed after commitment.

### Player vs. Environment (PvE)

PvE allows one player to challenge NEON AI.

The second participant is represented by the contract address. The human player follows the normal commit–reveal process.

After the human player reveals their action, the smart contract deterministically selects the AI action using:

- Match ID.
- Current round number.
- AI's current energy.

The AI does not select actions it cannot afford.

The frontend does not determine the AI action, round winner, or match outcome. These decisions are handled by the Soroban smart contract.

## Smart Contract Architecture

The smart contract is the source of truth for the game.

The frontend submits signed transactions and displays the state returned by the contract. It does not independently calculate authoritative winners, energy balances, or match results.

The contract handles:

- Match creation.
- Player registration.
- PvP and PvE match initialization.
- Action commitments.
- Action reveals.
- Commitment verification.
- Energy validation and updates.
- AI action selection.
- Round resolution.
- Match completion.
- Phase expiration.
- Match history and results.

### Commit–Reveal Security

The commit–reveal mechanism prevents a player from changing their selected action after submitting a commitment.

The contract verifies the commitment using the revealed action and salt. Invalid commitments are rejected.

This mechanism makes the PvP action selection process verifiable by the smart contract rather than relying on frontend behavior.

## Storage and TTL Policy

NEON ARENA uses Soroban's storage system according to the lifetime and purpose of each piece of game data.

The project uses **Instance Storage** and **Persistent Storage**. Temporary Storage is intentionally not used in this version.

### Instance Storage

Instance Storage holds small pieces of global contract information:

- Administrator address.
- Global match counter.

These values are shared across the contract and do not need to be stored separately for every match.

The configured TTL policy is:

- Renewal threshold: **100,000 ledgers**.
- Renewal target: **120,000 ledgers**.

Instance storage is appropriate for small contract-wide configuration values and global state.

### Persistent Storage

Persistent Storage holds individual match records, including:

- Match participants.
- Current match phase.
- Player energy.
- Current round.
- Round winners.
- Match winner.
- Round history.

Each match is stored independently, allowing the contract to maintain multiple matches without placing all match data in the limited instance storage space.

The configured TTL policy is:

- Renewal threshold: **100,000 ledgers**.
- Renewal target: **120,000 ledgers**.

Match records are renewed through the contract's storage access and update paths when the corresponding entries are available and processed.

Persistent Storage was selected because match records and completed results should remain recoverable after expiration rather than being permanently discarded.

### Temporary Storage

Temporary Storage is not used in this version.

Although temporary entries can be more economical, they are permanently deleted after expiration and cannot be restored.

NEON ARENA keeps match records and results in Persistent Storage because they are relevant beyond a single transaction or round and may need to remain available after the match finishes.

### TTL Duration

TTL is measured in ledger counts rather than seconds.

Using an approximate five-second ledger close time:

| TTL | Approximate duration |
|---|---|
| 100,000 ledgers | 5.8 days |
| 120,000 ledgers | 6.9 days |

These values represent configured renewal windows, not a guarantee that an entry remains available forever.

Entries must be renewed before their TTL becomes too low. Persistent entries that expire can be archived and may require restoration and additional fees before they can be accessed again.

This storage strategy balances cost, data availability, and the different lifetime requirements of global configuration and individual match records.

Official Stellar documentation:

- [Soroban Storage Overview](https://developers.stellar.org/docs/build/guides/storage)
- [Instance Storage](https://developers.stellar.org/docs/build/guides/storage/use-instance)
- [Persistent Storage](https://developers.stellar.org/docs/build/guides/storage/use-persistent)
- [Temporary Storage](https://developers.stellar.org/docs/build/guides/storage/use-temporary)
- [State Archival](https://developers.stellar.org/docs/learn/fundamentals/contract-development/storage/state-archival)

## Match Phase Deadlines

The contract enforces deadlines for both PvP phases:

| Phase | Deadline |
|---|---:|
| Commit | 120 ledgers |
| Reveal | 120 ledgers |

A phase can be expired after the current ledger sequence passes its deadline.

In PvP:

- If one player completes the required step and the opponent does not, the active player receives the inactivity win.
- If neither player commits or reveals within the required period, the match is cancelled.

In PvE:

- If the human player commits but does not reveal before the deadline, NEON AI receives the phase win.

Phase expiration is permissionless, meaning another account can submit the expiration transaction after the deadline has passed.

## Technology Stack

### Smart Contract

- Rust.
- Soroban SDK.
- Stellar Testnet.
- Stellar CLI.

### Frontend

- React 19.
- TypeScript.
- Vite.
- `@stellar/stellar-sdk`.
- `@stellar/varial-sdk`.
- pnpm.

## Project Structure

```text
.
├── contracts/
│   └── neon-arena/
│       ├── src/
│       │   ├── game.rs
│       │   ├── game_test.rs
│       │   ├── lib.rs
│       │   ├── storage.rs
│       │   ├── test.rs
│       │   └── types.rs
│       └── test_snapshots/
├── web/
│   ├── src/
│   │   ├── app/
│   │   ├── features/
│   │   ├── services/
│   │   └── shared/
│   └── README.md
├── Cargo.toml
└── README.md
```

## Requirements

To run and develop the project locally, install:

- Rust toolchain.
- `wasm32v1-none` compilation target.
- Stellar CLI.
- Node.js 22 or newer.
- pnpm 10 or newer.
- Varial Wallet configured for Stellar Testnet to play on the deployed network.

## Run Locally

### Smart Contract

From the repository root, run the contract tests:

```bash
cargo test --workspace
```

Check Rust formatting:

```bash
cargo fmt --all -- --check
```

Build the Soroban contract:

```bash
cd contracts/neon-arena
stellar contract build
```

### Frontend

From the repository root:

```bash
cd web
pnpm install --frozen-lockfile
pnpm dev
```

The frontend will be available at the local URL provided by Vite.

Check the production build:

```bash
pnpm build
```

Run lint:

```bash
pnpm lint
```

## Stellar Testnet Deployment

NEON ARENA is deployed on Stellar Testnet.

**Network:** Stellar Testnet

**Contract ID:**

```text
CAOZRSMP4TKAN7AX6UHWAOWIGGJPPG43DO4L67TOXNBYULCZ37UPBB3O
```

### Build the Contract

From the repository root:

```powershell
cd contracts/neon-arena
stellar contract build
```

### Deploy a New Contract Instance

Use a funded Stellar deployment identity configured on your machine:

```powershell
stellar contract deploy `
  --wasm ..\..\target\wasm32v1-none\release\neon_arena.wasm `
  --source-account neon-admin `
  --network testnet `
  --alias neon-arena-reviewed
```

The deployment command returns a new contract instance ID.

### Initialize the Contract

Initialize the new instance once with the administrator's public address:

```powershell
stellar contract invoke `
  --id <NEW_CONTRACT_ID> `
  --source-account neon-admin `
  --network testnet `
  --send=yes `
  -- `
  initialize `
  --admin <ADMIN_PUBLIC_ADDRESS>
```

After deployment, update the frontend configuration with the new contract instance ID.

**Important:** The project does not include an on-chain WASM upgrade entrypoint. Uploading a new WASM hash does not replace the code of an existing contract instance. A new deployment therefore receives a new contract ID and starts with fresh contract storage.

The currently deployed instance is already initialized and configured in the frontend.

Official Stellar deployment references:

- [Deploy a Smart Contract to Testnet](https://developers.stellar.org/docs/build/smart-contracts/getting-started/deploy-to-testnet)
- [Upload WASM Bytecode](https://developers.stellar.org/docs/tools/cli/cookbook/upload-wasm)

## Frontend Configuration

The frontend connects to Stellar Testnet using the following configuration:

| Setting | Value |
|---|---|
| Network | `TESTNET` |
| Network passphrase | `Test SDF Network ; September 2015` |
| Soroban RPC | `https://soroban-testnet.stellar.org` |
| Horizon | `https://horizon-testnet.stellar.org` |
| Contract ID | `CAOZRSMP4TKAN7AX6UHWAOWIGGJPPG43DO4L67TOXNBYULCZ37UPBB3O` |

Configuration file:

```text
web/src/services/stellar/config.ts
```

## How to Play

1. Open the [NEON ARENA public application](https://neon-arena-stellar.vercel.app).
2. Connect Varial Wallet using an account configured for Stellar Testnet.
3. Select one of the four available characters: Zara, Axel, Kira, or Orion.
4. Choose a game mode:
   - **PvP:** compete against another player.
   - **PvE:** challenge NEON AI.
5. Select one of the available actions: Capture, Shield, or Recharge.
6. In PvP, submit your commitment and reveal your action once both players have committed.
7. In PvE, reveal your action and let the contract resolve the AI's response.
8. Follow the energy balance, round results, and match history until the match is complete.

The smart contract determines the authoritative result of every round and match.

## Testing

The project includes Rust smart contract tests covering game mechanics, match lifecycle, and important edge cases.

Test coverage includes:

- Match initialization.
- PvP match creation and joining.
- Invalid match access.
- Commit–reveal round completion.
- Invalid commitment rejection.
- Phase expiration.
- Inactivity outcomes.
- Five-round match completion.
- PvE AI round resolution.
- Unaffordable actions.
- Energy and round resolution behavior.

Run all workspace tests with:

```bash
cargo test --workspace
```

## Project Goal

NEON ARENA demonstrates how a complete interactive game can be built using Stellar Soroban, combining verifiable smart contract logic with an accessible wallet-connected frontend.

The project focuses on fair action resolution, transparent game state, strategic energy management, and thoughtful on-chain storage design.
