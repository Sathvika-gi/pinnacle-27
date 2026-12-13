import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BRAND_ASSETS } from '../config/symposium';
import timelineJson from '../pinnacle-timeline.json';

export type IntroStage = 'intro' | 'impact' | 'reveal' | 'done';

interface IntroLoaderProps {
  enabled: boolean;
  onStageChange?: (stage: IntroStage) => void;
  onComplete: () => void;
}

interface CurveSpec {
  type: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | 'bezier' | string;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
}

interface KeyframePoint {
  t: number;
  value: number;
  curve?: CurveSpec;
}

interface TimelineConfig {
  mode: 'lightning' | 'circuit' | string;
  tLogo: number;
  dAsm: number;
  warpEnd: number;
  warpFade: number;
  flipStart: number;
  dFlip?: number;
  flipTurns: number;
  slamPull: number;
  warpSpeed: number;
  warpRamp: number;
  streakLen: number;
  streakBright: number;
  warpFov: number;
  warpTint: string;
  spinStart: number;
  spinLen: number;
  spinTurns: number;
  spinTilt: number;
  shardGlow: number;
  shardSpread: number;
  flashAmt: number;
  shockAmp: number;
  shockSpeed: number;
  shockLen: number;
  ringSpeed: number;
  ringGlow: number;
  shake: number;
  dockSquash: number;
  fxCore: string;
  fxGlow: string;
  boltCount: number;
  boltWaves: number;
  boltLen: number;
  boltWidth: number;
  boltJag: number;
  boltGlow: number;
  circuitCount: number;
  circuitRings: number;
  circuitWidth: number;
  impactStart: number;
  impactFxStart: number;
  shockStart: number;
  dockStart: number;
  dockLen: number;
  revealGap: number;
  revealStart: number;
  itemStagger: number;
  exposure: number;
  contrast: number;
  saturation: number;
  warmth: number;
  bloom: number;
  bloomThr: number;
  bloomRad: number;
  ca: number;
  vignette: number;
  grain: number;
  flare: number;
  keyframes: Record<string, KeyframePoint[]>;
  keyframeCurves: Record<string, CurveSpec>;
  editor?: boolean;
  [key: string]: unknown;
}

const DEFAULT_CONFIG: TimelineConfig = {
  mode: 'lightning',
  tLogo: 2.1,
  dAsm: 3,
  warpEnd: 2.5,
  warpFade: 1.6,
  flipStart: 5.4,
  flipTurns: 1,
  slamPull: 0.5,
  warpSpeed: 210,
  warpRamp: 1.35,
  streakLen: 0.13,
  streakBright: 3.6,
  warpFov: 90,
  warpTint: '#fff7d6',
  spinStart: 1.95,
  spinLen: 3.1,
  spinTurns: 2,
  spinTilt: 0.6,
  shardGlow: 0,
  shardSpread: 1.45,
  flashAmt: 0.25,
  shockAmp: 205,
  shockSpeed: 1550,
  shockLen: 1.9,
  ringSpeed: 1100,
  ringGlow: 1,
  shake: 34,
  dockSquash: 0,
  fxCore: '#ffe18c',
  fxGlow: '#ffaa1e',
  boltCount: 10,
  boltWaves: 3,
  boltLen: 0.43,
  boltWidth: 2,
  boltJag: 1.1,
  boltGlow: 1,
  circuitCount: 16,
  circuitRings: 3,
  circuitWidth: 1,
  impactStart: 6.2,
  impactFxStart: 6.2,
  shockStart: 6.2,
  dockStart: 8.1,
  dockLen: 0.9,
  revealGap: 0.05,
  revealStart: 9.05,
  itemStagger: 0.19,
  exposure: 1.2,
  contrast: 0.95,
  saturation: 1.3,
  warmth: 0,
  bloom: 1.2,
  bloomThr: 0.6,
  bloomRad: 1.25,
  ca: 0,
  vignette: 0.3,
  grain: 0.03,
  flare: 1.3,
  keyframes: {},
  keyframeCurves: {
    warp: { type: 'easeInOut', x1: 0.42, y1: 0, x2: 0.58, y2: 1 },
    shard: { type: 'easeInOut', x1: 0.42, y1: 0, x2: 0.58, y2: 1 },
    spin: { type: 'easeInOut', x1: 0.42, y1: 0, x2: 0.58, y2: 1 },
    shock: { type: 'easeInOut', x1: 0.42, y1: 0, x2: 0.58, y2: 1 },
    impact: { type: 'easeInOut', x1: 0.42, y1: 0, x2: 0.58, y2: 1 },
    dock: { type: 'easeInOut', x1: 0.42, y1: 0, x2: 0.58, y2: 1 },
    reveal: { type: 'easeInOut', x1: 0.42, y1: 0, x2: 0.58, y2: 1 },
  },
};

const cl = (x: number) => Math.max(0, Math.min(1, x));
const sm = (a: number, b: number, x: number) => {
  const u = cl((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

function rgb(hex: string): [number, number, number] {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbaPrefix(hex: string): string {
  return `rgba(${rgb(hex).join(',')},`;
}

function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function solveBezier(c: CurveSpec, x: number, iterations: number): number {
  const bez = (a: number, b: number, t: number) =>
    3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  let lo = 0;
  let hi = 1;
  let t = x;
  const x1 = c.x1 ?? 0.42;
  const x2 = c.x2 ?? 0.58;
  const y1 = c.y1 ?? 0;
  const y2 = c.y2 ?? 1;
  for (let i = 0; i < iterations; i++) {
    const bx = bez(x1, x2, t);
    if (bx < x) lo = t;
    else hi = t;
    t = (lo + hi) / 2;
  }
  return bez(y1, y2, t);
}

function easeKF(c: CurveSpec | undefined, x: number): number {
  const u = cl(x);
  if (!c || c.type === 'easeInOut') return u * u * (3 - 2 * u);
  if (c.type === 'linear') return u;
  if (c.type === 'easeIn') return u * u;
  if (c.type === 'easeOut') return 1 - (1 - u) * (1 - u);
  return solveBezier(c, u, 14);
}

function easeAnim(cfg: TimelineConfig, key: string, x: number): number {
  const u = cl(x);
  const c = cfg.keyframeCurves?.[key] ?? {
    type: 'easeInOut',
    x1: 0.42,
    y1: 0,
    x2: 0.58,
    y2: 1,
  };
  if (c.type === 'linear') return u;
  if (c.type === 'easeIn') return u * u;
  if (c.type === 'easeOut') return 1 - (1 - u) * (1 - u);
  if (c.type === 'easeInOut') return u * u * (3 - 2 * u);
  return solveBezier(c, u, 12);
}

function buildConfig(): TimelineConfig {
  const raw = timelineJson as Partial<TimelineConfig>;
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    keyframes: { ...(raw.keyframes ?? {}) },
    keyframeCurves: {
      ...DEFAULT_CONFIG.keyframeCurves,
      ...(raw.keyframeCurves ?? {}),
    },
  };
}

export function IntroLoader({
  enabled,
  onStageChange,
  onComplete,
}: IntroLoaderProps) {
  const [visible, setVisible] = useState(false);
  const glRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const hitRef = useRef<HTMLImageElement>(null);
  const finishedRef = useRef(false);
  const cleanupRef = useRef<(() => void) | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onStageChangeRef = useRef(onStageChange);
  onCompleteRef.current = onComplete;
  onStageChangeRef.current = onStageChange;

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    cleanupRef.current?.();
    cleanupRef.current = null;
    setVisible(false);
    onStageChangeRef.current?.('done');
    onCompleteRef.current();
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const alreadyPlayed =
      typeof window !== 'undefined' && sessionStorage.getItem('pin27') === '1';

    if (!enabled || prefersReduced || alreadyPlayed) {
      onStageChangeRef.current?.('done');
      onCompleteRef.current();
      return;
    }

    sessionStorage.setItem('pin27', '1');
    finishedRef.current = false;
    setVisible(true);
    onStageChangeRef.current?.('intro');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled, finishIntro]);

  useEffect(() => {
    if (!visible) return;

    const glCanvas = glRef.current;
    const fxCanvas = fxRef.current;
    const hitImg = hitRef.current;
    if (!glCanvas || !fxCanvas || !hitImg) return;

    const g = fxCanvas.getContext('2d');
    if (!g) {
      finishIntro();
      return;
    }
    const glowCanvas = document.createElement('canvas');
    const gg = glowCanvas.getContext('2d');

    const CFG = buildConfig();
    const KFBASE: TimelineConfig = { ...DEFAULT_CONFIG, ...CFG };
    const KF_KEYS = Object.keys(DEFAULT_CONFIG).filter(
      (k) => typeof DEFAULT_CONFIG[k] === 'number'
    );

    const revealEls = Array.from(
      document.querySelectorAll<HTMLElement>('[data-intro-reveal]')
    );
    const scrambleEls = Array.from(
      document.querySelectorAll<HTMLElement>('[data-intro-scramble]')
    );
    const savedHtml = new Map<HTMLElement, string>(
      scrambleEls.map((el) => [el, el.innerHTML])
    );

    const resetDom = () => {
      revealEls.forEach((el) => {
        el.style.opacity = '';
        el.style.clipPath = '';
        el.style.filter = '';
      });
      savedHtml.forEach((html, el) => {
        el.innerHTML = html;
      });
      const ped = document.getElementById('hero-pedestal');
      if (ped) ped.style.opacity = '';
    };

    const IMP = { dur: 5, n: 8 };
    let over = false;
    let TT = 0;
    let stage = -1;
    let TI = 0;
    let END = 0;
    let lastN = performance.now();
    let rafId = 0;
    let currentEmittedStage: IntroStage = 'intro';
    let renderGL: (t: number) => void = () => {};
    let dI: (k: number) => void = () => {};
    let disposeGL: () => void = () => {};

    const emitStage = (next: IntroStage) => {
      if (currentEmittedStage !== next) {
        currentEmittedStage = next;
        onStageChangeRef.current?.(next);
      }
    };

    const recalc = () => {
      TI = CFG.impactStart;
      END =
        Math.max(
          TI + IMP.dur,
          CFG.dockStart + CFG.dockLen + 1,
          CFG.shockStart + CFG.shockLen,
          CFG.impactFxStart + 1.6,
          CFG.tLogo + CFG.dAsm,
          CFG.warpEnd
        ) + 0.25;
    };

    const applyDomPost = () => {
      const f = `brightness(${CFG.exposure}) contrast(${CFG.contrast}) saturate(${CFG.saturation})`;
      fxCanvas.style.filter = f;
      hitImg.style.filter = `drop-shadow(0 0 ${(30 * (0.4 + CFG.bloom)).toFixed(0)}px rgba(245,184,0,.55))`;
    };

    const stageIntro = () => {
      stage = 0;
      glCanvas.style.display = 'block';
      fxCanvas.style.display = 'none';
      g.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      fxCanvas.style.transform = '';
      hitImg.style.display = 'none';
      emitStage('intro');
    };

    const stageImpact = () => {
      stage = 1;
      glCanvas.style.display = 'none';
      fxCanvas.style.display = 'block';
      hitImg.style.display = 'block';
      if (window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
      emitStage('impact');
    };

    const initWebGL = () => {
      const T = THREE;
      const R = new T.WebGLRenderer({ canvas: glCanvas, antialias: true });
      const LS = new T.Scene();
      const S = new T.Scene();
      const C = new T.PerspectiveCamera(60, 1, 0.1, 900);
      const RT = new T.WebGLRenderTarget(4, 4);
      const B1 = new T.WebGLRenderTarget(4, 4);
      const B2 = new T.WebGLRenderTarget(4, 4);
      const LRT = new T.WebGLRenderTarget(4, 4);
      const LB1 = new T.WebGLRenderTarget(1, 1);
      const LB2 = new T.WebGLRenderTarget(1, 1);

      let fit = 1;
      const size = () => {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        R.setSize(w, h, false);
        const v = R.getDrawingBufferSize(new T.Vector2());
        const bw = Math.max(1, v.x >> 2);
        const bh = Math.max(1, v.y >> 2);
        RT.setSize(v.x, v.y);
        LRT.setSize(v.x, v.y);
        B1.setSize(bw, bh);
        B2.setSize(bw, bh);
        LB1.setSize(bw, bh);
        LB2.setSize(bw, bh);
        C.aspect = w / h;
        C.updateProjectionMatrix();
        fit = Math.min(1, C.aspect * 1.25);
      };
      size();

      const sp: number[] = [];
      const se: number[] = [];
      for (let i = 0; i < 900; i++) {
        const a = Math.random() * 6.283;
        const r = 5 + Math.random() * 60;
        const z = -Math.random() * 300;
        for (const e of [0, 1]) {
          sp.push(Math.cos(a) * r, Math.sin(a) * r, z);
          se.push(e);
        }
      }
      const sg = new T.BufferGeometry();
      sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
      sg.setAttribute('e', new T.Float32BufferAttribute(se, 1));
      const su = {
        tint: { value: new T.Color(1, 0.97, 0.84) },
        o: { value: 0 },
        l: { value: 0 },
        a: { value: 0 },
        q: { value: 0 },
      };
      const warpMat = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: T.AdditiveBlending,
        uniforms: su,
        vertexShader: `attribute float e;uniform float o,l,q;varying float v;void main(){vec3 p=position;float m=max(abs(p.x),abs(p.y))/length(p.xy);p.xy*=mix(1.,1./m,q);p.z=mod(p.z+o,300.)-300.-e*l;v=(1.-e)*smoothstep(-300.,-180.,p.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `uniform float a;uniform vec3 tint;varying float v;void main(){gl_FragColor=vec4(tint*(v+.15)*a*1.65,1.);}`,
      });
      const st = new T.LineSegments(sg, warpMat);
      st.frustumCulled = false;
      S.add(st);

      const tex = new T.TextureLoader().load(BRAND_ASSETS.introLogo);
      tex.anisotropy = R.capabilities.getMaxAnisotropy();
      const pos: number[] = [];
      const uv: number[] = [];
      const ce: number[] = [];
      const sd: number[] = [];
      const ly: number[] = [];
      const N = 13;
      const W = 7;
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const s = [
            Math.random(),
            Math.random(),
            Math.random(),
            Math.random(),
          ];
          const c = [((i + 0.5) / N - 0.5) * W, ((j + 0.5) / N - 0.5) * W];
          for (let l = 5; l >= 0; l--) {
            for (const [a, b] of [
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 0],
              [1, 1],
              [0, 1],
            ]) {
              pos.push(((i + a) / N - 0.5) * W, ((j + b) / N - 0.5) * W, -l * 0.07);
              uv.push((i + a) / N, (j + b) / N);
              ce.push(c[0], c[1], 0);
              sd.push(s[0], s[1], s[2], s[3]);
              ly.push(l);
            }
          }
        }
      }
      const lg = new T.BufferGeometry();
      lg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      lg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      lg.setAttribute('c', new T.Float32BufferAttribute(ce, 3));
      lg.setAttribute('s', new T.Float32BufferAttribute(sd, 4));
      lg.setAttribute('y_', new T.Float32BufferAttribute(ly, 1));
      const lu = {
        t: { value: 0 },
        uG: { value: 0.85 },
        uSp: { value: 1 },
        map: { value: tex },
      };
      const logoMat = new T.ShaderMaterial({
        uniforms: lu,
        transparent: true,
        side: T.DoubleSide,
        vertexShader: `attribute vec3 c;attribute vec4 s;attribute float y_;uniform float t,uG,uSp;varying vec2 U;varying float l,g,o;
vec3 rot(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
void main(){U=uv;l=y_;float p=clamp((t-s.x*1.1)/(1.+s.y*.7),0.,1.);float e=1.-pow(1.-p,3.);float r=1.-e;
vec3 q=rot(position-c,normalize(s.yzw-.5),r*(8.+s.w*14.));q.z*=mix(1.,.18,smoothstep(.94,1.,p));
vec3 from=(s.zwy-.5)*vec3(30.,22.,18.)*uSp;vec3 h=mix(from,c,e);h=rot(h,vec3(0.,1.,0.),r*r*(3.+s.z*3.));h=rot(h,vec3(0.,0.,1.),r*2.2);
h.z+=sin(p*3.1416)*(s.w-.3)*3.+sin(clamp((p-.85)/.15,0.,1.)*3.1416)*.35;
g=((1.-p)*uG+exp(-pow((p-.97)/.05,2.)))*step(p,.999);o=smoothstep(0.,.15,p);gl_Position=projectionMatrix*modelViewMatrix*vec4(q+h,1.);}`,
        fragmentShader: `uniform sampler2D map;varying vec2 U;varying float l,g,o;void main(){vec4 c=texture2D(map,U);if(c.a<.4)discard;vec3 col=c.rgb;gl_FragColor=vec4(col+g*vec3(1.,.66,.2),o);}`,
      });
      const logo = new T.Mesh(lg, logoMat);
      logo.frustumCulled = false;
      logo.visible = false;
      LS.add(logo);

      const PS = new T.Scene();
      const PC = new T.Camera();
      const quadGeo = new T.PlaneGeometry(2, 2);
      const quad = new T.Mesh(quadGeo);
      PS.add(quad);
      const vs = 'varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}';
      const mkMat = (f: string, u: Record<string, THREE.IUniform>) =>
        new T.ShaderMaterial({
          uniforms: u,
          vertexShader: vs,
          fragmentShader: f,
          depthTest: false,
          depthWrite: false,
        });

      const mBright = mkMat(
        'uniform sampler2D d;uniform float th;varying vec2 U;void main(){vec3 c=texture2D(d,U).rgb;gl_FragColor=vec4(max(c-th,0.)*1.6,1.);}',
        { d: { value: RT.texture }, th: { value: 0.55 } }
      );
      const mBlur = mkMat(
        'uniform sampler2D d;uniform vec2 s;varying vec2 U;void main(){vec3 c=texture2D(d,U).rgb*.227;c+=(texture2D(d,U+s*1.3846).rgb+texture2D(d,U-s*1.3846).rgb)*.3162;c+=(texture2D(d,U+s*3.2308).rgb+texture2D(d,U-s*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}',
        { d: { value: null }, s: { value: new T.Vector2() } }
      );
      const mFin = mkMat(
        'uniform sampler2D d,b,lb;uniform float ex,co,sa,wm,bl,ca,vg,gr,fl,tm,lg;varying vec2 U;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec2 c=U-.5,o=c*length(c)*ca;vec3 col=vec3(texture2D(d,U+o).r,texture2D(d,U).g,texture2D(d,U-o).b);col+=texture2D(b,U).rgb*bl;col+=fl*exp(-dot(c,c)*9.)*vec3(1.,.97,.9);col*=ex;col*=vec3(1.+wm*.15,1.+wm*.03,1.-wm*.15);float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,sa);col=(col-.5)*co+.5;col*=1.-vg*dot(c,c)*2.4;col+=(h(U*1000.+tm)-.5)*gr;col+=texture2D(lb,U).rgb*lg*bl*ex;gl_FragColor=vec4(max(col,0.),1.);}',
        {
          d: { value: RT.texture },
          b: { value: B1.texture },
          lb: { value: LB1.texture },
          lg: { value: 0.45 },
          ex: { value: 1 },
          co: { value: 1 },
          sa: { value: 1 },
          wm: { value: 0 },
          bl: { value: 0 },
          ca: { value: 0 },
          vg: { value: 0 },
          gr: { value: 0 },
          fl: { value: 0 },
          tm: { value: 0 },
        }
      );

      const pass = (m: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) => {
        quad.material = m;
        R.setRenderTarget(target);
        R.render(PS, PC);
      };

      const X = new T.Vector3(1, 0, 0);
      const Y = new T.Vector3(0, 1, 0);
      const qa = new T.Quaternion();
      const bump = (t: number, center: number, width: number) =>
        Math.exp(-(((t - center) / width) ** 2));

      renderGL = (t: number) => {
        const c = CFG;
        const TF_ = c.flipStart;
        const TI_ = c.impactStart;
        const wf0 = c.warpEnd - c.warpFade;
        const spd = (x: number) => 12 + c.warpSpeed * sm(0.2, 0.2 + c.warpRamp, x);
        let d = 0;
        for (let x = 0; x < t; x += 0.05) d += spd(x) * Math.min(0.05, t - x);
        const speed = spd(t);
        const wA =
          easeAnim(c, 'warp', t / 0.4) *
          (1 - easeAnim(c, 'warp', (t - wf0) / Math.max(0.001, c.warpEnd - wf0)));
        const sA = (wA * c.streakBright) / 1.65;

        su.tint.value.set(c.warpTint);
        su.a.value = sA;
        su.q.value = 0;
        su.o.value = d % 300;
        su.l.value = 0.4 + speed * c.streakLen;

        C.fov = 60 + c.warpFov * (sm(0.6, 0.6 + c.warpRamp * 0.85, t) - sm(wf0, wf0 + 1, t));
        C.updateProjectionMatrix();
        C.position.set(0, 0, 10);
        C.lookAt(0, 0, 0);

        logo.visible = t > c.tLogo - 0.1;
        lu.t.value = easeAnim(c, 'shard', cl((t - c.tLogo) / c.dAsm)) * 2.8;
        lu.uG.value = c.shardGlow;
        lu.uSp.value = c.shardSpread;
        logo.scale.setScalar(fit);

        const spNorm = easeAnim(c, 'spin', (t - c.spinStart) / c.spinLen);
        const ry = 6.2832 * c.spinTurns * (1 - (1 - spNorm) * (1 - spNorm));
        const sway = c.spinTilt * Math.sin(t * 2) * (1 - sm(TF_ - 0.6, TF_, t));
        const fu = cl((t - TF_) / Math.max(0.05, TI_ - TF_));
        const dr = fu * fu * fu;
        const fl = Math.pow(fu, 2.2);

        logo.quaternion
          .setFromAxisAngle(X, sway - 6.2832 * c.flipTurns * fl)
          .multiply(qa.setFromAxisAngle(Y, ry));
        logo.position.set(0, 0, -9 * dr + c.slamPull * Math.sin(Math.PI * cl(fu / 0.3)));

        R.setRenderTarget(RT);
        R.autoClear = true;
        R.clear();
        R.render(S, C);

        const w = B1.width;
        const h = B1.height;
        mBright.uniforms.d.value = RT.texture;
        mBright.uniforms.th.value = c.bloomThr;
        pass(mBright, B1);
        for (let i = 1; i <= 2; i++) {
          mBlur.uniforms.d.value = B1.texture;
          mBlur.uniforms.s.value.set((c.bloomRad * i) / w, 0);
          pass(mBlur, B2);
          mBlur.uniforms.d.value = B2.texture;
          mBlur.uniforms.s.value.set(0, (c.bloomRad * i) / h);
          pass(mBlur, B1);
        }

        R.setRenderTarget(LRT);
        R.setClearColor(0x000000, 0);
        R.clear(true, true, true);
        R.render(LS, C);
        R.setClearColor(0x000000, 1);
        mBright.uniforms.d.value = LRT.texture;
        mBright.uniforms.th.value = c.bloomThr;
        pass(mBright, LB1);
        for (let i = 1; i <= 2; i++) {
          mBlur.uniforms.d.value = LB1.texture;
          mBlur.uniforms.s.value.set((c.bloomRad * i) / LB1.width, 0);
          pass(mBlur, LB2);
          mBlur.uniforms.d.value = LB2.texture;
          mBlur.uniforms.s.value.set(0, (c.bloomRad * i) / LB1.height);
          pass(mBlur, LB1);
        }
        mBright.uniforms.d.value = RT.texture;

        const u = mFin.uniforms;
        u.ex.value = c.exposure;
        u.co.value = c.contrast;
        u.sa.value = c.saturation;
        u.wm.value = c.warmth;
        u.bl.value = c.bloom;
        u.ca.value = c.ca * (1 + 1.5 * cl(sA));
        u.vg.value = c.vignette;
        u.gr.value = c.grain;
        u.tm.value = (t * 37) % 11;
        u.fl.value =
          c.flare * (0.8 * bump(t, c.tLogo + 0.1, 0.14) + 0.9 * bump(t, TI_, 0.1));
        pass(mFin, null);
        R.autoClear = false;
        R.clearDepth();
        R.render(LS, C);
        R.autoClear = true;
      };

      disposeGL = () => {
        sg.dispose();
        lg.dispose();
        quadGeo.dispose();
        warpMat.dispose();
        logoMat.dispose();
        mBright.dispose();
        mBlur.dispose();
        mFin.dispose();
        tex.dispose();
        RT.dispose();
        B1.dispose();
        B2.dispose();
        LRT.dispose();
        LB1.dispose();
        LB2.dispose();
        R.dispose();
      };

      return size;
    };

    const prepImpact = () => {
      const rn = seeded(7);
      const W = (fxCanvas.width = window.innerWidth);
      const H = (fxCanvas.height = window.innerHeight);
      glowCanvas.width = W;
      glowCanvas.height = H;
      const cx = W / 2;
      const cy = H / 2;
      const S0 = H * (7 / (19 * 1.1547)) * Math.min(1, (W / H) * 1.25);
      const bolts: { p: [number, number][]; w: number; s: number }[] = [];
      const circuits: { p: [number, number][]; s: number; w: number }[] = [];

      const ped = document.getElementById('hero-pedestal');
      const pr = ped
        ? ped.getBoundingClientRect()
        : new DOMRect(cx - 80, cy - 80, 160, 160);

      revealEls.forEach((el) => {
        el.style.opacity = '0';
      });
      Object.assign(hitImg.style, {
        width: `${S0}px`,
        height: `${S0}px`,
        margin: `${-S0 / 2}px`,
      });

      const bolt = (
        x: number,
        y: number,
        a: number,
        len: number,
        w: number,
        s: number
      ) => {
        const p: [number, number][] = [[x, y]];
        let bx = x;
        let by = y;
        for (let i = 1; i <= 16; i++) {
          const b = a + (rn() - 0.5) * CFG.boltJag;
          bx += (Math.cos(b) * len) / 16;
          by += (Math.sin(b) * len) / 16;
          p.push([bx, by]);
          if (w > 2 && i < 12 && rn() < 0.13) {
            bolt(bx, by, a + (rn() - 0.5) * 1.8, len * 0.3, 1.2, s + i * 0.025);
          }
        }
        bolts.push({ p, w, s });
      };

      for (let wv = 0; wv < CFG.boltWaves; wv++) {
        for (let i = 0; i < CFG.boltCount; i++) {
          const s = wv * 0.22;
          const a = i * (6.2832 / CFG.boltCount) + rn() * 0.6;
          bolt(
            cx + Math.cos(a) * S0 * 0.15,
            cy + Math.sin(a) * S0 * 0.15,
            a,
            Math.hypot(W, H) * (CFG.boltLen + rn() * 0.2),
            CFG.boltWidth,
            s
          );
        }
      }

      const circuitTrace = (
        s: number,
        startX: number,
        startY: number,
        edge: 'left' | 'right' | 'top' | 'bottom',
        scale: number
      ) => {
        let x = startX;
        let y = startY;
        const p: [number, number][] = [[x, y]];
        const go = (nx: number, ny: number, out: [number, number][]) => {
          x = nx;
          y = ny;
          out.push([x, y]);
        };
        const horizontal = edge === 'left' || edge === 'right';
        const tx =
          edge === 'left' ? 8 : edge === 'right' ? W - 8 : cx + (rn() - 0.5) * W * 0.5;
        const ty =
          edge === 'top' ? 8 : edge === 'bottom' ? H - 8 : cy + (rn() - 0.5) * H * 0.58;

        if (horizontal) {
          const mx = x + (tx - x) * (0.28 + rn() * 0.28);
          const my = y + (ty - y) * (0.35 + rn() * 0.3);
          go(mx, y, p);
          go(mx, my, p);
          if (rn() < 0.55) {
            const jx = mx + (tx - mx) * (0.2 + rn() * 0.35);
            const jy = my + (rn() - 0.5) * 48 * scale;
            go(jx, my, p);
            go(jx, jy, p);
            go(jx, my, p);
          }
          go(tx, my, p);
          go(tx, ty, p);
        } else {
          const my = y + (ty - y) * (0.28 + rn() * 0.28);
          const mx = x + (tx - x) * (0.35 + rn() * 0.3);
          go(x, my, p);
          go(mx, my, p);
          if (rn() < 0.55) {
            const jy = my + (ty - my) * (0.2 + rn() * 0.35);
            const jx = mx + (rn() - 0.5) * 48 * scale;
            go(mx, jy, p);
            go(jx, jy, p);
            go(mx, jy, p);
          }
          go(mx, ty, p);
          go(tx, ty, p);
        }

        for (let b = 0; b < CFG.circuitRings; b++) {
          if (rn() < 0.72) {
            const i = 1 + Math.floor(rn() * (p.length - 2));
            const at = p[i];
            const prev = p[i - 1];
            const next = p[i + 1];
            const alongX = Math.abs(next[0] - prev[0]) > Math.abs(next[1] - prev[1]);
            const dir = rn() < 0.5 ? -1 : 1;
            const len = (28 + rn() * 76) * scale;
            const branch: [number, number][] = [[at[0], at[1]]];
            if (alongX) {
              branch.push(
                [at[0], at[1] + dir * len],
                [at[0] + dir * (18 + rn() * 48) * scale, at[1] + dir * len]
              );
            } else {
              branch.push(
                [at[0] + dir * len, at[1]],
                [at[0] + dir * len, at[1] + dir * (18 + rn() * 48) * scale]
              );
            }
            circuits.push({ p: branch, s: s + 0.08 + rn() * 0.24, w: 0.65 + rn() * 0.5 });
          }
        }
        circuits.push({ p, s, w: 0.7 + rn() * 0.6 });
      };

      for (let i = 0; i < CFG.circuitCount; i++) {
        const r = rn();
        const edge: 'left' | 'right' | 'top' | 'bottom' =
          r < 0.38 ? 'left' : r < 0.74 ? 'right' : r < 0.87 ? 'top' : 'bottom';
        circuitTrace(
          rn() * 0.28,
          cx + (rn() - 0.5) * S0 * 0.13,
          cy + (rn() - 0.5) * S0 * 0.13,
          edge,
          0.65 + rn() * 0.9
        );
      }

      const LOCK = CFG.dockStart - TI;
      const LOGO_MOVE_START = LOCK;
      const LOGO_MOVE_END = LOGO_MOVE_START + CFG.dockLen;
      const REVEAL_START = CFG.revealStart - TI;

      const originalTextNodes = (el: HTMLElement): [Text, string][] => {
        const target = el.hasAttribute('data-intro-scramble')
          ? el
          : el.querySelector<HTMLElement>('[data-intro-scramble]');
        if (!target) return [];
        const html = savedHtml.get(target) ?? target.innerHTML;
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        const values: string[] = [];
        const live: Text[] = [];
        const w1 = document.createTreeWalker(tmp, NodeFilter.SHOW_TEXT);
        const w2 = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
        let n: Node | null;
        while ((n = w1.nextNode())) values.push(n.nodeValue ?? '');
        while ((n = w2.nextNode())) live.push(n as Text);
        return live.map((node, i) => [node, values[i] ?? node.nodeValue ?? '']);
      };

      const items = revealEls.map((el, i) => ({
        el,
        s: REVEAL_START + 0.12 + i * CFG.itemStagger,
        r: el.getBoundingClientRect(),
        txt: originalTextNodes(el),
        revealed: false,
        scrambledDone: false,
      }));

      const line = (pts: [number, number][], w: number, color: string) => {
        g.lineWidth = w;
        g.strokeStyle = color;
        g.beginPath();
        pts.forEach((p, idx) => (idx ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.stroke();
      };

      const glowPrefix = rgbaPrefix(CFG.fxGlow);
      const corePrefix = rgbaPrefix(CFG.fxCore);
      const shockWaveOffsets: readonly [number, number][] = [
        [0, CFG.shockAmp],
        [0.2, CFG.shockAmp * 0.53],
        [0.42, CFG.shockAmp * 0.3],
      ];

      dI = (k: number) => {
        emitStage(k <= REVEAL_START ? 'impact' : 'reveal');

        fxCanvas.style.transform = '';
        g.globalCompositeOperation = 'source-over';
        g.clearRect(0, 0, W, H);
        g.globalCompositeOperation = 'lighter';
        g.lineCap = 'round';
        g.lineJoin = 'round';

        if (k < 0.6) {
          g.fillStyle = `rgba(255,215,120,${CFG.flashAmt * Math.exp(-k * 8)})`;
          g.fillRect(0, 0, W, H);
        }

        const shockT = k - (CFG.shockStart - TI);
        if (shockT >= 0 && shockT < CFG.shockLen) {
          const fade = 1 - easeAnim(CFG, 'shock', (shockT - (CFG.shockLen - 0.7)) / 0.7);
          const warp = (x: number, y: number): [number, number, number] => {
            const dx = x - cx;
            const dy = y - cy;
            const l = Math.hypot(dx, dy);
            let z = 0;
            for (let wi = 0; wi < 3; wi++) {
              const [dl, A] = shockWaveOffsets[wi];
              const j = shockT - dl;
              if (j > 0) {
                const u = (l - j * CFG.shockSpeed) / 95;
                const u2 = u * u;
                if (u2 < 12) {
                  z += A * Math.exp(-u2 - j * 1.5) * Math.cos(u * 2.2);
                }
              }
            }
            const s = 1 + z / (500 + l * 0.35);
            return [cx + dx * s, cy + dy * s, Math.abs(z)];
          };

          const gridBins: [[number, number, number], [number, number, number]][][] =
            Array.from({ length: 8 }, () => []);
          for (const vert of [0, 1]) {
            for (let a = vert ? cx % 132 : cy % 132; a < (vert ? W : H); a += 132) {
              let p = warp(vert ? a : 0, vert ? 0 : a);
              for (let b = 44; b <= (vert ? H : W) + 44; b += 44) {
                const q = warp(vert ? a : b, vert ? b : a);
                const e = cl((p[2] + q[2]) / 120);
                gridBins[Math.min(7, (e * 8) | 0)].push([p, q]);
                p = q;
              }
            }
          }

          for (let i = 0; i < gridBins.length; i++) {
            const segs = gridBins[i];
            if (!segs.length || i < 2) continue;
            const e = (i + 0.5) / 8;
            g.beginPath();
            for (const [p, q] of segs) {
              g.moveTo(p[0], p[1]);
              g.lineTo(q[0], q[1]);
            }
            g.lineWidth = 0.6 + e * 0.8;
            g.strokeStyle = `rgba(245,${(184 + 60 * e) | 0},${(120 * e) | 0},${e * 0.28 * fade})`;
            g.stroke();
          }

          const s = Math.exp(-shockT * 7) * CFG.shake;
          fxCanvas.style.transform = `translate(${(Math.random() - 0.5) * s}px,${(Math.random() - 0.5) * s}px)`;
        }

        if (CFG.mode === 'circuit') {
          const bands: [[number, number], [number, number]][][] = Array.from(
            { length: 6 },
            () => []
          );
          for (const b of circuits) {
            const j = k - (CFG.impactFxStart - TI) - b.s;
            if (j < 0 || j > 1.55) continue;
            const n = b.p.length - 1;
            const head = Math.ceil(easeAnim(CFG, 'impact', j / 0.95) * n);
            const tail = Math.floor(cl((j - 0.2) / 1.2) * n);
            const al = 1 - sm(1.3, 1.55, j);
            const band = Math.min(5, Math.round(al * 5));
            for (let i = tail; i < head; i++) {
              bands[band].push([b.p[i], b.p[i + 1]]);
            }
          }
          for (let i = 0; i < bands.length; i++) {
            const segs = bands[i];
            if (!segs.length) continue;
            const a = i / 5;
            g.beginPath();
            for (const [p, q] of segs) {
              g.moveTo(p[0], p[1]);
              g.lineTo(q[0], q[1]);
            }
            g.lineWidth = 3.6 * CFG.circuitWidth;
            g.strokeStyle = `${glowPrefix}${0.28 * a})`;
            g.stroke();
            g.lineWidth = 1.45 * CFG.circuitWidth;
            g.strokeStyle = `${corePrefix}${0.65 * a})`;
            g.stroke();
            g.lineWidth = 0.55 * CFG.circuitWidth;
            g.strokeStyle = `rgba(255,255,255,${a})`;
            g.stroke();
          }
        } else {
          const rg = Math.max(0, CFG.ringGlow ?? 1);
          const bg = Math.max(0, CFG.boltGlow ?? 1);
          const activeRings: [number, number][] = [];

          for (const dl of [0, 0.14, 0.3]) {
            const j = k - (CFG.impactFxStart - TI) - dl;
            if (j > 0 && j < 1.4) {
              activeRings.push([S0 * 0.2 + j * CFG.ringSpeed, Math.exp(-j * 2.4)]);
            }
          }

          // Batch lightning segments into 6 alpha bands per width (main vs branch)
          // to avoid 1,000+ individual stroke() flushes per frame.
          const mainBands: [[number, number], [number, number]][][] = Array.from(
            { length: 6 },
            () => []
          );
          const branchBands: [[number, number], [number, number]][][] = Array.from(
            { length: 6 },
            () => []
          );
          let hasBolts = false;
          for (const b of bolts) {
            const j = k - (CFG.impactFxStart - TI) - b.s;
            if (j < 0 || j > 0.95) continue;
            const n = b.p.length - 1;
            const head = Math.ceil(cl(j / 0.45) * n);
            const tail = Math.floor(cl((j - 0.18) / 0.7) * n);
            const fadeJ = 1 - sm(0.55, 0.95, j);
            const target = b.w === CFG.boltWidth ? mainBands : branchBands;
            for (let i = tail; i < head; i++) {
              const al = (1 - (i / n) * 0.85) * fadeJ;
              const band = Math.min(5, Math.round(al * 5));
              if (band > 0) {
                target[band].push([b.p[i], b.p[i + 1]]);
                hasBolts = true;
              }
            }
          }

          const hasRingGlow = rg > 0 && activeRings.length > 0;
          const hasBoltGlow = bg > 0 && hasBolts;

          if (gg && (hasRingGlow || hasBoltGlow)) {
            gg.globalCompositeOperation = 'source-over';
            gg.clearRect(0, 0, W, H);
            gg.globalCompositeOperation = 'lighter';
            gg.lineCap = 'round';
            gg.lineJoin = 'round';

            if (hasRingGlow) {
              for (const [r, ra] of activeRings) {
                gg.beginPath();
                gg.arc(cx, cy, r, 0, 7);
                gg.lineWidth = 10;
                gg.strokeStyle = `${glowPrefix}${0.48 * ra * rg})`;
                gg.stroke();
                gg.lineWidth = 3;
                gg.strokeStyle = `${corePrefix}${0.75 * ra * rg})`;
                gg.stroke();
              }
            }

            if (hasBoltGlow) {
              for (const [bands, bw] of [
                [mainBands, CFG.boltWidth],
                [branchBands, 1.2],
              ] as const) {
                for (let i = 1; i < bands.length; i++) {
                  const segs = bands[i];
                  if (!segs.length) continue;
                  const al = i / 5;
                  gg.beginPath();
                  for (const [p, q] of segs) {
                    gg.moveTo(p[0], p[1]);
                    gg.lineTo(q[0], q[1]);
                  }
                  gg.lineWidth = bw * 3;
                  gg.strokeStyle = `${glowPrefix}${0.5 * al * bg})`;
                  gg.stroke();
                  gg.lineWidth = bw * 1.3;
                  gg.strokeStyle = `${corePrefix}${0.75 * al * bg})`;
                  gg.stroke();
                }
              }
            }

            for (const [blur, alpha] of [
              [36, 0.38],
              [14, 0.55],
              [4, 0.82],
            ] as const) {
              g.save();
              g.filter = `blur(${blur}px)`;
              g.globalAlpha = alpha;
              g.drawImage(glowCanvas, 0, 0);
              g.restore();
            }
          }

          for (const [r, ra] of activeRings) {
            g.beginPath();
            g.arc(cx, cy, r, 0, 7);
            g.lineWidth = 2;
            g.strokeStyle = `${corePrefix}${0.75 * ra})`;
            g.stroke();
          }

          if (hasBolts) {
            for (const [bands, bw] of [
              [mainBands, CFG.boltWidth],
              [branchBands, 1.2],
            ] as const) {
              for (let i = 1; i < bands.length; i++) {
                const segs = bands[i];
                if (!segs.length) continue;
                const al = i / 5;
                g.beginPath();
                for (const [p, q] of segs) {
                  g.moveTo(p[0], p[1]);
                  g.lineTo(q[0], q[1]);
                }
                g.lineWidth = bw * 1.4;
                g.strokeStyle = `${corePrefix}${0.65 * al})`;
                g.stroke();
                g.lineWidth = bw * 0.6;
                g.strokeStyle = `rgba(255,255,255,${al})`;
                g.stroke();
              }
            }
          }
        }

        const m = easeAnim(
          CFG,
          'dock',
          (k - LOGO_MOVE_START) / Math.max(0.01, LOGO_MOVE_END - LOGO_MOVE_START)
        );
        const w = Math.sin(k * 20) * Math.exp(-k * 3.5);
        const sc = 1 + ((pr.width * 0.9) / S0 - 1) * m;
        hitImg.style.transform = `translate(${(pr.left + pr.width / 2 - cx) * m}px,${(pr.top + pr.height / 2 - cy) * m}px) perspective(900px) rotateX(${w * 30}deg) scale(${sc * (1 + w * CFG.dockSquash)},${sc * (1 - w * CFG.dockSquash)})`;
        hitImg.style.opacity = String(1 - sm(LOGO_MOVE_START + 0.58, LOGO_MOVE_END, k));
        if (ped) {
          ped.style.opacity = String(sm(LOGO_MOVE_START + 0.58, LOGO_MOVE_END, k));
        }

        if (k > REVEAL_START) {
          const j = k - REVEAL_START;
          const px = pr.left + pr.width / 2;
          const py = pr.top + pr.height / 2;
          if (j < 0.7) {
            g.beginPath();
            g.arc(px, py, pr.width * (0.5 + j), 0, 7);
            g.lineWidth = 2;
            g.strokeStyle = `rgba(255,213,74,${1 - j / 0.7})`;
            g.stroke();
          }
        }

        for (const it of items) {
          const j = k - it.s;
          const r = it.r;
          if (!r.width) continue;

          if (j > -0.25 && j < 0.3) {
            const u = cl((j + 0.25) / 0.25);
            const a = 1 - cl(j / 0.3);
            const sx = pr.left + pr.width / 2;
            const sy = pr.top + pr.height / 2;
            const ex = r.left;
            const ey = r.top + r.height / 2;
            const mx = (sx + ex) / 2;
            const P: [number, number][] = [
              [sx, sy],
              [mx, sy],
              [mx, ey],
              [ex, ey],
            ];
            const pts: [number, number][] = [P[0]];
            let left = u * (Math.abs(mx - sx) + Math.abs(ey - sy) + Math.abs(ex - mx));
            for (let i = 1; i < 4; i++) {
              const A = P[i - 1];
              const B = P[i];
              const d = Math.abs(B[0] - A[0]) + Math.abs(B[1] - A[1]);
              const v = d ? cl(left / d) : 1;
              pts.push([A[0] + (B[0] - A[0]) * v, A[1] + (B[1] - A[1]) * v]);
              left -= d;
              if (left <= 0) break;
            }
            line(pts, 5, `rgba(245,184,0,${0.15 * a})`);
            line(pts, 1.2, `${rgbaPrefix(CFG.fxCore)}${0.8 * a})`);
            const e = pts[pts.length - 1];
            g.fillStyle = `rgba(255,255,255,${a})`;
            g.fillRect(e[0] - 3, e[1] - 3, 6, 6);
          }

          if (j < 0) {
            if (it.el.style.opacity !== '0') {
              it.el.style.opacity = '0';
              it.el.style.clipPath = '';
              it.el.style.filter = '';
            }
            continue;
          }

          if (!it.revealed) {
            const p = easeAnim(CFG, 'reveal', j / 0.45);
            it.el.style.opacity = '1';
            if (p < 1) {
              it.el.style.clipPath = `inset(-12px ${(1 - p) * 100}% -12px -12px)`;
              it.el.style.filter = 'brightness(1.8) drop-shadow(0 0 8px #F5B800)';
              const x = r.left + r.width * p;
              g.fillStyle = 'rgba(255,213,74,.9)';
              g.fillRect(x, r.top - 6, 2, r.height + 12);
              g.fillStyle = 'rgba(245,184,0,.2)';
              g.fillRect(x - 14, r.top - 6, 14, r.height + 12);
            } else {
              it.el.style.clipPath = '';
              it.el.style.filter = '';
              it.revealed = true;
            }
          }

          if (!it.scrambledDone && it.txt.length > 0) {
            const q = cl(j / 0.7);
            if (q >= 1) {
              for (const [node, s] of it.txt) {
                node.nodeValue = s;
              }
              it.scrambledDone = true;
            } else {
              const chars = '01<>/#=+';
              for (const [node, s] of it.txt) {
                node.nodeValue = [...s]
                  .map((ch, idx) =>
                    ch === ' ' || idx < q * s.length
                      ? ch
                      : chars[(Math.random() * 8) | 0]
                  )
                  .join('');
              }
            }
          }
        }
      };

      if (items.length > 0) {
        IMP.dur = items[items.length - 1].s + 1;
        IMP.n = items.length;
      }
    };

    const applyKeyframes = (time: number) => {
      let changed = false;
      let rebuild = false;
      for (const key of KF_KEYS) {
        const frames = (CFG.keyframes?.[key] ?? [])
          .filter((f) => Number.isFinite(+f.t) && Number.isFinite(+f.value))
          .slice()
          .sort((a, b) => a.t - b.t);
        if (!frames.length) continue;
        let value = Number(KFBASE[key]);
        if (time >= frames[0].t) {
          if (time >= frames[frames.length - 1].t) {
            value = +frames[frames.length - 1].value;
          } else {
            let i = 0;
            while (i < frames.length - 1 && time > frames[i + 1].t) i++;
            const a = frames[i];
            const b = frames[i + 1];
            const u = (time - a.t) / Math.max(0.0001, b.t - a.t);
            value = +a.value + (+b.value - +a.value) * easeKF(a.curve, u);
          }
        }
        if (Number.isFinite(value) && Math.abs(Number(CFG[key]) - value) > 1e-5) {
          CFG[key] = value;
          changed = true;
          if (
            [
              'boltCount',
              'boltWaves',
              'boltLen',
              'boltWidth',
              'boltJag',
              'circuitCount',
              'circuitRings',
              'impactStart',
              'dockStart',
              'dockLen',
              'revealStart',
              'itemStagger',
            ].includes(key)
          ) {
            rebuild = true;
          }
        }
      }
      if (changed) {
        applyDomPost();
        recalc();
        if (rebuild) {
          prepImpact();
          recalc();
        }
      }
    };

    const setT = (t: number) => {
      if (t < TI) {
        if (stage !== 0) stageIntro();
        renderGL(t);
      } else {
        if (stage !== 1) stageImpact();
        dI(t - TI);
      }
    };

    let sizeGL: (() => void) | undefined;
    const onResize = () => {
      sizeGL?.();
      prepImpact();
      recalc();
      if (!over) setT(TT);
    };

    const cleanupAll = () => {
      over = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      fxCanvas.style.transform = '';
      resetDom();
      disposeGL();
    };
    cleanupRef.current = cleanupAll;

    try {
      hitImg.decode?.().catch(() => {});
      sizeGL = initWebGL();
      applyDomPost();
      recalc();
      prepImpact();
      recalc();
      stageIntro();

      window.addEventListener('resize', onResize);
      lastN = performance.now();

      const tick = (now: number) => {
        if (over) return;
        const dt = Math.min((now - lastN) / 1000, 0.05);
        lastN = now;
        TT += dt;
        if (TT >= END) {
          finishIntro();
          return;
        }
        applyKeyframes(TT);
        setT(TT);
        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
    } catch {
      finishIntro();
    }

    return () => {
      cleanupAll();
    };
  }, [visible, finishIntro]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Pinnacle 27 opening introduction"
      className="fixed inset-0 z-[150] pointer-events-none select-none"
    >
      <canvas
        ref={glRef}
        id="intro-gl"
        className="fixed inset-0 w-full h-full z-[150] bg-black pointer-events-auto"
      />
      <canvas
        ref={fxRef}
        id="intro-fx"
        className="fixed inset-0 w-full h-full z-[153] pointer-events-none hidden will-change-transform"
      />
      <img
        ref={hitRef}
        id="intro-hit"
        src={BRAND_ASSETS.introLogo}
        alt=""
        className="fixed left-1/2 top-1/2 z-[155] hidden pointer-events-none will-change-transform"
      />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          finishIntro();
        }}
        className="fixed bottom-5 right-5 z-[170] pointer-events-auto px-4 py-2 text-xs font-mono-tech tracking-wider text-[#A8A8A8] hover:text-[#F5B800] border border-[#2C2C2C] hover:border-[#F5B800]/60 bg-[#161616]/90 rounded-lg transition-colors"
      >
        Skip Intro
      </button>
    </div>
  );
}
