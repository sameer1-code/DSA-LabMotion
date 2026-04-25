export const SORT_ALGORITHMS = {
  bubble: {
    label: 'Bubble',
    complexity: 'O(n²)',
    memory: 'O(1)',
    tone: 'Stable adjacent swaps',
  },
  insertion: {
    label: 'Insertion',
    complexity: 'O(n²)',
    memory: 'O(1)',
    tone: 'Adaptive in-place build',
  },
  selection: {
    label: 'Selection',
    complexity: 'O(n²)',
    memory: 'O(1)',
    tone: 'Minimum scan each pass',
  },
  quick: {
    label: 'Quick',
    complexity: 'O(n log n)',
    memory: 'O(log n)',
    tone: 'Partition and conquer',
  },
};

export function makeDataset(size = 44) {
  return Array.from({ length: size }, (_, index) => {
    const wave = Math.sin(index * 0.57) * 19 + Math.cos(index * 0.21) * 13;
    const jitter = Math.floor(Math.random() * 52);
    return Math.max(8, Math.min(100, Math.round(18 + wave + jitter)));
  });
}

export function shuffleValues(values) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildSortingRun(input, algorithm) {
  const values = [...input];
  const frames = [];
  const sorted = new Set();
  let comparisons = 0;
  let swaps = 0;
  let writes = 0;

  const push = (state = {}) => {
    frames.push({
      values: [...values],
      comparing: state.comparing ?? [],
      swapping: state.swapping ?? [],
      sorted: Array.from(state.sorted ?? sorted),
      pivot: state.pivot ?? null,
      note: state.note ?? '',
      metrics: { comparisons, swaps, writes },
    });
  };

  const swap = (a, b) => {
    if (a === b) return;
    [values[a], values[b]] = [values[b], values[a]];
    swaps += 1;
    writes += 2;
  };

  push({ note: 'ready' });

  if (algorithm === 'bubble') {
    for (let pass = 0; pass < values.length; pass += 1) {
      for (let i = 0; i < values.length - pass - 1; i += 1) {
        comparisons += 1;
        push({ comparing: [i, i + 1] });
        if (values[i] > values[i + 1]) {
          swap(i, i + 1);
          push({ swapping: [i, i + 1] });
        }
      }
      sorted.add(values.length - pass - 1);
      push();
    }
  }

  if (algorithm === 'insertion') {
    sorted.add(0);
    for (let i = 1; i < values.length; i += 1) {
      const key = values[i];
      let j = i - 1;
      push({ comparing: [i] });
      while (j >= 0) {
        comparisons += 1;
        push({ comparing: [j, j + 1] });
        if (values[j] <= key) break;
        values[j + 1] = values[j];
        writes += 1;
        swaps += 1;
        push({ swapping: [j, j + 1] });
        j -= 1;
      }
      values[j + 1] = key;
      writes += 1;
      sorted.clear();
      for (let k = 0; k <= i; k += 1) sorted.add(k);
      push();
    }
  }

  if (algorithm === 'selection') {
    for (let i = 0; i < values.length; i += 1) {
      let minIndex = i;
      for (let j = i + 1; j < values.length; j += 1) {
        comparisons += 1;
        push({ comparing: [minIndex, j] });
        if (values[j] < values[minIndex]) minIndex = j;
      }
      if (minIndex !== i) {
        swap(i, minIndex);
        push({ swapping: [i, minIndex] });
      }
      sorted.add(i);
      push();
    }
  }

  if (algorithm === 'quick') {
    const partition = (low, high) => {
      const pivotIndex = high;
      let pointer = low;
      for (let scan = low; scan < high; scan += 1) {
        comparisons += 1;
        push({ comparing: [scan, pivotIndex], pivot: pivotIndex });
        if (values[scan] < values[pivotIndex]) {
          swap(pointer, scan);
          push({ swapping: [pointer, scan], pivot: pivotIndex });
          pointer += 1;
        }
      }
      swap(pointer, high);
      sorted.add(pointer);
      push({ swapping: [pointer, high], pivot: pointer });
      return pointer;
    };

    const quickSort = (low, high) => {
      if (low > high) return;
      if (low === high) {
        sorted.add(low);
        push();
        return;
      }
      const pivot = partition(low, high);
      quickSort(low, pivot - 1);
      quickSort(pivot + 1, high);
    };

    quickSort(0, values.length - 1);
  }

  sorted.clear();
  values.forEach((_, index) => sorted.add(index));
  push({ note: 'done' });

  return {
    frames,
    metrics: frames.at(-1)?.metrics ?? { comparisons: 0, swaps: 0, writes: 0 },
  };
}

export const keyOf = (row, col) => `${row}:${col}`;

export function readKey(key) {
  return key.split(':').map(Number);
}

const directions = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function getNeighbors(key, rows, cols) {
  const [row, col] = readKey(key);
  return directions
    .map(([rowDelta, colDelta]) => [row + rowDelta, col + colDelta])
    .filter(([nextRow, nextCol]) => nextRow >= 0 && nextRow < rows && nextCol >= 0 && nextCol < cols)
    .map(([nextRow, nextCol]) => keyOf(nextRow, nextCol));
}

function reconstructPath(previous, startKey, endKey) {
  if (startKey === endKey) return [startKey];
  if (!previous.has(endKey)) return [];
  const path = [];
  let cursor = endKey;
  while (cursor) {
    path.unshift(cursor);
    if (cursor === startKey) break;
    cursor = previous.get(cursor);
  }
  return path[0] === startKey ? path : [];
}

class MinHeap {
  constructor() {
    this.heap = [];
  }

  get size() {
    return this.heap.length;
  }

  push(node) {
    this.heap.push(node);
    this.bubbleUp(this.heap.length - 1);
  }

  pop() {
    if (this.heap.length === 0) return null;
    const top = this.heap[0];
    const end = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = end;
      this.sinkDown(0);
    }
    return top;
  }

  bubbleUp(index) {
    let child = index;
    while (child > 0) {
      const parent = Math.floor((child - 1) / 2);
      if (this.heap[parent].priority <= this.heap[child].priority) break;
      [this.heap[parent], this.heap[child]] = [this.heap[child], this.heap[parent]];
      child = parent;
    }
  }

  sinkDown(index) {
    let parent = index;
    while (true) {
      const left = parent * 2 + 1;
      const right = parent * 2 + 2;
      let smallest = parent;
      if (left < this.heap.length && this.heap[left].priority < this.heap[smallest].priority) {
        smallest = left;
      }
      if (right < this.heap.length && this.heap[right].priority < this.heap[smallest].priority) {
        smallest = right;
      }
      if (smallest === parent) break;
      [this.heap[parent], this.heap[smallest]] = [this.heap[smallest], this.heap[parent]];
      parent = smallest;
    }
  }
}

export function runPathfinder({ rows, cols, walls, weights, startKey, endKey, algorithm }) {
  const blocked = walls instanceof Set ? walls : new Set(walls);
  const weighted = weights instanceof Map ? weights : new Map(Object.entries(weights ?? {}));
  const previous = new Map();
  const visitedOrder = [];

  if (blocked.has(startKey) || blocked.has(endKey)) {
    return { visitedOrder, path: [], cost: 0, visitedCount: 0 };
  }

  if (algorithm === 'bfs') {
    const queue = [startKey];
    const visited = new Set([startKey]);

    while (queue.length > 0) {
      const current = queue.shift();
      visitedOrder.push(current);
      if (current === endKey) break;

      for (const neighbor of getNeighbors(current, rows, cols)) {
        if (blocked.has(neighbor) || visited.has(neighbor)) continue;
        visited.add(neighbor);
        previous.set(neighbor, current);
        queue.push(neighbor);
      }
    }
  } else {
    const heap = new MinHeap();
    const distance = new Map([[startKey, 0]]);
    const settled = new Set();
    heap.push({ key: startKey, priority: 0 });

    while (heap.size > 0) {
      const node = heap.pop();
      if (!node || settled.has(node.key)) continue;
      settled.add(node.key);
      visitedOrder.push(node.key);
      if (node.key === endKey) break;

      for (const neighbor of getNeighbors(node.key, rows, cols)) {
        if (blocked.has(neighbor) || settled.has(neighbor)) continue;
        const weight = weighted.get(neighbor) ?? 1;
        const nextDistance = (distance.get(node.key) ?? 0) + weight;
        if (nextDistance < (distance.get(neighbor) ?? Number.POSITIVE_INFINITY)) {
          distance.set(neighbor, nextDistance);
          previous.set(neighbor, node.key);
          heap.push({ key: neighbor, priority: nextDistance });
        }
      }
    }
  }

  const path = reconstructPath(previous, startKey, endKey);
  const cost = path.reduce((sum, key, index) => {
    if (index === 0) return 0;
    return sum + (weighted.get(key) ?? 1);
  }, 0);

  return {
    visitedOrder,
    path,
    cost,
    visitedCount: visitedOrder.length,
  };
}

export function makeTerrain(rows, cols, startKey, endKey) {
  const walls = new Set();
  const weights = new Map();

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const key = keyOf(row, col);
      if (key === startKey || key === endKey) continue;

      const borderBias = row === 0 || col === 0 || row === rows - 1 || col === cols - 1 ? 0.08 : 0;
      const roll = Math.random();
      if (roll < 0.16 + borderBias && !(row % 3 === 1 && col % 4 === 1)) {
        walls.add(key);
      } else if (roll > 0.78) {
        weights.set(key, 5);
      }
    }
  }

  return { walls, weights };
}

export function binarySearchTrace(values, target) {
  const steps = [];
  let low = 0;
  let high = values.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const value = values[mid];
    const found = value === target;
    steps.push({
      low,
      high,
      mid,
      value,
      found,
      direction: found ? 'match' : value < target ? 'right' : 'left',
    });
    if (found) break;
    if (value < target) low = mid + 1;
    else high = mid - 1;
  }

  return steps;
}

export function buildHashBuckets(values, bucketCount = 7) {
  const buckets = Array.from({ length: bucketCount }, () => []);
  values.forEach((value) => {
    const normalized = Math.abs(Number(value) || 0);
    const index = normalized % bucketCount;
    buckets[index].push(value);
  });
  return buckets;
}
