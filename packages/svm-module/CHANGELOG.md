# @avalabs/svm-module

## 5.1.2

### Patch Changes

- b6c4bdc: fix: Solana transaction approvals show the network fee calculated by the cluster, including the priority fee set by ComputeBudget instructions, so a dApp can no longer hide an arbitrary fee behind a small transfer.
  - @avalabs/vm-module-types@5.1.2

## 5.1.1

### Patch Changes

- 454d6bc: fix: `solana_signMessage` rejects every versioned transaction prefix (first byte with the top bit set), including v1 and unknown future versions, instead of treating a decoder failure as proof that the bytes are not a transaction. Solana off-chain messages (`\xffsolana offchain` prefix) are still allowed.
  - @avalabs/vm-module-types@5.1.1

## 5.1.0

### Minor Changes

- e50aa85: EVM RPC providers now send `runtime.getAuthHeaders` on every request to Core's proxy (`core-proxy-api.avax.network` / `core-proxy-api.avax-test.network`), and never to other RPC hosts.

  Removed the build-time `GLACIER_API_KEY`. Glacier traffic goes through core-proxy-api, which authenticates with `getAuthHeaders` and applies its own rate-limit bypass, so the client-side `rltoken`/`token` parameters on Glacier, EVM, Solana and Bitcoin requests no longer did anything.

### Patch Changes

- Updated dependencies [e50aa85]
  - @avalabs/vm-module-types@5.1.0

## 5.0.3

### Patch Changes

- 5650c9e: fix: poll X-Chain tx acceptance via `avm.getTx` instead of deprecated `avm.getTxStatus`
- Updated dependencies [5650c9e]
  - @avalabs/vm-module-types@5.0.3

## 5.0.2

### Patch Changes

- a91200b: Update the SDKS to 4.0.0-alpha.0
- Updated dependencies [a91200b]
  - @avalabs/vm-module-types@5.0.2

## 5.0.1

### Patch Changes

- @avalabs/vm-module-types@5.0.1

## 5.0.0

### Patch Changes

- Updated dependencies [4e309a8]
  - @avalabs/vm-module-types@5.0.0

## 4.2.0

### Minor Changes

- cce416d: add value details to avalanche tx approval screens

### Patch Changes

- Updated dependencies [cce416d]
  - @avalabs/vm-module-types@4.2.0

## 4.1.1

### Patch Changes

- 2497ece: update avalanche-sdks
- 2497ece: fix: bitcoin transaction building
- Updated dependencies [2497ece]
- Updated dependencies [2497ece]
  - @avalabs/vm-module-types@4.1.1

## 4.1.0

### Patch Changes

- Updated dependencies [cfaa839]
  - @avalabs/vm-module-types@4.1.0

## 4.0.6

### Patch Changes

- 3a36c29: fix: batched security fixes
  - @avalabs/vm-module-types@4.0.6

## 4.0.5

### Patch Changes

- c079206: Report `restakedRewards` on `TokenWithBalancePVM.balancePerType`.

  Rewards compounded into an auto-renewed validator are bonded into that validator's weight and have no UTXO until it exits, so Glacier reports them as a bare nAVAX total on the P-chain balance rather than in any UTXO category. `calculateAvaxTotalBalance` already counts them toward the total, but the amount was not surfaced anywhere a consumer could read it, so a wallet could show the compounded stake in its total while being unable to break it out.

  `convertPChainBalance` cannot route the field through its existing `balanceTypes` loop, which is typed `Record<string, AggregatedAssetAmount[]>`, so it is read directly and set alongside the derived categories.

  The field stays `undefined` rather than `0n` when Glacier omits it. Omission is not the same as zero: the field is dropped entirely on historical queries (`blockTimestamp > 0`), where absence means "unavailable", while a current-balance query for an address with no auto-renewed position returns `"0"`. Collapsing the two would report "nothing compounded" for a validator whose compounded stake simply could not be read.

  Requires `@avalabs/glacier-sdk` at `3.1.0-alpha.97` or later, which is where `PChainBalance.restakedRewards` is typed.

- Updated dependencies [c079206]
  - @avalabs/vm-module-types@4.0.5

## 4.0.4

### Patch Changes

- 4d9f873: Bump `@avalabs/avalanchejs` to `5.1.1-alpha.4` and the `@avalabs/*` SDK family to `3.1.0-alpha.97`.

  `avalanchejs` `5.1.1-alpha.4` fixes `Utxo#getOutputOwners()` throwing `unable to get output owner` for `nftfx.TransferOutput`, `nftfx.MintOutput` and `secp256k1fx.MintOutput`, all of which do carry `OutputOwners`. Because `getUtxoInfo()` called it before its own fallbacks could run, anything mapping `getUtxoInfo` over a UTXO set threw when the set contained a single NFT — even when the operation had no interest in that UTXO. On X-chain, where `nftfx` outputs are legal, one NFT anywhere in a wallet broke every X-chain operation for that wallet.

  `avalanche-module` pinned the affected `avalanchejs` exactly, so consumers could not fix this by bumping their own top-level dependency: they received a nested copy of the broken version through here unless they also carried a resolution override.

  The `@avalabs/*` SDKs move from `3.1.0-alpha.96` to `3.1.0-alpha.97` together because those packages are released with locked versioning, and `core-wallets-sdk@3.1.0-alpha.97` pins its siblings at `3.1.0-alpha.97` exactly. Bumping only `core-wallets-sdk` would leave duplicate copies of `core-utils-sdk`, `core-chains-sdk` and `glacier-sdk` in consumers' trees.

  `@avalabs/glacier-sdk` in particular must move in lockstep across **every** package that pins it (including the internal `@internal/utils`): its `CancelablePromise` declares a `#private` field, so TypeScript compares copies nominally, and two physically distinct installs are never assignable to each other — a split pin fails the build with `TS2345` on `GlacierFetchHttpRequest` even though the two versions' emitted types are byte-identical.

- Updated dependencies [4d9f873]
  - @avalabs/vm-module-types@4.0.4

## 4.0.3

### Patch Changes

- @avalabs/vm-module-types@4.0.3

## 4.0.2

### Patch Changes

- 0ecf7dc: Fix avax balance calculation
- Updated dependencies [0ecf7dc]
  - @avalabs/vm-module-types@4.0.2

## 4.0.1

### Patch Changes

- 6b68f23: Update SDKs
- Updated dependencies [6b68f23]
  - @avalabs/vm-module-types@4.0.1

## 4.0.0

### Major Changes

- bccae50: Route Glacier calls through core-proxy-api and require per-request auth headers on the EVM and Avalanche modules.

  BREAKING: `EvmModule` and `AvalancheModule` now require `runtime.getAuthHeaders` in their constructor params — an async resolver for auth headers (e.g. a Firebase AppCheck token or a Core API key) invoked on every internal Glacier request. Without it those modules cannot function: `glacierApiUrl` now points at `core-proxy-api.avax.network/v1/proxy/glacier` (prod) / `core-proxy-api.avax-test.network/v1/proxy/glacier` (dev), which rejects unauthenticated requests, and the old `glacier-api.avax.network` host is losing its EVM endpoints as part of the Glacier migration.

  Also removed the client-side Glacier rate-limit key from the avalanche tx handlers (the proxy injects its own rate-limit bypass upstream; dev builds can supply a Core API key via `getAuthHeaders`) and the unused `glacierApiUrl` from bitcoin-module's env.

### Patch Changes

- Updated dependencies [bccae50]
  - @avalabs/vm-module-types@4.0.0

## 3.14.0

### Patch Changes

- @avalabs/vm-module-types@3.14.0

## 3.13.2

### Patch Changes

- 8d8e8d5: Add RL token as header
- Updated dependencies [8d8e8d5]
  - @avalabs/vm-module-types@3.13.2

## 3.13.1

### Patch Changes

- @avalabs/vm-module-types@3.13.1

## 3.13.0

### Patch Changes

- @avalabs/vm-module-types@3.13.0

## 3.12.1

### Patch Changes

- cf5a3e0: Improved simulation error handling for solana
- cf5a3e0: Add Glacier API key to the Solana provider RPC url and share the `addGlacierAPIKeyIfNeeded` helper between the EVM and SVM modules
- Updated dependencies [cf5a3e0]
  - @avalabs/vm-module-types@3.12.1

## 3.12.0

### Patch Changes

- Updated dependencies [3278272]
  - @avalabs/vm-module-types@3.12.0

## 3.11.0

### Patch Changes

- @avalabs/vm-module-types@3.11.0

## 3.10.0

### Patch Changes

- Updated dependencies [363f4d5]
  - @avalabs/vm-module-types@3.10.0

## 3.9.4

### Patch Changes

- @avalabs/vm-module-types@3.9.4

## 3.9.3

### Patch Changes

- @avalabs/vm-module-types@3.9.3

## 3.9.2

### Patch Changes

- @avalabs/vm-module-types@3.9.2

## 3.9.1

### Patch Changes

- @avalabs/vm-module-types@3.9.1

## 3.9.0

### Minor Changes

- bf5f068: feat: add `deriveAddresses` batch interface backed by `@avalabs/crypto-sdk`

  Each module now exposes a batch `deriveAddresses(params)` method that
  resolves one public key per `accountIndex` via the `ApprovalController` and
  encodes addresses through `@avalabs/crypto-sdk`'s per-chain batch encoders
  (avalanche / evm / bitcoin / svm). The `hvm-module` keeps interface parity
  with local ed25519 + sha256 encoding since crypto-sdk has no HVM encoder
  yet. Adds `DeriveAddressesParams` / `DeriveAddressesResponse` types and a
  new `deriveAddresses` method on the `Module` interface.

### Patch Changes

- Updated dependencies [bf5f068]
  - @avalabs/vm-module-types@3.9.0

## 3.8.1

### Patch Changes

- @avalabs/vm-module-types@3.8.1

## 3.8.0

### Minor Changes

- 1eaf0ca: auto-renewed validators - ACP-236

### Patch Changes

- Updated dependencies [1eaf0ca]
  - @avalabs/vm-module-types@3.8.0

## 3.7.3

### Patch Changes

- @avalabs/vm-module-types@3.7.3

## 3.7.2

### Patch Changes

- aed1605: Use polygon gas stations
- Updated dependencies [aed1605]
  - @avalabs/vm-module-types@3.7.2

## 3.7.1

### Patch Changes

- @avalabs/vm-module-types@3.7.1

## 3.7.0

### Patch Changes

- Updated dependencies [dd311fe]
  - @avalabs/vm-module-types@3.7.0

## 3.6.2

### Patch Changes

- @avalabs/vm-module-types@3.6.2

## 3.6.1

### Patch Changes

- 88175bb: clean start for glacier
- Updated dependencies [88175bb]
  - @avalabs/vm-module-types@3.6.1

## 3.6.0

### Patch Changes

- 281614e: getAddressesByIndices supports internalIndices on P Chain; bump sdks
- Updated dependencies [281614e]
  - @avalabs/vm-module-types@3.6.0

## 3.5.1

### Patch Changes

- ab99fe7: Moralis ERC-20 history: fill missing token symbols (fallback to name, then shortened contract address) and trim blank native symbols so Activity shows a label on Base and other Moralis-backed chains.
- Updated dependencies [ab99fe7]
  - @avalabs/vm-module-types@3.5.1

## 3.5.0

### Minor Changes

- 34fb4c3: The modules use runtime.fetch if available

### Patch Changes

- Updated dependencies [34fb4c3]
  - @avalabs/vm-module-types@3.5.0

## 3.4.0

### Patch Changes

- @avalabs/vm-module-types@3.4.0

## 3.3.1

### Patch Changes

- @avalabs/vm-module-types@3.3.1

## 3.3.0

### Patch Changes

- Updated dependencies [e0878b4]
- Updated dependencies [e0878b4]
  - @avalabs/vm-module-types@3.3.0

## 3.2.0

### Patch Changes

- Updated dependencies [a28c835]
  - @avalabs/vm-module-types@3.2.0

## 3.1.4

### Patch Changes

- efce0b3: fix: format genesis data
- Updated dependencies [efce0b3]
  - @avalabs/vm-module-types@3.1.4

## 3.1.3

### Patch Changes

- @avalabs/vm-module-types@3.1.3

## 3.1.2

### Patch Changes

- @avalabs/vm-module-types@3.1.2

## 3.1.1

### Patch Changes

- 2e0c5f7: changed exponential backoff params to try 10 times at a 500ms increment
- d311fe6: fix(evm-module): filter out spam transactions from history"
- Updated dependencies [2e0c5f7]
- Updated dependencies [d311fe6]
  - @avalabs/vm-module-types@3.1.1

## 3.1.0

### Minor Changes

- 18ad6d5: Add skipIntermediateTxs option to eth_sendTransactionBatch

### Patch Changes

- Updated dependencies [18ad6d5]
  - @avalabs/vm-module-types@3.1.0

## 3.0.7

### Patch Changes

- e29ce69: remove from address param for avalanche_signTransaction
- Updated dependencies [e29ce69]
  - @avalabs/vm-module-types@3.0.7

## 3.0.6

### Patch Changes

- e29ce69: remove from address param for avalanche_signTransaction
- Updated dependencies [e29ce69]
  - @avalabs/vm-module-types@3.0.6

## 3.0.5

### Patch Changes

- 48393c1: Added new body property to Alert type, keeping it backwards compatible
- Updated dependencies [48393c1]
  - @avalabs/vm-module-types@3.0.5

## 3.0.4

### Patch Changes

- 89bac4e: add onlyWaitForLastTx for batch transactions on EVM
- Updated dependencies [89bac4e]
  - @avalabs/vm-module-types@3.0.4

## 3.0.3

### Patch Changes

- @avalabs/vm-module-types@3.0.3

## 3.0.2

### Patch Changes

- e0ca7cc: change tx details order after parsing
- Updated dependencies [e0ca7cc]
  - @avalabs/vm-module-types@3.0.2

## 3.0.1

### Patch Changes

- cf99e2c: return contract address property for tx history items
- Updated dependencies [cf99e2c]
  - @avalabs/vm-module-types@3.0.1

## 3.0.0

### Patch Changes

- @avalabs/vm-module-types@3.0.0

## 2.2.1

### Patch Changes

- @avalabs/vm-module-types@2.2.1

## 2.2.0

### Patch Changes

- @avalabs/vm-module-types@2.2.0

## 2.1.0

### Patch Changes

- Updated dependencies [3a5223f]
  - @avalabs/vm-module-types@2.1.0

## 2.0.1

### Patch Changes

- 332c6f6: bump release
- Updated dependencies [332c6f6]
  - @avalabs/vm-module-types@2.0.1

## 2.0.0

### Patch Changes

- @avalabs/vm-module-types@2.0.0

## 1.11.0

### Patch Changes

- Updated dependencies [f3f11ec]
  - @avalabs/vm-module-types@1.11.0

## 1.10.3

### Patch Changes

- ba3878e: Use prices from the watchlist for native tokens
  - @avalabs/vm-module-types@1.10.3

## 1.10.2

### Patch Changes

- ec6c4ff: Fix X-chain total balance calculation
- Updated dependencies [ec6c4ff]
  - @avalabs/vm-module-types@1.10.2

## 1.10.1

### Patch Changes

- 67e5683: update avalanche sdks to latest
- Updated dependencies [67e5683]
  - @avalabs/vm-module-types@1.10.1

## 1.10.0

### Patch Changes

- cc3811a: feat: support atomic txs on c-chain
- Updated dependencies [cc3811a]
  - @avalabs/vm-module-types@1.10.0

## 1.9.13

### Patch Changes

- fd8e8f5: modified svm module to handle ATA to better track SPL transction Activity
  - @avalabs/vm-module-types@1.9.13

## 1.9.12

### Patch Changes

- @avalabs/vm-module-types@1.9.12

## 1.9.11

### Patch Changes

- 83fbc0c: change solana commitment to confirmed to speed up transaction time
  - @avalabs/vm-module-types@1.9.11

## 1.9.10

### Patch Changes

- @avalabs/vm-module-types@1.9.10

## 1.9.9

### Patch Changes

- 76303a5: Removed fee calculation for svm module
  - @avalabs/vm-module-types@1.9.9

## 1.9.8

### Patch Changes

- 61fe4d5: Solana fee fixes for transfers
  - @avalabs/vm-module-types@1.9.8

## 1.9.7

### Patch Changes

- ccef6b9: modified solana fees to not be calculated for swaps
  - @avalabs/vm-module-types@1.9.7

## 1.9.6

### Patch Changes

- 6712674: bump internal sdks to 3.1.0-alpha.58
- 18ab177: added fee calculation to svm module for sol and spl tokens
- Updated dependencies [6712674]
  - @avalabs/vm-module-types@1.9.6

## 1.9.5

### Patch Changes

- 74bb0e0: changed approval controller types to handle string instead of 0x string
- 74bb0e0: modified ApprovalController types to utilize string instead of 0x strings for txhash
- 74bb0e0: added waiting for a solana tx status, and proper approval controller handling
- Updated dependencies [74bb0e0]
- Updated dependencies [74bb0e0]
  - @avalabs/vm-module-types@1.9.5

## 1.9.4

### Patch Changes

- Updated dependencies [b38bc40]
- Updated dependencies [e5d2d06]
- Updated dependencies [b38bc40]
  - @avalabs/vm-module-types@1.9.4

## 1.9.3

### Patch Changes

- Updated dependencies [f0a0c85]
- Updated dependencies [f0a0c85]
  - @avalabs/vm-module-types@1.9.3

## 1.9.2

### Patch Changes

- @avalabs/vm-module-types@1.9.2

## 1.9.1

### Patch Changes

- eb4328a: adjust display data (title, action, alert) for next gen
- Updated dependencies [eb4328a]
  - @avalabs/vm-module-types@1.9.1

## 1.9.0

### Minor Changes

- 8a98875: Handle Blockaid simulation failures for Solana
- 8a98875: Parse TransferChecked instruction for Solana

### Patch Changes

- @avalabs/vm-module-types@1.9.0

## 1.8.1

### Patch Changes

- @avalabs/vm-module-types@1.8.1

## 1.8.0

### Minor Changes

- a662c53: feat: recognize swap tx for solana

### Patch Changes

- @avalabs/vm-module-types@1.8.0

## 1.7.1

### Patch Changes

- 137237f: fix transaction timestampts
  - @avalabs/vm-module-types@1.7.1

## 1.7.0

### Minor Changes

- 02349f0: simulate transactions with Blockaid

### Patch Changes

- 055816d: Prevent passing transactions to signMessage() calls
  - @avalabs/vm-module-types@1.7.0

## 1.6.2

### Patch Changes

- @avalabs/vm-module-types@1.6.2

## 1.6.1

### Patch Changes

- @avalabs/vm-module-types@1.6.1

## 1.6.0

### Minor Changes

- 7896a19: Solana provider for dApps

### Patch Changes

- Updated dependencies [7896a19]
  - @avalabs/vm-module-types@1.6.0

## 1.5.0

### Minor Changes

- 00f59fe: Solana signing RPC calls
- b4b6652: get Solana transaction history
- 55f2c23: feat: introduce deriveAddress() method

### Patch Changes

- 8acff70: bump internal sdks to 3.1.0-alpha.44
- 1c2d817: feat: adds an empty module for Solana VM
- Updated dependencies [00f59fe]
- Updated dependencies [b4b6652]
- Updated dependencies [8acff70]
- Updated dependencies [1c2d817]
- Updated dependencies [55f2c23]
  - @avalabs/vm-module-types@1.5.0

## 1.4.6

### Patch Changes

- @avalabs/vm-module-types@1.4.6

## 1.4.5

### Patch Changes

- @avalabs/vm-module-types@1.4.5

## 1.4.4

### Patch Changes

- @avalabs/vm-module-types@1.4.4

## 1.4.3

### Patch Changes

- @avalabs/vm-module-types@1.4.3

## 1.4.2

### Patch Changes

- @avalabs/vm-module-types@1.4.2

## 1.4.1

### Patch Changes

- Updated dependencies [0a75fcc]
- Updated dependencies [0a75fcc]
  - @avalabs/vm-module-types@1.4.1

## 1.4.0

### Minor Changes

- 8969b33: Add EIP-2930 support

### Patch Changes

- 0954386: Fix broken lock file
- Updated dependencies [0954386]
- Updated dependencies [8969b33]
  - @avalabs/vm-module-types@1.4.0

## 1.3.0

### Patch Changes

- @avalabs/vm-module-types@1.3.0

## 1.2.1

### Patch Changes

- @avalabs/vm-module-types@1.2.1

## 1.2.0

### Patch Changes

- Updated dependencies [1f54063]
  - @avalabs/vm-module-types@1.2.0

## 1.1.0

### Patch Changes

- 7bee314: feat: adds an empty module for Solana VM
- af15f8d: feat: batch signing for EVM, stable release for all
- Updated dependencies [af15f8d]
- Updated dependencies [7bee314]
- Updated dependencies [af15f8d]
- Updated dependencies [af15f8d]
  - @avalabs/vm-module-types@1.1.0
