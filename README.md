# Ballot Bounds

**Code Olympics Winter Championship 2026 · Precision · Solo entry**

[Try the poll checker](https://ginoshek.github.io/ballot-bounds/) · [Solver](docs/solve.mjs) · [Independent forward tests](test/forward.test.mjs)

**Can 33% beat 33.4%?** A poll of 10,000 voters publishes 33.3%, 33.4% and 33%. The last option omits one decimal place. Two possible sets of votes tell different stories.

| Tally | A · 33.3% | B · 33.4% | C · 33% | Lead |
|---|---:|---:|---:|---|
| One | 3,334 | 3,344 | 3,322 | B by 10 |
| Two | 3,325 | 3,335 | 3,340 | C by 5 |

Select **B wins** and **C wins** in the opening example. The checker gives a complete tally for every possible leader. It also tells you when first place must be shared, when the entire count is forced, and why a headline cannot fit.

## Run from a clean checkout

Use Node.js 24. The project has no runtime dependencies or install step. The one command that runs the entire test suite is

```sh
node --test
```

Try a poll, then search an inclusive range of possible poll sizes. Quote the shares to preserve their spacing and trailing zeros.

```sh
node poll.mjs 10000 "33.3 33.4 33"
node poll.mjs 97 103 "50 50"
```

The range example returns 98, 100, 101, 102 and 103. At 99 votes, a 50–49 split rounds to 51% and 49%. The set of possible totals can have holes.

To view the interface locally, use a static server with JavaScript modules. For example, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and open [localhost](http://127.0.0.1:8000/). The browser computes on the device. No poll input is sent to a server.

## What it assumes

* One vote per person, one choice per vote, every choice listed and a single known denominator per poll. Each percentage rounds independently to its own displayed precision. Exact halves round up.
* Enter two to forty percentages with optional % signs and zero to six decimal places. Use a decimal point, preserve all trailing zeros and separate shares by spaces, tabs or line breaks. Use ASCII digits. The shares field accepts at most 1,024 UTF-16 code units.
* Totals are positive integers of up to 30 decimal digits. No leading zeros, signs, separators or exponent notation. A range covers at most 5,000 consecutive totals, endpoints included.
* Weighted polls, missing categories, multiple selections, truncated figures, half-to-even rounding and percentages forced to sum to 100 require different models. A compatible result cannot authenticate a real poll. An incompatible one may reflect an assumption mismatch.

## Reading the answer

All vote counts and totals are decimal strings in JSON so large integers survive other runtimes. A valid calculation exits 0. A usage or input error writes to standard error and exits 2.

* `none` gives a reason. A single share can fall between attainable vote counts (`gap`, with a zero-based index and its neighbors). Alternatively, adding all the floors requires too many votes (`excess`), or adding the ceilings gives too few (`shortfall`).
* `unique` gives one tally. `multiple` gives two distinct examples. The program does not count all possible solutions.
* `min` and `max` are exact for each option individually. Taking everyone's maximum at once may overspend the votes.
* Each `leaders` entry has a full example in `votes` or null if that option can never finish first. A true `solo` means the example wins outright. When only a tie for first is possible, the example ties.
* A range search returns all fitting totals in that window. The web view lets you choose a total to inspect.

## Why the computation is exact

For a printed number with d fractional digits, remove the decimal point to obtain integer v and set S = 100 × 10^d. Write n for total votes and x for this option. Rounding half up is equivalent to

```text
(2v − 1)n ≤ 2Sx < (2v + 1)n
```

1. Intersect each interval with the whole numbers from zero to n. We subtract one from the strict upper numerator before integer division. All arithmetic uses BigInt.
2. Write L and U for the lower and upper integer bounds. If any interval is empty or n lies outside the sums of the bounds, the poll fails. Otherwise start everyone at L and distribute the remaining votes without exceeding U. Every intervening integer is available, so this always finishes.
3. For option i, the tight minimum is the larger of its own L and n minus the other ceilings. The maximum is the smaller of its U and n minus the other floors. Every count between these limits leaves a feasible total for the others. Filling the intervals from the front and from the back attains opposing choices whenever an interval has slack after tightening.
4. A possible leader can always reach its tight maximum. Transfer votes from rivals above their floors until it does. This preserves its lead. Cap every rival one below that maximum and run the feasibility check. If that fails, allow equal scores and test for a tie.

For k options the feasibility check takes O(k) arithmetic operations. Winner examples take O(k²) time and output space. Checking r totals takes O(rk), even when the vote numbers have 30 digits. The tests use small brute-force cases. The solver never iterates through all voters.

## What the tests challenge

| Input | Expected result |
|---|---|
| 8 votes, 13% 88% | Exactly 1 and 7. The printed shares add to 101%. |
| 101 votes, 33% 33% 34% | The individual ceilings add to only 100. |
| 1,000 votes, 41% 37% 23% | Multiple solutions. Changing 41 to 41.0 forces a unique tally. |
| 3 votes, 50% 50% | Neither one nor two votes displays as 50%. |
| 40 votes, forty shares of 3% | One vote each, a forty-way tie. |
| 203 votes, 33% 33% 33% | Each option can have 67 or 68 votes. With a sole winner, the three counts could sum to at most 68 + 67 + 67 = 202. Two must share first place. |
| 200,000,000 votes, 0.000001% 100.000000% | One vote and 199,999,999 votes. Both sit on rounding boundaries. |

**Can one vote matter in a 30-digit total?** Set N = 2 × 10²⁹. Try the three totals N − 1, N and N + 1. All three would be identical as JavaScript `Number` values.

```sh
node poll.mjs 199999999999999999999999999999 200000000000000000000000000001 "50.000001 50.000000"
```

Only N fits. The lower edges, 50.0000005% and 49.9999995%, add to exactly 100%, so both shares must land on those edges. Only N makes both counts whole. If you change the input to `50.000000 49.999999`, the same two edges become strict upper bounds. Neither share may reach its edge. Even at N the largest counts fall two votes short in total.

The forward checker enumerates actual vote allocations, rounds each by quotient and remainder and groups allocations by headline. It checks interval endpoints, distinct examples, ties and outright winners. A second grid tests adjacent attainable and impossible headlines. Separate tests exercise very large input, malformed numbers, Unicode confusables, mixed precision, leading and trailing zeros, duplicates, range limits, and command errors.

## AI disclosure

OpenAI Codex designed and implemented this entry for a solo entrant during the competition window, including the page, example cases, tests and documentation. Separate Codex sessions devised counterexamples and an independent local Python oracle. The public test command is self-contained and uses Node.js only. No AI service runs inside the product.
