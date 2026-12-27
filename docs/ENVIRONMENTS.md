# Environments

Recover runs on two Proxmox LXCs. This file is the only place that records
which is which; the repository otherwise cannot see either.

|             | dev                                                    | prod                                                              |
| ----------- | ------------------------------------------------------ | ----------------------------------------------------------------- |
| Host        | `devbox`, 10.0.10.50                                   | `prod`, 10.0.10.100                                               |
| Reached by  | you are on it                                          | `ssh PROD` from devbox                                            |
| App         | `npm run dev` on :3000, RC soak on :3100               | container on :3000                                                |
| Postgres    | `recover-db-1`, 127.0.0.1:5434                         | `recover-db-1`, 127.0.0.1:5434                                    |
| Stack file  | `/home/bart/projects/recover/docker-compose.yml` (git) | `/opt/stacks/recover/docker-compose.yml` (Portainer, **not** git) |
| Ingress     | none                                                   | cloudflared tunnel, **and** `0.0.0.0:3000` on the LAN             |
| Auto-update | none                                                   | watchtower, scope `recover`, 300s poll, follows `:latest`         |
| Connectors  | **none, by rule**                                      | Strava                                                            |

## The rule about dev's credentials

**Dev never holds real connector credentials.** No Strava, Whoop, Withings or
Google client secrets in devbox's `.env`, ever.

This matters most once prod dumps are restored here. Dev's `ENCRYPTION_KEY`
differs from prod's, so connector tokens restored from a prod dump cannot be
decrypted on dev — connectors appear broken here, and that is correct. It is
what guarantees a dev instance can never sync against the athlete's real Strava
account. Do not "fix" it by copying prod's key.

## Rollback target

Prod's running image digest, recorded whenever it changes:

| Date       | Version  | Digest                                                                    | Soaked?                             |
| ---------- | -------- | ------------------------------------------------------------------------- | ----------------------------------- |
| 2026-12-27 | v0.144.0 | `sha256:f2b7ac0354315df9d391db6edc80929afc9cc39266105568c50edf1b07344d6a` | **yes**                             |
| 2026-12-26 | v0.143.0 | `sha256:40523a52c3bf0a18c0051704c8d9ba4f9475d9ae07b6e16669378fdd819272b8` | **yes**                             |
| 2026-11-01 | v0.142.0 | `sha256:8dffcfed25a1dd50df8dfc49588041d049194d5689819fab618001ba9592394e` | **yes**                             |
| 2026-10-30 | v0.141.0 | `sha256:bef909e98ae16be5e0ff43a37fc6040be464e60b37ab15b21a4caf8f163a3c52` | **yes**                             |
| 2026-10-28 | v0.140.3 | `sha256:9618941cfba0e5c1b3552ac91be2a53304e992ebf2d795701c42c19e49ddb193` | **yes**                             |
| 2026-10-28 | v0.140.1 | `sha256:e534bdbb20861d2ec98134fa3493121ad6165cf79d61a73974f034aa14b41d75` | **yes**                             |
| 2026-09-07 | v0.140.0 | `sha256:422942f1fb6c2e2522543b18de9644d39f1a9be28415f2b8444d41d97996e3db` | **yes**                             |
| 2026-09-05 | v0.139.0 | `sha256:7f9544e1b48ad853905fefeb4ff731b29d163af84978a9b2eb86e100812f71ed` | **yes**                             |
| 2026-09-04 | v0.138.0 | `sha256:b4b0e45e50c1dd1bcdbb95b72f42b43afc1f8ff79258d8c342ccfb85fe6578e5` | **yes**                             |
| 2026-09-04 | v0.137.0 | `sha256:18d921a3214c7008681a38b85f6569956530689d0cd30548bff1b7fd637c1ac2` | **yes**                             |
| 2026-09-03 | v0.136.0 | `sha256:4a342bafa918f2aba71e9b08ecf602126ff2f058f9f1ca26e85ef8b1b7b647fe` | **yes**                             |
| 2026-09-03 | v0.135.0 | `sha256:a532eaf821829d1b5fc035cd75f0c4fa6133772afed5b4382e2756b2fa5dee4e` | **yes**                             |
| 2026-09-03 | v0.134.0 | `sha256:4d458a59140b667834c019bed40641b74bbefc059771c6e22ab817eebbe043ff` | **yes**                             |
| 2026-09-02 | v0.133.0 | `sha256:139912f510ee4fb2775f5e134e827b006597baa795c9b230ca7e86964675e266` | **yes**                             |
| 2026-09-02 | v0.130.0 | `sha256:eb43dfc71ec149255d3a6967f24bff6e1e696ec0f2317a2b52e2f7ce03418bef` | **yes**                             |
| 2026-09-02 | v0.129.0 | `sha256:2f5947d26658123ee4691e1a43a01b0b551b05cd735071f10d1868259c6f9af7` | **yes**                             |
| 2026-09-01 | v0.127.0 | `sha256:0000ad83bcd1a7432cf20d67880983018429e393a4fff620671a9435116a58d6` | **yes**                             |
| 2026-09-01 | v0.126.0 | `sha256:278c868f5f728902f31bba55859c8a277ce56fcbf62f8bd12edf91994217cd18` | **yes**                             |
| 2026-08-31 | v0.125.0 | `sha256:8bbe971d30192c4207ad441a256d60c57cc89cb7966a6442bf9bc7c4a3818619` | **yes**                             |
| 2026-08-30 | v0.124.0 | `sha256:7e46b7342e81a129b72a97b99941fc6b0c60642b9de9d29cac4b12d5ffd9e5a4` | **yes**                             |
| 2026-08-28 | v0.123.0 | `sha256:69c1a8ae8dbeb1bc00974c5811902cecc9fa9f45c0334dbc7b1b1b8ff4913831` | **yes**                             |
| 2026-08-27 | v0.122.0 | `sha256:7112d0151d52f99f7cdbbecd5beaa6f52b5e2236e2b0909b7cfce9728cbfff21` | **yes**                             |
| 2026-08-26 | v0.121.0 | `sha256:ca8956dbc1e402ca33810bbcfd0d1dbd1041e33f75a8ffd59b360872ee10621b` | **yes**                             |
| 2026-08-26 | v0.120.0 | `sha256:68b56eaceb98f84bab7358d6f25543c347a69543147ed05129201f340d81ab48` | **yes**                             |
| 2026-08-24 | v0.119.0 | `sha256:9a82b62c83be062b461ebe6091f73aad1d10c499876e54f2d3fe0d6e30361c05` | **yes**                             |
| 2026-08-24 | v0.118.0 | `sha256:cea5b7143b46bd3283eef5ebec889dfc82bfeb27f289dbc692fe389630b919e2` | **yes**                             |
| 2026-08-20 | v0.116.0 | `sha256:e424e3d347d0eede407214642ad5cfa2d14c6c28f280b8d6296f26934af7b24d` | **yes**                             |
| 2026-08-20 | v0.115.0 | `sha256:e9427387e23f3db1e476022f2085e6c96540c914b2648f57e813990fc13d4753` | **yes**                             |
| 2026-08-20 | v0.114.0 | `sha256:69100f0e9a1efa6a67a62c0f96d2e63261f779f4e96b8b7150c26d9fdb24b1ab` | **yes**                             |
| 2026-08-19 | v0.113.0 | `sha256:651f366c6790fd90529a6814b392eb748fc996cf3f5b6d143a745c3ab5926443` | **yes**                             |
| 2026-08-19 | v0.112.0 | `sha256:510bdb3f42b5e2383d962a161d2786d165fa46366fbc62ef23b8cf6afdd17fd2` | **yes**                             |
| 2026-08-18 | v0.111.0 | `sha256:4395e18768e62671b3e9ffe9967ac3bd1ade0412ef17f954a7a37374a96ae3f8` | **yes**                             |
| 2026-08-17 | v0.106.0 | `sha256:2ed296b142bb3e3fd73d057296f3f7b896c7ff168d992e5f270d940997f52032` | **yes**                             |
| 2026-08-17 | v0.105.1 | `sha256:4f2abdc0124e139a776fe4710027fa1591763a6a6efa249b134bb1d4809661a2` | **yes**                             |
| 2026-08-16 | v0.104.0 | `sha256:d7771b840f313a5ce0b2054983077712cf90ab6642cb85cf06c425082621cc6f` | **no** — see below                  |
| 2026-08-16 | v0.104.0 | `sha256:473fc46f763739d0c014a4eff869a0219c111de09c5ba4e240d49f5830c45413` | yes, but superseded within the hour |
| 2026-08-14 | v0.103.0 | `sha256:8c0b451ad7f752ff72d304e2de394cedd9417dac13584d1aca970fa62c42fbb2` | pre-gate                            |

**The gap is closed, and the method is worth keeping.** This table stopped at
v0.124.0 for nine releases. `promote.yml` emits a
`record this in docs/ENVIRONMENTS.md` notice on every run, naming the outgoing
digest as well as the incoming one, and nobody acted on it. Backfilled
2026-09-03 from the Promote run logs.

**Five releases shipped between v0.124.0 and v0.133.0, not eight.** v0.128.0,
v0.131.0 and v0.132.0 have no release page and no Promote run — their work was
consolidated into a later tag (CHANGELOG v0.133.0, "Three merged changes, one
tag"). A version number that never promoted has no digest to record, which is
why counting version numbers overstated the gap.

**The chain verifies itself, so these are recovered facts rather than
reconstructions.** Every notice reads `latest = <new> (was <old>)`, and each
`was` matches the previous run's `latest`: 7e46b734 → 8bbe971d → 278c868f →
0000ad83 → 2f5947d2 → eb43dfc7 → 139912f5, unbroken from v0.124.0 to v0.133.0.
Each row was paired to its release by timestamp — a Promote lands three to five
minutes before the release page it produces.

Every row reads soaked because `promote.yml` refuses to run without a
`capture_run` naming a passed Soak of that same candidate. An unsoaked digest
could not have reached `:latest` through it.

**Recording it costs one command at the right moment:**

```sh
gh run view <promote-run-id> --log \
  | grep -oE 'latest = sha256:[a-f0-9]+ \(was sha256:[a-f0-9]+\)'
```

**Rolling back from v0.113.0 is unconstrained,** and so is the step below it.
v0.113.0 lands on v0.112.0 (`510bdb3f`), and v0.112.0 lands on v0.111.0
(`4395e187`). Neither release added a file to `drizzle/`, so there are **zero
migrations** across all three and nothing about the schema has to be reasoned
about first.

**v0.111.0 carries five releases' worth of work, and that is worth knowing
before rolling back _past_ it.** v0.107.0, v0.108.0, v0.110.0 and v0.111.0 were
each tagged and given a GitHub release, but none built an image: `release.yml`
triggers on `v*-rc.*` only, and no RC preceded any of them, so `:latest` never
moved and prod ran v0.106.0 from 2026-08-17 until 2026-08-18. `v0.111.0-rc.1`
was the first RC since, so a rollback that goes past v0.111.0 lands on
**v0.106.0** — there is no intermediate digest to stop at. Safe in schema terms:
there are **zero migrations** between those two either.

**Do not roll back to `d7771b84`.** It is a rebuild of v0.104.0's commit that
the final `vX.Y.Z` tag produced _after_ `473fc46f` had been promoted,
discarding it — the defect v0.105.1 closed. It ran in production for roughly
twelve hours and nothing is known to be wrong with it, but nothing ever ran it
anywhere else either. `473fc46f` is the soaked build of that same commit and is
the correct v0.104.0 target.

To roll back, retag `:latest` to the previous row's digest — see
`docs/RELEASING.md`. **Read the migration caveat there first: rolling the image
back does not roll the schema back.**

Reading the running digest is fiddlier than it looks: `RepoDigests` is a
property of the image, not the container, so the container's image must be
resolved first.

```bash
ssh PROD 'docker image inspect $(docker inspect recover-app-1 --format "{{.Image}}") --format "{{index .RepoDigests 0}}"'
```

## The pre-release gate, proven 2026-08-16

`release.yml` tags images through `docker/metadata-action` with the `latest`
flavor left at its default `auto`, which excludes pre-releases. Verified
empirically rather than assumed, because prod's safety rests on it:

| Tag            | Digest after pushing `v0.104.0-rc.0` |
| -------------- | ------------------------------------ |
| `0.104.0-rc.0` | `sha256:51661bb9…` — newly published |
| `latest`       | `sha256:8c0b451a…` — **unchanged**   |
| `0.104`        | **does not exist**                   |

Both the `latest` flavor **and** the `{{major}}.{{minor}}` pattern are skipped
for a pre-release, so an RC publishes under exactly one tag and no floating tag
moves. `:latest` is the only tag prod's watchtower follows.

**Any `vX.Y.Z-rc.N` tag is therefore a staging build prod will not pick up.**
Re-verify this the first time it is relied on after any edit to `release.yml`;
`tests/release-gate.test.ts` guards the static half.

## The RC soak stack

`docker-compose.dev-rc.yml` runs a published release candidate on devbox the way
prod runs a release — same base compose file, same entrypoint, same
`scripts/migrate.mjs` at boot.

```bash
docker compose -p recover-rc --env-file .env.rc \
  -f docker-compose.yml -f docker-compose.dev-rc.yml up -d db app

docker compose -p recover-rc --env-file .env.rc \
  -f docker-compose.yml -f docker-compose.dev-rc.yml down -v   # incl. volumes
```

**The project name is not optional.** Without `-p recover-rc` these commands
recreate `recover-db-1` — the seeded database
`docs/axe-baseline-2026-08-11-seeded.md` is measured against — and the baseline
quietly stops being comparable.

It needs an untracked `.env.rc` beside it (`.env*` is gitignored), holding
`POSTGRES_PASSWORD`, `ENCRYPTION_KEY` (a throwaway, **never** prod's),
`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=http://localhost:3100`,
`TRUSTED_ORIGINS`, `OWNER_EMAIL`, `OWNER_PASSWORD`, `TZ`. No connector
credentials. Generate the two secrets rather than inventing them —
`BETTER_AUTH_SECRET` must be ≥32 characters and `ENCRYPTION_KEY` exactly 64 hex,
and the app's env-validation refuses to boot otherwise:

```bash
openssl rand -base64 32   # BETTER_AUTH_SECRET
openssl rand -hex 32      # ENCRYPTION_KEY
```

After first boot it needs data, and **`npm run db:seed` is not enough** — it only
creates the owner account, which the app has already done at boot, so it reports
"already exists — nothing to do" and the owner has no training data at all. A
soak seeded that way cannot run `verify:surfaces`, which signs in as the owner
(it must: `/admin` is one of the captured surfaces and redirects every other
role).

Copy the dev box's seeded database instead. That gives the owner real data and
keeps the axe numbers comparable to `docs/axe-baseline-2026-08-11-seeded.md`,
which is the reason for seeding in the first place:

```bash
docker exec recover-db-1 pg_dump -U recover -Fc recover > /tmp/dev-seeded.dump
docker exec -i recover-rc-db-1 psql -U recover -d recover \
  -c "drop schema public cascade; create schema public;"
docker exec -i recover-rc-db-1 pg_restore -U recover -d recover < /tmp/dev-seeded.dump
docker restart recover-rc-app-1
```

Sign in with **devbox's** `OWNER_PASSWORD` from `.env` afterwards, not the one in
`.env.rc` — the restore replaces the account the RC app seeded:

```bash
set -a; . ./.env; set +a
SCREENSHOT_BASE_URL=http://localhost:3100 npm run verify:surfaces -- <slice>
```

**3100 is the RELEASE-CANDIDATE target, and only that.** It serves a released
image, so a slice still in progress must capture a dev server instead (3200) or
it measures the last release and reports no change — see CONTRIBUTING.md.

**~~Known gap~~ — CLOSED in v0.108.0.** This said `coach-thread` could not be
captured on a seeded database at all: `scripts/seed-demo.ts` gives its six chat
threads to `demo@recover.local` while the capture signs in as the owner, so
`a[data-chat-thread]` never appeared and those four captures failed. The cause
was that the seed left `demo@recover.local` as a `member` and some other
account was the owner. v0.108.0 makes the seed give that user the `owner` role
at creation and on every reseed, so the account holding the threads is the
account the capture signs in as. All four `coach-thread` combos now capture
with no error.
Closing it needs the owner seeded with threads.

## Dumps and secrets on the dev box

`scripts/live-dump-sync.sh` (untracked, per `.gitignore`'s `scripts/live-*.sh`)
pulls prod's newest dump into the `recover-dev_backups` volume and prod's `.env`
into `~/recover-secrets/prod-env.gpg`, encrypted with the passphrase in
`~/.recover-backup-passphrase`. Nightly at 04:15 via cron, after prod's 03:30
rotate.

**A restore needs both halves.** The dump holds the rows; `ENCRYPTION_KEY` from
that `.env` is what makes the connector tokens inside them readable, and
`BETTER_AUTH_SECRET` goes with it. Restore one without the other and you get an
instance whose Strava/Whoop/intervals.icu credentials are permanently
unreadable. **Keep the passphrase somewhere that is neither box** — it is the
only thing that is not backed up by this process, by design.

The passphrase file sits on the same machine as the ciphertext, so this protects
the copy if it travels further, not devbox itself. That is a deliberate trade
for a sync that has to run unattended.

With the volume populated, both drills run here — this is what
`migration-drill.sh` Phase A was built for and could never do on this box:

```bash
RECOVER_BACKUP_VOLUME=recover-dev_backups scripts/restore-drill.sh
RECOVER_BACKUP_VOLUME=recover-dev_backups scripts/migration-drill.sh
```

### The restore is proven, not assumed

`scripts/live-restore-proof.sh` restores the newest dump into a scratch
Postgres, pulls one encrypted connector token out of it, and decrypts it with
the key from the encrypted `.env` — using the app's own `src/lib/crypto.ts`, so
it proves the real code path reads the real data. It prints PASS or FAIL and
nothing else about the secrets.

Verified in both directions on 2026-08-16: PASS with the real key, and FAIL
(exit 1) when the backed-up key was replaced with a random one. Re-run it
whenever the pair's shape changes — a new encrypted column, a key rotation.

## After a promotion

```bash
scripts/live-verify-deploy.sh sha256:<the digest promote.yml printed>
```

Untracked (`scripts/live-*.sh`). Exits non-zero unless prod is running exactly
that digest, its container reports `healthy`, and `/api/health` says
`status: ok`, `db: up` and a **non-null** `backupAgeS`.

The workflow cannot do this itself: it runs on GitHub's runners, which cannot
reach 10.0.10.100, so `promote.yml` can go green while prod sits on the old
image. Checked in both directions on 2026-08-16 — it passes on the running
digest and fails on a wrong one.

## Deploy drift — the guard on the gate itself

`scripts/live-drift-check.sh` (untracked, `scripts/live-*.sh`) runs every four
hours via cron and checks the one invariant the whole release gate exists to
protect: **prod runs a digest that was soaked on the dev box.**

That invariant broke **twice within 48 hours** of the gate being built, and
both times the only thing that noticed was a human comparing two digests by
eye — the final `vX.Y.Z` tag rebuilding the image and discarding the promoted
digest (v0.104.0), then a tag on an older commit resurrecting the old trigger
because GitHub runs the workflow file from the tagged ref. Every other property
in this project got a guard the moment it was understood; this one had none.

**It deliberately does not compare prod against `:latest`.** It cannot: in both
failures the rebuild moved `:latest` and prod _together_, so the two agreed
with each other while agreeing on an image nothing had ever run. The
expectation is instead an immutable record — `~/.recover-promoted`, written by
`scripts/live-verify-deploy.sh` at the moment a human verifies a promotion.

It also fails on a null `backupAgeS` (the freshness notify has stopped landing
again) and on a backup older than 48 hours (the dump itself has stopped).

```bash
scripts/live-drift-check.sh          # exit 0 = healthy, 1 = drift
cat ~/.recover-drift.log             # every run, appended
cat ~/RECOVER-DRIFT-ALERT            # exists only while something is wrong
```

The marker file is removed automatically once the state is good again, so its
presence always means "wrong right now" rather than "was wrong once".

**Known limitation, stated rather than papered over:** this alerts by writing
a file, a log line, and a non-zero exit. Nothing pushes to a phone. On a
single-owner instance that is proportionate — but it is the same shape as the
defect v0.105.0 fixed, an instrument nobody is looking at. Wire it to a real
channel before relying on it for anything busier.

Verified in both directions on 2026-08-17: OK against the real promoted digest,
and DRIFT (exit 1, marker written, both digests named) when the record was
replaced with the rebuilt digest from the v0.104.0 failure.

## Freezing deploys

```bash
ssh PROD 'docker stop recover-watchtower-1'    # prod stops following :latest
ssh PROD 'docker start recover-watchtower-1'   # resume
```

Do this before any experiment that pushes tags. Prod keeps serving while frozen;
it simply stops picking up new images.

## Running the test suite on a dev box

`docs/RELEASING.md` gives this for running what CI runs:

```bash
set -a; . ./.env; set +a; npx vitest run
```

**It writes to whatever database `.env` names.** The DB-gated suites create real
rows — on 2026-08-16 that run added seven `*@example.invalid` users to devbox's
seeded database, among them `test-coach-inbox-user` and
`test-coach-inbox-other-user`.

Those two names are the pair that appeared **in production** on 2026-07-27,
which `docs/archive/ROADMAP-through-v0.119.md` recorded as an unexplained
defect: "Something pointed a test run at production… deleting the rows removed
the evidence without removing the cause." The cause is this command, run on a box whose `.env` pointed at the
live database. On the two-box setup it is safe, because devbox's `.env` can only
reach devbox's Postgres — and that is now a property worth protecting rather
than a coincidence.

Clean the debris out afterwards; the seeded baseline should contain two users:

```sql
delete from users where email like '%@example.invalid';
```
