#!/usr/bin/env node
const { spawnSync } = require('node:child_process');
const path = require('node:path');

/**
 * Sorts every outdated dependency into the four sets of the update-dependencies skill
 * and prints the commands that apply the safe part:
 * - SDK upgrade: Expo SDK expects a newer version (applied with `expo install`)
 * - SDK ahead: installed version is newer than the SDK expects (left as is)
 * - Safe: not SDK-managed, leftmost version segment unchanged (applied with ncu)
 * - Major: not SDK-managed, leftmost version segment changed (skipped)
 *
 * Usage: node scripts/classify-deps.js
 */

const ROOT = path.resolve(__dirname, '..');
const pkg = require(path.join(ROOT, 'package.json'));
const bundled = require(path.join(ROOT, 'node_modules/expo/bundledNativeModules.json'));

const EXPO_CHECK_LINE = /^\s+(.+)@(\S+) - expected version: (\S+)$/u;

const run = (args) => spawnSync('bunx', args, { cwd: ROOT, encoding: 'utf8' });

const parseVersion = (range) =>
  range
    .replace(/^[~^>=<\s]+/u, '')
    .split('-')[0]
    .split('.')
    .map(Number);

const compareVersions = (a, b) => {
  const [left, right] = [parseVersion(a), parseVersion(b)];
  for (let i = 0; i < 3; i++) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
};

// Leftmost non-zero segment: 1.2.3 -> "1", 0.17.6 -> "0.17", 0.0.4 -> "0.0.4"
const leftmostSegment = (range) => {
  const parts = parseVersion(range);
  const index = parts.findIndex((part) => part !== 0);
  return parts.slice(0, index === -1 ? parts.length : index + 1).join('.');
};

const isSdkManaged = (name) => name in bundled || name === 'expo' || name.startsWith('expo-');

const installedVersionOf = (name) => {
  if (name === 'bun') return pkg.packageManager?.split('@')[1];
  return pkg.dependencies?.[name] ?? pkg.devDependencies?.[name];
};

const readExpoCheck = () => {
  const { stdout, stderr } = run(['expo', 'install', '--check']);
  return `${stdout}\n${stderr}`
    .split('\n')
    .map((line) => line.match(EXPO_CHECK_LINE))
    .filter(Boolean)
    .map(([, name, installed, expected]) => ({ name, installed, expected }));
};

const readNcu = () => {
  const { stdout, status } = run(['npm-check-updates', '--jsonUpgraded']);
  if (status !== 0) throw new Error(`npm-check-updates failed:\n${stdout}`);
  return Object.entries(JSON.parse(stdout)).map(([name, latest]) => ({
    name,
    installed: installedVersionOf(name),
    latest,
  }));
};

const classify = () => {
  const sdkUpgrade = [];
  const sdkAhead = [];
  for (const entry of readExpoCheck()) {
    if (compareVersions(entry.expected, entry.installed) > 0) sdkUpgrade.push(entry);
    else sdkAhead.push(entry);
  }

  const safe = [];
  const major = [];
  for (const entry of readNcu()) {
    const alreadyListed = sdkUpgrade.some(({ name }) => name === entry.name);
    // Third-party expo-* packages are absent from bundledNativeModules.json: `expo install` picks the SDK-matching release
    if (entry.name.startsWith('expo-') && !(entry.name in bundled) && !alreadyListed) {
      sdkUpgrade.push({ name: entry.name, installed: entry.installed, expected: '(SDK-matching release)' });
      continue;
    }
    if (isSdkManaged(entry.name)) continue;
    // bun ships separately: CI reads it from packageManager through bun-version-file
    const isMajor = entry.name === 'bun' || leftmostSegment(entry.installed) !== leftmostSegment(entry.latest);
    (isMajor ? major : safe).push(entry);
  }

  return { sdkUpgrade, sdkAhead, safe, major };
};

const printSet = (title, entries, format) => {
  console.log(`\n## ${title} (${entries.length})`);
  entries.forEach((entry) => console.log(`  ${format(entry)}`));
};

const main = () => {
  const { sdkUpgrade, sdkAhead, safe, major } = classify();

  printSet('SDK upgrade', sdkUpgrade, (e) => `${e.name} ${e.installed} -> ${e.expected}`);
  printSet('SDK ahead (leave, report)', sdkAhead, (e) => `${e.name} installed ${e.installed}, expected ${e.expected}`);
  printSet('Safe', safe, (e) => `${e.name} ${e.installed} -> ${e.latest}`);
  printSet('Major (skip, report)', major, (e) => `${e.name} ${e.installed} -> ${e.latest}`);

  console.log('\n## Apply');
  if (sdkUpgrade.length > 0) console.log(`bunx expo install ${sdkUpgrade.map(({ name }) => name).join(' ')}`);
  if (safe.length > 0) console.log(`bunx npm-check-updates -u ${safe.map(({ name }) => name).join(' ')}`);
  if (sdkUpgrade.length + safe.length === 0) console.log('Nothing to apply.');
};

main();
