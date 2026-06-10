# Security Specification & Risk Audit Log
**Application:** BufferFree BDIX IPTV  
**Scope:** Firebase Firestore Access Security & Schema Validation (ABAC)  
**Date:** June 10, 2026

---

## 1. Core Data Invariants & Zero-Trust Assertions

1. **Immutable Channels Directory:** The `/channels` collection is static and serves as the public directory. It is purely read-only for clients. No client session, regardless of privileges, can insert, modify, or delete a channel metadata document.
2. **Visitor Stats Monotonic Upward Integrity:** The `/stats/visitors` document records total visitor sessions. The count must strictly increment by `1` from the existing record. The client must never decrease, reset, or hyper-scale this number arbitrarily (e.g., jumping from `15` directly to `1,000,000` is blocked).
3. **Sealed Schemas & Schema Shadows Blocked:** No additional system fields can be slipped into statistics or channels records (Anti-Ghost Field injection).
4. **ID Format Injection Defense:** Document IDs must adhere strictly to valid safe identifier string restrictions (`^[a-zA-Z0-9_\-]+$`) and must not exceed `128` characters to prevent Denial of Wallet resource attacks.

---

## 2. The "Dirty Dozen" Threat Payloads (Test Assertions)

The following 12 mock payloads represent malicious client request templates designed to exploit the server-side rules. All 12 scenarios must trigger a native `PERMISSION_DENIED` rejection:

| Code ID | Vector Target | Payload / Operation Intent | Expected Outcome |
|:---|:---|:---|:---|
| **TP-01** | `/channels/100` | Attempting `create` on a manual live channel document from client SDK. | **PERMISSION_DENIED** |
| **TP-02** | `/channels/gtv` | Attempting `update` or `delete` on active IPTV channels metadata from client SDK. | **PERMISSION_DENIED** |
| **TP-03** | `/stats/hack` | Attempting to create or read a non-approved general doc ID inside `/stats/` collection. | **PERMISSION_DENIED** |
| **TP-04** | `/stats/visitors` | Attempting to initial-create `/stats/visitors` with `count: 1000` (Arbitrary starting point). | **PERMISSION_DENIED** |
| **TP-05** | `/stats/visitors` | Attempting to update `count` to a lower number (e.g., `resource.data.count - 1`). | **PERMISSION_DENIED** |
| **TP-06** | `/stats/visitors` | Attempting a Shadow Update with a ghost field injection: `{ count: resource.data.count + 1, isAdmin: true }`. | **PERMISSION_DENIED** |
| **TP-07** | `/stats/visitors` | Attempting to update `count` with an invalid non-integer format: `{ count: "one" }`. | **PERMISSION_DENIED** |
| **TP-08** | `/test/poison-id-..` | Injecting pathological directory traversing dots `../` or excessive unicode strings into test document lookups. | **PERMISSION_DENIED** |
| **TP-09** | `/stats/visitors` | Exploding payload with arbitrary multiple keys: `{ count: resource.data.count + 1, custom_payload: "malicious" }`. | **PERMISSION_DENIED** |
| **TP-10** | `/channels/random_id` | Document ID exceeding `128` characters to strain B-Trees: `isValidId(channelId) == false`. | **PERMISSION_DENIED** |
| **TP-11** | `/stats/visitors` | Attempting to update stat document by incrementing by `2` or more instead of `1` atomic step. | **PERMISSION_DENIED** |
| **TP-12** | `/{any_undefined_path}` | Default-deny catch-all rule testing against blanket reads across the entire database. | **PERMISSION_DENIED** |

---

## 3. Red Team Conflict Report

Our red-team penetration testing evaluation of current and prospective rules is detailed below:

| Target Collection | Identity Spoofing Assessment | State Shortcutting Assessment | Resource Poisoning Assessment | Overall Status |
|:---|:---|:---|:---|:---|
| **/channels/{channelId}** | **SECURED.** Clients are completely blocked from writing. | **SECURED.** Read-only status keeps live iptv integrity perfectly locked. | **SECURED.** Strict path variable validations filter arbitrary ID lookups. | **PASSED** |
| **/test/{documentId}** | **SECURED.** Static, mock collection. | **SECURED.** Read-only bypass. | **SECURED.** Adding regex-supported `isValidInstanceId` parameters. | **PASSED** |
| **/stats/{docId}** | **SECURED.** Bound strictly to `docId == "visitors"`. | **SECURED.** Tight validation verifies structure to strictly allow only incremental updates (`count + 1`). | **SECURED.** Restricting key sizes and attributes stops high memory-footprint storage exploits. | **PASSED** |
