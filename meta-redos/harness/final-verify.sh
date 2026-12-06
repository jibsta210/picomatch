#!/bin/bash
# Final verification on both lines: reviewer fuzzer (rr2), our fuzzers, static scan + timing, hostile harness.
export PATH=/home/jakes/.local/node/node-v24.16.0-linux-x64/bin:$PATH
R=/tmp/claude-1000/-home-jakes-Projects-Meta-Realty-SIte/961a6a7b-df46-4629-9a56-021c4767da3f/scratchpad/rr2
cd $R && rm -f out-*.json
for line in v4 v2; do for seed in $(seq 101 116); do echo "$line $seed"; done; done | xargs -P 8 -n 2 sh -c 'timeout 900 node fuzz.js $0 $1 1500 > out-$0-$1.json 2>/dev/null'
"$HOME/Projects/picomatch-fix/harness/rerun.sh"
echo FINAL-DONE
