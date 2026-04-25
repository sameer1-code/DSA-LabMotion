import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownUp,
  Binary,
  Box,
  Brush,
  Database,
  GitBranch,
  Gauge,
  Layers,
  Map,
  Minus,
  MousePointer2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  SlidersHorizontal,
  StepForward,
  Target,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  SORT_ALGORITHMS,
  binarySearchTrace,
  buildHashBuckets,
  buildSortingRun,
  keyOf,
  makeDataset,
  makeTerrain,
  runPathfinder,
  shuffleValues,
} from './dsa.js';

const cn = (...classes) => classes.filter(Boolean).join(' ');

const views = [
  { id: 'sort', label: 'Sort', icon: ArrowDownUp },
  { id: 'path', label: 'Path', icon: GitBranch },
  { id: 'structures', label: 'Structures', icon: Database },
];

const pathRows = 13;
const pathCols = 21;
const startKey = keyOf(6, 3);
const endKey = keyOf(6, 17);

function App() {
  const [activeView, setActiveView] = useState('sort');

  return (
    <div className="min-h-screen bg-[#f4f6f3] text-zinc-950">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-[#f8faf7]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-zinc-950 text-white shadow-sm">
              <Binary className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight">DSA Motion Lab</h1>
              <p className="text-sm text-zinc-500">React + Tailwind interactive algorithms</p>
            </div>
          </div>

          <nav className="flex rounded-lg border border-zinc-200 bg-white p-1 shadow-sm">
            {views.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveView(id)}
                className={cn(
                  'flex min-w-24 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition',
                  activeView === id
                    ? 'bg-zinc-950 text-white shadow-sm'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950',
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5">
        {activeView === 'sort' && <SortingStudio />}
        {activeView === 'path' && <PathFinder />}
        {activeView === 'structures' && <StructureLab />}
      </main>
    </div>
  );
}

function SortingStudio() {
  const [algorithm, setAlgorithm] = useState('quick');
  const [size, setSize] = useState(46);
  const [speed, setSpeed] = useState(72);
  const [values, setValues] = useState(() => makeDataset(46));
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const run = useMemo(() => buildSortingRun(values, algorithm), [values, algorithm]);
  const frame = run.frames[Math.min(frameIndex, run.frames.length - 1)] ?? run.frames[0];
  const delay = Math.max(12, 210 - speed * 1.85);
  const activeAlgorithm = SORT_ALGORITHMS[algorithm];

  useEffect(() => {
    setFrameIndex(0);
    setIsPlaying(false);
  }, [algorithm, values]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    if (frameIndex >= run.frames.length - 1) {
      setIsPlaying(false);
      return undefined;
    }
    const timeout = window.setTimeout(() => {
      setFrameIndex((current) => Math.min(current + 1, run.frames.length - 1));
    }, delay);
    return () => window.clearTimeout(timeout);
  }, [delay, frameIndex, isPlaying, run.frames.length]);

  const regenerate = useCallback(
    (nextSize = size) => {
      setValues(makeDataset(nextSize));
      setSize(nextSize);
    },
    [size],
  );

  const sortedSet = new Set(frame?.sorted ?? []);
  const comparingSet = new Set(frame?.comparing ?? []);
  const swappingSet = new Set(frame?.swapping ?? []);
  const progress = run.frames.length <= 1 ? 0 : Math.round((frameIndex / (run.frames.length - 1)) * 100);

  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
      <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold">Sorting Studio</h2>
              <span className="rounded-md bg-[#eaf6f0] px-2 py-1 text-xs font-semibold text-[#1f7a55]">
                {activeAlgorithm.complexity}
              </span>
              <span className="rounded-md bg-[#fff4d7] px-2 py-1 text-xs font-semibold text-[#8a5a00]">
                {activeAlgorithm.memory}
              </span>
            </div>
            <p className="mt-1 text-sm text-zinc-500">{activeAlgorithm.tone}</p>
          </div>

          <div className="flex items-center gap-2">
            <IconButton title={isPlaying ? 'Pause' : 'Play'} onClick={() => setIsPlaying((current) => !current)}>
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </IconButton>
            <IconButton
              title="Step"
              onClick={() => setFrameIndex((current) => Math.min(current + 1, run.frames.length - 1))}
            >
              <StepForward className="h-4 w-4" />
            </IconButton>
            <IconButton title="Reset" onClick={() => setFrameIndex(0)}>
              <RotateCcw className="h-4 w-4" />
            </IconButton>
            <IconButton title="Shuffle" onClick={() => setValues((current) => shuffleValues(current))}>
              <Shuffle className="h-4 w-4" />
            </IconButton>
          </div>
        </div>

        <div className="mt-4 h-[360px] rounded-lg border border-zinc-200 bg-[#111316] p-3">
          <div className="flex h-full items-end gap-[3px]">
            {frame.values.map((value, index) => {
              const isSorted = sortedSet.has(index);
              const isSwapping = swappingSet.has(index);
              const isComparing = comparingSet.has(index);
              const isPivot = frame.pivot === index;
              return (
                <div
                  key={`${index}-${value}`}
                  className={cn(
                    'min-w-0 flex-1 rounded-t-sm transition-all duration-150 ease-out',
                    isSwapping && 'bg-[#ef476f] shadow-[0_0_16px_rgba(239,71,111,0.55)]',
                    !isSwapping && isComparing && 'bg-[#ffd166] shadow-[0_0_14px_rgba(255,209,102,0.42)]',
                    !isSwapping && !isComparing && isPivot && 'bg-[#7c3aed]',
                    !isSwapping && !isComparing && !isPivot && isSorted && 'bg-[#2a9d8f]',
                    !isSwapping && !isComparing && !isPivot && !isSorted && 'bg-[#4f7cff]',
                  )}
                  style={{ height: `${value}%` }}
                  title={`Index ${index}: ${value}`}
                />
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <Metric icon={Activity} label="Frames" value={`${frameIndex + 1}/${run.frames.length}`} />
          <Metric icon={Search} label="Comparisons" value={frame.metrics.comparisons} />
          <Metric icon={Zap} label="Writes" value={frame.metrics.writes} />
          <Metric icon={Gauge} label="Progress" value={`${progress}%`} />
        </div>
      </div>

      <aside className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-zinc-500" />
          <h2 className="text-base font-semibold">Control Deck</h2>
        </div>

        <div className="mt-4 space-y-5">
          <ControlGroup label="Algorithm">
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(SORT_ALGORITHMS).map(([id, item]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAlgorithm(id)}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-left text-sm font-semibold transition',
                    algorithm === id
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-400 hover:bg-white',
                  )}
                >
                  {item.label}
                  <span className="block text-xs font-medium opacity-70">{item.complexity}</span>
                </button>
              ))}
            </div>
          </ControlGroup>

          <ControlGroup label={`Dataset Size: ${size}`}>
            <input
              className="range-control"
              type="range"
              min="18"
              max="72"
              value={size}
              onChange={(event) => regenerate(Number(event.target.value))}
            />
          </ControlGroup>

          <ControlGroup label={`Playback Speed: ${speed}`}>
            <input
              className="range-control"
              type="range"
              min="10"
              max="100"
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
            />
          </ControlGroup>

          <button
            type="button"
            onClick={() => regenerate()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1f7a55] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#176244]"
          >
            <Shuffle className="h-4 w-4" />
            New Dataset
          </button>
        </div>
      </aside>
    </section>
  );
}

function PathFinder() {
  const [algorithm, setAlgorithm] = useState('dijkstra');
  const [brush, setBrush] = useState('wall');
  const [walls, setWalls] = useState(new Set());
  const [weights, setWeights] = useState(new Map());
  const [painting, setPainting] = useState(false);
  const [visitedCells, setVisitedCells] = useState(new Set());
  const [pathCells, setPathCells] = useState(new Set());
  const [result, setResult] = useState({ visitedCount: 0, path: [], cost: 0 });
  const [animation, setAnimation] = useState(null);

  useEffect(() => {
    const stop = () => setPainting(false);
    window.addEventListener('pointerup', stop);
    return () => window.removeEventListener('pointerup', stop);
  }, []);

  useEffect(() => {
    if (!animation) return undefined;
    const delay = animation.phase === 'visited' ? 9 : 24;
    const timeout = window.setTimeout(() => {
      setAnimation((current) => {
        if (!current) return null;
        if (current.phase === 'visited') {
          if (current.index >= current.visited.length) {
            return { ...current, phase: 'path', index: 0 };
          }
          const key = current.visited[current.index];
          setVisitedCells((previous) => new Set(previous).add(key));
          return { ...current, index: current.index + 1 };
        }
        if (current.index >= current.path.length) return null;
        const key = current.path[current.index];
        setPathCells((previous) => new Set(previous).add(key));
        return { ...current, index: current.index + 1 };
      });
    }, delay);
    return () => window.clearTimeout(timeout);
  }, [animation]);

  const clearTrace = useCallback(() => {
    setVisitedCells(new Set());
    setPathCells(new Set());
    setAnimation(null);
    setResult({ visitedCount: 0, path: [], cost: 0 });
  }, []);

  const paintCell = useCallback(
    (key) => {
      if (key === startKey || key === endKey) return;
      clearTrace();
      if (brush === 'wall') {
        setWalls((previous) => {
          const next = new Set(previous);
          next.has(key) ? next.delete(key) : next.add(key);
          return next;
        });
        setWeights((previous) => {
          const next = new Map(previous);
          next.delete(key);
          return next;
        });
      }
      if (brush === 'weight') {
        setWalls((previous) => {
          const next = new Set(previous);
          next.delete(key);
          return next;
        });
        setWeights((previous) => {
          const next = new Map(previous);
          next.has(key) ? next.delete(key) : next.set(key, 5);
          return next;
        });
      }
      if (brush === 'erase') {
        setWalls((previous) => {
          const next = new Set(previous);
          next.delete(key);
          return next;
        });
        setWeights((previous) => {
          const next = new Map(previous);
          next.delete(key);
          return next;
        });
      }
    },
    [brush, clearTrace],
  );

  const runSearch = () => {
    const nextResult = runPathfinder({
      rows: pathRows,
      cols: pathCols,
      walls,
      weights,
      startKey,
      endKey,
      algorithm,
    });
    setVisitedCells(new Set());
    setPathCells(new Set());
    setResult(nextResult);
    setAnimation({
      phase: 'visited',
      index: 0,
      visited: nextResult.visitedOrder,
      path: nextResult.path,
    });
  };

  const randomize = () => {
    const terrain = makeTerrain(pathRows, pathCols, startKey, endKey);
    setWalls(terrain.walls);
    setWeights(terrain.weights);
    clearTrace();
  };

  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
      <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold">Path Finder</h2>
              <span className="rounded-md bg-[#e8f2ff] px-2 py-1 text-xs font-semibold text-[#315fbd]">
                {algorithm === 'bfs' ? 'Queue' : 'Min Heap'}
              </span>
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              {algorithm === 'bfs' ? 'Breadth-first search' : 'Dijkstra weighted shortest path'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={runSearch}
              className="flex items-center gap-2 rounded-lg bg-zinc-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800"
            >
              <Play className="h-4 w-4" />
              Run
            </button>
            <IconButton title="Random terrain" onClick={randomize}>
              <Shuffle className="h-4 w-4" />
            </IconButton>
            <IconButton
              title="Clear trace"
              onClick={() => {
                setWalls(new Set());
                setWeights(new Map());
                clearTrace();
              }}
            >
              <Trash2 className="h-4 w-4" />
            </IconButton>
          </div>
        </div>

        <div
          className="mt-4 grid rounded-lg border border-zinc-200 bg-[#f8faf7] p-2"
          style={{ gridTemplateColumns: `repeat(${pathCols}, minmax(0, 1fr))`, touchAction: 'none' }}
          onPointerLeave={() => setPainting(false)}
        >
          {Array.from({ length: pathRows * pathCols }, (_, index) => {
            const row = Math.floor(index / pathCols);
            const col = index % pathCols;
            const key = keyOf(row, col);
            const isStart = key === startKey;
            const isEnd = key === endKey;
            const isWall = walls.has(key);
            const isWeight = weights.has(key);
            const isVisited = visitedCells.has(key);
            const isPath = pathCells.has(key);
            return (
              <button
                key={key}
                type="button"
                title={`${row}, ${col}`}
                onPointerDown={() => {
                  setPainting(true);
                  paintCell(key);
                }}
                onPointerEnter={() => {
                  if (painting) paintCell(key);
                }}
                className={cn(
                  'aspect-square border border-white text-[10px] transition-all duration-150',
                  isWall && 'scale-95 rounded-sm bg-zinc-900',
                  !isWall && isWeight && 'bg-[#ffd166]',
                  !isWall && !isWeight && isVisited && 'bg-[#a7c7ff]',
                  !isWall && !isWeight && isPath && 'bg-[#2a9d8f] shadow-[0_0_0_2px_rgba(42,157,143,0.35)_inset]',
                  !isWall && !isWeight && !isVisited && !isPath && 'bg-white hover:bg-zinc-100',
                  isStart && 'bg-[#1f7a55] text-white',
                  isEnd && 'bg-[#ef476f] text-white',
                )}
              >
                {isStart ? 'S' : isEnd ? 'T' : ''}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <Metric icon={Map} label="Visited" value={result.visitedCount} />
          <Metric icon={Target} label="Path Nodes" value={result.path.length} />
          <Metric icon={Zap} label="Cost" value={result.cost} />
          <Metric icon={Brush} label="Walls" value={walls.size} />
        </div>
      </div>

      <aside className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <MousePointer2 className="h-5 w-5 text-zinc-500" />
          <h2 className="text-base font-semibold">Grid Tools</h2>
        </div>

        <div className="mt-4 space-y-5">
          <ControlGroup label="Search">
            <Segmented
              value={algorithm}
              onChange={setAlgorithm}
              options={[
                { value: 'dijkstra', label: 'Dijkstra' },
                { value: 'bfs', label: 'BFS' },
              ]}
            />
          </ControlGroup>

          <ControlGroup label="Brush">
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'wall', label: 'Wall', icon: Box },
                { value: 'weight', label: 'Weight', icon: Zap },
                { value: 'erase', label: 'Erase', icon: Minus },
              ].map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setBrush(value)}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-lg border px-2 py-3 text-xs font-semibold transition',
                    brush === value
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:border-zinc-400',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          </ControlGroup>

          <div className="grid grid-cols-2 gap-2 text-sm">
            <Legend color="bg-[#1f7a55]" label="Start" />
            <Legend color="bg-[#ef476f]" label="Target" />
            <Legend color="bg-zinc-900" label="Wall" />
            <Legend color="bg-[#ffd166]" label="Weight" />
            <Legend color="bg-[#a7c7ff]" label="Visited" />
            <Legend color="bg-[#2a9d8f]" label="Path" />
          </div>
        </div>
      </aside>
    </section>
  );
}

function StructureLab() {
  const [input, setInput] = useState('42');
  const [stack, setStack] = useState([18, 31, 47]);
  const [queue, setQueue] = useState([12, 26, 39]);
  const [list, setList] = useState([9, 24, 36, 51]);
  const [target, setTarget] = useState('36');
  const [binaryStep, setBinaryStep] = useState(0);

  const numericInput = Number(input) || 0;
  const searchValues = useMemo(
    () => Array.from(new Set([...stack, ...queue, ...list, 7, 64, 82])).sort((a, b) => a - b),
    [list, queue, stack],
  );
  const searchTarget = Number(target) || 0;
  const trace = useMemo(() => binarySearchTrace(searchValues, searchTarget), [searchTarget, searchValues]);
  const activeTrace = trace[Math.min(binaryStep, Math.max(trace.length - 1, 0))];
  const buckets = useMemo(() => buildHashBuckets([...stack, ...queue, ...list], 7), [list, queue, stack]);

  useEffect(() => {
    setBinaryStep(0);
  }, [searchTarget, searchValues]);

  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(330px,0.95fr)]">
      <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Structure Lab</h2>
            <p className="mt-1 text-sm text-zinc-500">Stack, queue, linked flow, hash buckets</p>
          </div>
          <label className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm">
            <span className="font-semibold text-zinc-500">Value</span>
            <input
              className="w-20 bg-transparent text-right font-semibold outline-none"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              inputMode="numeric"
            />
          </label>
        </div>

        <div className="mt-5 grid gap-4 xl:grid-cols-2">
          <DataSurface title="Stack" icon={Layers}>
            <div className="flex min-h-40 flex-col-reverse gap-2 rounded-lg border border-zinc-200 bg-[#f8faf7] p-3">
              {stack.map((value, index) => (
                <div
                  key={`${value}-${index}`}
                  className="rounded-md bg-[#4f7cff] px-3 py-2 text-center text-sm font-bold text-white shadow-sm"
                >
                  {value}
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <ActionButton icon={Plus} label="Push" onClick={() => setStack((current) => [...current, numericInput])} />
              <ActionButton icon={Minus} label="Pop" onClick={() => setStack((current) => current.slice(0, -1))} />
            </div>
          </DataSurface>

          <DataSurface title="Queue" icon={ArrowDownUp}>
            <div className="flex min-h-40 items-center gap-2 overflow-x-auto rounded-lg border border-zinc-200 bg-[#f8faf7] p-3">
              {queue.map((value, index) => (
                <div
                  key={`${value}-${index}`}
                  className="min-w-16 rounded-md bg-[#2a9d8f] px-3 py-3 text-center text-sm font-bold text-white shadow-sm"
                >
                  {value}
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <ActionButton icon={Plus} label="Enqueue" onClick={() => setQueue((current) => [...current, numericInput])} />
              <ActionButton icon={Minus} label="Dequeue" onClick={() => setQueue((current) => current.slice(1))} />
            </div>
          </DataSurface>
        </div>

        <div className="mt-4 rounded-lg border border-zinc-200 bg-[#f8faf7] p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <GitBranch className="h-5 w-5 text-zinc-500" />
              <h3 className="font-semibold">Linked List</h3>
            </div>
            <div className="flex gap-2">
              <ActionButton icon={Plus} label="Head" onClick={() => setList((current) => [numericInput, ...current])} />
              <ActionButton icon={Plus} label="Tail" onClick={() => setList((current) => [...current, numericInput])} />
              <ActionButton icon={Trash2} label="Drop" onClick={() => setList((current) => current.slice(1))} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            {list.map((value, index) => (
              <div key={`${value}-${index}`} className="flex items-center gap-2">
                <div className="min-w-16 rounded-md border border-zinc-200 bg-white px-3 py-3 text-center text-sm font-bold">
                  {value}
                </div>
                {index < list.length - 1 && <span className="text-zinc-400">→</span>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Search className="h-5 w-5 text-zinc-500" />
              <h2 className="text-base font-semibold">Binary Search</h2>
            </div>
            <label className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm">
              <span className="font-semibold text-zinc-500">Target</span>
              <input
                className="w-20 bg-transparent text-right font-semibold outline-none"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                inputMode="numeric"
              />
            </label>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {searchValues.map((value, index) => {
              const inWindow = activeTrace && index >= activeTrace.low && index <= activeTrace.high;
              const isMid = activeTrace?.mid === index;
              const isFound = activeTrace?.found && isMid;
              return (
                <div
                  key={value}
                  className={cn(
                    'rounded-md border px-2 py-3 text-center text-sm font-bold transition',
                    isFound && 'border-[#1f7a55] bg-[#1f7a55] text-white',
                    !isFound && isMid && 'border-[#ef476f] bg-[#ffe8ee] text-[#b22649]',
                    !isFound && !isMid && inWindow && 'border-[#ffd166] bg-[#fff7de] text-[#8a5a00]',
                    !isFound && !isMid && !inWindow && 'border-zinc-200 bg-zinc-50 text-zinc-400',
                  )}
                >
                  {value}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-[#f8faf7] px-3 py-3 text-sm">
            <span className="font-medium text-zinc-600">
              {activeTrace
                ? `low ${activeTrace.low} · mid ${activeTrace.mid} · high ${activeTrace.high}`
                : 'No matching range'}
            </span>
            <div className="flex gap-2">
              <IconButton title="Reset binary search" onClick={() => setBinaryStep(0)}>
                <RotateCcw className="h-4 w-4" />
              </IconButton>
              <IconButton
                title="Next binary step"
                onClick={() => setBinaryStep((current) => Math.min(current + 1, Math.max(trace.length - 1, 0)))}
              >
                <StepForward className="h-4 w-4" />
              </IconButton>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-zinc-500" />
            <h2 className="text-base font-semibold">Hash Buckets</h2>
          </div>
          <div className="mt-4 space-y-2">
            {buckets.map((bucket, index) => (
              <div key={index} className="grid grid-cols-[44px_minmax(0,1fr)] items-center gap-3">
                <div className="rounded-md bg-zinc-950 px-2 py-2 text-center text-xs font-bold text-white">{index}</div>
                <div className="flex min-h-10 flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-[#f8faf7] px-2 py-2">
                  {bucket.length === 0 && <span className="text-xs font-medium text-zinc-400">empty</span>}
                  {bucket.map((value, bucketIndex) => (
                    <span
                      key={`${value}-${bucketIndex}`}
                      className="rounded-md bg-[#ffd166] px-2 py-1 text-xs font-bold text-[#6f4700]"
                    >
                      {value}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function DataSurface({ title, icon: Icon, children }) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <Icon className="h-5 w-5 text-zinc-500" />
        <h3 className="font-semibold">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function IconButton({ title, onClick, children }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="grid h-10 w-10 place-items-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50 active:scale-95"
    >
      {children}
    </button>
  );
}

function ActionButton({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50 active:scale-[0.98]"
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function ControlGroup({ label, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-600">{label}</span>
      {children}
    </label>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-[#f8faf7] px-3 py-3">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase text-zinc-500">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <div className="mt-2 text-xl font-bold tabular-nums text-zinc-950">{value}</div>
    </div>
  );
}

function Segmented({ value, onChange, options }) {
  return (
    <div className="grid grid-cols-2 rounded-lg border border-zinc-200 bg-zinc-50 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'rounded-md px-3 py-2 text-sm font-semibold transition',
            value === option.value ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-500 hover:text-zinc-950',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Legend({ color, label }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-[#f8faf7] px-2 py-2">
      <span className={cn('h-3 w-3 rounded-sm', color)} />
      <span className="text-xs font-semibold text-zinc-600">{label}</span>
    </div>
  );
}

export default App;
