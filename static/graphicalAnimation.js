
"use strict";

// CHRISTMAS MAGIC — GPU PARTICLE ANIMATION
// Pahuljica -> snježna gruda -> eksplozija
// -> vihor -> ukrašena rotirajuća jelka

const canvas = document.getElementById("myCanvas");

if (!canvas) {
    throw new Error("Nedostaje #myCanvas");
}

const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: false,
    powerPreference: "high-performance"
});

if (!gl) {
    throw new Error("WebGL nije podržan");
}

const PI = Math.PI;
const TAU = 2 * PI;

const clamp = (x, a = 0, b = 1) =>
    Math.max(a, Math.min(b, x));

const ease = x => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
};

const progress = (t, a, b) =>
    ease((t - a) / (b - a));

const mix = (a, b, f) =>
    a + (b - a) * f;

const hash = (i, s = 0) => {
    const v =
        Math.sin(i * 127.1 + s * 311.7) *
        43758.5453;

    return v - Math.floor(v);
};

const color = {
    ice: [0.45, 0.82, 1],
    frost: [0.79, 0.94, 1],
    white: [1, 1, 1],
    shade: [0.28, 0.53, 0.74],

    dark: [0.025, 0.20, 0.12],
    green: [0.06, 0.43, 0.24],
    bright: [0.20, 0.76, 0.38],

    gold: [1, 0.75, 0.22],
    red: [1, 0.15, 0.22],
    silver: [0.83, 0.91, 1],
    wood: [0.44, 0.26, 0.12]
};

// ========================================
// 1. VERTEX SHADER
// ========================================

const vertexShader = `
precision highp float;

attribute vec3 aPos;
attribute vec3 aTarget;
attribute vec3 aColor;

attribute float aSize;
attribute float aSeed;
attribute float aLevel;
attribute float aKind;

uniform float uTime;
uniform float uMode;
uniform float uPhase;
uniform float uScale;
uniform float uAlpha;
uniform float uGlow;

uniform float uRotX;
uniform float uRotY;
uniform float uRotZ;

uniform float uDpr;
uniform vec2 uResolution;

varying vec3 vColor;
varying float vAlpha;
varying float vGlow;

const float TAU = 6.28318530718;

void main() {
    vec3 p = aPos;
    float alpha = uAlpha;
    float sparkle = aKind;

    // PAHULJICA
    if (uMode < 0.5) {
        float appear = smoothstep(
            aLevel * 0.17,
            aLevel * 0.17 + 0.31,
            uPhase
        );

        p *= appear;
        alpha *= appear;
    }

    // EKSPLOZIJA -> VIHOR -> JELKA
    else if (uMode > 1.5 && uMode < 2.5) {
        float q = uPhase;

        vec3 dir = normalize(
            aPos + vec3(0.001, 0.002, 0.003)
        );

        float blast = smoothstep(
            0.0, 0.16, q
        );

        float gather = smoothstep(
            0.18, 0.48, q
        );

        float settle = smoothstep(
            0.54, 0.91, q
        );

        float radius = 90.0 + aSeed * 170.0;

        vec3 explosion = dir * radius * blast;

        explosion.y +=
            sin(aSeed * 28.0 + uTime * 2.0) *
            14.0 * blast;

        // Kontinuirani prijelaz u vihor.
        float baseAngle =
            aSeed * TAU * 3.0 +
            uTime * 3.4;

        float h = clamp(
            (aTarget.y + 215.0) / 440.0,
            0.0,
            1.0
        );

        float vRadius = mix(
            85.0, 20.0, h
        );

        float yTravel = mix(
            175.0,
            aTarget.y,
            smoothstep(0.40, 0.79, q)
        );

        vec3 vortex = vec3(
            cos(baseAngle + h * 13.0) * vRadius,
            yTravel,
            sin(baseAngle + h * 13.0) * vRadius
        );

        p = mix(
            explosion,
            vortex,
            gather
        );

        p = mix(
            p,
            aTarget,
            settle
        );

        alpha *= mix(
            0.72,
            1.0,
            settle
        );
    }

    // RASPRŠIVANJE PREOSTALIH ČESTICA
    else if (uMode > 2.5) {
        float q = uPhase;

        float a =
            aSeed * TAU * 4.0 +
            uTime * 2.7;

        float r =
            65.0 + aSeed * 105.0;

        vec3 swirl = vec3(
            cos(a) * r,
            mix(165.0, -95.0, aSeed),
            sin(a) * r
        );

        vec3 escapeDir = normalize(
            vec3(
                cos(aSeed * TAU),
                (aSeed - 0.45) * 1.5,
                sin(aSeed * TAU)
            )
        );

        float escape = smoothstep(
            0.0, 1.0, q
        );

        p = mix(
            swirl,
            swirl + escapeDir *
                (260.0 + aSeed * 200.0),
            escape
        );

        alpha *= 1.0 - escape;
    }

    p *= uScale;

    // ====================================
    // PRAVA 3D ROTACIJA — X, Y, Z
    // ====================================

    float cx = cos(uRotX);
    float sx = sin(uRotX);

    p = vec3(
        p.x,
        p.y * cx - p.z * sx,
        p.y * sx + p.z * cx
    );

    float cy = cos(uRotY);
    float sy = sin(uRotY);

    p = vec3(
        p.x * cy + p.z * sy,
        p.y,
        -p.x * sy + p.z * cy
    );

    float cz = cos(uRotZ);
    float sz = sin(uRotZ);

    p = vec3(
        p.x * cz - p.y * sz,
        p.x * sz + p.y * cz,
        p.z
    );

    float perspective =
        800.0 /
        max(360.0, 800.0 - p.z * 0.34);

    vec2 screen = p.xy * perspective;

    // Retina / mobilna prilagodba.
    vec2 cssResolution =
        uResolution / uDpr;

    gl_Position = vec4(
        screen * 2.0 /
        cssResolution *
        vec2(1.0, -1.0),
        0.0,
        1.0
    );

    float size =
        aSize *
        perspective *
        uDpr *
        uScale *
        (sparkle > 0.5 ? 1.18 : 1.0);

    gl_PointSize = clamp(
        size,
        1.0,
        14.0 * uDpr
    );

    vColor = aColor;
    vAlpha = alpha;

    if (sparkle > 0.5) {
        vAlpha *=
            0.78 +
            0.22 * sin(
                uTime * 3.0 +
                aSeed * 32.0
            );
    }

    vGlow = uGlow;
}
`;

// ========================================
// 2. FRAGMENT SHADER
// ========================================

const fragmentShader = `
precision highp float;

varying vec3 vColor;
varying float vAlpha;
varying float vGlow;

void main() {
    float d = length(
        gl_PointCoord - vec2(0.5)
    );

    float core =
        1.0 - smoothstep(
            0.015, 0.20, d
        );

    float halo =
        1.0 - smoothstep(
            0.08, 0.50, d
        );

    float glow =
        1.0 + vGlow * 1.55;

    float a =
        (core * 0.77 + halo * 0.35) *
        vAlpha *
        glow;

    vec3 c = mix(
        vColor,
        vec3(1.0),
        core * (
            0.24 +
            0.30 * clamp(vGlow, 0.0, 1.0)
        )
    );

    gl_FragColor = vec4(
        c,
        clamp(a, 0.0, 1.0)
    );
}
`;

// ========================================
// 3. WEBGL PROGRAM
// ========================================

function compile(type, src) {
    const shader = gl.createShader(type);

    gl.shaderSource(shader, src);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(
        shader,
        gl.COMPILE_STATUS
    )) {
        throw new Error(
            gl.getShaderInfoLog(shader)
        );
    }

    return shader;
}

const program = gl.createProgram();

gl.attachShader(
    program,
    compile(gl.VERTEX_SHADER, vertexShader)
);

gl.attachShader(
    program,
    compile(gl.FRAGMENT_SHADER, fragmentShader)
);

gl.linkProgram(program);

if (!gl.getProgramParameter(
    program,
    gl.LINK_STATUS
)) {
    throw new Error(
        gl.getProgramInfoLog(program)
    );
}

gl.useProgram(program);

const A = {};

for (const [key, name] of Object.entries({
    pos: "aPos",
    target: "aTarget",
    color: "aColor",
    size: "aSize",
    seed: "aSeed",
    level: "aLevel",
    kind: "aKind"
})) {
    A[key] = gl.getAttribLocation(
        program, name
    );
}

const U = {};

for (const [key, name] of Object.entries({
    time: "uTime",
    mode: "uMode",
    phase: "uPhase",
    scale: "uScale",
    alpha: "uAlpha",
    glow: "uGlow",
    rx: "uRotX",
    ry: "uRotY",
    rz: "uRotZ",
    dpr: "uDpr",
    resolution: "uResolution"
})) {
    U[key] = gl.getUniformLocation(
        program, name
    );
}

// ========================================
// 4. SUSTAV ČESTICA
// ========================================

const snow = [];
const ball = [];
const tree = [];
const wisps = [];

function add(
    arr,
    x, y, z,
    col,
    size = 3,
    seed = 0,
    level = 0,
    kind = 0,
    target = null
) {
    const p = target || [x, y, z];

    arr.push(
        x, y, z,
        p[0], p[1], p[2],
        col[0], col[1], col[2],
        size, seed, level, kind
    );
}

// ========================================
// 5. FRAKTALNA PAHULJICA
// ========================================

function line(
    x1, y1, x2, y2,
    depth, level
) {
    const steps = Math.max(
        2,
        Math.ceil(
            Math.hypot(
                x2 - x1,
                y2 - y1
            ) / 1.7
        )
    );

    for (let i = 0; i <= steps; i++) {
        const f = i / steps;

        add(
            snow,
            mix(x1, x2, f),
            mix(y1, y2, f),
            (hash(i + depth * 100, 8) - 0.5) * 2,
            depth >= 2
                ? color.white
                : color.ice,
            depth >= 2 ? 4 : 3.1,
            hash(i + depth * 31, 7),
            level
        );
    }
}

function branch(
    x, y, angle, length,
    depth, level
) {
    const ex =
        x + Math.cos(angle) * length;

    const ey =
        y + Math.sin(angle) * length;

    line(
        x, y, ex, ey,
        depth, level
    );

    if (depth === 0) return;

    for (const f of [0.48, 0.75]) {
        for (const side of [-1, 1]) {
            branch(
                mix(x, ex, f),
                mix(y, ey, f),
                angle + side * PI / 3,
                length *
                    (depth >= 2 ? 0.34 : 0.28),
                depth - 1,
                level + 1
            );
        }
    }
}

for (let i = 0; i < 6; i++) {
    branch(
        0, 0,
        i * TAU / 6,
        145, 3, 0
    );
}

for (let i = 0; i < 240; i++) {
    const a = hash(i, 11) * TAU;
    const r = Math.sqrt(hash(i, 12)) * 14;

    add(
        snow,
        Math.cos(a) * r,
        Math.sin(a) * r,
        0,
        color.white,
        4,
        hash(i, 13)
    );
}

// ========================================
// 6. SNJEŽNA GRUDA
// ========================================

const goldenAngle =
    PI * (3 - Math.sqrt(5));

for (let i = 0; i < 15500; i++) {
    const y =
        1 - 2 * (i + 0.5) / 15500;

    const r = Math.sqrt(1 - y * y);
    const a = i * goldenAngle;

    const nx = Math.cos(a) * r;
    const nz = Math.sin(a) * r;

    const rough =
        Math.sin(nx * 31 + y * 24) * 1.6 +
        Math.sin(nz * 39 - y * 19) * 1.2 +
        (hash(i, 201) - 0.5) * 4.5;

    const radius = 149 + rough;

    const light =
        nx * -0.35 +
        y * -0.42 +
        nz * 0.75;

    const c =
        light > 0.35 ? color.white :
        light > -0.1 ? color.frost :
        light > -0.5 ? color.ice :
        color.shade;

    const sparkle =
        hash(i, 202) > 0.978;

    add(
        ball,
        nx * radius,
        y * radius,
        nz * radius,
        sparkle ? color.white : c,
        3.2 + hash(i, 203) * 1.2,
        hash(i, 204),
        0,
        sparkle ? 1 : 0
    );
}

// Unutarnji kristali snijega.
for (let i = 0; i < 3600; i++) {
    const a = hash(i, 210) * TAU;
    const u = hash(i, 211) * 2 - 1;

    const r =
        149 * (
            0.70 +
            hash(i, 212) * 0.28
        );

    const ring = Math.sqrt(1 - u * u);

    add(
        ball,
        Math.cos(a) * ring * r,
        u * r,
        Math.sin(a) * ring * r,
        i % 4
            ? color.frost
            : color.white,
        2.7,
        hash(i, 213)
    );
}

// ========================================
// 7. GEOMETRIJA JELKE
// ========================================

const TOP = -202;
const BOTTOM = 180;
const HEIGHT = BOTTOM - TOP;

function radiusAt(y) {
    const h = clamp(
        (y - TOP) / HEIGHT
    );

    return (
        8 +
        Math.pow(h, 0.85) * 153
    );
}

let particleId = 0;

function addTree(
    x, y, z,
    c, size, seed,
    kind = 0
) {
    const i = particleId++;

    const a = hash(i, 81) * TAU;
    const u = hash(i, 82) * 2 - 1;

    const r =
        1 + hash(i, 83) * 6;

    const ring = Math.sqrt(1 - u * u);

    add(
        tree,
        Math.cos(a) * ring * r,
        u * r,
        Math.sin(a) * ring * r,
        c,
        size,
        seed,
        0,
        kind,
        [x, y, z]
    );
}

// Manje čestica na mobitelima.
const mobile = window.matchMedia(
    "(max-width: 600px)"
).matches;

const foliageCount =
    mobile ? 12500 : 18000;

const branchSteps =
    mobile ? 54 : 78;

// ========================================
// 8. KROŠNJA
// ========================================

for (let i = 0; i < foliageCount; i++) {
    const h =
        Math.pow(hash(i, 30), 0.8);

    const y = TOP + h * HEIGHT;
    const a = hash(i, 31) * TAU;

    const r =
        radiusAt(y) *
        Math.sqrt(hash(i, 32)) *
        (
            0.9 +
            0.1 * Math.cos(
                a * 14 + h * 27
            )
        );

    const v = hash(i, 33);

    const c =
        v < 0.25 ? color.dark :
        v < 0.72 ? color.green :
        color.bright;

    addTree(
        Math.cos(a) * r,
        y,
        Math.sin(a) * r,
        c,
        3.1 + hash(i, 34) * 1.3,
        hash(i, 35)
    );
}

// ========================================
// 9. GRANE I IGLICE
// ========================================

for (let layer = 0; layer < 13; layer++) {
    const h =
        (layer + 0.5) / 13;

    const y = TOP + h * HEIGHT;
    const length = radiusAt(y);

    for (let b = 0; b < 17; b++) {
        const a =
            b * TAU / 17 +
            layer * 0.19;

        for (let j = 0; j < branchSteps; j++) {
            const t =
                j / (branchSteps - 1);

            const r = t * length;

            for (let n = -1; n <= 1; n++) {
                addTree(
                    Math.cos(a) * r +
                        Math.cos(a + PI / 2) *
                        n * 5,

                    y + t * t * 19 -
                        (1 - t) * 5,

                    Math.sin(a) * r +
                        Math.sin(a + PI / 2) *
                        n * 5,

                    n === 0
                        ? color.bright
                        : color.green,

                    3.6,
                    hash(j + b * 100, n)
                );
            }
        }
    }
}

// ========================================
// 10. DEBLO
// ========================================

for (let i = 0; i < 1200; i++) {
    const a = hash(i, 40) * TAU;

    const r =
        Math.sqrt(hash(i, 41)) * 17;

    addTree(
        Math.cos(a) * r,
        133 + hash(i, 42) * 90,
        Math.sin(a) * r,
        color.wood,
        3.7,
        hash(i, 43)
    );
}

// ========================================
// 11. ZLATNE LAMPICE
// ========================================

for (let i = 0; i < 2700; i++) {
    const t = i / 2699;

    const y =
        BOTTOM - t * HEIGHT;

    const a =
        t * TAU * 7.5;

    const r =
        radiusAt(y) * 1.02;

    addTree(
        Math.cos(a) * r,
        y,
        Math.sin(a) * r,
        color.gold,
        4.2,
        hash(i, 44),
        1
    );
}

// ========================================
// 12. BOŽIĆNE KUGLICE NA JELKI
// ========================================

for (let i = 0; i < 125; i++) {
    const h =
        0.10 +
        hash(i, 45) * 0.83;

    const y = TOP + h * HEIGHT;
    const a = hash(i, 46) * TAU;

    const r =
        radiusAt(y) * 0.99;

    const cx = Math.cos(a) * r;
    const cz = Math.sin(a) * r;

    const c =
        i % 3 === 0 ? color.red :
        i % 3 === 1 ? color.gold :
        color.silver;

    for (let j = 0; j < 28; j++) {
        const yy =
            1 - 2 * (j + 0.5) / 28;

        const rr =
            Math.sqrt(1 - yy * yy);

        const aa =
            j * goldenAngle;

        addTree(
            cx +
                Math.cos(aa) * rr * 5,

            y + yy * 5,

            cz +
                Math.sin(aa) * rr * 5,

            c,
            4.7,
            hash(i * 31 + j, 47),
            1
        );
    }
}

// ========================================
// 13. ZLATNA ZVIJEZDA
// ========================================

const star = [];

for (let i = 0; i < 10; i++) {
    const a =
        -PI / 2 + i * PI / 5;

    const r =
        i % 2 === 0 ? 30 : 13;

    star.push([
        Math.cos(a) * r,
        Math.sin(a) * r
    ]);
}

function insideStar(x, y) {
    let inside = false;

    for (let i = 0, j = 9; i < 10; j = i++) {
        const [xi, yi] = star[i];
        const [xj, yj] = star[j];

        if (
            (yi > y) !== (yj > y) &&
            x < (
                (xj - xi) *
                (y - yi) /
                (yj - yi) +
                xi
            )
        ) {
            inside = !inside;
        }
    }

    return inside;
}

for (let i = 0; i < 5500; i++) {
    const x =
        (hash(i, 50) * 2 - 1) * 31;

    const y =
        (hash(i, 51) * 2 - 1) * 31;

    if (insideStar(x, y)) {
        addTree(
            x,
            TOP - 19 + y,
            (hash(i, 52) - 0.5) * 8,
            color.gold,
            5.2,
            hash(i, 53),
            1
        );
    }
}

// ========================================
// 14. DODATNE ČESTICE VIHORA
// ========================================

const wispCount =
    mobile ? 2400 : 4600;

for (let i = 0; i < wispCount; i++) {
    const a = hash(i, 91) * TAU;
    const u = hash(i, 92) * 2 - 1;

    const r =
        2 + hash(i, 93) * 5;

    const ring = Math.sqrt(1 - u * u);

    const c =
        i % 5 === 0 ? color.gold :
        i % 3 === 0 ? color.frost :
        color.ice;

    add(
        wisps,
        Math.cos(a) * ring * r,
        u * r,
        Math.sin(a) * ring * r,
        c,
        2.3 + hash(i, 94) * 1.4,
        hash(i, 95)
    );
}

// ========================================
// 15. GPU BUFFERI
// ========================================

function mesh(values) {
    const buffer = gl.createBuffer();

    gl.bindBuffer(
        gl.ARRAY_BUFFER,
        buffer
    );

    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(values),
        gl.STATIC_DRAW
    );

    return {
        buffer,
        count: values.length / 13
    };
}

const M = {
    snow: mesh(snow),
    ball: mesh(ball),
    tree: mesh(tree),
    wisps: mesh(wisps)
};

function bind(m) {
    gl.bindBuffer(
        gl.ARRAY_BUFFER,
        m.buffer
    );

    const attrs = [
        [A.pos, 3, 0],
        [A.target, 3, 3],
        [A.color, 3, 6],
        [A.size, 1, 9],
        [A.seed, 1, 10],
        [A.level, 1, 11],
        [A.kind, 1, 12]
    ];

    for (const [loc, size, offset] of attrs) {
        if (loc < 0) continue;

        gl.enableVertexAttribArray(loc);

        gl.vertexAttribPointer(
            loc,
            size,
            gl.FLOAT,
            false,
            52,
            offset * 4
        );
    }
}

gl.enable(gl.BLEND);

gl.blendFunc(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA
);

gl.disable(gl.DEPTH_TEST);

gl.clearColor(0, 0, 0, 0);

// ========================================
// 16. RESPONSIVE — MOBITELI
// ========================================

let cssMin = 600;

function resize() {
    const rect =
        canvas.getBoundingClientRect();

    const dpr = Math.min(
        window.devicePixelRatio || 1,
        1.5
    );

    const width = Math.max(
        1,
        Math.round(rect.width * dpr)
    );

    const height = Math.max(
        1,
        Math.round(rect.height * dpr)
    );

    if (
        canvas.width !== width ||
        canvas.height !== height
    ) {
        canvas.width = width;
        canvas.height = height;
    }

    gl.viewport(
        0, 0,
        width, height
    );

    gl.uniform2f(
        U.resolution,
        width, height
    );

    gl.uniform1f(
        U.dpr,
        dpr
    );

    cssMin = Math.min(
        rect.width,
        rect.height
    );
}

window.addEventListener(
    "resize",
    resize
);

if ("ResizeObserver" in window) {
    new ResizeObserver(resize).observe(canvas);
}

resize();

// ========================================
// 17. CRTANJE
// ========================================

function draw(
    m,
    mode,
    q,
    scale = 1,
    alpha = 1,
    glow = 0,
    rx = 0,
    ry = 0,
    rz = 0
) {
    if (alpha <= 0.001) return;

    bind(m);

    gl.uniform1f(U.mode, mode);
    gl.uniform1f(U.phase, q);
    gl.uniform1f(U.scale, scale);
    gl.uniform1f(U.alpha, alpha);
    gl.uniform1f(U.glow, glow);

    gl.uniform1f(U.rx, rx);
    gl.uniform1f(U.ry, ry);
    gl.uniform1f(U.rz, rz);

    gl.drawArrays(
        gl.POINTS,
        0,
        m.count
    );
}

// ========================================
// 18. ROTACIJA PAHULJICE
// ========================================

function snowRotation(t) {
    return [
        t * 0.31 +
            Math.sin(t * 0.37) * 0.50,

        t * 0.47 +
            Math.sin(t * 0.23 + 1.4) * 0.68,

        t * 0.24 +
            Math.sin(t * 0.29 + 2.3) * 0.43
    ];
}

// ========================================
// 19. GLAVNA ANIMACIJA
// ========================================

let start = null;

function frame(ms) {
    if (start === null) {
        start = ms;
    }

    const t = (ms - start) / 1000;

    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform1f(U.time, t);

    // Veći prikaz, uz prilagodbu mobitelima.
    const fit = Math.max(
        0.15,
        Math.min(
            1.38,
            (cssMin * 0.47) / 260
        )
    );

    // ====================================
    // 0–10: PAHULJICA RASTE I ROTIRA SE
    // ====================================

    if (t < 10) {
        const [x, y, z] = snowRotation(t);

        draw(
            M.snow,
            0,
            progress(t, 0, 9.5),
            fit,
            1,
            0,
            x, y, z
        );
    }

    // ====================================
    // 10–12.5: PAHULJICA RASTE I SJAJI
    // ====================================

    else if (t < 12.5) {
        const [x, y, z] = snowRotation(t);

        const grow =
            progress(t, 10, 12.5);

        draw(
            M.snow,
            0,
            1,
            fit * (1 + 0.28 * grow),
            1,
            0.95 * Math.sin(grow * PI),
            x, y, z
        );
    }

    // ====================================
    // 12.5–15.2: IMPLOZIJA PAHULJICE
    // ====================================

    else if (t < 15.2) {
        const [x, y, z] = snowRotation(t);

        const collapse =
            progress(t, 12.5, 15.2);

        draw(
            M.snow,
            0,
            1,
            fit * 1.28 * (1 - collapse),
            1 - 0.4 * collapse,
            0.3 * (1 - collapse),
            x, y, z
        );
    }

    // ====================================
    // 15.2–20.5: NASTAJE SNJEŽNA GRUDA
    // ====================================

    else if (t < 20.5) {
        const grow =
            progress(t, 15.2, 20.5);

        draw(
            M.ball,
            1,
            1,
            fit * grow,
            grow,
            0.18,
            0,
            (t - 15.2) * 0.19,
            0
        );
    }

    // ====================================
    // 20.5–23.2: GRUDA ZASVIJETLI
    // ====================================

    else if (t < 23.2) {
        const flash = Math.sin(
            progress(t, 20.5, 23.2) * PI
        );

        draw(
            M.ball,
            1,
            1,
            fit,
            1,
            flash * 1.15,
            0,
            (t - 15.2) * 0.19,
            0
        );
    }

    // ====================================
    // 23.2–25.5: GRUDA NARASTE 30%
    // ====================================

    else if (t < 25.5) {
        const grow =
            progress(t, 23.2, 25.5);

        draw(
            M.ball,
            1,
            1,
            fit * (1 + 0.30 * grow),
            1,
            0.22,
            0,
            (t - 15.2) * 0.19,
            0
        );
    }

    // ====================================
    // 25.5–27.7: IMPLOZIJA GRUDE
    // ====================================

    else if (t < 27.7) {
        const collapse =
            progress(t, 25.5, 27.7);

        draw(
            M.ball,
            1,
            1,
            fit * 1.30 * (1 - collapse),
            1 - 0.35 * collapse,
            0.25 * (1 - collapse),
            0,
            (t - 15.2) * 0.19,
            0
        );
    }

    // ====================================
    // 27.7–43.5:
    // EKSPLOZIJA -> VIHOR -> JELKA
    // ====================================

    else if (t < 43.5) {
        const q =
            (t - 27.7) /
            (43.5 - 27.7);

        draw(
            M.tree,
            2,
            q,
            fit,
            1,
            0.10
        );

        draw(
            M.wisps,
            2,
            q,
            fit,
            0.70,
            0.25
        );
    }

    // ====================================
    // 43.5–44:
    // JELKA JE GOTOVA — KRATKA PAUZA
    // ====================================

    else if (t < 44) {
        draw(
            M.tree,
            2,
            1,
            fit,
            1,
            0.08
        );

        draw(
            M.wisps,
            3,
            0,
            fit,
            0.75,
            0.20
        );
    }

    // ====================================
    // 44–47.5:
    // VIŠAK ČESTICA SE RASPRŠUJE
    // ====================================

    else if (t < 47.5) {
        const escape =
            progress(t, 44, 47.5);

        draw(
            M.tree,
            2,
            1,
            fit,
            1,
            0.05,
            0,
            (t - 44) * 0.10,
            0
        );

        draw(
            M.wisps,
            3,
            escape,
            fit,
            0.75,
            0.20
        );
    }

    // ====================================
    // 47.5+:
    // JELKA OSTAJE I POLAKO SE ROTIRA
    // ====================================

    else {
        draw(
            M.tree,
            2,
            1,
            fit,
            1,
            0.04,
            0,
            (t - 44) * 0.10,
            0
        );
    }

    requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

console.log(
    "Christmas Magic ready:",
    Object.fromEntries(
        Object.entries(M).map(
            ([key, value]) => [
                key,
                value.count
            ]
        )
    )
);
