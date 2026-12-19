#!/usr/bin/env python3
"""Bake the form coach's realistic body (src/components/form-coach/body.bin) from MakeHuman's CC0 assets.

    python3 scripts/form-coach-body.py            # downloads the pinned MakeHuman files (curl) into a temp folder

MakeHuman's base mesh, targets and default rig weights are CC0 (makehuman/license.txt, section C). This script:
  1. applies the macro targets for a young, athletic adult male to the base mesh;
  2. folds the 163-bone default rig's weights onto the coach's 17 joints (mannequin.ts JOINT_ORDER);
  3. refits the mesh to the coach's skeleton (mannequin.ts SEGMENTS: arms hanging, our bone lengths), so poses,
     IK targets and equipment anchors stay exactly as they are;
  4. closes the hands round a grip (GRIP);
  5. writes positions, 4 joints + weights per vertex, a colour (skin, shorts and short hair, soft-edged) and triangles.

body.bin layout, little endian: u32 nVerts, u32 nIndex, f32 pos[n*3], u8 joint[n*4], u8 weight[n*4] (sum 255),
u8 rgb[n*3] (sRGB), padding to 4 bytes, u16 index[nIndex].
"""
import json, os, struct, subprocess, sys, tempfile
import numpy as np

SHA = 'a8bc2d54ff0ac92e78ff71431b1023eda42bf482'  # makehumancommunity/makehuman master, 2026-12-19
RAW = f'https://raw.githubusercontent.com/makehumancommunity/makehuman/{SHA}/makehuman/data/'
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(tempfile.gettempdir(), f'makehuman-{SHA[:12]}')
OUT = os.path.join(HERE, '..', 'src', 'components', 'form-coach', 'body.bin')

# Must match mannequin.ts JOINT_ORDER.
JOINTS = ['pelvis', 'spine', 'chest', 'neck', 'head', 'shoulderL', 'elbowL', 'wristL', 'shoulderR', 'elbowR', 'wristR',
          'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR']
# The coach's rest skeleton (mannequin.ts SEGMENTS), world metres, y up, facing +z, its left = +x.
OURS = {'pelvis': (0, 0.95), 'spine': (0, 1.05), 'chest': (0, 1.25), 'neck': (0, 1.47), 'head': (0, 1.55),
        'shoulderL': (0.19, 1.42), 'elbowL': (0.19, 1.12), 'wristL': (0.19, 0.86),
        'hipL': (0.09, 0.92), 'kneeL': (0.09, 0.50), 'ankleL': (0.09, 0.08)}
HEIGHT = 1.78
SKIN, SHORTS, HAIR, EYES = (236, 210, 191), (77, 80, 87), (58, 54, 52), (42, 38, 36)  # the exercise clips' look
# MakeHuman bone -> our joint; unlisted bones take their parent's joint (fingers -> wrist, toes -> ankle, jaw -> head).
BONE = {'root': 'pelvis', 'spine05': 'pelvis', 'spine04': 'spine', 'spine03': 'spine', 'spine02': 'chest', 'spine01': 'chest',
        'neck01': 'neck', 'neck02': 'neck', 'neck03': 'head', 'head': 'head'}
for s in 'LR':
    BONE.update({f'pelvis.{s}': 'pelvis', f'clavicle.{s}': 'chest', f'breast.{s}': 'chest',
                 f'upperarm01.{s}': f'shoulder{s}', f'upperarm02.{s}': f'shoulder{s}', f'lowerarm01.{s}': f'elbow{s}',
                 f'lowerarm02.{s}': f'elbow{s}', f'wrist.{s}': f'wrist{s}', f'upperleg01.{s}': f'hip{s}',
                 f'upperleg02.{s}': f'hip{s}', f'lowerleg01.{s}': f'knee{s}', f'lowerleg02.{s}': f'knee{s}', f'foot.{s}': f'ankle{s}'})
# Young adult male, athletic: full muscle, average weight, an even mix of the three races.
TARGETS = [('targets/macrodetails/universal-male-young-maxmuscle-averageweight.target', 1.0),
           ('targets/macrodetails/african-male-young.target', 1 / 3), ('targets/macrodetails/asian-male-young.target', 1 / 3),
           ('targets/macrodetails/caucasian-male-young.target', 1 / 3)]
KEEP = {'body': 0, 'helper-l-eye': 1, 'helper-r-eye': 1}  # the hair helper is a long-hair guide: short hair is painted on


def fetch(rel):
    path = os.path.join(CACHE, rel)
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        subprocess.run(['curl', '-sfL', '-o', path, RAW + rel], check=True)
    return path


def load_obj():
    verts, faces, group = [], [], None
    for line in open(fetch('3dobjs/base.obj')):
        if line.startswith('v '):
            verts.append([float(x) for x in line.split()[1:4]])
        elif line.startswith('g '):
            group = line.split()[1]
        elif line.startswith('f ') and group in KEEP:
            faces.append(([int(t.split('/')[0]) - 1 for t in line.split()[1:]], KEEP[group]))
    return np.array(verts), faces


def apply_targets(v):
    for rel, w in TARGETS:
        for line in open(fetch(rel)):
            p = line.split()
            if len(p) == 4 and not line.startswith('#'):
                v[int(p[0])] += w * np.array([float(x) for x in p[1:]])
    return v


def rot_axis(axis, deg):
    a = axis / np.linalg.norm(axis); t = np.radians(deg)
    k = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * k + (1 - np.cos(t)) * k @ k


# Curl per finger joint, degrees: a grip round a handle or bar (every exercise holds or braces on something).
GRIP = {1: (30, 40, 35), 2: (50, 80, 50), 3: (55, 85, 55), 4: (60, 85, 55), 5: (65, 85, 55)}


THUMB_ACROSS = 35


def make_fists(v, jpos, skel, weights):
    """Close both hands round a grip: each finger chain turns toward the palm, joint by joint (MakeHuman space)."""
    out = v.copy()
    for s in 'LR':
        b = lambda name: f'{name}.{s}'
        bone_head = lambda n: jpos(skel['bones'][n]['head'])
        bone_tail = lambda n: jpos(skel['bones'][n]['tail'])
        wrist, idx, pinky = bone_head(b('wrist')), bone_head(b('finger2-1')), bone_head(b('finger5-1'))
        down = sum(bone_tail(b(f'finger{f}-3')) - bone_head(b(f'finger{f}-1')) for f in (2, 3, 4, 5))
        palm = np.cross(idx - pinky, down); palm /= np.linalg.norm(palm)
        if palm[0] * (1 if s == 'L' else -1) > 0: palm = -palm  # the palms face the thighs
        for f, angles in GRIP.items():
            M = np.eye(4)
            for k, deg in zip((1, 2, 3), angles):
                name = b(f'finger{f}-{k}')
                h = (M @ np.append(bone_head(name), 1))[:3]
                d = (M[:3, :3] @ (bone_tail(name) - bone_head(name)))
                R = np.eye(4); R[:3, :3] = rot_axis(np.cross(d, palm), deg)
                if f == 1 and k == 1:  # the thumb first swings across toward the fingers, then wraps
                    toward = idx - h; toward -= palm * (toward @ palm)
                    R[:3, :3] = rot_axis(np.cross(d, toward), THUMB_ACROSS) @ R[:3, :3]
                T, Ti = np.eye(4), np.eye(4); T[:3, 3] = h; Ti[:3, 3] = -h
                M = T @ R @ Ti @ M
                for i, w in weights[name]:
                    out[i] += w * ((M[:3, :3] @ v[i] + M[:3, 3]) - v[i])
    return out


def rot_between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), float(np.dot(a, b))
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


def main():
    v, faces = load_obj()
    v = apply_targets(v)
    skel = json.load(open(fetch('rigs/default.mhskel')))
    weights = json.load(open(fetch('rigs/default_weights.mhw')))['weights']
    jpos = lambda name: v[skel['joints'][name]].mean(axis=0)
    head = lambda bone: jpos(skel['bones'][bone]['head'])
    v = make_fists(v, jpos, skel, weights)

    # Scale to 1.78 m (body top) and stand on the floor.
    used = sorted({i for f, _ in faces for i in f})
    body_ids = sorted({i for f, part in faces if part == 0 for i in f})
    lo, hi = v[body_ids, 1].min(), v[body_ids, 1].max()
    v = (v - [0, lo, 0]) * (HEIGHT / (hi - lo))
    if head('upperarm01.L')[0] < 0:  # MakeHuman's .L must be the body's left, +x here
        sys.exit('unexpected handedness')
    if jpos(skel['bones']['head']['tail'])[2] < jpos(skel['bones']['head']['head'])[2] - 0.5:
        sys.exit('unexpected facing')

    # Where each of our joints sits on the MakeHuman body, and where it must go.
    mh, ours = {}, {}
    for s, sg in (('L', 1), ('R', -1)):
        for j, b in (('shoulder', 'upperarm01'), ('elbow', 'lowerarm01'), ('wrist', 'wrist'), ('hip', 'upperleg01'),
                     ('knee', 'lowerleg01'), ('ankle', 'foot')):
            mh[j + s] = head(f'{b}.{s}')
            x, y = OURS[j + 'L']
            ours[j + s] = np.array([sg * x, y, 0.0])
    hips = (mh['hipL'] + mh['hipR']) / 2
    mh['pelvis'] = hips + [0, 0.03, 0]
    ours['pelvis'] = np.array([0, 0.95, 0.0])
    shift = ours['pelvis'] - mh['pelvis']
    shift[2] = -hips[2]  # hips centred on z = 0
    for j, b in (('spine', 'spine03'), ('chest', 'spine01'), ('neck', 'neck01'), ('head', 'head')):
        mh[j] = head(b)
        ours[j] = np.array([0, OURS[j][1], mh[j][2] + shift[2]])  # keep the trunk's natural front-to-back curve

    # Per-joint refit: translate onto our joint; limbs also turn onto our bone direction and stretch along it.
    child = {'shoulder': 'elbow', 'elbow': 'wrist', 'hip': 'knee', 'knee': 'ankle'}
    xf = {}
    for j in JOINTS:
        R, axis, ratio = np.eye(3), np.array([0, 1.0, 0]), 1.0
        base = j[:-1] if j[-1] in 'LR' else j
        if base in child:
            c = child[base] + j[-1]
            a, b = mh[c] - mh[j], ours[c] - ours[j]
            R, axis, ratio = rot_between(a, b), a / np.linalg.norm(a), np.linalg.norm(b) / np.linalg.norm(a)
        elif base == 'wrist':
            R = xf['elbow' + j[-1]][1]  # the hand follows the forearm down
        xf[j] = (mh[j], R, axis, ratio)

    # Fold the rig's weights onto our joints.
    parent = {b: d['parent'] for b, d in skel['bones'].items()}
    def ours_of(b):
        while b not in BONE:
            b = parent[b]
        return BONE[b]
    W = np.zeros((len(v), len(JOINTS)))
    for b, pairs in weights.items():
        # The deltoid's top (shoulder01) is shared by trunk and arm, so turning the arm down doesn't square the shoulder.
        split = [('chest', 0.5), (f'shoulder{b[-1]}', 0.5)] if b.startswith('shoulder01.') else [(ours_of(b), 1.0)]
        for name, share in split:
            j = JOINTS.index(name)
            for i, w in pairs:
                W[i, j] += w * share
    lone = W.sum(1) == 0
    W[lone, JOINTS.index('head')] = 1  # eyes and hair cap have no rig weights: they ride the head
    W /= W.sum(1, keepdims=True)

    out = np.zeros_like(v)
    for k, j in enumerate(JOINTS):
        o, R, axis, ratio = xf[j]
        d = v - o
        d = d + np.outer(d @ axis, axis) * (ratio - 1)
        out += W[:, [k]] * (ours[j] + d @ R.T)

    # Compact to used vertices; 4 strongest joints per vertex.
    remap = {o: n for n, o in enumerate(used)}
    pos = out[used].astype('<f4')
    Wu = W[used]
    top = np.argsort(-Wu, axis=1)[:, :4]
    tw = np.take_along_axis(Wu, top, 1)
    tw = tw / tw.sum(1, keepdims=True)
    q = np.round(tw * 255).astype(int)
    q[:, 0] += 255 - q.sum(1)
    eye = np.zeros(len(used), bool)
    for f, p in faces:
        if p:
            eye[[remap[i] for i in f]] = True
    # Soft-edged masks (a centimetre or so), so the shorts' hem and the hairline don't zigzag along the triangles.
    ramp = lambda x, w: np.clip(x / w + 0.5, 0, 1)
    J = {j: Wu[:, k] for k, j in enumerate(JOINTS)}
    arms = sum(J[f'{b}{s}'] for b in ('shoulder', 'elbow', 'wrist') for s in 'LR')
    y, z = pos[:, 1], pos[:, 2]
    shorts = ramp(y - 0.665, 0.012) * ramp(0.985 - y, 0.012) * np.clip(1 - 2 * arms, 0, 1)
    hz = ours['head'][2]
    hair = J['head'] * np.maximum(ramp(y - 1.655, 0.012), ramp(y - 1.575, 0.012) * ramp(hz - 0.015 - z, 0.012))
    col = np.array(SKIN, float)[None] * (1 - shorts - hair)[:, None] + np.outer(shorts, SHORTS) + np.outer(hair, HAIR)
    col = np.clip(col, 0, 255)
    col[eye] = EYES
    rgb = np.round(col).astype(np.uint8)
    tris = []
    for f, _ in faces:
        f = [remap[i] for i in f]
        tris += [[f[0], f[k], f[k + 1]] for k in range(1, len(f) - 1)]
    idx = np.array(tris, '<u2').ravel()

    with open(OUT, 'wb') as fh:
        fh.write(struct.pack('<II', len(pos), len(idx)))
        fh.write(pos.tobytes())
        fh.write(top.astype(np.uint8).tobytes())
        fh.write(q.astype(np.uint8).tobytes())
        fh.write(rgb.tobytes())
        fh.write(b'\0' * ((-rgb.size) % 4))
        fh.write(idx.tobytes())
    print(f'{OUT}: {len(pos)} vertices, {len(idx) // 3} triangles, {os.path.getsize(OUT) // 1024} KiB;'
          f' top {pos[:, 1].max():.3f} m, shoulders x {mh["shoulderL"][0]:.3f}->0.19, upper arm {np.linalg.norm(mh["elbowL"] - mh["shoulderL"]):.3f}->0.30,'
          f' thigh {np.linalg.norm(mh["kneeL"] - mh["hipL"]):.3f}->0.42')


if __name__ == '__main__':
    main()
