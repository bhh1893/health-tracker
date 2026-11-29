---
status: accepted
---

# Meal Photo limits: byte caps, a daily upload rate, a 20 GiB bucket quota and upload slots in `api`

Every approved User can send bytes into Garage and into Pillow inside `api`, and sign-up is open (ADR 0026). Five limits bound what one account can cost the others: a byte cap per request, a daily upload rate per User, a quota on the whole bucket, a fixed number of upload slots per pod, and one decode at a time. The decoder stays in `api` as an accepted risk. Decided in [Meal Photo limits, quotas and threat model](https://github.com/bhh1893/health-tracker/issues/300), on the map [Health Tracker v1: Meal Photos](https://github.com/bhh1893/health-tracker/issues/292). Builds on ADR 0036 to 0040 and amends ADR 0027 and ADR 0030.

## Context

- One stored photo is about **4.6 MB** typical (a 4 MB HEIC plus about 0.6 MB of views) and about **21.5 MB** at the caps below.
- The owner's own use is about 4 photos a day: about 18 MB a day, 6.7 GB a year.
- The dev VM's root volume was **30 GB with 9.2 GB free** on 2026-11-28. Garage, the CNPG backups and everything else on the VM share it.
- `api` runs 2 replicas at a 256Mi memory limit and holds each upload body in memory (ADR 0037).
- An original uploaded with no view is an orphan until the sweep, up to about 2 hours (ADR 0038). The hourly host copy can catch it in that time and keep it 8 days (ADR 0039), so uploads that never finish still grow the host copy.

## Shape

### Byte caps per request

- **Original: 20 MiB** (`PHOTO_ORIGINAL_MAX_BYTES`). An iPhone HEIC is about 3-5 MB, a 48 MP Android JPEG up to about 15 MB.
- **View: 4 MiB** (`PHOTO_VIEW_MAX_BYTES`). The browser's ≤ 2048 px JPEG at quality 0.92 is usually 0.5-1.5 MB, with noisy low-light shots up to about 2.5 MB.
- Past the cap: `413`, counted on the bytes as they arrive (ADR 0037). The client shows "This photo is too large".

### Formats

- The allowlists are ADR 0040's: HEIC/HEIF or JPEG for the original, checked by file signature; JPEG only for the view.
- A body that fails the signature check gets **`415 Unsupported Media Type`**. A JPEG that passes the signature check but fails to decode, or is too large in its header, still gets `422`.
- Every photo response is `Content-Type: image/jpeg` with **`X-Content-Type-Options: nosniff`**. Views are re-encoded and originals are never served, so a polyglot file never reaches a browser.

### Daily upload rate per User

- **`PHOTO_UPLOAD_LIMIT=60/day`** per User, per pod, moving window, in the same `limits` middleware as ADR 0027. Every `PUT` to `.../original` or to the view counts, so it allows 30 photos a day, about 7x the owner's use. Uploads that never finish count too, which is what bounds the host copy's churn.
- Over the limit: the existing `429` `rate-limited` Problem with `Retry-After`. The 300 requests and 60 writes a minute still apply on top.
- **Worst case for one bad account:** 2 pods x 30 photos x 21.5 MB, about **1.3 GB a day** into Garage and the host copy.
- In memory per pod, like ADR 0027: a restart resets it and 2 pods allow up to 2x. It limits how fast storage fills; the bucket quota is the hard limit.

### Bucket quota and making room for it

- **Grow the dev VM's root volume first:** a task in `dev.yml` extends the root logical volume into the volume group's free space (`lvextend -r -l +100%FREE`), online and idempotent.
- **`meal-photos` quota: 20 GiB**, set by `dev.yml`. About 3 years of the owner's use; about 15 days for one bad account at the worst-case rate, which meets ADR 0030's "weeks to notice" bar.
- **Bucket full:** `api` maps Garage's quota error to **`507 Insufficient Storage`**, Problem type `urn:health-tracker:problem:photo-storage-full`, and does not retry. The photo shows ✕ with "Photo storage is full"; the Meal itself is already saved (ADR 0036, ADR 0038).
- **Host copy budget:** 20 GiB plus 8 days of deletes at the worst-case rate, about **31 GB** on the owner's PC.
- **No stored per-User quota.** See Considered Options.

### Memory in `api`

- **4 upload slots per pod.** A photo `PUT` takes a slot **before reading its body**, so waiting bytes stay held back by the connection, not in memory. A request that gets no slot within 10 s gets `503` with `Retry-After`.
- **1 decode at a time per pod**, about 0.3 s at 2048 px, in the worker thread from ADR 0040.
- **`Image.MAX_IMAGE_PIXELS = 2048 * 2048`**, a second guard behind the header check.
- **Memory limit 384Mi, request 192Mi.** Estimated worst case: about 100 MiB at rest, plus 4 x 20 MiB of bodies, plus about 40 MiB for one decode and its two encodes, about 220 MiB, plus headroom. The workers have 4 GB each. ADR 0040's build-time measurement confirms or adjusts these numbers.

### The decoder stays in `api`

A Pillow exploit would run inside `api`, which holds the database credentials and the Garage key, so it could read every User's data. Accepted for v1 because the input is narrow:

- only approved Users reach it, and the Admin approves each one by hand (ADR 0026);
- JPEG only, size checked in the header before any decode (ADR 0040);
- Pillow is patched within ADR 0028's deadlines.

**Revisit** (move decoding to a service with no secrets and no egress) if Approval stops being manual, or a Pillow JPEG exploit is published.

### Telling invitees

Photos can show faces, a home or a receipt, and originals can carry GPS. They sit unencrypted on the dev VM and on the owner's PC (ADR 0036, 0039, 0040), where the owner can open them. The data stays classed **personal, low sensitivity** (ADR 0030). The approval runbook gains one line: before approving, tell the invitee that the owner can technically see the photos they store.

## Amends ADR 0030: threat model rows

| Risk | Status | Control |
| --- | --- | --- |
| One User reads another's photo (full view, thumbnail, original) | Mitigated | Ownership check with `404` on every photo route; the two-Member isolation test covers them; the route-walk test asserts no route serves an original |
| A photo leaks through Cloudflare's cache | Mitigated | `Cache-Control: private` plus the `/api/*` cache bypass; the `cf-cache-status` check (ADR 0037) |
| Polyglot file or a mismatched type | Mitigated | Signature allowlist with `415`; views re-encoded; served as `image/jpeg` with `nosniff`; originals never served |
| Decompression bomb | Mitigated | Header size ≤ 2048 px before decoding, plus `MAX_IMAGE_PIXELS` |
| Pillow exploit inside `api` | Accepted | Narrow input and patching, above; revisit triggers above |
| One User fills the storage | Mitigated | Byte caps, 60 uploads a day, 20 GiB quota, `507` when full |
| Memory exhausted in `api` | Mitigated | 4 upload slots, 1 decode, 384Mi |
| `api` -> Garage in plain HTTP | Accepted | Host-only network; CiliumNetworkPolicy egress rule (ADR 0037); a cloud endpoint brings HTTPS |
| Photos unencrypted on the dev VM and the PC, GPS in originals | Accepted | Physical or OS access is already out of scope; invitees are told at approval |
| `api`'s Garage key leaks | Contained | Scoped to `meal-photos` (ADR 0036); rotate through `apply-secrets`; listed in the incident runbook |

The incident runbook (ADR 0030) gains a row: **leaked `api` Garage key**, first move rotate it, steps in `secrets.md`.

## Considered Options

- **A stored per-User quota** (byte sizes on each row, refuse past X). Exact and durable. Rejected: it needs a new Problem type and summing under a lock, and it misses upload-then-delete churn, which grows the host copy without adding to anyone's total. The daily rate bounds churn and fill rate with one env var, the same choice ADR 0030 made for rows.
- **Counting only finished photos against the rate.** Rejected: originals with no view are never counted, and they reach the host copy.
- **A separate decode service with no secrets and no egress.** An exploit there finds nothing to steal. Deferred: a new service, contract and patching surface, against input already limited to manually approved Users and small JPEGs.
- **A smaller quota on the current 9.2 GB.** Rejected: 5 GiB lasts the owner about 9 months and a bad account 4 days, and it shares the disk with the CNPG backups.
- **Rejecting at once when no upload slot is free.** Rejected: a short wait absorbs a normal burst of 2 parallel uploads from 2 Users without a visible error.
- **Raising the original cap to fit ProRAW or 100 MP files.** Rejected: the standard picker hands over HEIC or JPEG, and memory per body grows with the cap.

## Consequences

- **Amends ADR 0027:** a third per-User limit, `PHOTO_UPLOAD_LIMIT`, on the two photo `PUT` routes.
- **Amends ADR 0030:** the rows above; photos are a new kind of data and Garage a new datastore in the request path, both revisit triggers there.
- **Amends ADR 0036:** the quota is 20 GiB, and `dev.yml` grows the root volume.
- **Amends ADR 0006:** new Problem type `photo-storage-full` (`507`); `415` on the photo `PUT` routes.
- **Amends ADR 0022's runbook:** the line to invitees at approval.
- Nothing warns before the bucket fills: the first sign is a User's `507`. Added to the map's observability fog.
- A pod restart resets the daily rate, so a determined account gets more than 30 photos a day. Bounded by the quota.
- **Verify at build:**
  - Run `sudo vgs` on the dev VM first. If the volume group has no free space, stop and reopen the quota choice: the fallback is a VirtualBox disk resize or a smaller quota.
  - The owner's PC has at least 31 GB free for the host copy.
  - A 21 MiB original gets `413`, and so does a 5 MiB view; a PNG sent as an original gets `415`.
  - The 61st photo `PUT` in a day from one User to one pod gets `429`.
  - With the bucket quota set low in a test, an upload gets the `507` Problem and the Meal is still saved.
  - 5 uploads started at once on one pod: 4 run, the 5th waits; `api` memory stays under 384Mi.
  - Every photo response carries `X-Content-Type-Options: nosniff`.
