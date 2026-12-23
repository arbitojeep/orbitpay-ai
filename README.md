# OrbitPay AI

**Human-approved, bounded payments for AI agents on Stellar.**

An agent can request a paid API resource, but cannot spend from the vault directly. OrbitPay evaluates an allowlisted merchant and exact XLM limits, displays a human-readable approval, signs a Stellar Testnet payment with two signers, and verifies the receipt against the original intent before unlocking a synthetic dataset.

Built for **Stellar Hacks: Full Orbit (December 2026)**. This is a local, single-session testnet prototype. It is not a custodial production service, an AI model, a smart-contract account, or an x402-compliant implementation.

## Quick start

Requires Node.js 22+ (tested on Node.js 24.24.0), npm, and internet access to Stellar Testnet for live actions. No wallet, real XLM, seed phrase, or API key is required.

```sh
npm ci
npm test
npm run smoke
npm start
```

Open **http://127.0.0.1:3000**.

1. Click **Connect testnet vault**. Friendbot funds fresh, disposable testnet accounts. The vault installs two additional public-key signers, sets all thresholds to 2, and disables the master key. Wait for confirmation. Connecting replaces preview requests.
2. Click **Try valid intent**. The 1.25 XLM request remains pending.
3. Click **Try over-limit intent**. The 9 XLM request is blocked before signing.
4. For the valid request, click **Approve & pay**, then wait for the verified receipt.
5. Follow the Stellar Explorer link. Select **Retrieve paid demo data** to unlock a synthetic dataset using the settled intent.
6. Review the hash-linked audit events.

An agent can also request API access programmatically while the dashboard runs:

```sh
npm run agent
npm run agent -- 9
npm run agent -- retrieve <intent-id>
```

The first command fetches a local HTTP 402 challenge, proposes an intent, and prints its ID. A person approves through the dashboard. The final command retrieves data only after a matching successful payment. The second command demonstrates an over-limit rejection.

## Why Stellar?

- Native XLM payment operation for a tiny API purchase.
- Classic-account signer weights and thresholds compel both demo signer signatures.
- A 32-byte transaction memo commits to the approved intent without logging the human-readable purpose on-chain.
- Horizon retrieves the transaction and payment operation so the app can check success, exact asset/amount, source, destination, and memo.

We intentionally use classic Stellar operations instead of claiming a deployed Soroban contract. The demo borrows the HTTP 402 interaction pattern, but does not implement standard x402 facilitator or Soroban auth-entry flows.

## Architecture

```text
Agent CLI / demo interface
        | GET /api/service -> 402 payment terms
        v
Intent API -> hash + policy check -> pending / blocked
        | human approval; recheck and reserve budget
        v
Demo owner signer + guard signer
        | classic Stellar payment with hash memo
        v
Stellar Testnet -> Horizon verifies exact operation
        |
        v
Settled receipt -> unlock synthetic API data
        + hash-linked local audit
```

The server is bound to loopback only. All four testnet keys are created in memory; the initial master key is disabled after setup. The demo owner and guard keys both reside in the same process: Stellar enforces the signer threshold, but separation of custody is **not** demonstrated. The budget, allowlist, human approval state and deduplication are application-layer rules; they are not independently enforceable on-chain. An agent receives only API terms and intent IDs, never a key.

Amounts are represented with integer stroops. Intents are bound to UUID, requester, merchant, destination, amount, purpose and creation timestamp. Approval re-evaluates the daily cap and reserves the budget before sending. Ambiguous outcomes become `unknown`, retain their reservation on the approval day, and are not automatically retried. The audit chain detects mutation relative to a known head; it is not immutable storage. State resets on restart, testnet funds are not recoverable, and the demo resource is intentionally synthetic.

## Evidence and reproduction

- [Testnet proof JSON](evidence/testnet-proof.json)
- [Verification output](evidence/verification.txt)
- [Unit test output](evidence/test-results.txt)
- [Local HTTP API smoke test](evidence/api-smoke.txt)
- [Browser test results](evidence/browser-test.txt), [dashboard screenshot](evidence/dashboard.png), [settled payment screenshot](evidence/settled-dashboard.png), [mobile screenshot](evidence/mobile-dashboard.png)
- [Full live API-flow test](evidence/live-api-test.txt) and [proof JSON](evidence/live-api-proof.json)
- Second live payment (API-flow proof): https://stellar.expert/explorer/testnet/tx/1f24bebc3a03bd7920d565aabb486c40b2cf094e571246f018e9c0381468b3d8 — ledger 6400770.
- Setup transaction: https://stellar.expert/explorer/testnet/tx/d24e385f8b123066979e4b635c81fbe89d847a45ec3bf4d7565a9da036f802d8
- Payment transaction: https://stellar.expert/explorer/testnet/tx/29b59cf0bd6152b93fcdd6fa6bd4704bd42821ef20d6d59e3e9368e87bb8d640 — 1.25 testnet XLM, ledger 6400743, confirmed 2026-12-23 UTC.

```sh
npm run verify   # Read-only: re-check historic proof on Stellar Testnet
npm run proof    # Fresh disposable vault and payment; overwrites testnet-proof.json on success
npm run live     # Fresh full API-flow integration test; uses disposable Testnet XLM
```

Browser tests used real headless Chromium and actual browser clicks (automated by Playwright). On Linux, optional reproduction: `npm install --no-save --package-lock=false @sparticuz/chromium@158.0.1 playwright-core@1.66.1`, then `node scripts/browser-preview.js` or `node scripts/browser-smoke.js`. The live browser script creates fresh disposable accounts.

Testnet is periodically reset; historical links may eventually expire. Replay the proof commands for fresh evidence. See [demo guide](DEMO.md) and [submission draft](SUBMISSION.md).

## Market fit / roadmap

Initial users: AI application builders buying metered data, inference, indexing or analytics; API merchants seeking accountable machine-driven payments. Current validation is technical only: no paying customers, user interviews or commercial traction are claimed.

Production roadmap: separate wallet-based owner and independent guard authorization, persistent policy and spend ledger, authenticated principals and merchant-signed quotes, independent signer audit, reconciliation for ambiguous submissions, review of protocol fees and balance reserves, and standard Stellar x402 integration. Account-level policy could eventually be implemented in an audited Soroban contract account. No production funds should be used today.

## References

- Stellar operations & transactions: https://developers.stellar.org/docs/learn/fundamentals/transactions/operations-and-transactions
- Horizon transactions: https://developers.stellar.org/docs/data/apis/horizon/api-reference/resources/transactions
- Contract accounts: https://developers.stellar.org/docs/build/guides/contract-accounts
- Stellar x402: https://developers.stellar.org/docs/build/agentic-payments/x402

Source code provided under MIT for review and reuse; retain notices. Third-party dependencies carry their own licenses. 
