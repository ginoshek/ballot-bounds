import { InputError, search, solve } from './docs/solve.mjs';

const args = process.argv.slice(2);
try {
  const [first, second, third] = args;
  if (args.length === 2) {
    console.log(JSON.stringify(solve(first, second), null, 2));
  } else if (args.length === 3) {
    console.log(JSON.stringify({ totals: search(first, second, third) }, null, 2));
  } else {
    throw new InputError('syntax', 'Expected a total, or two inclusive bounds, followed by one quoted list of shares.');
  }
} catch (error) {
  if (!(error instanceof InputError)) throw error;
  console.error(error.message);
  console.error("Example    node poll.mjs 10000 '33.3 33.4 33'");
  console.error("Range      node poll.mjs 97 103 '50 50'");
  process.exitCode = 2;
}
