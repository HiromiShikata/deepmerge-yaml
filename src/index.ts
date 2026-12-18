import * as yaml from 'js-yaml';
import deepmerge from 'deepmerge';

const MAX_EXPANDED_NODES = 1000000;

function countExpandedNodes(input: unknown): number {
  const memoizedCounts = new Map<object, number>();
  const currentPath = new Set<object>();
  const frames: Array<{
    value: unknown;
    state: 'enter' | 'children';
    children?: unknown[];
    childIndex?: number;
    total?: number;
  }> = [{ value: input, state: 'enter' }];

  const addCount = (count: number, parent: { total?: number }): void => {
    parent.total = (parent.total ?? 0) + count;
    if (parent.total > MAX_EXPANDED_NODES) {
      throw new Error(
        `YAML alias expansion exceeds the limit of ${MAX_EXPANDED_NODES} nodes`,
      );
    }
  };

  let result = 0;
  while (frames.length > 0) {
    const frame = frames[frames.length - 1];
    if (frame.state === 'enter') {
      if (typeof frame.value !== 'object' || frame.value === null) {
        frames.pop();
        if (frames.length === 0) {
          result = 1;
        } else {
          addCount(1, frames[frames.length - 1]);
        }
        continue;
      }

      const objectValue = frame.value as object;
      const memoizedCount = memoizedCounts.get(objectValue);
      if (memoizedCount !== undefined) {
        frames.pop();
        if (frames.length === 0) {
          result = memoizedCount;
        } else {
          addCount(memoizedCount, frames[frames.length - 1]);
        }
        continue;
      }
      if (currentPath.has(objectValue)) {
        throw new Error(
          `YAML alias expansion exceeds the limit of ${MAX_EXPANDED_NODES} nodes`,
        );
      }

      currentPath.add(objectValue);
      frame.state = 'children';
      frame.children = Array.isArray(frame.value)
        ? frame.value
        : Object.values(frame.value as Record<string, unknown>);
      frame.childIndex = 0;
      frame.total = 1;
      continue;
    }

    if (frame.childIndex! < frame.children!.length) {
      frames.push({
        value: frame.children![frame.childIndex!],
        state: 'enter',
      });
      frame.childIndex! += 1;
      continue;
    }

    const objectValue = frame.value as object;
    const total = frame.total!;
    memoizedCounts.set(objectValue, total);
    currentPath.delete(objectValue);
    frames.pop();
    if (frames.length === 0) {
      result = total;
    } else {
      addCount(total, frames[frames.length - 1]);
    }
  }

  return result;
}

export function deepmergeYaml(a: string, b: string) {
  const loadedA = yaml.load(a) as any;
  countExpandedNodes(loadedA);
  const loadedB = yaml.load(b) as any;
  countExpandedNodes(loadedB);
  return yaml.dump(deepmerge(loadedA, loadedB));
}
