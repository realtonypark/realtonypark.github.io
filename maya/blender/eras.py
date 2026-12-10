"""Era table and farmstead occupation histories (Robin, pp. 107-112).

Occupied share of mound groups: e1 19%, e2 ~40%, e3 ~60%, e4 76%, e5 29%, e6 one farmstead.
With 45 groups that is 9, 18, 27, 34, 13, 1. Intervals are inclusive era indices.
"""
import numpy as np

ERAS = ['e0', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7']
LABELS = {
    'e0': 'before ~800 BC', 'e1': 'Middle Preclassic 650-350 BC', 'e2': 'Late Preclassic 350 BC-AD 150',
    'e3': 'Early Classic AD 250-600', 'e4': 'Late Classic peak AD 670-800',
    'e5': 'Terminal Classic AD 800-900', 'e6': 'Early Postclassic AD 900-1200', 'e7': 'Today',
}
TODAY = 7

# (from, until), count. Established families persist longest; one survivor into e6.
SURVIVOR = ((1, 6), 1)
ESTABLISHED = [((1, 5), 5), ((2, 5), 7)]          # the 29% still farming in e5
TURNOVER = [((1, 2), 3), ((2, 3), 2), ((3, 4), 6), ((3, 3), 6), ((4, 4), 15)]  # earliest first
TARGET = [0, 9, 18, 27, 34, 13, 1, 0]


def era_index(e):
    return ERAS.index(e) if isinstance(e, str) else int(e)


def state(site, era):
    """Farmstead condition in an era: absent | occupied | collapsing | ruin | mound."""
    f, u = site['from'], site['until']
    if era == TODAY:
        return 'mound'
    if era < f:
        return 'absent'
    if era <= u:
        return 'occupied'
    return 'collapsing' if era == u + 1 else 'ruin'


def assign(sites, center):
    """Give each site 'from'/'until' and an id. Sites: dicts with x, y, lead (bool)."""
    n = len(sites)
    assert n == 45, n
    xy = np.array([(s['x'], s['y']) for s in sites])
    left = set(range(n))
    out = {}

    surv = int(np.argmax(-xy[:, 0] + 0.8 * xy[:, 1]))  # far north-west, like C-301
    out[surv] = SURVIVOR[0]
    left.discard(surv)

    # e5 survivors spread over the whole extent: leaders first, then farthest-point picks
    chosen = [surv]
    for i in [i for i in left if sites[i].get('lead')]:
        chosen.append(i)
    while len(chosen) < 1 + sum(c for _, c in ESTABLISHED):
        d = np.min(np.linalg.norm(xy[:, None] - xy[chosen][None], axis=2), axis=1)
        d[chosen] = -1
        chosen.append(int(np.argmax(d)))
    est = chosen[1:]
    dist_c = np.linalg.norm(xy - np.asarray(center), axis=1)
    est.sort(key=lambda i: (not sites[i].get('lead'), dist_c[i]))  # leaders + nearest = oldest
    k = 0
    for interval, count in ESTABLISHED:
        for i in est[k:k + count]:
            out[i] = interval
            left.discard(i)
        k += count

    rest = sorted(left, key=lambda i: dist_c[i] + sites[i]['jit'])
    k = 0
    for interval, count in TURNOVER:
        for i in rest[k:k + count]:
            out[i] = interval
        k += count

    for i, s in enumerate(sites):
        s['from'], s['until'] = out[i]
    order = sorted(range(n), key=lambda i: (i != surv, out[i][0], sites[i]['x']))
    for num, i in enumerate(order, 1):
        sites[i]['id'] = f'F{num:02d}'
    counts = [sum(state(s, e) == 'occupied' for s in sites) for e in range(8)]
    assert counts == TARGET, counts
    return sites


if __name__ == '__main__':
    r = np.random.default_rng(1)
    demo = [{'x': float(x), 'y': float(y), 'jit': float(j), 'lead': i < 2}
            for i, (x, y, j) in enumerate(zip(r.uniform(-450, 450, 45), r.uniform(-300, 300, 45), r.uniform(0, 60, 45)))]
    assign(demo, (0, 0))
    print('ok', [s['id'] for s in demo][:5])
