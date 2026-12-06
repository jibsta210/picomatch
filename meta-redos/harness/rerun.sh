#!/bin/bash
# Re-runs every check on both patched lines after the review fixes.
export PATH=/home/jakes/.local/node/node-v24.16.0-linux-x64/bin:$PATH
H=$HOME/Projects/picomatch-fix/harness
S=/tmp/claude-1000/-home-jakes-Projects-Meta-Realty-SIte/961a6a7b-df46-4629-9a56-021c4767da3f/scratchpad/inst
cd $H
for v in v4.0.7 v2.3.2; do
  for seed in 44 55 66; do
    node fuzz.js $S/$v $seed 1500 4 > fz-$v-$seed.txt 2> fz-$v-$seed.stats &
    node fuzz2.js $S/$v $((seed*9)) 1500 4 > fz2-$v-$seed.txt 2> fz2-$v-$seed.stats &
  done
  wait
  for j in jobs1 jobs2 jobs3; do node static.js ../$v /tmp/claude-1000/fz/$j.json > static-$v-$j.txt 2>&1; done
  SIZES=48 node repro.js ../$v 1500 > exp-final-$v.txt
done
echo DONE
for v in v4.0.7 v2.3.2; do
  cat static-$v-jobs*.txt | grep '^\[' > statichits-$v.txt
  node timejobs.js ../$v statichits-$v.txt > slowjobs-$v.txt 2> slowjobs-$v.stats
done
echo DONE2
