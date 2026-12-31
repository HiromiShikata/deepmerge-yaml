import * as fs from 'fs';
import * as path from 'path';

const packageLockPath = path.resolve(__dirname, '../package-lock.json');

type LockPackage = { version?: string };
type PackageLock = { packages: Record<string, LockPackage> };

type Version = [number, number, number];

const parseVersion = (version: string): Version => {
  const [major, minor, patch] = version.split('.').map((part) => Number(part));
  return [major, minor, patch];
};

const isAtLeast = (version: Version, minimum: Version): boolean => {
  for (let index = 0; index < 3; index += 1) {
    if (version[index] !== minimum[index]) {
      return version[index] > minimum[index];
    }
  }
  return true;
};

test.each([
  {
    packageName: 'minimatch',
    vulnerableFrom: '7.0.0',
    patchedFrom: '11.0.1',
    advisory: 'GHSA-g3hv-75wg-m249',
  },
  {
    packageName: 'minimatch',
    vulnerableFrom: '11.0.8',
    patchedFrom: '11.0.10',
    advisory: 'GHSA-3924-r96c-gp9w',
  },
  {
    packageName: 'glob',
    vulnerableFrom: '9.0.0',
    patchedFrom: '14.0.2',
    advisory: 'GHSA-3g3m-2fjr-6pw4',
  },
  {
    packageName: 'minimatch',
    vulnerableFrom: '11.0.3',
    patchedFrom: '11.0.12',
    advisory: 'GHSA-49wm-jrhm-7jr8',
  },
  {
    packageName: 'glob',
    vulnerableFrom: '10.4.0',
    patchedFrom: '15.0.5',
    advisory: 'GHSA-ph72-6qx5-m2gq',
  },
])(
  'no $packageName copy in package-lock.json is in the $advisory vulnerable range outside the bundled npm package',
  ({ packageName, vulnerableFrom, patchedFrom }) => {
    const lock = JSON.parse(
      fs.readFileSync(packageLockPath, 'utf8'),
    ) as PackageLock;
    const copies = Object.entries(lock.packages).filter(
      ([key]) =>
        !key.startsWith('node_modules/npm/') &&
        (key === `node_modules/${packageName}` ||
          key.endsWith(`/node_modules/${packageName}`)),
    );

    expect(copies.length).toBeGreaterThan(0);
    const vulnerable = copies
      .filter(([, pkg]) => {
        const version = parseVersion(pkg.version ?? '');
        return (
          isAtLeast(version, parseVersion(vulnerableFrom)) &&
          !isAtLeast(version, parseVersion(patchedFrom))
        );
      })
      .map(([key, pkg]) => `${key}@${pkg.version}`);
    expect(vulnerable).toEqual([]);
  },
);
