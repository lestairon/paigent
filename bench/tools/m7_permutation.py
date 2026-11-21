#!/usr/bin/env python3
"""M7 (work follows skill): one-sided permutation test of the Spearman
correlation between an agent's forge yield and the shifts it worked.

Usage: m7_permutation.py readings_seed1.json readings_seed2.json readings_seed3.json

Each file is the output of `report readings <export_dir>` for one world
(seeds 1, 2 and 3; the seed-2 repeat is left out, it has the same agents).
Yields come from the readings' `yields` when present, else from the table
Task 6 printed per seed (task-6-report.md). Ranks are taken within each world
(average ranks for ties), the statistic is the mean of the three per-world
Spearman correlations, and the null is 20,000 shuffles of shifts worked within
each world (seed 20261116). The p value is the share of shuffles whose statistic
is at least the observed one. M7 passes at p < 0.10 and says "not shown", never
"no sorting", above it. No third-party packages.
"""
import json, random, sys

TASK6_YIELDS = {  # task-6-report.md: yield in cells per agent 1..8
    1: [7, 6, 4, 6, 4, 7, 5, 6],
    2: [6, 7, 4, 8, 5, 7, 4, 6],
    3: [7, 6, 5, 7, 6, 6, 4, 9],
}
SHUFFLES = 20000


def ranks(v):
    order = sorted(range(len(v)), key=lambda i: v[i])
    r = [0.0] * len(v)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and v[order[j + 1]] == v[order[i]]:
            j += 1
        for k in range(i, j + 1):
            r[order[k]] = (i + j) / 2 + 1
        i = j + 1
    return r


def pearson(a, b):
    n = len(a)
    ma, mb = sum(a) / n, sum(b) / n
    sa = sum((x - ma) ** 2 for x in a) ** 0.5
    sb = sum((y - mb) ** 2 for y in b) ** 0.5
    if sa == 0 or sb == 0:
        return 0.0
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / (sa * sb)


def world(path, seed):
    d = json.load(open(path))
    if isinstance(d, list):
        d = d[0]
    worked = d.get("shifts_worked_by_agent") or {}
    y = d.get("yields") or {}
    ids = range(1, 9)
    ys = [y.get(str(i), TASK6_YIELDS[seed][i - 1]) for i in ids]
    ws = [worked.get(str(i), 0) for i in ids]
    return ys, ws


def statistic(worlds):
    return sum(pearson(ranks(y), ranks(w)) for y, w in worlds) / len(worlds)


def main(paths):
    worlds = [world(p, s) for s, p in enumerate(paths, start=1)]
    obs = statistic(worlds)
    rng = random.Random(20261116)
    hits = 0
    for _ in range(SHUFFLES):
        shuffled = []
        for y, w in worlds:
            w2 = w[:]
            rng.shuffle(w2)
            shuffled.append((y, w2))
        if statistic(shuffled) >= obs:
            hits += 1
    print(json.dumps({"statistic": round(obs, 4), "p_one_sided": round((hits + 1) / (SHUFFLES + 1), 4), "worlds": len(worlds)}))


if __name__ == "__main__":
    main(sys.argv[1:])
