import { deepmergeYaml } from '../src';

const createAliasChain = (
  levelCount: number,
  aliasesPerLevel: number,
): string => {
  const lines = ['root: &level0 [value]'];

  for (let level = 1; level <= levelCount; level += 1) {
    const previousAnchor = `level${level - 1}`;
    const aliases = Array.from(
      { length: aliasesPerLevel },
      () => `*${previousAnchor}`,
    );
    lines.push(`level${level}: &level${level} [${aliases.join(', ')}]`);
  }

  return lines.join('\n');
};

test('rejects alias expansion beyond one million nodes', () => {
  const input = createAliasChain(2, 1000);

  expect(() => deepmergeYaml(input, '{}')).toThrow(
    /alias.*1000000|1000000.*alias/i,
  );
});

test('rejects recursive aliases', () => {
  expect(() => deepmergeYaml('a: &x [*x]', '{}')).toThrow(
    /alias.*1000000|1000000.*alias/i,
  );
});

test('preserves output for small alias and plain YAML inputs', () => {
  const sharedMappingInput = `defaults: &defaults
  enabled: true
  retries: 2
first: *defaults
second: *defaults`;
  const plainInput = `enabled: true
retries: 2`;

  expect(deepmergeYaml(sharedMappingInput, '{}')).toBe(
    'defaults:\n  enabled: true\n  retries: 2\nfirst:\n  enabled: true\n  retries: 2\nsecond:\n  enabled: true\n  retries: 2\n',
  );
  expect(deepmergeYaml(plainInput, '{}')).toBe('enabled: true\nretries: 2\n');
});
