---
'@avalabs/svm-module': patch
---

fix: `solana_signMessage` rejects every versioned transaction prefix (first byte with the top bit set), including v1 and unknown future versions, instead of treating a decoder failure as proof that the bytes are not a transaction. Solana off-chain messages (`\xffsolana offchain` prefix) are still allowed.
