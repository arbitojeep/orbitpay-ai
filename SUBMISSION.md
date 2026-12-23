# DoraHacks submission draft

## Project title
OrbitPay AI — Human-approved agent payments on Stellar

## One-line pitch
AI agents request paid API resources; people approve bounded spending; Stellar verifies the resulting payment.

## Project description
OrbitPay AI addresses a practical challenge in agentic commerce: granting an agent access to paid services without giving it unchecked access to funds.

A local demo API returns an HTTP 402 payment challenge. An agent proposes a 1.25 XLM intent. OrbitPay checks a merchant allowlist, a 5 XLM per-request cap, and a 20 XLM daily budget before allowing human approval. Approved transactions carry a cryptographic commitment to the intent in the transaction memo. A classic Stellar Testnet account enforces two-signature authorization. OrbitPay verifies the on-chain receipt before enabling access to a synthetic dataset. A 9 XLM request is blocked before signing.

The demonstrable outcome is the entire request-to-ledger flow, not a static UI. The repository includes executable tests and independently checkable transaction evidence.

## Stellar integration
Native XLM payments, classic account signer weights/thresholds, hash memo, Stellar SDK, Horizon verification and disposable Friendbot-funded Testnet accounts. No smart contract is required for this version. The current API is inspired by HTTP 402; it is not a standards-compliant x402 implementation.

## Innovation
Combining agent payment intents, pre-approval policy checks, 2-of-2 Stellar authorization, cryptographic commitment to the exact request and result-based API access. The dashboard makes approval decisions inspectable while the ledger provides independent settlement evidence.

## Market fit
Target users include agent developers and metered API providers. Technical feasibility is demonstrated. Customer traction and pricing validation are outside this prototype.

## Technical limitation
Policy is enforced by a single local application process, demo signer keys share that process and state is not persistent. This is a testnet prototype, not ready for production or real funds.

## Required links
- Source repository: https://github.com/arbitojeep/orbitpay-ai
- Setup proof: https://stellar.expert/explorer/testnet/tx/d24e385f8b123066979e4b635c81fbe89d847a45ec3bf4d7565a9da036f802d8
- Payment proof: https://stellar.expert/explorer/testnet/tx/29b59cf0bd6152b93fcdd6fa6bd4704bd42821ef20d6d59e3e9368e87bb8d640
- Second live API-flow proof: https://stellar.expert/explorer/testnet/tx/1f24bebc3a03bd7920d565aabb486c40b2cf094e571246f018e9c0381468b3d8
- Run instructions: README.md
- Demo video: [optional unless official form says required; add real recorded URL]

## Checklist before submit
- [x] Original source and local demo dashboard
- [x] Confirmed Stellar Testnet payment and vault setup
- [x] Tested core policy, signed XDR and live API payment-to-data flow
- [x] Verified browser workflow and mobile responsive layout
- [x] README with run instructions, honest limitations and proof
- [ ] Verify current official eligibility, AI-tool disclosure requirements, deadline and judging rules
- [ ] Publish repository with the exact source and proof files (public)
- [ ] Record real demo, if feasible
- [ ] Enter actual participant/team information and required links
- [ ] Review submission truthfulness, ownership and eligibility; submit before deadline
- [ ] Confirm DoraHacks submission status after sending

The demo video and participant details are pending. The project has not been submitted.
