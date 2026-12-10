"""Terraces: contour walls on the slopes and cross-channel walls stepping down the drainage.

Walls average 0.9 m (a few to ~3 m), 382 per km^2 at Chan (Robin, pp. 102-103).
Heights are scaled with the 1.5x relief so treads keep their natural length.
Each terrace gets a build era; walls persist (overgrown) after their farmers leave.
"""
import numpy as np

import common as C
import eras
import terrain as T

BUILT_BY = {1: 3, 2: 42, 3: 112}   # cumulative counts; e4 = all (~205)


def _grad(x, y):
    gx, gy = T.slope(x, y, 1.5)
    return np.array([gx, gy], float)


def _blocked(x, y, sites, pts):
    if abs(x) > C.HALF_X - 6 or abs(y) > C.HALF_Y - 6:
        return True
    if np.hypot((x - T.PLATEAU[0]) / (T.PLATEAU[2] + 8), (y - T.PLATEAU[1]) / (T.PLATEAU[3] + 8)) < 1:
        return True
    if T.stream_dist(x, y) < 11 or T.channel_dist(x, y) < 16:
        return True
    for s in sites:
        if np.hypot(x - s['x'], y - s['y']) < max(s['w'], s['d']) * 0.75 + 3:
            return True
    if len(pts):
        if np.min(np.hypot(pts[:, 0] - x, pts[:, 1] - y)) < 5.5:
            return True
    return False


def _trace(seed, z0, length, sites, pts, step=2.0):
    """Follow the contour z0 both ways from seed; returns (N,2) or None."""
    halves = []
    for sign in (1, -1):
        p = np.array(seed, float)
        line = []
        for _ in range(int(length / 2 / step)):
            g = _grad(*p)
            gn = np.linalg.norm(g)
            if gn < 0.05 or gn > 0.5:
                break
            t = sign * np.array([-g[1], g[0]]) / gn
            q = p + t * step
            for _ in range(2):  # re-project onto the contour
                gq = _grad(*q)
                q = q - (T.height(*q) - z0) * gq / max(gq @ gq, 1e-4)
            if _blocked(q[0], q[1], sites, pts):
                break
            line.append(q)
            p = q
        halves.append(line)
    line = halves[1][::-1] + [np.array(seed, float)] + halves[0]
    return np.array(line) if len(line) * step >= 20 else None


def generate(sites):
    """Deterministic terrace list: dicts with P, zb, zt, U, era, mid."""
    r = C.rng('terraces')
    pts = np.zeros((0, 2))
    out = []
    order = sorted(sites, key=lambda s: (s['from'], s['jit']))
    for s in order:
        if s['from'] > 4:
            continue
        n_groups = 5 if (s['lead'] or s['head']) else 3
        for _ in range(n_groups):
            a = r.uniform(0, 2 * np.pi)
            rr = r.uniform(26, 85)
            seed = np.array([s['x'] + rr * np.cos(a), s['y'] + rr * np.sin(a)])
            stack = int(r.integers(3, 7))
            for k in range(stack):
                if _blocked(seed[0], seed[1], sites, pts):
                    break
                g = _grad(*seed)
                gn = np.linalg.norm(g)
                if gn < 0.05 or gn > 0.5:
                    break
                z0 = float(T.height(*seed))
                H = float(np.clip(r.lognormal(np.log(1.25), 0.3), 0.8, 4.4))
                line = _trace(seed, z0, r.uniform(30, 95), sites, pts)
                if line is None:
                    break
                taper = np.minimum(1.0, np.minimum(np.arange(len(line)), np.arange(len(line))[::-1]) / 3.0)
                zb = T.height(line[:, 0], line[:, 1])
                U = np.array([_grad(*q) for q in line])
                U /= np.linalg.norm(U, axis=1)[:, None]
                out.append(dict(P=line, zb=zb, zt=zb + H * (0.15 + 0.85 * taper), U=U, owner=s,
                                key=s['from'] + r.uniform(0, 1.5)))
                pts = np.vstack([pts, line])
                seed = seed + g / gn * (H + r.uniform(0.6, 2.2)) / gn  # next wall up the slope
    out += _cross_channel(sites, r)
    # build eras: earliest owners first, never before the owner arrives
    out.sort(key=lambda t: t['key'])
    built = 0
    for t in out:
        t['era'] = 4
    for era in (1, 2, 3):
        want = BUILT_BY[era]
        for t in out:
            if built >= want:
                break
            if t['era'] == 4 and t['owner']['from'] <= era and (era > 1 or t['owner']['from'] == 1):
                t['era'] = era
                built += 1
    for t in out:
        m = len(t['P']) // 2
        t['mid'] = (float(t['P'][m, 0]), float(t['P'][m, 1]), float(t['zt'][m]))
    return out


def _cross_channel(sites, r):
    path = T.CHANNEL
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(path, axis=0).T))]
    out = []
    for s0 in np.arange(18, seg[-1] - 18, 14.0):
        i = int(np.searchsorted(seg, s0))
        c = path[i]
        if abs(c[1]) > C.HALF_Y - 8:
            continue
        t = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
        t /= np.linalg.norm(t)
        up = -t                                  # the channel runs north -> south; upstream = north
        nrm = np.array([-t[1], t[0]])
        zc = float(T.height(*c))
        H = float(np.clip(r.lognormal(np.log(1.6), 0.35), 1.0, 4.5))
        offs = np.arange(-30, 30.1, 2.0)
        P = c[None] + offs[:, None] * nrm[None]
        zb = T.height(P[:, 0], P[:, 1])
        keep = zb < zc + H - 0.05
        if keep.sum() < 4:
            continue
        idx = np.where(keep)[0]
        idx = np.arange(idx.min(), idx.max() + 1)
        P, zb = P[idx], zb[idx]
        owner = min(sites, key=lambda s: np.hypot(s['x'] - c[0], s['y'] - c[1]))
        out.append(dict(P=P, zb=zb, zt=np.full(len(P), zc + H), U=np.repeat(up[None], len(P), 0),
                        owner=owner, key=owner['from'] + r.uniform(0.5, 2.0)))
    return out


def ribbon(t):
    """Cross-section per point: toe, wall top front, wall top back, then flat tread up to the slope."""
    P, zb, zt, U = t['P'], t['zb'], t['zt'], t['U']
    verts = []
    K = 8
    for p, b, top, u in zip(P, zb, zt, U):
        row = [(*(p - u * 0.5), b - 0.6), (*(p - u * 0.12), top), (*(p + u * 0.55), top)]
        dend = 0.6
        while dend < 40 and T.height(*(p + u * dend)) < top - 0.02:
            dend += 1.0
        for k in range(1, K - 2):
            q = p + u * (0.55 + (dend - 0.55) * k / (K - 3))
            row.append((*q, max(top, float(T.height(*q)) + 0.03) if k < K - 3 else float(T.height(*q)) + 0.02))
        verts += row
    faces, fm = [], []
    for i in range(len(P) - 1):
        a, b = i * K, (i + 1) * K
        for k in range(K - 1):
            faces.append((a + k, a + k + 1, b + k + 1, b + k))
            fm.append(0 if k < 2 else 1)
    return verts, faces, fm


def build(terraces, era, coll, mats):
    """All terraces standing in `era` as one mesh (stone walls + ground-material treads).
    A wall weathers once its owner has left, unless it was built this era."""
    from_era = [t for t in terraces if t['era'] <= era]
    verts, faces, fm = [], [], []
    for t in from_era:
        v, f, m = ribbon(t)
        base = len(verts)
        verts += v
        faces += [tuple(i + base for i in q) for q in f]
        old = eras.state(t['owner'], era) != 'occupied' and t['era'] < era
        fm += [2 if old and k == 0 else k for k in m]
    if not faces:
        return None
    return C.mesh_obj('terraces', verts, faces, coll, [mats['terrace'], mats['ground'], mats['terrace_old']],
                      mat_idx=fm)
