import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const original = [
  ['Vikingeskib', 58], ['Mumie', 42], ['Guldmønt', 68],
  ['H.C. Andersen-manuskript', 45], ['Bronzesværd', 68],
  ['Ravhalskæde', 37], ['Runesten', 72], ['Sølvbæger', 45],
  ['Maleripaletten', 55], ['Fossil', 31],
].map(([name, humidity], originalIndex) => ({ name, humidity, originalIndex }));

const algorithms = {
  bubble: { name: 'Bubble Sort', key: 'BUBBLE SORT', intro: 'Compare two neighbors and move the larger value to the right.' },
  merge: { name: 'Merge Sort', key: 'MERGE SORT', intro: 'Split the list, sort each half, then merge the halves.' },
  quick: { name: 'Quick Sort', key: 'QUICK SORT', intro: 'Partition around the last item, then sort the two smaller ranges.' },
  heap: { name: 'Heap Sort', key: 'HEAP SORT', intro: 'Build a max-heap, then move its largest item to the end.' },
};
const versions = {
  Tilfældig: original,
  Sorteret: [...original].sort((a, b) => a.humidity - b.humidity),
  Omvendt: [...original].sort((a, b) => b.humidity - a.humidity),
};

function makeTrace(kind, input) {
  const values = input.map((item) => ({ ...item }));
  const steps = [];
  let comparisons = 0;
  let swaps = 0;
  const snapshot = () => values.map((item) => ({ ...item }));
  const add = (phase, text, extra = {}) => steps.push({ phase, text, array: snapshot(), comparisons, swaps, ...extra });
  const swap = (a, b) => {
    if (a === b) return false;
    [values[a], values[b]] = [values[b], values[a]];
    swaps += 1;
    return true;
  };

  if (kind === 'bubble') {
    for (let end = values.length - 1; end > 0; end--) {
      let changed = false;
      for (let j = 0; j < end; j++) {
        comparisons += 1;
        const left = values[j];
        const right = values[j + 1];
        const didSwap = left.humidity > right.humidity && swap(j, j + 1);
        if (didSwap) changed = true;
        add(didSwap ? 'swap' : 'compare', `${left.name} (${left.humidity}%) ${didSwap ? 'swaps with' : 'is compared with'} ${right.name} (${right.humidity}%).`, { indices: [j, j + 1], sortedFrom: end });
      }
      if (!changed) break;
    }
  } else if (kind === 'merge') {
    function sort(from, to, depth) {
      if (to - from <= 1) return;
      const middle = from + Math.floor((to - from) / 2);
      add('split', `Split this range into two halves (${to - from} items).`, { from, to, depth });
      sort(from, middle, depth + 1);
      sort(middle, to, depth + 1);
      const left = values.slice(from, middle);
      const right = values.slice(middle, to);
      let li = 0; let ri = 0; let target = from;
      while (li < left.length && ri < right.length) {
        comparisons += 1;
        const leftWins = left[li].humidity <= right[ri].humidity;
        const chosen = leftWins ? left[li++] : right[ri++];
        values[target] = chosen;
        target += 1;
        add('compare', `${chosen.name} (${chosen.humidity}%) goes next while merging the halves.`, { from, to, depth, chosen: chosen.originalIndex });
      }
      while (li < left.length) values[target++] = left[li++];
      while (ri < right.length) values[target++] = right[ri++];
      add('merge', `The range is merged: ${values.slice(from, to).map((item) => item.name).join(', ')}.`, { from, to, depth });
    }
    sort(0, values.length, 0);
  } else if (kind === 'quick') {
    function partition(low, high) {
      const pivot = values[high];
      let i = low - 1;
      add('pivot', `${pivot.name} (${pivot.humidity}%) is the pivot: the last item in this range.`, { low, high, pivot: pivot.originalIndex });
      for (let j = low; j < high; j++) {
        comparisons += 1;
        const current = values[j];
        let didSwap = false;
        if (current.humidity <= pivot.humidity) {
          i += 1;
          didSwap = swap(i, j);
        }
        add(didSwap ? 'swap' : 'compare', `${current.name} (${current.humidity}%) ${current.humidity <= pivot.humidity ? 'is at or below' : 'is above'} the pivot.`, { low, high, pivot: pivot.originalIndex, indices: [j] });
      }
      swap(i + 1, high);
      add('partition', `Pivot ${pivot.name} is now in its final position.`, { low, high, pivot: pivot.originalIndex, pivotAt: i + 1 });
      return i + 1;
    }
    function sort(low, high) {
      if (low >= high) return;
      const p = partition(low, high);
      sort(low, p - 1);
      sort(p + 1, high);
    }
    sort(0, values.length - 1);
  } else {
    function heapify(size, root) {
      let largest = root;
      const left = 2 * root + 1;
      const right = 2 * root + 2;
      if (left < size) {
        comparisons += 1;
        const before = values[largest];
        const child = values[left];
        if (child.humidity > before.humidity) largest = left;
        add('heap-compare', `Compare left child ${child.name} (${child.humidity}%) with ${before.name} (${before.humidity}%). ${largest === left ? 'The child is larger.' : 'Keep the current largest.'}`, { indices: [root, left], heapSize: size, side: 'left' });
      }
      if (right < size) {
        comparisons += 1;
        const before = values[largest];
        const child = values[right];
        if (child.humidity > before.humidity) largest = right;
        add('heap-compare', `Compare right child ${child.name} (${child.humidity}%) with ${before.name} (${before.humidity}%). ${largest === right ? 'The child is larger.' : 'Keep the current largest.'}`, { indices: [root, right], heapSize: size, side: 'right' });
      }
      if (largest !== root) {
        const parent = values[root]; const child = values[largest];
        swap(root, largest);
        add('swap', `Move ${child.name} (${child.humidity}%) above ${parent.name} (${parent.humidity}%) to keep the max-heap.`, { indices: [root, largest], heapSize: size });
        heapify(size, largest);
      }
    }
    for (let i = Math.floor(values.length / 2) - 1; i >= 0; i--) heapify(values.length, i);
    add('heap', 'Max-heap built: the largest humidity is at the root.', { heapSize: values.length });
    for (let end = values.length - 1; end > 0; end--) {
      const largest = values[0];
      swap(0, end);
      add('extract', `${largest.name} (${largest.humidity}%) moves to its final place.`, { heapSize: end, sortedFrom: end });
      heapify(end, 0);
    }
  }
  add('done', `${algorithms[kind].name} finished sorting the museum cases.`);
  return { array: values, steps };
}

function Home({ onSelect }) {
  return <main className="home">
    <header><span className="symbol">◈</span><span>MUSEUM ARCHIVE</span><span className="muted">SORTING LAB</span></header>
    <section className="intro"><div className="eyebrow">ALGORITHM STUDY · SORTING</div><h1>Choose a<br/><i>sorting method.</i></h1><p>Choose a sorting method to switch to its visualizer on this page.</p></section>
    <section className="algorithm-grid">{Object.entries(algorithms).map(([key, item], index) => <button className="algorithm-card" onClick={() => onSelect(key)} key={key}><span>0{index + 1} · {item.key}</span><h2>{item.name}</h2><p>{item.intro}</p><b>OPEN SORTER →</b></button>)}</section>
    <footer>All visualizations use the same ten museum cases and humidity values.</footer>
  </main>;
}

function SortPage({ kind, onBack }) {
  const [version, setVersion] = useState('Tilfældig');
  const [stepNumber, setStepNumber] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const startedAt = useRef(null);
  const trace = useMemo(() => {
    const start = performance.now();
    const result = makeTrace(kind, versions[version]);
    return { ...result, elapsed: performance.now() - start };
  }, [kind, version]);
  const step = trace.steps[stepNumber];
  const current = step?.array ?? versions[version];
  const done = stepNumber >= trace.steps.length - 1;
  const next = () => {
    if (startedAt.current === null) startedAt.current = performance.now();
    setStepNumber((number) => Math.min(number + 1, trace.steps.length - 1));
  };
  useEffect(() => {
    if (stepNumber < 0 || startedAt.current === null) return undefined;
    const update = () => setSeconds((performance.now() - startedAt.current) / 1000);
    update();
    if (done) return undefined;
    const timer = setInterval(update, 50);
    return () => clearInterval(timer);
  }, [stepNumber, done]);
  useEffect(() => {
    if (!playing || done) return undefined;
    const timer = setTimeout(next, 650);
    return () => clearTimeout(timer);
  }, [playing, done, stepNumber]);
  const reset = (name) => { setVersion(name); setStepNumber(-1); setPlaying(false); startedAt.current = null; setSeconds(0); };
  const focused = new Set(step?.indices ?? []);
  const activeRange = step && Number.isInteger(step.low) ? [step.low, step.high] : step && Number.isInteger(step.from) ? [step.from, step.to - 1] : null;
  // Each excerpt comes from the operation that produced the current trace step.
  const snippets = {
    bubble: {
      compare: ['left.humidity > right.humidity && swap(j, j + 1);', 'The left value is not larger, so both cases stay.'],
      swap: ['left.humidity > right.humidity && swap(j, j + 1);', 'The left value is larger, so the neighbors swap.'],
    },
    merge: {
      split: ['const middle = from + Math.floor((to - from) / 2);', 'Find the middle to divide this range into two halves.'],
      compare: ['const leftWins = left[li].humidity <= right[ri].humidity;\nconst chosen = leftWins ? left[li++] : right[ri++];\nvalues[target] = chosen;', 'Compare the next value from each half and place the smaller one.'],
      merge: ['while (li < left.length) values[target++] = left[li++];\nwhile (ri < right.length) values[target++] = right[ri++];', 'Copy any remaining values to complete the merged range.'],
    },
    quick: {
      pivot: ['const pivot = values[high];', 'Choose the last item in this range as the pivot.'],
      compare: ['if (current.humidity <= pivot.humidity) {\n  i += 1;\n  didSwap = swap(i, j);\n}', 'Compare this case with the pivot and move it left when needed.'],
      swap: ['if (current.humidity <= pivot.humidity) {\n  i += 1;\n  didSwap = swap(i, j);\n}', 'This case belongs on the pivot’s left, so it is moved there.'],
      partition: ['swap(i + 1, high);', 'Place the pivot between the two groups.'],
    },
    heap: {
      'heap-compare': [step?.side === 'right' ? 'if (child.humidity > before.humidity) largest = right;' : 'if (child.humidity > before.humidity) largest = left;', 'Compare a child with the largest value found so far.'],
      swap: ['swap(root, largest);\nheapify(size, largest);', 'Move the larger child up, then repair the heap below it.'],
      heap: ['for (let i = Math.floor(values.length / 2) - 1; i >= 0; i--) heapify(values.length, i);', 'Building the max-heap puts the largest value at the root.'],
      extract: ['swap(0, end);\nheapify(end, 0);', 'Move the largest value to the end, then repair the smaller heap.'],
    },
  };
  const currentSnippet = step && snippets[kind][step.phase];

  return <main>
    <header><button className="back" onClick={onBack}>← ALL SORTS</button><span className="symbol">◈</span><span>MUSEUM ARCHIVE</span><span className="muted">SORTING LAB / {algorithms[kind].key}</span></header>
    <section className="intro compact"><div className="eyebrow">ALGORITHM STUDY · {algorithms[kind].key}</div><h1>Humidity in the<br/><i>museum cases.</i></h1><p>{algorithms[kind].intro}</p></section>
    <section className="toolbar panel"><div><label>DATASET</label><nav>{Object.keys(versions).map((name) => <button className={name === version ? 'selected' : ''} onClick={() => reset(name)} key={name}>{name}</button>)}</nav></div><div className="play-controls"><button className="refresh" onClick={() => reset(version)}>↻ RESET</button><button className="play" onClick={() => setPlaying(!playing)} disabled={done}>{playing ? '❚❚ PAUSE' : '▶ PLAY'}</button><button className="next" onClick={() => { setPlaying(false); next(); }} disabled={done}>{stepNumber < 0 ? 'START →' : done ? 'DONE ✓' : 'NEXT STEP →'}</button></div></section>
    <section className="grid"><div className="panel chart"><div className="heading"><span>LIVE LIST · {step ? step.phase.toUpperCase() : 'READY'}</span><span>STEP {Math.max(stepNumber + 1, 0)} / {trace.steps.length}</span></div><div className="bars">{current.map((item, index) => {
      const inRange = activeRange && index >= activeRange[0] && index <= activeRange[1];
      const isPivot = step?.pivot === item.originalIndex;
      const height = Math.max(48, item.humidity * 3.3);
      return <div className="barbox" key={`${item.originalIndex}-${index}`}><div className={`bar ${inRange ? 'active' : ''} ${focused.has(index) ? 'focus' : ''} ${isPivot ? 'pivot' : ''} ${step?.chosen === item.originalIndex ? 'chosen' : ''}`} style={{ height: `${height}px` }}><b>{item.humidity}%</b></div><small>{item.name}</small><em>{index + 1}</em></div>;
    })}</div><div className="legend"><span>● ACTIVE RANGE</span><span>● COMPARED / MOVED</span><span>● PIVOT</span></div></div>
      <aside><div className="panel card"><label>CURRENT STEP</label><h2>{step?.phase === 'done' ? 'Sorted!' : step?.phase === 'pivot' ? 'Choose the pivot.' : step?.phase === 'extract' ? 'Move the largest.' : step?.phase === 'split' ? 'Split the range.' : step?.phase === 'merge' ? 'Merge the parts.' : step?.phase === 'heap' ? 'Heap is ready.' : step?.phase === 'swap' ? 'Move an item.' : step?.phase === 'heap-compare' ? 'Compare parent and child.' : step ? 'Compare values.' : 'Ready to sort.'}</h2><p>{step?.text ?? 'Press start or next step to follow the algorithm.'}</p></div><div className="panel card stats"><label>COUNTERS</label><div><b>{step?.comparisons ?? 0}</b> comparisons</div><div><b>{step?.swaps ?? 0}</b> swaps</div><div><b>{stepNumber + 1 < 0 ? 0 : stepNumber + 1}</b> steps shown</div><div><b>{seconds.toFixed(2)}</b> seconds elapsed</div><p className="small-note">Elapsed time includes playback and pauses. Sorting and preparing the trace took {(trace.elapsed / 1000).toFixed(6)} seconds.</p></div></aside></section>
    <section className="terminal panel"><div className="terminal-head"><span><i></i><i></i><i></i> &nbsp; {algorithms[kind].key} · CURRENT STEP</span><span>JAVASCRIPT</span></div><div className="terminal-body"><pre className="code-view"><span className={currentSnippet ? 'code-active' : ''}>{currentSnippet?.[0] ?? (done ? '// Sorting complete' : '// Press START to see the code')}</span></pre><div className="terminal-log"><div className="terminal-label">WHAT THIS DOES</div><p>{currentSnippet?.[1] ?? (done ? 'All cases are sorted by humidity.' : 'Each step will show the relevant code and what it does.')}</p>{step && <p><b>&gt;</b> {step.text}</p>}</div></div></section>
    <section className="explain panel"><label>HOW TO READ THIS</label><p><b>Green</b> marks the current part of the list. <b>Gold</b> marks compared or moved items. <b>Red</b> marks the Quick Sort pivot. Use the dataset buttons to compare random, sorted, and reversed input.</p></section>
    <footer><a href="./">Back to all sorters</a> · {algorithms[kind].name}</footer>
  </main>;
}

function routeFromHash() {
  const match = window.location.hash.match(/^#\/sort\/(bubble|merge|quick|heap)$/);
  return match ? match[1] : null;
}

function App() {
  const [selected, setSelected] = useState(routeFromHash);
  useEffect(() => {
    const syncRoute = () => setSelected(routeFromHash());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);
  const navigate = (kind) => {
    const hash = kind ? `#/sort/${kind}` : '#/';
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    setSelected(kind);
  };
  return selected
    ? <SortPage key={selected} kind={selected} onBack={() => navigate(null)}/>
    : <Home onSelect={navigate}/>;
}

createRoot(document.getElementById('root')).render(<App/>);
