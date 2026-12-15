# SukiPay Security Specification (Phase 0)

## 1. Data Invariants
1. A store document `/stores/{storeId}` can only be read or written by the authenticated, email-verified user whose `request.auth.uid == storeId` and `ownerId == request.auth.uid`.
2. Every subcollection document (`products`, `suki`, `utangEntries`, `transactions`, `restockOrders`, `subscriptionPayments`) requires the parent `/stores/{storeId}` document to exist with `ownerId == request.auth.uid` (Master Gate), and `ownerId` inside the child document must match `request.auth.uid` and remain immutable.
3. Ledger collections (`utangEntries`, `transactions`, `subscriptionPayments`) are append-only (no client updates or deletes to prevent tampering with sales, commission, or payment history).
4. `utangEntries` creation verifies via `exists(/databases/$(database)/documents/stores/$(storeId)/suki/$(incoming().sukiId))` (or `existsAfter` in atomic batch) that the referenced suki customer exists.
5. `restockOrders` enforce terminal state locking: once `status == 'Natanggap na'`, no further updates are permitted.
6. `subscriptionPayments` enforce exact `amount == 1299` so clients cannot forge discounted or negative subscription receipts.
7. All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Store Read**: `GET /stores/userA` with `auth == null` -> DENIED.
2. **Cross-Tenant Inventory Hijack**: `CREATE /stores/userA/products/p1` signed in as `userB` -> DENIED.
3. **OwnerId Spoofing on Create**: `CREATE /stores/userA/products/p1` signed in as `userA` with `ownerId: 'userB'` -> DENIED.
4. **Shadow Ghost Field Injection**: `CREATE /stores/userA` with extra field `isAdmin: true` -> DENIED via `keys().hasOnly(...)`.
5. **Unverified Email Write**: `CREATE /stores/userA` with `email_verified: false` -> DENIED.
6. **1MB ID Poisoning**: `CREATE /stores/userA/products/<150-char-invalid-id>` -> DENIED via `isValidId()`.
7. **Negative Stock / Price Tampering**: `UPDATE /stores/userA/products/p1` with `price: -50` or `stock: -1` -> DENIED.
8. **Ledger History Erasure**: `DELETE /stores/userA/transactions/tx1` -> DENIED.
9. **Terminal State Bypass on Restock**: `UPDATE /stores/userA/restockOrders/o1` when `existing().status == 'Natanggap na'` -> DENIED.
10. **Forged Subscription Amount**: `CREATE /stores/userA/subscriptionPayments/sub1` with `amount: 1` -> DENIED (`amount == 1299` enforced).
11. **Client-Spoofed Timestamp**: `CREATE /stores/userA/transactions/tx1` with `createdAt` in the past -> DENIED (`createdAt == request.time`).
12. **Unbounded Array Bomb on Restock**: `CREATE /stores/userA/restockOrders/o1` with 50 items in `restockCodes` or non-string first element -> DENIED (`size() <= 25 && restockCodes[0] is string`).
