# 100-second demo script

**00–12s:** "AI agents need to acquire data and services, but giving an agent a funded key also gives it spending power. OrbitPay separates request creation from payment authority."

**12–27s:** Show the OrbitPay dashboard and the connected testnet vault. Explain that it is a classic Stellar 2-of-2 signer vault with the master key disabled. Show the 5 XLM per-payment limit, 20 XLM per-day allowance, and approved merchant.

**27–42s:** Trigger a valid 1.25 XLM request. Show that it is pending. Trigger a 9 XLM request. Show rejection, with no signing or budget consumption.

**42–68s:** Approve the valid request. Show the confirmed receipt, ledger number and transaction hash. Click through to Stellar Expert. Explain that the 32-byte memo commits to the payment intent.

**68–83s:** Click Retrieve paid demo data. Show that the service responds with synthetic data only once its exact payment is settled. The CLI can make the same request flow programmatically.

**83–100s:** Show the tests, public evidence and audit log. Explain that the limits are app-enforced, and the demo holds both keys in one process; the network really enforces two signatures. Close with the roadmap: independent signer custody, durable policies, standard x402 integration and production review.

Recording checklist:
- Record the actual app, not a mockup.
- Create a disposable testnet vault before recording (never a real wallet).
- If testnet is slow, use a confirmed transaction from evidence and disclose that it is pre-recorded evidence.
- Blur private account or browser information. No seeds or keys are necessary.
- Publish a video only after reviewing the final recording. No fabricated charts or traction.
