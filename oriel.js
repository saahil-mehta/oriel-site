// Display preferences are local to the reader's device.
const root = document.documentElement;
const store = {
  get: (key) => { try { return localStorage.getItem(key); } catch { return null; } },
  set: (key, value) => { try { localStorage.setItem(key, value); } catch { /* Private browsing. */ } },
};
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
const theme = document.querySelector(".theme");
const still = document.querySelector(".still");
const isStill = () => root.dataset.still === "1" || reduced.matches;
let preferred = store.get("oriel-theme");

function showTheme() {
  const dark = preferred ? preferred === "dark" : systemTheme.matches;
  root.dataset.theme = dark ? "dark" : "light";
  theme?.setAttribute("aria-pressed",String(dark));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = dark ? "#15282d" : "#fcf8ef";
}
showTheme();
systemTheme.addEventListener("change",showTheme);
theme?.addEventListener("click",()=>{
  preferred = root.dataset.theme === "dark" ? "light" : "dark";
  store.set("oriel-theme",preferred);
  if (document.startViewTransition && !isStill()) document.startViewTransition(showTheme);
  else showTheme();
});
function showStill() {
  if (!still) return;
  const label = isStill() ? "Resume illustrations" : "Pause illustrations";
  still.title = label;
  still.setAttribute("aria-label",label);
  still.setAttribute("aria-pressed",String(isStill()));
  still.querySelector("path").setAttribute("d",isStill() ? "M5 3l7 5-7 5Z" : "M4 3v10M12 3v10");
}
showStill();
still?.addEventListener("click",()=>{
  if (root.dataset.still === "1") delete root.dataset.still;
  else root.dataset.still="1";
  store.set("oriel-still",root.dataset.still || "0");
  showStill();
  document.dispatchEvent(new Event("oriel-motion"));
});
reduced.addEventListener("change",()=>{
  showStill();
  document.dispatchEvent(new Event("oriel-motion"));
});

const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(Math.max(x, 0), 1));
const beat = (t,start,inTime,hold,outTime) =>
  ease((t-start)/inTime)-ease((t-start-inTime-hold)/outTime);
const blink = (t,at) => beat(t,at,.09,.045,.135);

// The pupils stay in place while the lids meet in a smiling arc.
function eyeOpening(x,y,width,height,shut){
  const dy=y+(2-y)*shut;
  const h=height*1.34*(1-shut), arch=dy-8.7*shut;
  const l=x-width, r=x+width;
  return `M${l} ${dy}C${l} ${arch-h} ${r} ${arch-h} ${r} ${dy}C${r} ${arch+h} ${l} ${arch+h} ${l} ${dy}Z`;
}

// The two greetings play independently of the pointer and rest off screen.
function greet(element,draw){
  let elapsed=0, previous, frame=0, visible=false;
  function tick(now){
    if(previous!==undefined)elapsed+=Math.min(.067,(now-previous)/1000);
    previous=now;
    draw(elapsed);
    frame=requestAnimationFrame(tick);
  }
  function update(){
    cancelAnimationFrame(frame);
    previous=undefined;
    if(isStill()){
      elapsed=0;
      draw(0);
    }else if(visible&&!document.hidden){
      frame=requestAnimationFrame(tick);
    }
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(element);
  document.addEventListener("oriel-motion",update);
  document.addEventListener("visibilitychange",update);
  update();
}

const picture = document.querySelector(".window-art");
if(picture){
  const sun=picture.querySelector("#poppy-sun");
  const eyes=picture.querySelector("#sun-lids path");
  const rest=picture.querySelector("#rest-eyes");
  const smile=picture.querySelector("#sun-smile");
  const robin=picture.querySelector("#robin");
  const eye=picture.querySelector("#robin-eye");
  const stem=picture.querySelector("#offering");
  const tail=picture.querySelector("#robin-tail");
  const rays=picture.querySelector(".sun-rays");
  const cloud=picture.querySelector(".drift");
  greet(picture,time=>{
    const t=time%9.8;
    const breathe=Math.sin(time*Math.PI/3.9);
    const dip=beat(t,1.14,.48,.10,.50);
    const offer=beat(t,1.72,.65,1.1,1.05);
    const lean=beat(t,2.12,.88,.83,1.3);
    const delighted=beat(t,2.89,.24,.38,.46);
    const shut=Math.max(delighted,blink(t,5.8),blink(t,9.2));
    const flick=beat(t,.54,.22,.04,.38)+beat(t,6.47,.32,.03,.50);
    const tilt=1.65*Math.sin(time*Math.PI/2.48)+dip*6.6-offer*7.8;
    robin.setAttribute("transform","rotate("+tilt+" 201 423)");
    tail.setAttribute("transform","rotate("+(10*flick+3*dip)+" 157 392)");
    const open=1-.83*Math.max(blink(t,1.43),blink(t,7.05));
    eye.setAttribute("transform","translate(226 347) scale(1 "+open+") translate(-226 -347)");
    stem.setAttribute("transform","rotate("+(4*dip-5*offer+2.5*breathe)+" 259 354)");
    sun.setAttribute("transform","translate("+(-8*lean)+" "+(3*breathe+11*lean)+")");
    rays.setAttribute("transform","rotate("+(3*breathe-5*lean)+")");
    eyes.setAttribute("d",eyeOpening(-33,-3,17,23,shut)+eyeOpening(33,-3,17,23,shut));
    rest.setAttribute("opacity",ease((shut-.68)/.24));
    const w=12+4*lean;
    smile.setAttribute("d","M"+(-w)+" 13Q-2 "+(35+3*lean)+" "+w+" 13");
    cloud.setAttribute("transform","translate("+(167+8*Math.sin(time*.52))+" 186) scale(.87)");
  });
}

const portrait=document.querySelector(".portrait-eyes");
if(portrait){
  const cover=portrait.querySelector("#portrait-cover");
  const lash=portrait.querySelector("#portrait-lash");
  let last;
  greet(portrait,time=>{
    const t=time%12.8;
    const shut=Math.max(blink(t,1.92),beat(t,6.03,.12,.12,.19),blink(t,10.82));
    if(last===shut)return;
    last=shut;
    cover.setAttribute("d",shut?"M-28 -34H28V34H-28Z"+eyeOpening(0,0,25,31,shut):"");
    lash.setAttribute("opacity",ease((shut-.74)/.23));
  });
}

// Emblems. Each film's picture moves the way its idea moves (SI-2), at a drawn 24 frames a second (SI-5),
// and comes to rest when the reader attends to it (SI-3).
const FPS = 24;
// coming to rest: eases in, overshoots slightly and settles back (SI-5)
const back = (x) => { const t = Math.min(Math.max(x, 0), 1), c = 1.4; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

// Offsets use the drawn 640 by 360 stage. The final pose is also the still poster.
const posterPoses = {
  evening: [443,194,t => {
    const rise = ease((t-.45)/.74);
    return [0,28*(1-rise),0,.44+.56*rise,.18+.82*rise];
  }],
  houses: [319,144,t => {
    const travel = ease((t-.24)/2.05);
    return [62*(1-travel),-21*Math.sin(travel*Math.PI),14*(1-travel)];
  }],
  thread: [311,142,t => {
    const pulse = k => Math.exp(-(((t-k)/.18)**2));
    return [0,0,0,1+.14*pulse(.8)+.09*pulse(1.21)];
  }],
  favours: [434,154,t => {
    const flight = ease((t-.23)/2.3);
    return [49*(1-flight),-24*(1-flight)+8*Math.sin(flight*2*Math.PI),-16*(1-flight)];
  }],
  birthday: [371,160,t => {
    const tryAgain = ease((t-.25)/.62)-ease((t-1.09)/.79);
    return [11*tryAgain,-9*tryAgain,6*tryAgain];
  }],
  bedroom: [400,126,t => {
    const recall = ease((t-.46)/1.36);
    return [0,7*(1-recall),0,.74+.26*recall,.45+.55*recall];
  }],
  party: [320,115,t => {
    const talk = ease((t-.24)/.65)-ease((t-1.26)/.58);
    return [0,-9*talk,1.25*talk];
  }],
  "bus-stop": [502,211,t => {
    const lift = ease((t-.56)/.51)-ease((t-1.41)/.57);
    const across = ease((t-.65)/.97);
    return [-23*(1-across),-14*lift,4*lift*Math.cos(across*Math.PI)];
  }],
};

// Play once when the drawing is visible. Attention lets the gesture land early.
for (const el of document.querySelectorAll(".poster-art")) {
  if (!Object.hasOwn(posterPoses,el.dataset.illustration)) continue;
  const [x,y,pose] = posterPoses[el.dataset.illustration];
  const detail = el.querySelector(".gesture");
  detail.style.transformOrigin = (x/6.4)+"% "+(y/3.6)+"%";
  const card = el.closest(".film-entry,.premiere,.archive-item,.player") || el;
  const end = 2.65;
  let time = 0, last, frame, attention = 0, visible = false;
  function draw(t) {
    const [dx,dy,angle=0,scale=1,opacity=1] = pose(t);
    detail.style.transform = "translate("+dx/6.4+"%,"+dy/3.6+"%) rotate("+angle+"deg) scale("+scale+")";
    detail.style.opacity = opacity;
  }
  function tick(now) {
    if (!el.isConnected) return finish();
    const dt = last == null ? 0 : Math.min(.075,(now-last)/1000);
    last = now;
    time += dt;
    if (attention > 0) attention = Math.min(1,attention+dt/.98);
    const t = time + (end-time)*ease(attention);
    if (t >= end) return finish();
    draw(Math.floor(t*FPS)/FPS);
    frame = requestAnimationFrame(tick);
  }
  function attend() { if (!attention) attention = .001; }
  function finish() {
    draw(end);
    observer.disconnect();
    document.removeEventListener("oriel-motion",run);
    document.removeEventListener("visibilitychange",run);
    card.removeEventListener("pointerenter",attend);
    card.removeEventListener("focusin",attend);
  }
  function run() {
    cancelAnimationFrame(frame);
    if (isStill() || !el.isConnected) return finish();
    last = null;
    if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  const observer = new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting;
    run();
  });
  if (isStill()) continue;
  draw(0);
  observer.observe(el);
  card.addEventListener("pointerenter",attend);
  card.addEventListener("focusin",attend);
  document.addEventListener("oriel-motion",run);
  document.addEventListener("visibilitychange",run);
}

const motions = {
  // Seneca, Letters 3.6: "she has created both day and night". The sun goes down as the moon comes up, and back;
  // at rest the two hang level, the balance he asks for.
  "day-and-night"(el) {
    const sun = el.querySelector(".sun"), moon = el.querySelector(".moon");
    const PERIOD = 28; // seconds for a whole day and night
    return (time, rest) => {
      const s = (1 - Math.cos((2 * Math.PI * time) / PERIOD)) / 2; // 0: day, 1: night, eased at both turns
      const k = s + (0.5 - s) * rest; // rest pulls both to the middle
      const h = el.clientHeight;
      // the sky's horizon sits at about 0.6 of its height: the sun sinks to it, the moon climbs from it
      sun.style.transform = `translateY(${(0.08 + 0.34 * k) * h}px)`;
      moon.style.transform = `translateY(${(0.42 - 0.34 * k) * h}px)`;
    };
  },
  // Film 2, after Seneca, On Anger 2.28.6. A friend's house seen from outside: curtains drawn, door shut, and the light
  // on inside all along. Now and then a curtain parts a crack, or the door opens a little, and shuts again; given
  // attention, the curtains part and the door opens on the lit rooms. "two-fronts" sets your own house, lit in every
  // window, beside hers.
  "closed-front": (el) => closedFront(el, EMBLEM_GEO["closed-front"]),
  "two-fronts": (el) => closedFront(el, EMBLEM_GEO["two-fronts"]),
  // Film 3: a soulmate is made, one knot at a time, each one a small thing two people have come to know. A red cord with
  // two knots in it; beside them a loop of its thread stands up and sways, and now and then nearly closes. Given
  // attention, it is pulled tight into one more knot (src/posts/soulmates/SiteFigures.tsx, THE EMBLEM).
  knot: (el) => knot(el),
  // Film 4, "two-kinds" (Bhagavad Gita 17.20 and 17.21; src/posts/being-nice/SiteFigures.tsx, THE EMBLEM): the free gift
  // flies off and the grudging one comes home to roost. A spare of you folds into a bird that glides off for good, while
  // the bird on your head flies out with it, turns back and lands on you again; given attention, the grudging bird is
  // home on your head and the free one is leaving over the edge.
  "two-kinds": (el) => twoKinds(el),
};

// Film 3's cord is chalk on paper: it moves as the film moves it, by one drawing replacing the next on twos (12 a second),
// with stillness between moves. One of six drawings shows at a time.
function knot(el) {
  const names = ["loop-a", "loop-b", "loop-c", "half", "squeeze", "tight"];
  const imgs = Object.fromEntries(names.map((n) => [n, el.querySelector(`.${n}`)]));
  let shown = null;
  const show = (n) => {
    if (n === shown) return;
    for (const k of names) imgs[k].style.visibility = k === n ? "visible" : "hidden";
    shown = n;
  };
  const PERIOD = 14; // seconds: the loop sways at 4 s and back at 6.5 s; it nearly closes at 9.5 s
  const ambient = (t) =>
    t < 4 ? "loop-a" : t < 4.25 ? "loop-b" : t < 6.5 ? "loop-c" : t < 6.75 ? "loop-b" : t < 9.5 ? "loop-a" : t < 10 ? "half" : "loop-a";
  return (time, rest) => {
    const t = (Math.floor(time * 12) / 12) % PERIOD;
    // attention ties it: the loop drawn smaller, the knot with its wrap still open, the knot pulled tight
    show(rest > 0.8 ? "tight" : rest > 0.55 ? "squeeze" : rest > 0.3 ? "half" : ambient(t));
  };
}

// Film 4's paper birds. As the film moves them (src/film/being-nice/film/cast.tsx): a white bird glides on a path through
// timed keys, placed on twos (12 a second), facing the way it flies, seen edge-on for the frames it turns, its nose with
// the climb up to 18 degrees, closing its wings as it lands; a sheet folds in drawings held four frames each. The flight
// keeps a drawn boil: the bird rocks between three poses on every third frame (8 a second). Held pieces never boil, as
// the film's cut paper never does. Every canvas is 900 x 680 px; a moving bird is drawn centred on (450, 340).
// Given attention, a bird is never pulled back: the film's time runs forward, up to twice as fast and passing quickly
// over its pauses, to the moment that completes the idea, and holds there; when attention leaves, it carries on from
// that moment, so a bird that has left never returns. Under reduced motion, and with Still, that moment shows at once.
function keyPath(keys) {
  return (t) => {
    const n = keys.length;
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0;
    while (keys[i + 1][0] <= t) i++;
    const u = (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
    const p0 = keys[Math.max(0, i - 1)][1], p1 = keys[i][1], p2 = keys[i + 1][1], p3 = keys[Math.min(n - 1, i + 2)][1];
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])];
  };
}
const TWO = 1 / 12;
const twos = (t) => Math.floor(t * 12 + 1e-6) / 12;
// a gliding bird `t` seconds along its path (cast.tsx Glider)
function glideAt(img, path, t, closing = false) {
  const tt = twos(t);
  const side = (g) => (path(g + 0.25)[0] - path(g - 0.25)[0] >= 0 ? 1 : -1);
  const dir = side(tt + TWO), edge = side(tt - TWO) !== dir;
  const a = path(tt - TWO), b = path(tt + TWO), p = path(tt);
  const climb = Math.max(-18, Math.min(18, (Math.atan2(b[1] - a[1], Math.abs(b[0] - a[0]) + 1e-3) * 180) / Math.PI));
  const [rock, lift] = [[0, 1], [1.2, 0.97], [-0.8, 1]][Math.floor(tt * 8 + 1e-6) % 3];
  img.style.transform = `translate(${((p[0] - 450) / 9).toFixed(3)}%, ${((p[1] - 340) / 6.8).toFixed(3)}%) ` +
    `rotate(${edge ? 0 : (climb * dir + rock).toFixed(2)}deg) scale(${dir * (edge ? 0.35 : 1)}, ${((closing ? 0.55 : 1) * lift).toFixed(3)})`;
  return img;
}
// the film's time for an emblem of `period` seconds: its own clock until attention comes, then forward to the moment
// `still` and held there (see above); `pauses`: spans the forward run passes over quickly
function forwardTo(period, still, pauses) {
  const weight = (t) => (pauses.some(([a, b]) => t >= a && t < b) ? 0.04 : 1);
  const wrap = (t) => ((t % period) + period) % period;
  let off = 0, lastRest = 0, last = 0, run = null;
  const latch = (t0, w0) => {
    const d = wrap(still - wrap(t0));
    const n = Math.ceil(d * FPS), ts = [0], es = [0];
    for (let i = 1; i <= n; i++) {
      ts.push(Math.min(d, i / FPS));
      es.push(es[i - 1] + weight(wrap(t0 + (i - 0.5) / FPS)) * (ts[i] - ts[i - 1]));
    }
    const len = es[n], dur = Math.min(1.8, len / 2); // at most twice the film's speed, and done within 1.8 s
    return (w) => {
      if (w === undefined || w0 === undefined || dur <= 0) return t0 + d;
      const e = ease((w - w0) / dur) * len;
      let i = 1;
      while (i < n && es[i] < e) i++;
      const f = es[i] > es[i - 1] ? (e - es[i - 1]) / (es[i] - es[i - 1]) : 1;
      return t0 + ts[i - 1] + f * (ts[i] - ts[i - 1]);
    };
  };
  return (time, rest, wall) => {
    if (rest > lastRest && !run) run = latch(time + off, wall);
    else if (rest < lastRest && rest < 0.999 && run) { off = last - time; run = null; }
    last = run ? run(wall) : time + off;
    lastRest = rest;
    return wrap(last);
  };
}
// one drawing of each named layer shows or hides
function paperLayers(el, names) {
  const imgs = Object.fromEntries(names.map((n) => [n, el.querySelector(`.${n}`)]));
  return (shown) => { for (const n of names) imgs[n].style.visibility = shown.has(n) ? "visible" : "hidden"; return imgs; };
}
// a spare of you swinging out like a page from `at` (edge-on, half, full on twos), and back in from `back`
const swingAt = (t, at, back = Infinity) =>
  t < at ? null : t >= back + 0.25 ? null : t >= back ? ["full", "half", "edge"][Math.floor((t - back) * 12 + 1e-6)] : ["edge", "half", "full"][Math.min(2, Math.floor((t - at) * 12 + 1e-6))];
// a spare folding into a bird from `at`: creased, half folded, the bird rising, four frames each
const foldAt = (t, at) => ["creased", "folding", "bird"][Math.floor((t - at) * 6 + 1e-6)];

// B: a spare swings out (1.5 s) and folds into a bird (3.5 s); the free bird glides off at the top left (4 s) as the
// bird on your head lifts with it, turns back and lands home (7.17 s)
function twoKinds(el) {
  const show = paperLayers(el, ["spare-edge", "spare-half", "spare-full", "creased", "folding", "bird", "perch", "lift", "glide-free", "glide-home"]);
  const free = keyPath([[0, [511, 490]], [0.8, [400, 378]], [1.8, [230, 222]], [2.6, [95, 105]], [3.17, [24, 40]], [3.8, [-130, -80]]]);
  const home = keyPath([[0, [643, 251]], [0.6, [560, 192]], [1.2, [430, 165]], [1.75, [330, 205]], [2.25, [410, 300]], [2.65, [545, 298]], [3.0, [643, 251]]]);
  const clock = forwardTo(16, 7.17, [[0, 1.5], [1.75, 3.5], [7.8, 16]]);
  return (time, rest, wall) => {
    const t = clock(time, rest, wall);
    const on = new Set();
    const sw = t < 3.5 ? swingAt(t, 1.5) : null;
    if (sw) on.add(`spare-${sw}`);
    if (t >= 3.5 && t < 4) on.add(foldAt(t, 3.5));
    if (t >= 4 && t < 7.8) on.add("glide-free");
    if (t < 4 || t >= 7.167) on.add("perch");
    else if (t < 4.167) on.add("lift");
    else on.add("glide-home");
    const imgs = show(on);
    if (on.has("glide-free")) glideAt(imgs["glide-free"], free, t - 4);
    if (on.has("glide-home")) glideAt(imgs["glide-home"], home, t - 4.167, t >= 7.083);
  };
}
// Film 2's emblem geometry, in % of its canvas (src/posts/difficult-one/SiteFigures.tsx, EMBLEM and EMBLEM_NINA): Nina's
// two window holes [left, top, width, height] and her door's hinge. Every layer is the canvas's full size, stacked in
// register.
const EMBLEM_GEO = {
  "closed-front": { holes: [[40.833, 37.5, 7.444, 12.353], [51.722, 37.5, 7.444, 12.353]], hinge: 45.167 },
  "two-fronts": { holes: [[60.833, 37.5, 7.444, 12.353], [71.722, 37.5, 7.444, 12.353]], hinge: 65.167 },
};
// Cut paper moves as the film moves it (docs/difficult-one/style.md): rigid pieces sliding on twos (12 positions a
// second), a door that swings in steps, and stillness between moves.
function closedFront(el, geo) {
  const SLIDE = 4; // % of the canvas a curtain half travels to clear its window (36 of 900 px)
  const halves = ["la", "lb", "ra", "rb"].map((k) => ({
    img: el.querySelector(`.curtain-${k}`), hole: geo.holes[k[0] === "l" ? 0 : 1], dir: k[1] === "a" ? -1 : 1, left: k[0] === "l",
  }));
  const door = el.querySelector(".door");
  door.style.transformOrigin = `${geo.hinge}% 50%`;
  const PERIOD = 16; // seconds: the left curtains part a crack at 4 s, the door opens a little at 10 s
  // 0 shut, eased up to 1 over `len` seconds from `at`, held, eased back
  const bump = (t, at, hold, len = 0.5) =>
    t < at ? 0 : t < at + len ? ease((t - at) / len) : t < at + len + hold ? 1 : ease(1 - (t - at - len - hold) / len);
  return (time, rest) => {
    const t = (Math.floor(time * 12) / 12) % PERIOD;
    const r = Math.round(rest * 12) / 12; // coming to rest on twos as well
    const peek = 0.3 * bump(t, 4, 1.6);
    for (const h of halves) {
      const o = (h.left ? peek : 0) * (1 - Math.min(r, 1)) + r; // 1: clear of the window
      const dx = h.dir * SLIDE * o;
      const [x, y, w, hh] = h.hole;
      h.img.style.transform = `translateX(${dx}%)`;
      // only what is inside the window shows: the hole, in the moving layer's own box
      h.img.style.clipPath = `inset(${y}% ${100 - (x + w - dx)}% ${100 - y - hh}% ${x - dx}%)`;
    }
    const ajar = t >= 10 && t < 11.5 ? 0.62 : 1; // one step open and back, as the film's doors swing
    const open = Math.min(r, 1);
    door.style.transform = `scaleX(${Math.max(0.09, ajar + (0.09 - ajar) * open)})`;
  };
}

for (const el of document.querySelectorAll("[data-emblem]")) {
  const make = motions[el.dataset.emblem];
  if (!make) continue;
  const draw = make(el);
  let clock = 0, wall = 0, last = null, rest = 0, restFrom = 0, restTo = 0, restStart = 0, attending = false, visible = true, frame = 0;
  const target = () => (attending || isStill() ? 1 : 0);
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    if (last === null) last = now;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (target() !== restTo) { restFrom = rest; restTo = target(); restStart = now; }
    const p = (now - restStart) / 1200;
    rest = restFrom + (restTo - restFrom) * (restTo > restFrom ? back(p) : ease(p));
    clock += dt * (1 - Math.min(rest, 1)); // time slows to a stop as it rests
    wall += dt; // the reader's own time, for a motion that completes its idea on attention (film 4)
    const q = Math.floor(clock * FPS) / FPS; // drawn rhythm
    draw(q, rest, Math.floor(wall * FPS) / FPS);
  };
  // reduced motion: never started, even when the emblem scrolls into view (it shows its resting state only)
  const start = () => { if (!frame && visible && !isStill()) { last = null; frame = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : stop(); }).observe(el);
  const card = el.closest(".film-entry") || el;
  card.addEventListener("pointerenter", () => { attending = true; });
  card.addEventListener("pointerleave", () => { attending = false; });
  card.addEventListener("focusin", () => { attending = true; });
  card.addEventListener("focusout", () => { attending = false; });
  if (isStill()) { rest = restFrom = restTo = 1; } // at rest from the first frame, with no dip as the page's clock starts
  draw(0, rest);
  const update=()=>{
    if(isStill()){
      stop();
      rest=restFrom=restTo=1;
      draw(0,1,0);
    }else start();
  };
  document.addEventListener("oriel-motion",update);
  update();
}

function mediaElement({local,id,title,track}){
  const player=document.createElement(local?"video":"iframe");
  player.title=title;
  if(local){
    player.controls=true;
    player.playsInline=true;
    player.src=local;
    if(track){
      const captions=document.createElement("track");
      Object.assign(captions,{kind:"captions",srclang:"en-GB",label:"English",src:track});
      player.append(captions);
    }
  }else{
    player.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id)+"?autoplay=1&rel=0";
    player.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";
    player.allowFullscreen=true;
  }
  return player;
}

for(const box of document.querySelectorAll(".player[data-youtube],.player[data-file]")){
  box.querySelector(".play").addEventListener("click",()=>{
    const {file:local,youtube:id,title,track}=box.dataset;
    const player=mediaElement({local,id,title,track});
    box.replaceChildren(player);
    player.focus({preventScroll:true});
    if(local)player.play().catch(()=>{});
  });
}

// The carousel strip: swipe, scroll, the arrows, or the arrow, Home and End keys. The count names the slide being
// read. Where the strip shows several slides at once it cannot scroll each one to its left edge, so the reading point
// runs from the strip's left edge (at the start) to its right edge (at the end): every slide, the last ones too, comes
// under it in turn, and the count reaches the last at every width.
for (const block of document.querySelectorAll(".carousel")) {
  const strip = block.querySelector(".strip");
  if (!strip) continue;
  const slides = [...strip.querySelectorAll("li")];
  const prev = block.querySelector(".prev"), next = block.querySelector(".next"), count = block.querySelector(".count");
  const max = () => Math.max(1, strip.scrollWidth - strip.clientWidth);
  const centre = (i) => slides[i].offsetLeft - slides[0].offsetLeft + slides[i].offsetWidth / 2;
  // the reading point for a scroll position, and the scroll position that puts slide i under it
  const span = () => Math.max(1, centre(slides.length - 1) - centre(0));
  const point = (s) => centre(0) + span() * s / max();
  const scrollFor = (i) => max() * (centre(i) - centre(0)) / span();
  let current = 0, target = null;
  const nearest = () => {
    const x = point(strip.scrollLeft);
    let best = 0;
    slides.forEach((_, i) => { if (Math.abs(centre(i) - x) < Math.abs(centre(best) - x)) best = i; });
    return best;
  };
  const show = () => {
    count.textContent = `${current + 1} of ${slides.length}`;
    prev.disabled = current === 0;
    next.disabled = current === slides.length - 1;
  };
  const go = (i) => {
    current = Math.min(Math.max(i, 0), slides.length - 1);
    target = current;
    strip.scrollTo({ left: scrollFor(current), behavior: isStill() ? "auto" : "smooth" });
    show();
  };
  prev.addEventListener("click", () => go(current - 1));
  next.addEventListener("click", () => go(current + 1));
  strip.addEventListener("keydown", (ev) => {
    const k = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: slides.length - 1 }[ev.key];
    if (k === undefined) return;
    ev.preventDefault();
    go(k);
  });
  let queued = false;
  strip.addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      // while the strip glides to a chosen slide, keep that slide; a reader's own scroll takes over after
      if (target !== null) { if (Math.abs(strip.scrollLeft - scrollFor(target)) < 2) target = null; else return; }
      current = nearest();
      show();
    });
  }, { passive: true });
  new ResizeObserver(() => {
    target = null;
    strip.scrollLeft = scrollFor(current);
  }).observe(strip);
  strip.addEventListener("pointerdown", () => { target = null; });
  strip.addEventListener("wheel", () => { target = null; }, { passive: true });
  show();
}

// Keep both mobile compositions visible while the reader compares their screens.
function phoneShape() {
  const ratio = Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height);
  if (navigator.maxTouchPoints > 0) {
    if (ratio > 2.35) return "fold-cover";
    if (ratio < 1.3) return "fold-inner";
    if (ratio > 2.2) return "android";
  }
  return "phone";
}
for (const block of document.querySelectorAll(".wallpaper .choose")) {
  const devices = [...block.querySelectorAll(".screens input")];
  const designs = [...block.querySelectorAll(".designs input")];
  const variants = [...block.querySelectorAll(".variants input")];
  const preview = block.closest(".wallpaper").querySelector(".preview-box");
  const studies = [...preview.querySelectorAll(".study")];
  const download = block.querySelector(".download a");
  const file = block.querySelector(".download .file");
  const selected = new Map();
  const groupOf = input => input.closest("label").dataset.device;
  const first = name => variants.find(v => groupOf(v) === name);
  const asset = input => {
    const all = JSON.parse(input.dataset.designs);
    return all[designs.find(x => x.checked)?.value] || Object.values(all)[0];
  };
  function show(input) {
    const group = groupOf(input);
    selected.set(group,input);
    devices.forEach(device => { device.checked = device.value === group; });
    variants.forEach(v => { v.closest("label").hidden = groupOf(v) !== group; });
    input.checked = true;
    const paired = studies.length === 2 && studies.some(s => s.dataset.screen === group);
    preview.classList.toggle("paired",paired);
    studies.forEach((study,index) => {
      study.hidden = !paired && index > 0;
      const name = paired ? study.dataset.screen : group;
      study.classList.toggle("chosen",!study.hidden && name === group);
      if (study.hidden) return;
      const variant = selected.get(name) || first(name);
      const data = asset(variant);
      study.disabled = !paired;
      study.setAttribute("aria-pressed",String(name === group));
      study.setAttribute("aria-label",name);
      study.querySelector(".study-name").textContent = name;
      const frame = study.querySelector(".device-frame");
      const shot = frame.querySelector("img");
      frame.className = "device-frame " + variant.dataset.shape;
      shot.width = +variant.dataset.cw;
      shot.height = +variant.dataset.ch;
      shot.style.aspectRatio = variant.dataset.cw + "/" + variant.dataset.ch;
      shot.sizes = variant.dataset.cw + "px";
      shot.srcset = data.preview;
      shot.src = data.preview.split(" ")[0];
      const design = designs.find(x => x.checked);
      if (design) shot.alt = design.dataset.alt;
    });
    const data = asset(input);
    download.href = data.href;
    download.download = data.name;
    download.querySelector(".device").textContent = input.dataset.label;
    file.textContent = data.detail;
  }
  const choose = name => show(selected.get(name) || first(name));
  studies.forEach(study => study.addEventListener("click", () => choose(study.dataset.screen)));
  devices.forEach(d => d.addEventListener("change", () => choose(d.value)));
  designs.forEach(d => d.addEventListener("change", () => show(variants.find(v => v.checked))));
  variants.forEach(v => v.addEventListener("change", () => show(v)));
  show(variants.find(v => v.value === phoneShape()) || variants[0]);
}

// Reading progress hairline on essay pages.
const bar = document.querySelector(".read-progress span");
const essayProse = document.querySelector(".essay-prose");
if (bar && essayProse) {
  let queued = false;
  const draw = () => {
    queued = false;
    const rect = essayProse.getBoundingClientRect();
    const total = Math.max(1, essayProse.offsetHeight - innerHeight * 0.65);
    const done = Math.min(1, Math.max(0, (-rect.top + innerHeight * 0.2) / total));
    bar.style.transform = `scaleX(${done.toFixed(4)})`;
    bar.parentElement.style.setProperty("--p", done.toFixed(4));
    bar.parentElement.classList.toggle("going", done > 0.004 && done < 0.999);
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
  addEventListener("resize", draw, { passive: true });
  draw();
}

// Essay theme filter chips (/essays/).
const filterChips = [...document.querySelectorAll(".filter-chip")];
const essayRows = [...document.querySelectorAll(".essay-row")];
if (filterChips.length && essayRows.length) {
  const apply = (tag) => {
    filterChips.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === tag)));
    essayRows.forEach((row) => { row.hidden = tag !== "all" && row.dataset.themeTag !== tag; });
  };
  filterChips.forEach((b) => b.addEventListener("click", () => apply(b.dataset.filter)));
}

// Copy link button on essay headers.
const copyBtn = document.querySelector(".copy-link");
if (copyBtn && navigator.clipboard) {
  let resetTimer = 0;
  const idle = copyBtn.textContent;
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.url || location.href);
      copyBtn.textContent = "copied";
      copyBtn.classList.add("did");
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => { copyBtn.textContent = idle; copyBtn.classList.remove("did"); }, 1800);
    } catch { /* clipboard unavailable */ }
  });
}

// Escape returns focus to the exact film or essay that opened the player.
const modal = document.getElementById("cinema-modal");
const triggers = document.querySelectorAll("[data-cinema-id],[data-cinema-file]");
if (modal && triggers.length) {
  const frame = modal.querySelector(".cinema-frame");
  const label = modal.querySelector("#cinema-title");
  const dismiss = modal.querySelector(".cinema-close");
  let opener;
  const close = () => {
    modal.hidden=true;
    frame.replaceChildren();
    document.body.style.overflow="";
    for (const child of document.querySelectorAll("[data-inert-by-cinema]")){
      child.inert=false;
      delete child.dataset.inertByCinema;
    }
    opener?.focus({preventScroll:true});
    opener=null;
  };
  triggers.forEach(link=>link.addEventListener("click",event=>{
    if (event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    document.querySelectorAll("video").forEach(v=>v.pause());
    opener=link;
    const local=link.dataset.cinemaFile;
    label.textContent=link.dataset.cinemaTitle||"Oriel";
    const player=mediaElement({local,id:link.dataset.cinemaId,track:link.dataset.track,title:label.textContent});
    for(const child of document.querySelectorAll("body > :is(header,main,footer,.skip):not([inert])")){
      child.dataset.inertByCinema="";
      child.inert=true;
    }
    modal.hidden=false;
    document.body.style.overflow="hidden";
    frame.replaceChildren(player);
    dismiss.focus();
    if(local)player.play().catch(()=>{});
  }));
  modal.querySelectorAll("[data-cinema-close]").forEach(el=>el.addEventListener("click",close));
  addEventListener("keydown",event=>{if(event.key==="Escape"&&!modal.hidden)close()});
}
document.addEventListener("play",event=>{
  if(event.target.tagName==="VIDEO")document.querySelectorAll("video").forEach(v=>{if(v!==event.target)v.pause()});
},true);
