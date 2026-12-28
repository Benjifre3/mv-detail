"use client";
import { useEffect, useRef } from "react";
import { preload } from "react-dom";
import info from "@/content/tisztulas/kepek.json";
import "./tisztulas.css";

const ut = (nev: string, ext: string) => info.szelessegek.map((w) => `/tisztulas/${nev}-${w}.${ext}?v=${info.valtozat} ${w}w`).join(", ");
// A kép szélessége a CSS --kep-sz értékét követi.
const SIZES = "(min-width: 900px) min(76vw, 142svh), min(114vw, 74svh)";
const URES = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

const VS = `attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p, 0., 1.); }`;
/*
 * Minden képpontnak megvan a sora (terkep felső fele) és a kosza vastagsága (alsó fele).
 * A víz széle a sorrend szerint halad, a vastag sár később enged, mint a por. A frissen mosott részen
 * vékony vízfilm marad: kicsit torzít, csillog, aztán megszárad. Minden csak a görgetéstől függ, magától semmi nem mozog.
 */
const FS = `precision highp float; varying vec2 v; uniform sampler2D T, K, S; uniform float a; uniform vec2 m;
float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
void main(){
  float sor = texture2D(S, vec2(v.x, v.y*.5*.998)).r, vas = texture2D(S, vec2(v.x, .5+v.y*.5*.998+.001)).r;
  vec2 q = v*m;
  float ap = n(q*.11), fo = n(vec2(q.x*.16, q.y*.022));
  float t = (a*1.13 - sor*.985 - (ap-.5)*.018 - (fo-.5)*.03) / .085;
  float ered = 1. - smoothstep(vas*.62, vas*.62+.4, t);
  float viz = smoothstep(-.12, .12, t) * (1. - smoothstep(.9, 1.7, t));
  float cs = n(vec2(q.x*.34, q.y*.05 - a*26.)), cs2 = n(vec2(q.x*.34+.35, q.y*.05 - a*26.));
  vec2 e = vec2(cs - cs2, (cs-.5)*.35) * viz * vec2(2.6, 2.) / m;
  vec4 ti = texture2D(T, v+e), ko = texture2D(K, v), t0 = texture2D(T, v);
  ti = mix(t0, ti, step(.985, t0.a)*step(.985, ti.a));
  float nedves = smoothstep(-.35, .15, t);
  vec3 sar = ko.rgb * mix(1., .74, nedves);
  vec3 c = mix(ti.rgb, sar, ered);
  float csill = pow(max(0., cs*1.25-.32), 5.) * viz * (1.-ered*.6);
  float lum = dot(ti.rgb, vec3(.3,.5,.2));
  c += (csill*.42 + viz*(1.-ered)*lum*.16) * vec3(.93,.97,1.) * step(.9, t0.a);
  gl_FragColor = vec4(c*t0.a, t0.a);
}`;

/**
 * Nyitókép: a saját kocsink koszosan érkezik, és görgetésre részről részre letisztul (visszafelé vissza is koszolódik).
 * A kosz számított illusztráció, a tiszta autó az eredeti fotó. JavaScript vagy WebGL nélkül, csökkentett mozgásnál a tiszta autó áll ott, rögzítés nélkül.
 */
export function TisztuloAuto({ children, felirat = "A koszt illusztrációként tettük rá, az autó valódi." }: { children: React.ReactNode; felirat?: string }) {
  const box = useRef<HTMLElement>(null), vaszon = useRef<HTMLCanvasElement>(null);
  preload(`/tisztulas/koszos-800.avif?v=${info.valtozat}`, { as: "image", type: "image/avif", imageSrcSet: ut("koszos", "avif"), imageSizes: SIZES, media: "(prefers-reduced-motion: no-preference)", fetchPriority: "high" });

  useEffect(() => {
    const el = box.current!, cv = vaszon.current!, csokkentett = matchMedia("(prefers-reduced-motion: reduce)");
    if (csokkentett.matches) return;
    let el_ = true, raf = 0, cel = 0, most = -1, utolso = 0, latszik = true, kesz = false, ujra = false;
    const all = () => { el.dataset.allapot = "all"; cv.hidden = true; }; // végső tartalék: tiszta, álló kép
    const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) { all(); return; }

    const mertek = () => { const r = el.getBoundingClientRect(), st = getComputedStyle(el), [m, a, f] = ["--mosas", "--raall", "--atfed"].map((k) => parseFloat(st.getPropertyValue(k))), hossz = (r.height * m) / (100 + m + a + f); return Math.min(1, Math.max(0, -r.top / hossz)); };
    let uA: WebGLUniformLocation | null, uM: WebGLUniformLocation | null;
    const meret = () => {
      const w = cv.clientWidth, d = Math.min(devicePixelRatio || 1, w < 700 ? 2.5 : 2), s = Math.min(info.width, Math.round(w * d));
      if (cv.width !== s) { cv.width = s; cv.height = Math.round((s * info.height) / info.width); gl.viewport(0, 0, cv.width, cv.height); return true; }
      return false;
    };
    const rajz = () => { gl.uniform1f(uA, most); gl.uniform2f(uM, 1020, (1020 * info.height) / info.width); gl.drawArrays(gl.TRIANGLES, 0, 3); el.style.setProperty("--tiszta", most.toFixed(3)); };
    const kocka = (ido: number) => {
      raf = 0; if (!el_ || !kesz) return;
      const dt = utolso ? Math.min(.05, (ido - utolso) / 1000) : .016, uj = meret(); utolso = ido;
      if (most < 0) most = cel;
      const elozo = most; most += (cel - most) * (1 - Math.exp(-dt * 9));
      if (Math.abs(cel - most) < .0004) most = cel;
      if (most !== elozo || uj || ujra || !el.dataset.allapot) { ujra = false; rajz(); el.dataset.allapot = "el"; }
      if (most !== cel && latszik) raf = requestAnimationFrame(kocka); else utolso = 0;
    };
    const indul = () => { cel = mertek(); if (!raf && latszik && kesz) raf = requestAnimationFrame(kocka); };

    const program = () => {
      const p = gl.createProgram()!;
      for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
      gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const h = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(h); gl.vertexAttribPointer(h, 2, gl.FLOAT, false, 0, 0);
      uA = gl.getUniformLocation(p, "a"); uM = gl.getUniformLocation(p, "m");
      ["T", "K", "S"].forEach((n, i) => gl.uniform1i(gl.getUniformLocation(p, n), i));
      return true;
    };
    const minta = (i: number, kep: TexImageSource) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, kep);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    };
    // A böngésző által a <picture>-ből már kiválasztott fájlokat használjuk, így semmi nem töltődik le kétszer.
    const [tiszta, koszos] = ["tiszta", "koszos"].map((n) => el.querySelector<HTMLImageElement>(`.tisztulo-${n} img`)!);
    const terkep = new Image(); terkep.src = `/tisztulas/sorrend.webp?v=${info.valtozat}`;
    const kepek = [tiszta, koszos, terkep];
    const beallit = () => { if (!program()) return false; meret(); kepek.forEach((k, i) => minta(i, k)); return !gl.getError(); };
    Promise.all(kepek.map((k) => k.decode())).then(() => {
      if (!el_) return;
      if (!beallit()) { all(); return; }
      kesz = true; most = -1; indul();
    }).catch(() => { if (el_) all(); });

    // Ha a látogató átugrotta a nyitóképet, visszatéréskor rögtön a helyes állapot látszódjon, ne a félbehagyott mosás.
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !latszik) { most = -1; ujra = true; } latszik = e.isIntersecting; if (latszik) indul(); });
    io.observe(el);
    const ro = new ResizeObserver(indul); ro.observe(cv);
    const elveszett = (e: Event) => { e.preventDefault(); kesz = false; }, vissza = () => { if (beallit()) { kesz = true; delete el.dataset.allapot; indul(); } else all(); };
    const valt = () => { if (csokkentett.matches) all(); };
    addEventListener("scroll", indul, { passive: true }); addEventListener("resize", indul);
    cv.addEventListener("webglcontextlost", elveszett); cv.addEventListener("webglcontextrestored", vissza); csokkentett.addEventListener("change", valt);
    return () => {
      el_ = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener("scroll", indul); removeEventListener("resize", indul);
      cv.removeEventListener("webglcontextlost", elveszett); cv.removeEventListener("webglcontextrestored", vissza); csokkentett.removeEventListener("change", valt); delete el.dataset.allapot;
    };
  }, []);

  const kep = (nev: "tiszta" | "koszos") => (
    <picture className={`tisztulo-${nev}`}>
      {nev === "koszos" ? <source media="(prefers-reduced-motion: reduce)" srcSet={URES} /> : null}
      <source type="image/avif" srcSet={ut(nev, "avif")} sizes={SIZES} />
      <img src={`/tisztulas/${nev}-1280.webp?v=${info.valtozat}`} srcSet={ut(nev, "webp")} sizes={SIZES} alt={nev === "tiszta" ? info.alt : ""} width={info.width} height={info.height} fetchPriority="high" decoding="async" draggable={false} />
    </picture>
  );
  return (
    <section ref={box} className="tisztulo" aria-label="Nyitókép">
      <noscript><style>{`.tisztulo{height:auto!important}.tisztulo-koszos,.tisztulo-jegyzet{display:none!important}.tisztulo-tiszta{opacity:1!important}.tisztulo+.polir{--racsuszik:0svh!important;padding-top:48px}`}</style></noscript>
      <div className="tisztulo-szin">
        <div className="tisztulo-auto">{kep("tiszta")}{kep("koszos")}<canvas ref={vaszon} aria-hidden /></div>
        <div className="tisztulo-szoveg">{children}</div>
        <p className="tisztulo-jegyzet">{felirat}</p>
      </div>
    </section>
  );
}
