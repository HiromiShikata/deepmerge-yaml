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

test('every semver copy in package-lock.json meets its minimum version', () => {
  const lock = JSON.parse(
    fs.readFileSync(packageLockPath, 'utf8'),
  ) as PackageLock;
  const copies = Object.entries(lock.packages).filter(
    ([key]) =>
      key === 'node_modules/semver' || key.endsWith('/node_modules/semver'),
  );
  const minimumVersions: Record<number, [number, number, number]> = {
    5: [5, 7, 3],
    6: [6, 3, 2],
    7: [7, 8, 6],
  };

  expect(copies.length).toBeGreaterThan(0);
  const belowMinimum = copies
    .filter(([key, pkg]) => {
      const version = parseVersion(pkg.version ?? '');
      const minimum = minimumVersions[version[0]];
      return minimum !== undefined && !isAtLeast(version, minimum);
    })
    .map(([key, pkg]) => `${key}@${pkg.version}`);
  expect(belowMinimum).toEqual([]);
});
