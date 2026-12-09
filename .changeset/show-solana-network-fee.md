---
'@avalabs/svm-module': patch
---

fix: Solana transaction approvals show the network fee calculated by the cluster, including the priority fee set by ComputeBudget instructions, so a dApp can no longer hide an arbitrary fee behind a small transfer.
