# NEON ARENA contract bindings

This folder contains the TypeScript Soroban client used by the frontend.

The client ABI must match the deployed contract WASM. Whenever a public contract method or a `#[contracttype]` structure changes, rebuild the Rust contract and regenerate these bindings from that exact WASM before deploying the frontend.

The current client includes the `GameMatch.round_history` and `RoundResult` contract types, plus `create_pvp_match` and `create_pve_match`.

The contract ID and Testnet RPC configuration are maintained in `web/src/services/stellar/config.ts`.
