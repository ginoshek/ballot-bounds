// Ballot Bounds. Vote counts are BigInts internally and decimal strings at the boundary.
const min = (a, b) => a < b ? a : b;
const max = (a, b) => a > b ? a : b;
const sum = xs => xs.reduce((a, b) => a + b, 0n);
const asText = xs => xs.map(String);
export const SEARCH_LIMIT = 5000;

export class InputError extends Error {
  constructor(field, message) {
    super(message);
    this.name = 'InputError';
    this.field = field;
  }
}

function count(text, field = 'total') {
  if (typeof text !== 'string' || text.length > 30 || !/^[1-9][0-9]*$/.test(text)) {
    throw new InputError(field, 'Enter a positive whole number of up to 30 digits. Omit spaces, separators and leading zeros.');
  }
  return BigInt(text);
}

function readShares(text) {
  if (typeof text !== 'string' || text.length > 1024) {
    throw new InputError('shares', 'Use at most 1,024 characters.');
  }
  // Commas can mean a decimal mark, a thousands separator or a list boundary.
  if (text.includes(',')) throw new InputError('shares', 'Separate shares with spaces. Use a dot for decimals.');
  const cells = text.split(/[ \t\r\n]+/).filter(Boolean);
  if (cells.length < 2 || cells.length > 40) {
    throw new InputError('shares', 'Enter 2 to 40 percentages, separated by spaces or new lines.');
  }
  return cells.map((cell, i) => {
    const match = /^(0|[1-9][0-9]{0,2})(?:\.([0-9]{1,6}))?%?$/.exec(cell);
    if (!match) throw new InputError('shares', 'Check share ' + (i + 1) + '. Use 0 to 100 with up to six decimal places. Omit leading zeros.');
    const decimals = match[2] ?? '';
    const value = BigInt(match[1] + decimals);
    const scale = 100n * 10n ** BigInt(decimals.length);
    if (value > scale) throw new InputError('shares', 'Share ' + (i + 1) + ' exceeds 100%.');
    return { label: cell.replace('%', '') + '%', value, scale };
  });
}

// Round half up exactly when (2v - 1)n <= 2*scale*x < (2v + 1)n.
// Subtract one before integer division to enforce the strict endpoint.
function bounds(n, shares) {
  const low = [], high = [];
  for (const { value: v, scale } of shares) {
    const d = 2n * scale;
    const a = v === 0n ? 0n : ((2n * v - 1n) * n + d - 1n) / d;
    const b = min(n, ((2n * v + 1n) * n - 1n) / d);
    if (a > b) return { failure: { kind: 'gap', index: low.length, below: String(b), above: String(a) } };
    low.push(a);
    high.push(b);
  }
  const left = n - sum(low), right = sum(high) - n;
  if (left < 0n) return { failure: { kind: 'excess', limit: String(n - left) } };
  if (right < 0n) return { failure: { kind: 'shortfall', limit: String(n + right) } };
  return { low, high, left, right };
}

// Every integer total between the two sums can be built one vote at a time.
// Filling in opposite orders gives different solutions whenever a choice exists.
function fill(n, low, high, reverse = false) {
  let extra = n - sum(low);
  const result = low.slice();
  for (let j = 0; j < low.length; j++) {
    const i = reverse ? low.length - 1 - j : j;
    const add = min(high[i] - low[i], extra);
    result[i] += add;
    extra -= add;
  }
  if (extra !== 0n) throw new Error('Unallocated votes');
  return asText(result);
}

// A possible leader can always move up to its feasible maximum by taking
// votes from rivals above their floors. Cap all rivals at that score or one below.
function finishFirst(n, low, high, index, strict) {
  const floor = low.slice();
  floor[index] = high[index];
  const cap = high[index] - (strict ? 1n : 0n);
  const ceiling = high.map((h, j) => j === index ? h : min(h, cap));
  if (floor.some((a, j) => a > ceiling[j]) || sum(ceiling) < n) return null;
  return fill(n, floor, ceiling);
}

export function solve(total, percentages) {
  const n = count(total);
  const shares = readShares(percentages);
  const base = { total, labels: shares.map(s => s.label) };
  const { failure, low, high, left, right } = bounds(n, shares);
  if (failure) return { ...base, status: 'none', failure };

  // Rivals can absorb at most "right" votes when this row gives up votes
  // from its ceiling. Symmetrically, only "left" votes can be added to a floor.
  const lower = low.map((a, i) => max(a, high[i] - right));
  const upper = high.map((b, i) => min(b, low[i] + left));
  const multiple = lower.some((a, i) => a !== upper[i]);
  const examples = [fill(n, lower, upper)];
  if (multiple) examples.push(fill(n, lower, upper, true));
  const leaders = lower.map((_, i) => {
    const solo = finishFirst(n, lower, upper, i, true);
    return { solo: Boolean(solo), votes: solo ?? finishFirst(n, lower, upper, i, false) };
  });
  return {
    ...base, status: multiple ? 'multiple' : 'unique',
    min: asText(lower), max: asText(upper), examples, leaders
  };
}

export function search(from, to, percentages) {
  const start = count(from, 'from'), end = count(to, 'to');
  if (start > end || end - start >= BigInt(SEARCH_LIMIT)) {
    throw new InputError('range', 'Use an ascending range of up to 5,000 totals, counting both ends.');
  }
  const shares = readShares(percentages);
  const matches = [];
  for (let n = start; n <= end; n++) {
    if (!bounds(n, shares).failure) matches.push(String(n));
  }
  return matches;
}
