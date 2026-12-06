'use strict';
// Hostile inputs: long runs of pattern-like characters ending in a character
// that forces the match to fail (or succeed late), so a backtracking regex has
// to try every way of splitting the run.
module.exports = n => {
  const out = [];
  for (const run of ['a', 'b', 'ab', 'a.', 'ba', 'x', '.']) {
    for (const end of ['!', '/', '\\', '\n', 'b/', 'a/', '']) {
      const body = run.repeat(Math.ceil(n / run.length));
      out.push(body + end, 'x' + body + end, 'x' + body + end + 'x');
    }
  }
  return out;
};
