"""Coral-lytics E1: precompute NOAA daily temperature for every survey.

Usage:
  python3 scripts/fetch_noaa_daily.py --dry-run      print the request plan, fetch nothing
  python3 scripts/fetch_noaa_daily.py                full run (several hours, resumable)
  python3 scripts/fetch_noaa_daily.py --limit 20     only the first 20 requests (trial run)
  python3 scripts/fetch_noaa_daily.py --check 25     only check 25 random stored pairs against NOAA live

Reads public/data/samples.json. For every (site, survey date) pair it stores the
61-day CRW_SSTANOMALY trace (survey date - 30 to + 30) from PacIOOS ERDDAP dhw_5km,
the same data and URL shape as dailyAnomaly() in src/noaa.js. Requests are made
per 0.05 degree NOAA cell, with overlapping windows merged. Raw answers are cached
in data-raw/noaa_cache/, so a rerun only fetches what is missing or failed.
Writes public/data/noaa/r<regionId>.json, one file per region. See handover-e1/SPEC.md.
Python 3 standard library only.
"""
import argparse, json, random, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SAMPLES = ROOT / 'public/data/samples.json'
CACHE = ROOT / 'data-raw/noaa_cache'
OUT = ROOT / 'public/data/noaa'
BASE = 'https://pae-paha.pacioos.hawaii.edu/erddap/griddap/dhw_5km.csv'
SRC = 'NOAA Coral Reef Watch v3.1 CRW_SSTANOMALY, via PacIOOS ERDDAP dhw_5km'
HALF = 30                      # days either side of the survey
WORKERS = 4                    # at most 4 requests at a time
TIMEOUT = 90
WAITS = [5, 15, 45, 120]       # back-off before each of up to 4 retries
NO_DATA = 'Your query produced no matching results'


def snap(v):
    # Same as src/noaa.js: Math.round((v - 0.025) / 0.05) * 0.05 + 0.025, toFixed(3).
    # JS Math.round rounds .5 up; Python round() rounds half to even, so floor(x + .5).
    import math
    return f'{math.floor((v - 0.025) / 0.05 + 0.5) * 0.05 + 0.025:.3f}'


def d_of(n):
    return date(n // 10000, n // 100 % 100, n % 100)


def iso(d):
    return d.isoformat()


def url_for(lat, lon, start, end):
    return f'{BASE}?CRW_SSTANOMALY[({iso(start)}T12:00:00Z):1:({iso(end)}T12:00:00Z)][({lat}):1:({lat})][({lon}):1:({lon})]'


def plan():
    j = json.load(open(SAMPLES))
    S, v = j['sites'], j['samples']
    pairs = sorted({(s, d) for s, d in zip(v['site'], v['date'])})
    cells = {}
    for s, d in pairs:
        cells.setdefault((snap(S['lat'][s]), snap(S['lon'][s])), set()).add(d)
    reqs = []  # (lat, lon, start, end)
    for (lat, lon), ds in sorted(cells.items()):
        cur = None
        for n in sorted(ds):
            a, b = d_of(n) - timedelta(HALF), d_of(n) + timedelta(HALF)
            if cur and a <= cur[1] + timedelta(1):   # overlapping or touching windows merge
                cur[1] = max(cur[1], b)
            else:
                if cur: reqs.append((lat, lon, cur[0], cur[1]))
                cur = [a, b]
        reqs.append((lat, lon, cur[0], cur[1]))
    return S, pairs, cells, reqs


def cache_path(r):
    lat, lon, a, b = r
    return CACHE / f'{lat}_{lon}_{iso(a)}_{iso(b)}.csv'


def get(url):
    """Returns CSV text, '' for NOAA's 'no matching results', or raises after retries."""
    for attempt in range(len(WAITS) + 1):
        try:
            with urllib.request.urlopen(url, timeout=TIMEOUT) as r:
                return r.read().decode()
        except urllib.error.HTTPError as e:
            body = e.read().decode(errors='replace')
            if e.code == 404 and NO_DATA in body:
                return ''
            if e.code < 500 or attempt == len(WAITS):
                raise
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError):
            if attempt == len(WAITS):
                raise
        time.sleep(WAITS[attempt])


def fetch_one(r):
    p = cache_path(r)
    if p.exists():
        return 'cached'
    txt = get(url_for(*r))
    tmp = p.with_suffix('.tmp')
    tmp.write_text(txt)
    tmp.replace(p)      # never leave a half-written cache file
    return 'fetched'


def parse(txt):
    """{YYYY-MM-DD: anomaly or None} from an ERDDAP CSV (two header lines)."""
    out = {}
    for line in txt.strip().split('\n')[2:]:
        p = line.split(',')
        if len(p) < 4: continue
        try:
            x = float(p[3])
            out[p[0][:10]] = None if x != x else x
        except ValueError:
            out[p[0][:10]] = None
    return out


def download(reqs, limit):
    CACHE.mkdir(parents=True, exist_ok=True)
    todo = [r for r in reqs[:limit] if not cache_path(r).exists()] if limit else [r for r in reqs if not cache_path(r).exists()]
    total, done, failed, t0 = len(todo), 0, 0, time.time()
    print(f'requests: {len(reqs[:limit] if limit else reqs)}, already cached: {(len(reqs[:limit]) if limit else len(reqs)) - total}, to fetch: {total}', flush=True)
    with ThreadPoolExecutor(WORKERS) as ex:
        futs = {ex.submit(fetch_one, r): r for r in todo}
        for f in as_completed(futs):
            done += 1
            try:
                f.result()
            except Exception as e:
                failed += 1
                print(f'FAILED {futs[f]}: {e}', flush=True)
            if done % 100 == 0 or done == total:
                el = time.time() - t0
                left = el / done * (total - done)
                print(f'{done}/{total} done, {failed} failed, about {left / 60:.0f} min left', flush=True)
    return failed


def build(S, pairs, cells, reqs, limit):
    # Which cached request covers each cell's dates.
    by_cell = {}
    for r in (reqs[:limit] if limit else reqs):
        by_cell.setdefault((r[0], r[1]), []).append(r)
    files, written, nodata, failed = {}, 0, 0, 0
    for s, n in pairs:
        cell = (snap(S['lat'][s]), snap(S['lon'][s]))
        d0 = d_of(n)
        r = next((r for r in by_cell.get(cell, []) if r[2] <= d0 <= r[3]), None)
        if r is None:
            continue                        # not part of this (limited) run
        p = cache_path(r)
        if not p.exists():
            failed += 1                     # left out: the app falls back to the live call
            continue
        days = parse(p.read_text())
        vals = []
        for i in range(-HALF, HALF + 1):
            x = days.get(iso(d0 + timedelta(i)))
            vals.append(None if x is None else round(x * 100))
        if all(x is None for x in vals):
            vals = None
            nodata += 1
        files.setdefault(S['region'][s], {})[f"{S['id'][s]}_{n}"] = vals
        written += 1
    OUT.mkdir(parents=True, exist_ok=True)
    made = date.today().isoformat()
    sizes = {}
    for rid, d in sorted(files.items()):
        p = OUT / f'r{rid}.json'
        p.write_text(json.dumps({'v': 1, 'src': SRC, 'made': made, 'd': d}, separators=(',', ':'), ensure_ascii=True))
        sizes[p.name] = p.stat().st_size
    big = max(sizes.items(), key=lambda x: x[1]) if sizes else ('-', 0)
    print(f'pairs written: {written} (with no data: {nodata}), pairs failed: {failed}, '
          f'files: {len(sizes)}, total size: {sum(sizes.values()) / 1e6:.2f} MB, '
          f'largest: {big[0]} {big[1] / 1e6:.2f} MB', flush=True)
    return failed


def check(S, n):
    """Fetch n random stored pairs live with dailyAnomaly()'s own window and compare."""
    idx = {sid: i for i, sid in enumerate(S['id'])}
    stored = []
    for p in sorted(OUT.glob('r*.json')):
        for k, vals in json.load(open(p))['d'].items():
            if vals is not None:
                stored.append((k, vals))
    random.seed()
    picks = random.sample(stored, min(n, len(stored)))
    bad = 0
    for k, vals in picks:
        sid, dn = k.split('_')
        s, d0 = idx[int(sid)], d_of(int(dn))
        lat, lon = snap(S['lat'][s]), snap(S['lon'][s])
        live = parse(get(url_for(lat, lon, d0 - timedelta(HALF), d0 + timedelta(HALF))))
        worst = 0
        for i, x in enumerate(vals):
            y = live.get(iso(d0 + timedelta(i - HALF)))
            if x is None or y is None:
                continue
            worst = max(worst, abs(x / 100 - y))
        ok = worst <= 0.01 + 1e-9
        bad += not ok
        print(f'{"pass" if ok else "FAIL"} {k} worst difference {worst:.3f} C', flush=True)
    print(f'check: {len(picks) - bad}/{len(picks)} pass', flush=True)
    return bad == 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--limit', type=int, default=0, help='only the first N requests')
    ap.add_argument('--check', type=int, nargs='?', const=25, default=None, help='check N stored pairs live (default 25), then stop')
    a = ap.parse_args()
    S, pairs, cells, reqs = plan()
    if a.check is not None:
        sys.exit(0 if check(S, a.check) else 1)
    span = sum((r[3] - r[2]).days + 1 for r in reqs)
    print(f'pairs: {len(pairs)}, sites: {len({s for s, _ in pairs})}, cells: {len(cells)}, requests: {len(reqs)}, days fetched: {span}', flush=True)
    if a.dry_run:
        return
    download(reqs, a.limit)
    build(S, pairs, cells, reqs, a.limit)


if __name__ == '__main__':
    main()
