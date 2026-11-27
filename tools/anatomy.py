"""Anatomischer Spieler (Seitenansicht) mit hervorgehobenen Muskeln. Eigene Grafik."""
import math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

W = H = 1080
SS = 2
FPS = 30
FLOOR = 900
S = 0.78
BG = (10, 10, 11)
FLOOR_COL = (40, 40, 43)
BODY = ((214, 214, 220), (156, 156, 164))      # Füllung, Kontur (vorne)
BODY_FAR = ((104, 104, 111), (84, 84, 90))
MUSCLE = ((255, 69, 58), (196, 38, 30))
MUSCLE_FAR = ((150, 44, 38), (120, 34, 30))
TXT = (240, 240, 244)
MUTED = (152, 152, 157)
ACCENT = (57, 255, 20)
FONT = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
FONT_MED = '/usr/share/fonts/opentype/inter/Inter-Medium.otf'

LEN = dict(torso=245, neck=30, thigh=205, shin=200, foot=64, upper=148, fore=136)
HEAD_R = 40

MUSCLE_NAMES = {
    'quads': 'Oberschenkel vorne', 'hams': 'Oberschenkel hinten', 'glutes': 'Gesäss', 'calves': 'Waden',
    'abs': 'Bauch', 'core': 'Rumpf', 'chest': 'Brust', 'back': 'Rücken', 'shoulders': 'Schultern',
    'triceps': 'Trizeps', 'hipflex': 'Hüftbeuger', 'adductors': 'Adduktoren', 'shin': 'Schienbein'
}

# ───────────── Geometrie ─────────────

def vec(a, l):
    r = math.radians(a)
    return (math.sin(r) * l, math.cos(r) * l)

def add(p, v, k=1.0):
    return (p[0] + v[0] * k, p[1] + v[1] * k)

def sub(a, b):
    return (a[0] - b[0], a[1] - b[1])

def norm(v):
    d = math.hypot(*v) or 1
    return (v[0] / d, v[1] / d)

def ik(root, target, l1, l2, bend_forward=True):
    dx, dy = target[0] - root[0], target[1] - root[1]
    d = max(1e-6, min(math.hypot(dx, dy), l1 + l2 - 0.01))
    a = math.acos(max(-1, min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))))
    base = math.atan2(dy, dx)
    c1 = (root[0] + l1 * math.cos(base - a), root[1] + l1 * math.sin(base - a))
    c2 = (root[0] + l1 * math.cos(base + a), root[1] + l1 * math.sin(base + a))
    if bend_forward == 'up':
        return min(c1, c2, key=lambda c: c[1])
    return max(c1, c2, key=lambda c: c[0]) if bend_forward else min(c1, c2, key=lambda c: c[0])

def lerp(a, b, t):
    return a + (b - a) * t

def ease(t):
    return t * t * (3 - 2 * t)

def track(t, keys):
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if t <= t1:
            u = ease((t - t0) / (t1 - t0)) if t1 > t0 else 1
            if isinstance(v0, tuple):
                return tuple(lerp(a, b, u) for a, b in zip(v0, v1))
            return lerp(v0, v1, u)
    return keys[-1][1]

def wave(t, period, lo, hi, phase=0.0):
    return lo + (hi - lo) * (0.5 - 0.5 * math.cos(2 * math.pi * (t / period + phase)))

# Breitenprofile (unskaliert) entlang eines Segments
PROFILE = {
    'thigh': [(0, 76), (0.35, 70), (0.8, 52), (1, 44)],
    'shin': [(0, 44), (0.28, 48), (0.7, 32), (1, 26)],
    'upper': [(0, 38), (0.4, 34), (1, 26)],
    'fore': [(0, 28), (0.35, 28), (1, 20)],
    'torso': [(0, 82), (0.35, 74), (0.75, 94), (0.92, 90), (1, 70)],
}

def width_at(name, t):
    pts = PROFILE[name]
    for (t0, w0), (t1, w1) in zip(pts, pts[1:]):
        if t <= t1:
            return lerp(w0, w1, (t - t0) / (t1 - t0)) * S
    return pts[-1][1] * S


class Seg:
    """Ein Körpersegment von a nach b; anterior = Seite, die nach vorne zeigt."""
    def __init__(self, name, a, b, torso=False):
        self.name, self.a, self.b = name, a, b
        d = norm(sub(b, a))
        self.d = d
        self.n = (-d[1], d[0]) if torso else (d[1], -d[0])   # anteriore Normale

    def p(self, t, off=0.0):
        w = width_at(self.name, t)
        c = (lerp(self.a[0], self.b[0], t), lerp(self.a[1], self.b[1], t))
        return add(c, self.n, off * w / 2)

    def outline(self, steps=14):
        front = [self.p(i / steps, 1) for i in range(steps + 1)]
        back = [self.p(i / steps, -1) for i in range(steps, -1, -1)]
        return front + back

    def muscle(self, t0, t1, side, inner=0.15, steps=12):
        """Muskelbauch auf der anterioren (side=+1) oder posterioren (side=-1) Hälfte."""
        outer, innerl = [], []
        for i in range(steps + 1):
            t = lerp(t0, t1, i / steps)
            k = math.sin(math.pi * i / steps) ** 0.55
            outer.append(self.p(t, side * lerp(inner, 0.9, k)))
            innerl.append(self.p(t, side * inner))
        return outer + innerl[::-1]


# ───────────── Pose → Formen ─────────────

def build(pose):
    hip = pose['hip']
    lean = pose.get('torso', 0)
    up = (math.sin(math.radians(lean)), -math.cos(math.radians(lean)))
    sh = add(hip, up, LEN['torso'] * S)
    tilt = lean + pose.get('head', 0)
    hup = (math.sin(math.radians(tilt)), -math.cos(math.radians(tilt)))
    neck_top = add(sh, hup, LEN['neck'] * S)
    head = add(neck_top, hup, HEAD_R * S * 0.95)
    J = {'hip': hip, 'shoulder': sh, 'neck': neck_top, 'head': head, 'up': up, 'hup': hup}

    for side in ('near', 'far'):
        leg = pose['legs'][side]
        if 'ankle' in leg:
            ankle = leg['ankle']
            knee = ik(hip, ankle, LEN['thigh'] * S, LEN['shin'] * S, leg.get('kf', True))
        else:
            knee = add(hip, vec(leg['thigh'], LEN['thigh'] * S))
            ankle = add(knee, vec(leg['shin'], LEN['shin'] * S))
        J[side + '_knee'], J[side + '_ankle'] = knee, ankle
        J[side + '_footang'] = leg.get('foot', 90)
        arm = pose['arms'][side]
        if isinstance(arm, dict):
            hand = arm['hand']
            elbow = ik(sh, hand, LEN['upper'] * S, LEN['fore'] * S, arm.get('ef', False))
        else:
            elbow = add(sh, vec(arm[0], LEN['upper'] * S))
            hand = add(elbow, vec(arm[1], LEN['fore'] * S))
        J[side + '_elbow'], J[side + '_hand'] = elbow, hand
    return J


def foot_poly(ankle, ang):
    d = vec(ang, 1)
    n = (d[1], -d[0])                      # "oben" des Fusses
    L = LEN['foot'] * S
    heel = add(ankle, d, -14 * S)
    toe = add(ankle, d, L)
    return [add(heel, n, 12 * S), add(add(ankle, d, L * 0.55), n, 11 * S), add(toe, n, 5 * S),
            add(toe, n, -8 * S), add(heel, n, -11 * S)]


def shapes(J, muscles):
    """Liste (art, punkte/kreis, füllung, kontur) in Zeichenreihenfolge."""
    out = []
    def body(side):
        return BODY if side == 'near' else BODY_FAR
    def mus(side):
        return MUSCLE if side == 'near' else MUSCLE_FAR

    def limb_set(side):
        b = body(side); m = mus(side)
        thigh = Seg('thigh', J['hip'], J[side + '_knee'])
        shin = Seg('shin', J[side + '_knee'], J[side + '_ankle'])
        res = [('poly', foot_poly(J[side + '_ankle'], J[side + '_footang']), *b),
               ('poly', shin.outline(), *b), ('circle', (J[side + '_knee'], 22 * S), b[0], None),
               ('poly', thigh.outline(), *b)]
        if 'calves' in muscles: res.append(('poly', shin.muscle(0.06, 0.62, -1), *m))
        if 'shin' in muscles: res.append(('poly', shin.muscle(0.1, 0.85, 1, inner=0.3), *m))
        if 'quads' in muscles: res.append(('poly', thigh.muscle(0.12, 0.92, 1), *m))
        if 'hams' in muscles: res.append(('poly', thigh.muscle(0.18, 0.95, -1), *m))
        if 'adductors' in muscles: res.append(('poly', thigh.muscle(0.1, 0.7, -1, inner=-0.25), *m))
        if 'hipflex' in muscles: res.append(('poly', thigh.muscle(0.0, 0.32, 1, inner=0.1), *m))
        if 'glutes' in muscles:
            c = add(add(J['hip'], thigh.n, -24 * S), thigh.d, 6 * S)
            res.append(('circle', (c, 33 * S), *m))
        return res

    def arm_set(side):
        b = body(side); m = mus(side)
        upper = Seg('upper', J['shoulder'], J[side + '_elbow'])
        fore = Seg('fore', J[side + '_elbow'], J[side + '_hand'])
        res = [('poly', upper.outline(), *b), ('circle', (J[side + '_elbow'], 14 * S), b[0], None),
               ('poly', fore.outline(), *b), ('circle', (J[side + '_hand'], 13 * S), *b)]
        if 'triceps' in muscles: res.append(('poly', upper.muscle(0.15, 0.85, -1), *m))
        if 'shoulders' in muscles: res.append(('circle', (add(J['shoulder'], upper.d, 10 * S), 22 * S), *m))
        return res

    torso = Seg('torso', J['hip'], J['shoulder'], torso=True)
    out += arm_set('far')
    out += limb_set('far')
    # Rumpf, Hals, Kopf
    out.append(('poly', torso.outline(), *BODY))
    if 'abs' in muscles or 'core' in muscles: out.append(('poly', torso.muscle(0.1, 0.6, 1, inner=0.05), *MUSCLE))
    if 'chest' in muscles: out.append(('poly', torso.muscle(0.62, 0.92, 1, inner=0.05), *MUSCLE))
    if 'back' in muscles or 'core' in muscles: out.append(('poly', torso.muscle(0.08, 0.72, -1, inner=0.1), *MUSCLE))
    nk = Seg('fore', J['shoulder'], J['neck'])
    out.append(('poly', [J['shoulder'], add(J['shoulder'], nk.n, 13 * S), add(J['neck'], nk.n, 12 * S),
                         add(J['neck'], nk.n, -12 * S), add(J['shoulder'], nk.n, -13 * S)], *BODY))
    out.append(('head', (J['head'], HEAD_R * S, J['hup']), *BODY))
    out += limb_set('near')
    out += arm_set('near')
    return out


def lowest(sh):
    y = -1e9
    for kind, g, *_ in sh:
        if kind == 'poly':
            y = max(y, max(p[1] for p in g))
        elif kind in ('circle', 'head'):
            y = max(y, g[0][1] + g[1])
    return y


def shift(sh, dy):
    res = []
    for kind, g, f, o in sh:
        if kind == 'poly':
            res.append((kind, [(x, y + dy) for x, y in g], f, o))
        elif kind == 'circle':
            res.append((kind, ((g[0][0], g[0][1] + dy), g[1]), f, o))
        else:
            res.append((kind, ((g[0][0], g[0][1] + dy), g[1], g[2]), f, o))
    return res


def draw_shapes(d, sh):
    for kind, g, fill, outline in sh:
        if kind == 'poly':
            pts = [(x * SS, y * SS) for x, y in g]
            d.polygon(pts, fill=fill)
            if outline:
                d.line(pts + [pts[0]], fill=outline, width=2 * SS, joint='curve')
        elif kind == 'circle':
            (x, y), r = g
            d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], fill=fill,
                      outline=outline, width=2 * SS if outline else 0)
        else:
            (x, y), r, hup = g
            d.ellipse([(x - r * 0.92) * SS, (y - r) * SS, (x + r * 0.92) * SS, (y + r) * SS], fill=fill, outline=outline, width=2 * SS)
            # Nase zeigt die Blickrichtung
            fwd = (-hup[1], hup[0])
            nose = add((x, y), fwd, r * 0.95)
            d.ellipse([(nose[0] - 6 * S) * SS, (nose[1] - 6 * S) * SS, (nose[0] + 6 * S) * SS, (nose[1] + 6 * S) * SS], fill=fill)


# ───────────── Frame + Video ─────────────

def font(path, size):
    return ImageFont.truetype(path, int(size * SS))

def text(d, xy, s, size, color, path=FONT, anchor='la'):
    d.text((xy[0] * SS, xy[1] * SS), s, font=font(path, size), fill=color, anchor=anchor)


def frame(ex, t, with_text=True):
    img = Image.new('RGB', (W * SS, H * SS), BG)
    d = ImageDraw.Draw(img)
    d.line([(60 * SS, FLOOR * SS), ((W - 60) * SS, FLOOR * SS)], fill=FLOOR_COL, width=3 * SS)
    pose, cue = ex['fn'](t)
    J = build(pose)
    sh = shapes(J, ex['muscles'])
    if pose.get('ground'):
        sh = shift(sh, FLOOR - 2 - lowest(sh))
    # Schatten
    xs = [p[0] for k, g, *_ in sh if k == 'poly' for p in g]
    cx, half = (min(xs) + max(xs)) / 2, (max(xs) - min(xs)) / 2 + 20
    d.ellipse([(cx - half) * SS, (FLOOR - 7) * SS, (cx + half) * SS, (FLOOR + 7) * SS], fill=(22, 22, 24))
    for extra in pose.get('props', []):
        extra(d)
    draw_shapes(d, sh)
    if with_text:
        cat = ex['category'].upper()
        tw = font(FONT, 24).getlength(cat) / SS
        d.rounded_rectangle([60 * SS, 56 * SS, (60 + tw + 32) * SS, 98 * SS], radius=21 * SS, fill=(17, 48, 12))
        text(d, (76, 64), cat, 24, ACCENT)
        text(d, (60, 116), ex['title'], 58, TXT)
        text(d, (60, 188), ex['dose'], 32, MUTED, FONT_MED)
        names = ' · '.join(MUSCLE_NAMES[m] for m in ex['muscles'] if m in MUSCLE_NAMES)
        d.ellipse([60 * SS, 242 * SS, 78 * SS, 260 * SS], fill=MUSCLE[0])
        text(d, (90, 236), names, 28, TXT, FONT_MED)
        if cue:
            text(d, (W / 2, 968), cue, 38, TXT, FONT_MED, anchor='ma')
    return img.resize((W, H), Image.LANCZOS)


def render(ex, outdir):
    out = os.path.join(outdir, ex['id'] + '.mp4')
    tmp = out[:-4] + '.part.mp4'
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                          '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24',
                          '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
    for i in range(int(ex['duration'] * FPS)):
        p.stdin.write(frame(ex, i / FPS).tobytes())
    p.stdin.close()
    if p.wait() != 0:
        sys.exit('ffmpeg failed for ' + ex['id'])
    os.replace(tmp, out)
    # Vorschaubild ohne Text, an der aussagekräftigsten Stelle
    poster = frame(ex, ex.get('poster_t', 1.4), with_text=False).resize((480, 480), Image.LANCZOS)
    poster.save(os.path.join(outdir, ex['id'] + '.jpg'), quality=82)
    return out
