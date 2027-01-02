# Immutable native profile oracles (QA only)

These three .txt files are exact historical Git blobs, not active game scripts.
The deterministic test wrapper copies them to a temporary directory and verifies
SHA-256 before comparing native output, so a shallow/offline checkout works.

- `worker_board.gd.txt`: f643b27fd5ef1f1ea4a23b1847101f5a030e6d14, blob 488d78d77d3917ac1c462cd1072fa16eaadf176c.
- `freight_board.gd.txt`: same commit, blob 3700350f0237508430d5ace12ddb927d997ffe2c.
- `command.gd.txt`: 97b930fdb41fe13ed4511faa8ca43dcb493fef2c and d903de971303b03d8fcd690f4600df9f31675bad share blob c187489284928e9929236f3a33793a12c5305b9d.

The expected hashes are also embedded in the original native profiles. Keep the
oracles immutable when changing production code. Run `node tools/ui_legacy_profiles_gate.mjs`
after importing the native project. No production reference or runtime network dependency.
