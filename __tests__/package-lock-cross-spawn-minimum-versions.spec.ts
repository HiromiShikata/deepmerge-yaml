import * as fs from 'fs';
import * as path from 'path';

const packageLockPath = path.resolve(__dirname, '../package-lock.json');

type LockPackage = { version?: string };
type PackageLock = { packages: Record<string, LockPackage> };

const parseVersion = (version: string): [number, number, number] => {
  const [major, minor, patch] = version.split('.').map((part) => Number(part));
  return [major, minor, patch];
};

const isAtLeast = (
  version: [number, number, number],
  minimum: [number, number, number],
): boolean => {
  for (let index = 0; index < 3; index += 1) {
    if (version[index] !== minimum[index]) {
      return version[index] > minimum[index];
    }
  }
  return true;
};

test('every cross-spawn copy in package-lock.json is at least 7.1.1', () => {
  const lock = JSON.parse(
    fs.readFileSync(packageLockPath, 'utf8'),
  ) as PackageLock;
  const copies = Object.entries(lock.packages).filter(
    ([key]) =>
      key === 'node_modules/cross-spawn' ||
      key.endsWith('/node_modules/cross-spawn'),
  );

  expect(copies.length).toBeGreaterThan(0);
  const belowMinimum = copies
    .filter(([, pkg]) => !isAtLeast(parseVersion(pkg.version ?? ''), [7, 1, 1]))
    .map(([key, pkg]) => `${key}@${pkg.version}`);
  expect(belowMinimum).toEqual([]);
});
