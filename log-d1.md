# Implementation Log: Backend Slice D1 (community and moderation)

| | |
| --- | --- |
| Date | 4 December 2026 |
| Branch | `feat/backend-slice-d1`, created from `main` at `407c00b` (C2 is merged) |
| Commits | 5 commits + 1 commit for this log |
| Size | 33 files changed (10 new, 23 changed), 3,865 lines added, 81 removed (without this log) |
| Scope | Public profiles, posts and replies with revisions, feed, follows, blocks, reactions, automated screening, reports, the moderation queue and decisions, restrictions |
| Schema | One generator change (unique keys on existing tables: two keys and nine indexes) and one reference-data change (`COMMUNITY_REPLY`, `CONTENT_MODERATED`). No new table or column. TEST and DEV were rebuilt with `db:build` |
| Earlier logs | `log.md` (slice A), `log-b1.md` … `log-b4.md`, `log-c1.md`, `log-c2.md`, all unchanged |

To see every change of this slice:

```bash
git log --oneline 407c00b..feat/backend-slice-d1
git diff --stat -M 407c00b..feat/backend-slice-d1
```

---

## 1. Summary

D1 is the first half of slice D in the developer guide (section 1.3): "posting with revisions and moderation", with evidence of "revision-specific moderation and safe rendering". Uploads and attachments are left for D2.

1. **Schema keys.** The generator can now add unique keys to tables that already exist. A customer can report a revision only once, and a restriction can be revoked only once. Nine indexes serve the feed, replies, an author's posts, relations, reactions, the moderation queue and active restrictions.
2. **Profiles.** One public profile per customer, with a handle that cannot look official. The public view never shows a user id, accounts, holdings, consents or support cases.
3. **Posts and revisions.** Posts and one-level replies are plain text. An edit adds a revision and must name the revision it started from, so two edits from the same revision cannot both win (`409 REVISION_CONFLICT`). Every revision stays readable.
4. **Safe text.** Before saving, control characters and invisible characters (zero-width space, the byte-order mark, bidirectional overrides) are removed. HTML is kept as typed and marked `textFormat: "PLAIN"`, so clients show it as text. Limits are checked in characters and in UTF-8 bytes, because Oracle `VARCHAR2` counts bytes.
5. **Writing rules.** The `COMMUNITY_POSTING` switch, the author's restrictions, and at most 10 posts and replies an hour (counted under a lock on the user row).
6. **Screening.** Every revision is checked by four versioned phrase detectors (guaranteed profit, VIP groups, insider information, chat and short links). A strong hit, or hits from two detectors, holds the post with a SYSTEM decision. The evidence is only the phrase from our list or the link host, never more of the user's text.
7. **Reports and decisions.** A report names the revision the reader saw. Moderators (`MODERATOR`; `ADMIN` alone is not enough) work a queue, held posts first. `KEEP`, `HIDE`, `REMOVE`, `WARN` and `RESTRICT` are always about one revision, and `KEEP` only about the current one. A decision, its effects, the author's notice and an audit row are written in one transaction.
8. **Restrictions.** Append-only grants and revokes for `POSTING` and `COMMENTING`. Whether a grant is active is worked out when the customer acts, so it ends by itself without a cleanup job.
9. **Notifications.** `COMMUNITY_REPLY` (who replied, never the text) and `CONTENT_MODERATED` (held, hidden, removed, restored, warned, restricted), policy `SIM-NOTIF-3`.

## 2. Commits and changed files

### 1. `c9e5069` Add community keys, indexes and notification types to the schema

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `database_template/tools/build_schema.py` | changed | 2 | 0 | A patch can add `uniques=[...]` to an existing table ("Added unique key: …" in the changelog) |
| `database_template/tools/changes_v11.py` | changed | 18 | 7 | Indexes on `community_post` (feed, replies, author), `profile_relation`, `post_reaction`, `content_report`, `moderation_action`, `automated_content_flag`, `user_restriction_event`; uniques `(reporter_user_id, post_revision_id)` and `(revokes_event_id)` |
| `database_template/tools/seed_v11.py` | changed | 6 | 2 | Types 10 `COMMUNITY_REPLY` (optional; in-app, push) and 11 `CONTENT_MODERATED` (required; in-app, e-mail), `SIM-NOTIF-3` |
| `database_template/db/01-ddl.sql`, `db/02a-reference.sql`, `tools/pg/*`, `tools/schema_v11.json`, `docs/data-dictionary.md`, `docs/erd-v1.1/*` | regenerated | 291 | 55 | Output of the generator: 116 tables, 211 FKs, 0 errors |
| `database_template/README.md` | changed | 34 | 5 | Row counts (57,851; 5,895 reference-only), the eleven objects and what each is for, the TEST check (Indonesian) |

### 2. `8ad2cc3` Add notifications for community replies and moderation decisions

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/notification/notification.rules.js` | changed | 37 | 0 | `COMMUNITY_REPLY` and `CONTENT_MODERATED` templates; `MODERATION_TEXT` per outcome in Indonesian and English |
| `backend/src/modules/notification/notification.repository.js` | changed | 34 | 0 | `replyFacts`, `moderationFacts` |
| `backend/src/modules/notification/notification.service.js` | changed | 13 | 0 | Events `community.replied` (skipped unless published and not a self-reply; link `/posts/<parent>`) and `community.moderated` |

### 3. `304a51b` Add community posts with revisions, screening and moderation

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/community/community.rules.js` | new | 67 | 0 | `cleanText`, `utf8Bytes`, handle pattern and reserved words, `canView`, `authorCanEdit`, limits |
| `backend/src/modules/community/community.repository.js` | new | 453 | 0 | Profiles, relations, topics and stocks, posts and revisions (DRAFT post, revision 1, then the current revision: the two tables point at each other), feed and replies with block filtering, reactions (`MERGE`) |
| `backend/src/modules/community/community.service.js` | new | 418 | 0 | Profile, relation, reading and writing rules; the write order switch → restrictions → hourly limit → insert → screen |
| `backend/src/modules/community/community.routes.js` | new | 197 | 0 | 19 routes with zod checks in characters and bytes |
| `backend/src/modules/moderation/moderation.rules.js` | new | 151 | 0 | Detectors (`D1-2026.12`), `shouldHold`, `activeRestrictions`, `blockingScopes`, `planDecision` |
| `backend/src/modules/moderation/moderation.repository.js` | new | 321 | 0 | Flags, actions, reports, the queue (held first, then the longest waiting), revision detail, restriction events |
| `backend/src/modules/moderation/moderation.service.js` | new | 353 | 0 | `screenRevision`, `assertMayWrite`, `report`, `listQueue`, `getRevision`, `decide`, grant and revoke, outbox and audit |
| `backend/src/modules/moderation/moderation.routes.js` | new | 93 | 0 | 6 staff routes, `MODERATOR` only |
| `backend/src/services.js`, `backend/src/app.js` | changed | 21 | 0 | Wiring and the two routers |

### 4. `737ef73` Test community and moderation rules, routes and Oracle flows

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/test/unit/community.test.js` | new | 139 | 0 | 15 tests, see section 3 |
| `backend/test/api/resources.test.js` | changed | 47 | 0 | 401s, 400s for bad posts, replies, reactions and reports; `ADMIN` alone gets `ROLE_REQUIRED` |
| `backend/test/integration/community.test.js` | new | 315 | 0 | New suite of 7 tests, see section 3 |

### 5. `fff4947` Document slice D1 and bump the version to 0.8.0

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/docs/openapi.yaml` | changed | 732 | 3 | Tags `Community` and `Moderation`; parameters `Handle`, `PostId`, `PostRevisionId`, `UserId`; 11 schemas; 25 operations; version 0.8.0 |
| `backend/README.md` | changed | 116 | 2 | D1 summary, folders, section 6h, endpoints, tests, known limits |
| `README.md` | changed | 3 | 3 | Test counts; this log |
| `backend/package.json`, `backend/package-lock.json` | changed | 4 | 4 | Version 0.8.0 |

## 3. Acceptance cases covered

| Case | Where | What is proven |
| --- | --- | --- |
| Safe rendering | unit + `community.test.js` | `<script>alert(1)</script>` is saved and returned as typed (post and revision list), with `textFormat: "PLAIN"`; a bidirectional override, a zero-width space and a NUL are removed, while the zero-width joiner inside an emoji stays; text empty after cleaning is refused; an emoji counts as 4 bytes |
| Revisions and concurrent edits | `community.test.js` | Two edits from revision 1 at the same time: one 200, one `409 REVISION_CONFLICT` with the current number; both revisions readable; topics kept when an edit leaves them out |
| Revision-specific moderation | `community.test.js` | A report names the revision; a report id from another revision is refused (`400 REPORT_NOT_ON_REVISION`); `KEEP` on an old revision gives `409 REVISION_NOT_CURRENT`, then works on the current one; `HIDE` closes the open reports of both revisions |
| Automated hold | unit + `community.test.js` | A guaranteed-profit post is `HELD_FOR_REVIEW` with its flag (phrase only) and a SYSTEM `HIDE` under `SIM-MOD-1.0`; only the author sees it, with the reason; weak or partial-word hits do not hold |
| Audit and notices | `community.test.js` | One `MODERATION_DECISION` audit row without the post text; the author gets `CONTENT_MODERATED`; a reply gives `COMMUNITY_REPLY` without the reply text |
| Restrictions in time | unit + `community.test.js` | `RESTRICT` stops posting but not replying; an API with a clock 25 hours later lets the author post again without any job; a second revoke is refused; staff and `ACCOUNT_ACCESS` are refused |
| Privacy of profiles | `community.test.js` | The public profile has no user id, accounts or holdings; official-looking and taken handles are refused |
| Blocks | `community.test.js` | A block hides posts both ways in feeds and stops replies, reactions and follows (`403 BLOCKED`), and ends follows both ways |
| Abuse limits | `community.test.js` | 10 posts in an hour, then `429 TOO_MANY_POSTS`; `COMMUNITY_POSTING` off gives `503` while reading goes on |
| Role separation (guide 10.4) | API tests | Moderation needs `MODERATOR`; `ADMIN` alone gets `403 ROLE_REQUIRED` |
| Schema keys | ROLLBACK test on TEST | A second report by the same customer on the same revision, and a second revoke of the same grant, are refused with `ORA-00001` |

## 4. Verification (4 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | no problems |
| `npm test` | 182 unit and 64 API tests pass |
| `npm run test:integration` (`PASSSIJO_TEST`, rebuilt with the new schema and seed) | 88 of 88 pass (9 suites) |
| `npm run check:openapi` | 82 operations = 82 routes, passed |
| `PASSSIJO_TEST` objects | 116 tables, 57,851 rows, 211 FKs, 98 unique keys (was 96), 231 indexes (was 220), every index and object VALID, both new keys ENABLED and VALIDATED, 11 notification types |
| Generator | 116 tables, 211 FKs, 0 errors |
| `PASSSIJO_DEV` rebuild (`db:build`, `seed:dev`, `check:data`) | 116 tables, 57,851 rows, no ORA/SP2 errors, data check passed; the same object counts as TEST (98 unique keys, 231 indexes, all VALID), and the same two duplicates refused with `ORA-00001` (rolled back) |
| API and worker on `PASSSIJO_DEV`, with Mailpit | `sim.budi` posted "BNSA pasti naik … dijamin untung" with `<b>` in the title: `HELD_FOR_REVIEW`, the title returned as typed, a SYSTEM `HIDE`; `sim.sari` got 404. `sim.moderator` saw it first in the queue with its `SIM-GUARANTEE` flag, chose `KEEP` (published), then after Sari's report `HIDE` (404 for Sari, Budi still sees it with the reason). A second report gave `409 ALREADY_REPORTED`. Sari's reply gave `403 BLOCKED`, as expected: the seed has Budi blocking Sari. Budi got three `CONTENT_MODERATED` notices (being reviewed, visible again, hidden) and three e-mails in Mailpit with `[SIMULASI]` subjects. A clean post by Budi, replied to by `sim.rina`: `COMMUNITY_REPLY` "@rina_sim membalas postingan Anda", without the reply text, and the topic feed shows `replyCount` 1 |
| Secret scan | run directly before each commit: no findings |

No new dependency was added.

## 5. Problems met and how they were fixed

| Problem | Cause | Fix |
| --- | --- | --- |
| The generator stopped with a Python syntax error | An apostrophe inside a single-quoted `why` text | Reworded ("the posts of a profile") |
| `changes_v11.py` lost its CRLF line endings | `sed -i` rewrote the file with LF | Restored CRLF; later edits use a small script that keeps line endings |
| ESLint `no-irregular-whitespace` in `community.rules.js` | The file writer turned `​` and similar escapes into the real invisible characters | The regular expression line was written again with the escapes as text |
| `db:build:test` failed and the seed hung | Docker Desktop was not running | Started Docker Desktop, waited until `oracle-alp` was healthy, rebuilt |
| A held post gave `500` with `ORA-01861` | The outbox `availableAt` was passed as a JavaScript `Date` | `availableAt: toDbTimestamp(now)`, like the other outbox writers |
| `COMMUNITY_RESTRICTED` had no scope or end time | `forbidden()` does not take details | `new AppError(403, 'COMMUNITY_RESTRICTED', …, { scope, until })` |
| Two integration checks were wrong | One compared a meaningless id; edits sent `topics: []` instead of leaving them out | Removed the check; edits that keep tags now leave `topics` out |

## 6. Still to do by hand

- **Change the DEV secrets** (from B3, still open): the `PASSSIJO_DEV` password, `JWT_SECRET_HEX` and `DEV_DEMO_PASSWORD`.
- **Dev-tool advisories** (from C2): update ESLint and Jest dependencies in a separate change.
- **Open the D1 pull request** after review.

## 7. Left for later on purpose

- Attachments, uploads and research links (slice D2).
- Appeals of moderation decisions (a support case of category `APPEAL` and a superseding decision).
- Bookmarks, topic follows, profile badges set by staff, and authors deleting their own posts.
- `ACCOUNT_ACCESS` restrictions, which need a check at sign-in.
- A `COMMUNITY_REPLY` notice for a held reply that a moderator publishes later.
- A real classifier instead of phrase lists; the detector version is saved with every flag so results can be compared later.
