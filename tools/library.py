"""Startpaket: 26 animierte Übungen. Jede Funktion liefert (pose, hinweis) für Zeitpunkt t."""
import math
from anatomy import S, FLOOR, SS, track, wave, add, vec, LEN

X0 = 540
LEG = (LEN['thigh'] + LEN['shin'])


def P(dx, h):
    return (X0 + dx * S, FLOOR - h * S)


def lean_of(v):
    return math.degrees(math.atan2(v[0], -v[1]))


def stand_legs(near=(0, 16), far=(0, 16), nf=90, ff=90):
    return {'near': {'ankle': P(*near), 'foot': nf}, 'far': {'ankle': P(*far), 'foot': ff}}


HANG = {'near': (4, 2), 'far': (-4, -2)}


# ───────────── Aktivierung ─────────────

def high_knees(t):
    s = t / 0.7
    un = max(0.0, math.sin(2 * math.pi * s))
    uf = max(0.0, math.sin(2 * math.pi * s + math.pi))
    def leg(u):
        return {'thigh': -6 + 92 * u, 'shin': -8 + 6 * u, 'foot': 70 + 40 * u}
    return {'ground': True, 'hip': P(0, 420), 'torso': 4,
            'legs': {'near': leg(un), 'far': leg(uf)},
            'arms': {'near': (-35 + 95 * uf, 55 + 70 * uf), 'far': (-35 + 95 * un, 55 + 70 * un)}}, \
        'Knie bis auf Hüfthöhe, schnell auf den Fussballen'


def butt_kicks(t):
    s = t / 0.7
    un = max(0.0, math.sin(2 * math.pi * s))
    uf = max(0.0, math.sin(2 * math.pi * s + math.pi))
    def leg(u):
        return {'thigh': -4 + 12 * u, 'shin': -4 - 150 * u, 'foot': 75 - 150 * u}
    return {'ground': True, 'hip': P(0, 420), 'torso': 6,
            'legs': {'near': leg(un), 'far': leg(uf)},
            'arms': {'near': (-30 + 70 * uf, 60 + 50 * uf), 'far': (-30 + 70 * un, 60 + 50 * un)}}, \
        'Fersen zum Gesäss, kurze Bodenkontakte'


def walking_lunge(t):
    p = t % 3.0
    u = track(p, [(0, 0.0), (1.0, 1.0), (1.6, 1.0), (2.6, 0.0), (3.0, 0.0)])
    step = track(p, [(0, 0.0), (0.5, 1.0), (2.1, 1.0), (2.6, 0.0)])
    lift = math.sin(math.pi * min(1, p / 0.5)) * 40 if p < 0.5 else (math.sin(math.pi * (p - 2.1) / 0.5) * 40 if 2.1 < p < 2.6 else 0)
    return {'hip': P(70 * u, 414 - 170 * u), 'torso': 2,
            'legs': {'near': {'ankle': P(200 * step, 16 + lift), 'foot': 90},
                     'far': {'ankle': P(-10 - 20 * u, 16 + 34 * u), 'foot': 90 - 50 * u}},
            'arms': {'near': (-30 + 10 * u, 70), 'far': (-28, 75)}}, \
        'Grosser Schritt, hinteres Knie Richtung Boden' if p < 1.6 else 'Über die Ferse zurückdrücken'


def pogo(t):
    s = (t / 0.5) % 1.0
    air = max(0.0, math.sin(math.pi * (s - 0.35) / 0.65)) if s > 0.35 else 0.0
    h = 38 + 36 * air
    return {'hip': P(0, LEG + h - 6), 'torso': 2,
            'legs': stand_legs((4, h), (-4, h), 40, 40),
            'arms': {'near': (-15, 60), 'far': (-18, 55)}}, 'Beine fast gestreckt, nur aus den Fussgelenken'


# ───────────── Mobilität ─────────────

def hip_flexor_stretch(t):
    p = t % 4.0
    u = track(p, [(0, 0.0), (1.4, 1.0), (3.0, 1.0), (4.0, 0.0)])
    return {'hip': P(-120 + 55 * u, 226 - 8 * u), 'torso': -6 * u,
            'legs': {'near': {'ankle': P(-330 + 50 * u, 24), 'foot': -95, 'kf': True},
                     'far': {'ankle': P(150, 16), 'foot': 90}},
            'arms': {'near': (10 + 168 * u, 10 + 172 * u), 'far': (40, 100)}}, \
        'Hüfte nach vorne schieben, Gesäss anspannen'


def leg_swings(t):
    a = wave(t, 1.4, -38, 72)
    return {'hip': P(0, 414), 'torso': -4 + a * 0.06,
            'legs': {'near': {'thigh': a, 'shin': a - 6 - max(0, -a) * 0.3, 'foot': a + 84},
                     'far': {'ankle': P(0, 16), 'foot': 90}},
            'arms': {'near': (80, 85), 'far': (70, 80)}}, 'Locker vor und zurück schwingen, Oberkörper ruhig'


def inchworm(t):
    p = t % 7.0
    beta = track(p, [(0, 0.0), (1.2, 0.0), (3.2, 70.0), (3.8, 70.0), (5.8, 0.0), (7.0, 0.0)])
    lean = track(p, [(0, 0.0), (1.2, 118.0), (3.2, 72.0), (3.8, 72.0), (5.8, 118.0), (7.0, 0.0)])
    A = P(-240, 16)
    hip = add(A, (math.sin(math.radians(beta)), -math.cos(math.radians(beta))), LEG * S - 4)
    sh = add(hip, (math.sin(math.radians(lean)), -math.cos(math.radians(lean))), LEN['torso'] * S)
    hand = (sh[0] + 8, FLOOR - 13 * S)
    legs = {'near': {'thigh': -beta, 'shin': -beta, 'foot': 90 - 0.9 * beta},
            'far': {'thigh': -beta, 'shin': -beta, 'foot': 90 - 0.9 * beta}}
    cue = 'Beine gestreckt, Hände nach vorne laufen' if p < 3.8 else 'Hände zurück, langsam aufrollen'
    return {'hip': hip, 'torso': lean, 'head': -10 if lean > 60 else 0, 'legs': legs,
            'arms': {'near': {'hand': hand}, 'far': {'hand': (hand[0] - 6, hand[1])}}}, cue


def deep_squat(t):
    sway = wave(t, 2.5, 0, 1)
    return {'hip': P(-96 - 10 * sway, 150 + 10 * sway), 'torso': 34 - 6 * sway,
            'legs': stand_legs((10, 16), (-10, 16)),
            'arms': {'near': (70, 140), 'far': (66, 136)}}, 'Fersen am Boden, Knie nach aussen drücken'


# ───────────── Kraft ─────────────

def squat(t):
    p = t % 3.0
    u = track(p, [(0, 0.0), (1.3, 1.0), (1.6, 1.0), (3.0, 0.0)])
    return {'hip': P(-4 - 126 * u, 410 - 218 * u), 'torso': 4 + 38 * u,
            'legs': stand_legs((6, 16), (-6, 16)),
            'arms': {'near': (6 + 82 * u, 8 + 82 * u), 'far': (4 + 80 * u, 6 + 82 * u)}}, \
        'Hüfte nach hinten, Rücken gerade' if p < 1.6 else 'Über die Fersen hochdrücken'


def split_squat(t):
    p = t % 3.0
    u = track(p, [(0, 0.0), (1.2, 1.0), (1.6, 1.0), (3.0, 0.0)])
    return {'hip': P(-40 - 6 * u, 388 - 162 * u), 'torso': 3 * u,
            'legs': {'near': {'ankle': P(140, 16), 'foot': 90}, 'far': {'ankle': P(-230, 56), 'foot': 39}},
            'arms': {'near': (-35, 75), 'far': (-30, 80)}}, \
        'Langsam runter, Knie über dem Fuss' if p < 1.6 else 'Kraftvoll nach oben drücken'


def _bridge(theta, single=False):
    sh = P(-250, 26)
    L = LEN['torso'] * S
    th = math.radians(theta)
    hip = (sh[0] + L * math.cos(th), sh[1] - L * math.sin(th))
    up = (sh[0] - hip[0], sh[1] - hip[1])
    lean = lean_of(up)
    legs = {'far': {'ankle': P(90, 16), 'foot': 90, 'kf': 'up'}}
    if single:
        a = 90 + theta - 8
        legs['near'] = {'thigh': a - 40, 'shin': a, 'foot': a + 90}
    else:
        legs['near'] = {'ankle': P(96, 16), 'foot': 90, 'kf': 'up'}
    return {'hip': hip, 'torso': lean, 'head': -lean - 90 - 4, 'legs': legs,
            'arms': {'near': {'hand': P(20, 14)}, 'far': {'hand': P(14, 14)}}}


def glute_bridge(t):
    p = t % 3.0
    th = track(p, [(0, 2.0), (1.0, 32.0), (1.8, 32.0), (3.0, 2.0)])
    return _bridge(th), 'Hüfte hoch, Gesäss fest anspannen' if p < 1.8 else 'Langsam ablegen'


def calf_raise(t):
    p = t % 2.4
    u = track(p, [(0, 0.0), (0.8, 1.0), (1.3, 1.0), (2.4, 0.0)])
    h = 16 + 44 * u
    return {'hip': P(0, LEG + h - 8), 'torso': 1,
            'legs': stand_legs((4, h), (-4, h), 90 - 52 * u, 90 - 52 * u),
            'arms': {'near': (-6, -2), 'far': (-10, -4)}}, 'Ganz hoch auf die Zehen, langsam ablassen'


def push_up(t):
    p = t % 2.6
    a = track(p, [(0, 25.0), (1.1, 9.0), (1.4, 9.0), (2.6, 25.0)])
    A = P(-300, 16)
    BODY = (LEG + LEN['torso']) * S
    d = (math.cos(math.radians(a)), -math.sin(math.radians(a)))
    hip = add(A, d, LEG * S)
    top = add(A, (math.cos(math.radians(25)), -math.sin(math.radians(25))), BODY)
    la = -(90 - a)
    return {'hip': hip, 'torso': 90 - a, 'head': -6,
            'legs': {'near': {'thigh': la, 'shin': la, 'foot': 12}, 'far': {'thigh': la, 'shin': la, 'foot': 12}},
            'arms': {'near': {'hand': (top[0] + 6, FLOOR - 13 * S)}, 'far': {'hand': (top[0], FLOOR - 13 * S)}}}, \
        'Körper wie ein Brett, Brust zum Boden'


def rdl(t):
    p = t % 3.2
    u = track(p, [(0, 0.0), (1.4, 1.0), (1.8, 1.0), (3.2, 0.0)])
    return {'hip': P(-10 - 70 * u, 410 - 22 * u), 'torso': 80 * u, 'head': -10 * u,
            'legs': stand_legs((6, 16), (-6, 16)),
            'arms': {'near': (2 * (1 - u), 2), 'far': (0, 0)}}, \
        'Hüfte nach hinten, Rücken gerade, Knie leicht gebeugt'


# ───────────── Speed ─────────────

def sprint(t):
    ph = 2 * math.pi * t / 0.6
    def leg(o):
        q = ph + o
        th = 22 + 52 * math.sin(q)
        flex = 22 + 78 * max(0.0, math.sin(q - 0.9)) ** 1.2
        return {'thigh': th, 'shin': th - flex, 'foot': th - flex + 80}
    return {'ground': True, 'hip': P(0, 420), 'torso': 12,
            'legs': {'near': leg(0), 'far': leg(math.pi)},
            'arms': {'near': (-48 * math.sin(ph) + 6, -48 * math.sin(ph) + 96),
                     'far': (48 * math.sin(ph) + 6, 48 * math.sin(ph) + 96)}}, 'Aktiver Armeinsatz, auf dem Vorfuss'


def squat_jump(t):
    p = t % 2.4
    u = track(p, [(0, 0.0), (0.7, 1.0), (0.85, 1.0), (1.05, 0.0), (1.45, 0.0), (1.65, 0.7), (2.0, 0.0)])
    air = 0.0
    if 1.0 < p < 1.5:
        air = math.sin(math.pi * (p - 1.0) / 0.5) * 120
    return {'hip': P(-4 - 120 * u, 412 - 210 * u + air), 'torso': 4 + 36 * u,
            'legs': stand_legs((6, 16 + air), (-6, 16 + air), 90 - 0.35 * air, 90 - 0.35 * air),
            'arms': {'near': (-40 * u + 150 * (air / 120), -30 * u + 160 * (air / 120)),
                     'far': (-44 * u + 146 * (air / 120), -34 * u + 156 * (air / 120))}}, \
        'Tief gehen, explosiv abspringen, weich landen'


def split_jump(t):
    p = t % 2.4
    side = 1 if p < 1.2 else -1
    q = p % 1.2
    air = math.sin(math.pi * (q - 0.55) / 0.45) * 90 if 0.55 < q < 1.0 else 0.0
    sw = 0.0 if q < 0.55 else (1.0 if q > 1.0 else (q - 0.55) / 0.45)
    down = track(q, [(0, 0.0), (0.4, 1.0), (0.55, 0.6), (1.0, 0.0), (1.2, 0.0)])
    f1, b1 = 140, -220
    near_x = (f1 if side > 0 else b1) + ((b1 - f1) if side > 0 else (f1 - b1)) * sw
    far_x = (b1 if side > 0 else f1) + ((f1 - b1) if side > 0 else (b1 - f1)) * sw
    def foot(x):
        return 90 if x > 0 else 40
    def h(x):
        return (16 if x > 0 else 52) + air
    return {'hip': P(-40, 380 - 140 * down + air), 'torso': 4,
            'legs': {'near': {'ankle': P(near_x, h(near_x)), 'foot': foot(near_x)},
                     'far': {'ankle': P(far_x, h(far_x)), 'foot': foot(far_x)}},
            'arms': {'near': (-30 * side + 60 * sw * side, 70), 'far': (30 * side - 60 * sw * side, 70)}}, \
        'In der Luft die Beine wechseln, weich landen'


def skippings(t):
    s = t / 0.36
    un = max(0.0, math.sin(2 * math.pi * s))
    uf = max(0.0, math.sin(2 * math.pi * s + math.pi))
    def leg(u):
        return {'thigh': -4 + 48 * u, 'shin': -6 - 20 * u, 'foot': 60 + 10 * u}
    return {'ground': True, 'hip': P(0, 420), 'torso': 5,
            'legs': {'near': leg(un), 'far': leg(uf)},
            'arms': {'near': (-25 + 60 * uf, 65 + 40 * uf), 'far': (-25 + 60 * un, 65 + 40 * un)}}, \
        'Sehr schnelle, kleine Schritte'


# ───────────── Prävention ─────────────

def nordic(t):
    p = t % 4.0
    phi = track(p, [(0, 0.0), (0.3, 0.0), (3.0, 62.0), (3.2, 62.0), (4.0, 0.0)])
    knee = P(-230, 24)
    hip = (knee[0] + math.sin(math.radians(phi)) * LEN['thigh'] * S, knee[1] - math.cos(math.radians(phi)) * LEN['thigh'] * S)

    def partner(d):
        ax, ay = P(-230 - LEN['shin'], 24)
        g = (60, 60, 64)
        d.rounded_rectangle([(ax - 34) * SS, (ay - 38) * SS, (ax + 22) * SS, (ay - 14) * SS], radius=12 * SS, fill=g)
        d.rounded_rectangle([(ax - 38) * SS, (ay - 100) * SS, (ax - 14) * SS, (ay - 32) * SS], radius=12 * SS, fill=g)

    return {'hip': hip, 'torso': phi, 'props': [partner],
            'legs': {'near': {'thigh': -phi, 'shin': -90, 'foot': -95}, 'far': {'thigh': -phi, 'shin': -90, 'foot': -95}},
            'arms': {'near': (40, 135 - phi * 1.45), 'far': (36, 130 - phi * 1.45)}}, \
        'Rumpf gerade, so langsam wie möglich' if p < 3.2 else 'Mit den Händen abfangen, zurückdrücken'


def plank(t):
    breathe = wave(t, 3.0, 0, 1)
    A = P(-300, 16)
    sh_h = (LEN['upper'] + 14) * S
    BODY = (LEG + LEN['torso']) * S
    a = math.degrees(math.asin(max(-1, min(1, ((FLOOR - A[1]) * 0 + sh_h - 16 * S + 2 * breathe) / BODY))))
    d = (math.cos(math.radians(a)), -math.sin(math.radians(a)))
    hip = add(A, d, LEG * S)
    la = -(90 - a)
    return {'hip': hip, 'torso': 90 - a, 'head': -4,
            'legs': {'near': {'thigh': la, 'shin': la, 'foot': 12}, 'far': {'thigh': la, 'shin': la, 'foot': 12}},
            'arms': {'near': (-(90 - a) + 90 - 2, 90), 'far': (-(90 - a) + 90 - 6, 88)}}, \
        'Bauch und Gesäss fest, ruhig weiteratmen'


def balance(t):
    sway = math.sin(2 * math.pi * t / 2.2)
    return {'hip': P(sway * 3, 414), 'torso': sway * 1.5,
            'legs': {'near': {'thigh': 88, 'shin': 2, 'foot': 100}, 'far': {'ankle': P(0, 16), 'foot': 90}},
            'arms': {'near': (70 + sway * 6, 80), 'far': (-60 - sway * 6, -50)}}, 'Auf einem Bein stabil stehen, 30 Sek. je Seite'


def sl_rdl(t):
    p = t % 3.6
    u = track(p, [(0, 0.0), (1.6, 1.0), (2.0, 1.0), (3.6, 0.0)])
    return {'hip': P(-30 * u, 414 - 14 * u), 'torso': 82 * u, 'head': -12 * u,
            'legs': {'near': {'thigh': -84 * u, 'shin': -86 * u, 'foot': 90 - 70 * u}, 'far': {'ankle': P(0, 16), 'foot': 90}},
            'arms': {'near': (6 * (1 - u), 4), 'far': (2, 0)}}, 'Becken gerade halten, Bein und Rumpf eine Linie'


def sl_bridge(t):
    p = t % 3.0
    th = track(p, [(0, 4.0), (1.0, 30.0), (1.8, 30.0), (3.0, 4.0)])
    return _bridge(th, single=True), 'Becken gerade, Gesäss fest anspannen'


# ───────────── Regeneration ─────────────

def quad_stretch(t):
    b = wave(t, 3.0, 0, 1)
    hip = P(0, 414)
    knee = add(hip, vec(4, LEN['thigh'] * S))
    ankle = add(knee, vec(-168, LEN['shin'] * S))
    return {'hip': hip, 'torso': 2 + b,
            'legs': {'near': {'thigh': 4, 'shin': -168, 'foot': -80}, 'far': {'ankle': P(0, 16), 'foot': 90}},
            'arms': {'near': {'hand': (ankle[0] - 4, ankle[1] + 6)}, 'far': (60, 70)}}, 'Knie zusammen, Hüfte leicht nach vorne'


def ham_stretch(t):
    p = t % 4.0
    lean = track(p, [(0, 18.0), (1.6, 62.0), (3.0, 62.0), (4.0, 18.0)])
    hip = P(-150, 40)
    sh = add(hip, (math.sin(math.radians(lean)), -math.cos(math.radians(lean))), LEN['torso'] * S)
    toe = P(-150 + LEG + 40, 40)
    return {'hip': hip, 'torso': lean, 'head': -lean * 0.15,
            'legs': {'near': {'thigh': 90, 'shin': 90, 'foot': 178}, 'far': {'thigh': 90, 'shin': 90, 'foot': 178}},
            'arms': {'near': {'hand': toe}, 'far': {'hand': (toe[0] - 6, toe[1])}}}, 'Rücken lang, mit der Brust zu den Knien'


def calf_stretch(t):
    p = t % 4.0
    u = track(p, [(0, 0.0), (1.5, 1.0), (3.0, 1.0), (4.0, 0.0)])

    def wall(d):
        x = X0 + 330 * S
        d.rounded_rectangle([x * SS, 300 * SS, (x + 26) * SS, FLOOR * SS], radius=6 * SS, fill=(48, 48, 52))

    hip = P(-30 + 30 * u, 372 - 8 * u)
    return {'hip': hip, 'torso': 22 + 6 * u, 'props': [wall],
            'legs': {'near': {'ankle': P(-220, 16), 'foot': 90}, 'far': {'ankle': P(110, 16), 'foot': 90}},
            'arms': {'near': {'hand': P(318, 480)}, 'far': {'hand': P(318, 470)}}}, 'Hintere Ferse am Boden, Bein gestreckt'


def ex(id, fn, title, category, dose, muscles, duration, material='Ohne Material', intensity='Mittel', poster_t=1.4, points=''):
    return dict(id=id, fn=fn, title=title, category=category, dose=dose, muscles=muscles, duration=duration,
                material=material, intensity=intensity, poster_t=poster_t, points=points)


EXERCISES = [
    ex('knieheben', high_knees, 'Knieheben', 'Aktivierung', '2 × 20 Sek.', ('hipflex', 'calves'), 4.2, poster_t=0.18,
       points='Knie bis auf Hüfthöhe\nAuf den Fussballen bleiben\nArme aktiv mitnehmen'),
    ex('anfersen', butt_kicks, 'Anfersen', 'Aktivierung', '2 × 20 Sek.', ('hams',), 4.2, poster_t=0.18,
       points='Fersen zum Gesäss\nKnie zeigen nach unten\nKurze Bodenkontakte'),
    ex('ausfallschritte', walking_lunge, 'Ausfallschritte', 'Aktivierung', '2 × 10 je Bein', ('quads', 'glutes'), 6.0, poster_t=1.3,
       points='Grosser Schritt nach vorne\nHinteres Knie Richtung Boden\nOberkörper aufrecht'),
    ex('pogo-spruenge', pogo, 'Pogo-Sprünge', 'Aktivierung', '2 × 20 Sprünge', ('calves',), 4.0, poster_t=0.35,
       points='Beine fast gestreckt\nNur aus den Fussgelenken springen\nKurzer Bodenkontakt'),
    ex('hueftbeuger-dehnung', hip_flexor_stretch, 'Hüftbeuger-Dehnung', 'Mobilität', '2 × 30 Sek. je Seite', ('hipflex', 'quads'), 8.0, intensity='Leicht', poster_t=2.0,
       points='Hinteres Knie am Boden\nHüfte nach vorne schieben\nGesäss anspannen'),
    ex('beinpendel', leg_swings, 'Beinpendel', 'Mobilität', '2 × 10 je Bein', ('hipflex', 'hams'), 5.6, intensity='Leicht', poster_t=0.7,
       points='An Wand oder Partner abstützen\nBein locker schwingen\nOberkörper bleibt ruhig'),
    ex('raupe', inchworm, 'Raupe (Inchworm)', 'Mobilität', '2 × 5', ('hams', 'core'), 7.0, poster_t=3.4,
       points='Beine möglichst gestreckt\nHände nach vorne bis zum Stütz\nLangsam zurück und aufrollen'),
    ex('tiefe-hocke', deep_squat, 'Tiefe Hocke', 'Mobilität', '2 × 30 Sek.', ('adductors', 'glutes'), 5.0, intensity='Leicht', poster_t=1.0,
       points='Fersen bleiben am Boden\nKnie nach aussen drücken\nBrust aufrichten'),
    ex('kniebeuge', squat, 'Kniebeuge', 'Kraft', '3 × 10', ('quads', 'glutes'), 6.0, poster_t=1.45,
       points='Füsse hüftbreit\nHüfte nach hinten, Rücken gerade\nKnie in Richtung Fussspitzen'),
    ex('split-squat', split_squat, 'Split Squat', 'Kraft', '3 × 8 je Bein', ('quads', 'glutes'), 6.0, poster_t=1.4,
       points='Vorderes Knie über dem Fuss\nHinteres Knie Richtung Boden\nAufrecht bleiben'),
    ex('hueftheben', glute_bridge, 'Hüftheben', 'Kraft', '3 × 12', ('glutes', 'hams'), 6.0, intensity='Leicht', poster_t=1.4,
       points='Füsse nah am Gesäss\nHüfte hoch, bis Körper eine Linie bildet\nOben kurz halten'),
    ex('wadenheben', calf_raise, 'Wadenheben', 'Kraft', '3 × 15', ('calves',), 4.8, intensity='Leicht', poster_t=1.0,
       points='Ganz hoch auf die Zehen\nOben kurz halten\nLangsam ablassen'),
    ex('liegestuetz', push_up, 'Liegestütz', 'Kraft', '3 × 10', ('chest', 'triceps'), 5.2, poster_t=1.25,
       points='Hände unter den Schultern\nKörper wie ein Brett\nBrust bis knapp über den Boden'),
    ex('kreuzheben', rdl, 'Kreuzheben (Hip Hinge)', 'Kraft', '3 × 10', ('hams', 'glutes', 'back'), 6.4, poster_t=1.6,
       points='Knie leicht gebeugt\nHüfte weit nach hinten\nRücken bleibt gerade'),
    ex('steigerungslauf', sprint, 'Steigerungslauf', 'Speed', '4 × 30 m', ('hams', 'glutes'), 3.6, intensity='Hoch', poster_t=0.15,
       points='Langsam starten, steigern\nAktiver Armeinsatz\nAuf dem Vorfuss laufen'),
    ex('sprungkniebeuge', squat_jump, 'Sprungkniebeuge', 'Speed', '3 × 6', ('quads', 'glutes', 'calves'), 4.8, intensity='Hoch', poster_t=1.25,
       points='Tief in die Hocke\nExplosiv abspringen\nWeich und leise landen'),
    ex('wechselsprung', split_jump, 'Ausfallschritt-Sprünge', 'Speed', '3 × 8', ('quads', 'glutes'), 4.8, intensity='Hoch', poster_t=0.78,
       points='Aus dem Ausfallschritt abspringen\nIn der Luft Beine wechseln\nStabil landen'),
    ex('skippings', skippings, 'Skippings', 'Speed', '3 × 15 m', ('calves', 'hipflex'), 3.6, intensity='Hoch', poster_t=0.09,
       points='Sehr schnelle, kleine Schritte\nAuf den Fussballen\nArme mitnehmen'),
    ex('nordic-hamstrings', nordic, 'Nordic Hamstrings', 'Prävention', '3 × 5 · Partner hält die Fersen', ('hams',), 8.0, intensity='Hoch', poster_t=2.6,
       points='Partner hält die Fersen\nKörper von Knie bis Kopf gerade\nSo langsam wie möglich nach vorne'),
    ex('unterarmstuetz', plank, 'Unterarmstütz', 'Prävention', '3 × 30 Sek.', ('core', 'shoulders'), 4.0, poster_t=1.0,
       points='Ellbogen unter den Schultern\nKörper bildet eine Linie\nBauch und Gesäss anspannen'),
    ex('einbeinstand', balance, 'Einbeinstand', 'Prävention', '2 × 30 Sek. je Bein', ('calves', 'glutes'), 4.4, intensity='Leicht', poster_t=0.5,
       points='Knie leicht gebeugt\nBecken gerade\nSteigerung: Augen schliessen'),
    ex('einbeiniges-kreuzheben', sl_rdl, 'Einbeiniges Kreuzheben', 'Prävention', '2 × 8 je Bein', ('hams', 'glutes'), 7.2, poster_t=1.8,
       points='Standbein leicht gebeugt\nBein und Rumpf bilden eine Linie\nBecken bleibt gerade'),
    ex('einbeiniges-hueftheben', sl_bridge, 'Einbeiniges Hüftheben', 'Prävention', '2 × 10 je Bein', ('glutes', 'hams'), 6.0, poster_t=1.4,
       points='Ein Bein gestreckt\nHüfte hoch, Becken gerade\nOben kurz halten'),
    ex('quad-dehnung', quad_stretch, 'Oberschenkel-Dehnung', 'Regeneration', '2 × 30 Sek. je Bein', ('quads', 'hipflex'), 5.0, intensity='Leicht', poster_t=1.0,
       points='Ferse zum Gesäss ziehen\nKnie zusammen\nHüfte leicht nach vorne'),
    ex('hamstring-dehnung', ham_stretch, 'Hamstring-Dehnung', 'Regeneration', '2 × 30 Sek.', ('hams', 'back'), 6.0, intensity='Leicht', poster_t=2.0,
       points='Beine gestreckt\nRücken lang machen\nMit der Brust Richtung Knie'),
    ex('waden-dehnung', calf_stretch, 'Waden-Dehnung', 'Regeneration', '2 × 30 Sek. je Bein', ('calves',), 6.0, intensity='Leicht', poster_t=2.0,
       points='Hände an der Wand\nHintere Ferse am Boden\nHinteres Bein gestreckt'),
]
