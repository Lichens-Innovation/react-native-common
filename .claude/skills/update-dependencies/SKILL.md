---
name: update-dependencies
description: Upgrade this repo's npm dependencies safely — align Expo SDK packages with `expo install`, dry-run ncu for the rest, apply minor/patch only, verify lint/typecheck/tests/build/CVE scan, shrink the CVE baseline, report the run. Use when the user asks to update dependencies, upgrade packages, bump deps, check for outdated packages, run ncu, or fix CVEs.
---

Upgrades every minor/patch-bumpable dependency in one pass, skips majors, then proves the upgrade didn't break anything before reporting. Never bump a major in this flow — log it for a separate, deliberate pass instead.

This is an Expo library: many packages are pinned by the Expo SDK, not by "latest on npm". Those go through `expo install`, everything else through ncu.

## Supported Expo SDK

The supported SDK is the major of the `expo` devDependency (e.g. `58.0.22` → SDK 58), and the `expo` peer floor (`>=58.0.0`) declares it to consumers. This flow stays inside that SDK; moving to a new SDK is its own project (`expo:expo-upgrade` skill).

The SDK's official versions live in `node_modules/expo/bundledNativeModules.json` (`expo install --check` compares against the latest patch of the same SDK). It covers more than the `expo-*` family: `react`, `react-dom`, `react-native`, `react-native-web`, most native `react-native-*` modules, `@react-native-community/*` (datetimepicker, slider, netinfo…), `@sentry/react-native`, and others.

- Exact pin (`9.2.1`) or tilde (`~5.10.1`): SDK-managed. ncu would push it past that range (e.g. `5.10.1 → 5.11.0`) even on a "safe" minor.
- Absent (e.g. `react-native-mmkv`, `react-native-zeroconf`, third-party `expo-speech-recognition`): ncu-managed, normal minor/patch rules. Keep third-party `expo-*` on `expo install` anyway, it picks the SDK-matching release.

## 0. Pre-flight CVE scan

Before changing anything, scan the untouched tree:

```bash
bun run security:check >/tmp/security-before.txt 2>&1; echo $?
```

Advisories get published against versions already in `bun.lock`, so `main` can fail without any change (the weekly `security-scan` workflow catches most of these first). Non-zero exit → these findings are _pre-existing_: fix them with [`cve-triage.md`](cve-triage.md) in their own commit before upgrading, or stop and ask the user. Otherwise the pre-commit hook blocks the upgrade commit on findings the upgrade didn't cause, and two unrelated changes end up mixed.

Done when: `security:check` exits 0 on the untouched tree, or the user decided how to handle the pre-existing findings.

## 1. Classify

```bash
bun run classify:deps
```

`scripts/classify-deps.js` runs `expo install --check` and ncu, then prints four sets and the commands that apply them:

- **SDK upgrade**: the SDK expects a newer version, plus third-party `expo-*` packages ncu found newer. Applied with `expo install`.
- **SDK ahead**: installed is newer than the SDK expects (e.g. `react` `19.3.1` vs `19.3.0`). Leave as is and report; downgrading is the user's call.
- **Safe**: not SDK-managed, leftmost non-zero version segment unchanged (`0.17.6 → 0.17.7` is safe, `0.13 → 0.14` is major). Applied with ncu by name.
- **Major**: everything else ncu found, plus `bun` (CI reads `packageManager` via `bun-version-file`, so it ships separately). Skip.

SDK-managed packages never go through ncu, aligned or not.

Done when: the script's output is in hand.

## 2. Apply

Run the `## Apply` commands the script printed, then `bun install`. They name packages explicitly, so rerunning after a partial failure is safe.

- Never run `expo install --fix`: it also downgrades the **SDK ahead** set. Name the upgrade packages explicitly.
- `expo install` can exit non-zero after installing everything, when it asks to add config plugins it cannot write. Judge success by `git diff package.json` and a clean `bunx expo install --check`, not by its exit code.
- `expo install` creates an `app.json` listing config plugins. This library has no app config, so delete it.
- `expo install` may write `^`/`~` ranges. `.npmrc` sets `save-exact=true` and `lint:package` enforces exact versions (only `@babel/core` is exempt), so strip any range it added before continuing.
- `@lichens-innovation/ts-common` must end at the latest published version — this repo often adopts new ts-common APIs right after they ship.
- ncu does not touch `peerDependencies` by default; leave them. Peer floors (`>=`) only move when this repo's code starts requiring a newer API, which is a feature change, not an upgrade.

Done when: `bun install` exits 0 and `git diff package.json` shows no range prefix except on `@babel/core`.

## 3. Verify

```bash
rtk proxy bun run verify >/tmp/verify.txt 2>&1; echo $?
bun run security:check >/tmp/security.txt 2>&1; echo $?
```

`verify` is the same chain CI and the pre-push hook run, so green here means green there. Redirect to a file and read the exit code: the shell is zsh, so piping into `tail` masks failures. `rtk proxy` keeps the RTK hook from rewriting `tsc` output.

- `prettier` in the applied set → a `format:check` failure on previously-clean files is expected on new rules. Run `bun run format`, then confirm the diff only touches the files flagged — a wider diff means something else broke.
- `security:check` fails → follow [`cve-triage.md`](cve-triage.md).
- Any other failure: trivial fix (type signature, import path) → apply and continue. Real API break → stop, report, never downgrade unilaterally to route around it.

Done when: `verify` and `security:check` both exit 0.

## 3b. Shrink the CVE baseline

`--ratchet` only fails on findings above `.cve-lite/baseline.json`; it never prunes entries an upgrade fixed. Stale entries are dangerous: if a fixed advisory comes back later, it is already accepted and passes silently. After a green `security:check`:

```bash
bun run security:baseline:refresh
```

`scripts/refresh-cve-baseline.js` regenerates the baseline, compares per `name@version advisoryId` (a package gaining an advisory is one added line, not a removed + re-added finding), prettier-formats it, and restores the old file when only `createdAt` changed.

- `Added` empty → keep, report the removed lines.
- `Added` not empty → step 3 was green, so these are below the `high` gate or findings the user accepted ([`cve-triage.md`](cve-triage.md) step 4). Keep and list each in the report.
- Rerun `bun run security:check`: must exit 0.

Undo: `git checkout .cve-lite/baseline.json`.

Done when: the baseline has no entries the scan no longer reports, and `security:check` exits 0.

## 4. Report

Rank skipped majors by adoption risk:

- Lowest: tooling-only devDeps with no import in `src/` (commitlint, semantic-release plugins, husky, rimraf, cpx, npm-package-json-lint).
- Medium: build/lint/test toolchain (`eslint` + `eslint-config-universe` + `@typescript-eslint/*` move together, `tsup`, `vitest`/`vite`/`jsdom`, `@babel/*`).
- Highest: runtime `dependencies` imported across `src/` (`mobx` family, `react-hook-form`, `date-fns`/`date-fns-tz`, `immer`, `@legendapp/list`, `fast-xml-parser`), peer libraries whose API the components wrap (`@rjsf/*`, `@tanstack/react-query`, `i18next`/`react-i18next`, `react-native-paper`, `@gorhom/bottom-sheet`), `typescript` (must stay compatible with `@typescript-eslint/*` and Expo's `tsconfig.base`), and the Expo SDK itself — a new SDK is its own project (`expo:expo-upgrade` skill), and bumps the peer floors consumers must meet.

Grep `src/` for each major's import count to back the ranking.

Report to the user: pre-flight findings and how they were handled, what upgraded (SDK-aligned vs ncu), SDK-ahead packages left in place (installed vs expected), majors skipped with risk ranking, CVE findings removed from / added to the baseline, anything hit plus the fix applied, verification result.

Done when: the user has the summary.

## 5. Commit (only if the user asks)

Releases are cut by semantic-release on push to `main`, so the commit type decides whether a version ships. The pre-commit hook re-runs typecheck, `lint:package` and `security:check` when `package.json`/`bun.lock` are staged. Commit a shrunk `.cve-lite/baseline.json` in the same commit as the upgrade that fixed those findings.

If the hook fails on `security:check`, never commit with `--no-verify`: CI runs the same check. Triage with [`cve-triage.md`](cve-triage.md); accepting a finding into the baseline is the user's decision.

- `chore(deps): bump minor/patch deps` — only `devDependencies` changed. Most libraries here are devDeps + peers, so bumping them doesn't change what consumers install: no release.
- `fix(deps): ...` — a package in `dependencies` changed (e.g. `@lichens-innovation/ts-common`), so consumers should get a new version.

## Seeing every CVE (bypassing the baseline)

| Command                      | Baseline | Fails on          | Use                                                    |
| ---------------------------- | -------- | ----------------- | ------------------------------------------------------ |
| `bun run security:check`     | applied  | new high/critical | gate (pre-commit, CI, weekly `security-scan` workflow) |
| `bun run security:check:all` | none     | any severity      | full picture incl. accepted findings and low/moderate  |

`security:check:all` is `bun audit`: cve-lite-cli always loads the baseline (`--all` only widens its table), so the baseline-free view comes from bun's own audit of `bun.lock` (GitHub advisory database). Its exit code is 1 while any finding remains, accepted or not. Narrow with `--audit-level=high` or `--prod`; `bun audit fix --dry-run` previews in-range fixes.
