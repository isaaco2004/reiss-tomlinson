/* One soft lamp lights the whole site.
   Mouse: it follows the pointer. Touch: it crosses the page as you scroll, and goes to your finger when you touch the screen.
   Left alone, it drifts slowly and shimmers like a real flame. Off for anyone who asks for reduced motion.
   Anything marked data-lamp is told where the light is, through --x and --y. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(hover:none)').matches;
  const pool = document.querySelector('.lamp'); if (!pool) return;
  let W = innerWidth, H = innerHeight, raf = 0, held = 0, away = true, loose = 1, glow = 1, then = 0;
  // where the lamp is at each point of the scroll; over the last screen it sinks to the bottom, onto the film
  const path = (s) => { const a = s / H, end = Math.max(0, 1 - (document.documentElement.scrollHeight - H - s) / (H * .7)); return [W * (.5 + .34 * Math.sin(a * 1.7 + 1)), H * (.32 + .13 * Math.sin(a * 1.1)) * (1 - end) + H * .8 * end]; };
  const rest = () => (touch ? path(scrollY) : [W * .63, H * .36]);
  let to = rest(), at = calm ? [...to] : [W * .12, H * .08];
  const parts = [...document.querySelectorAll('[data-lamp]')], hooks = [];
  const near = new IntersectionObserver((es) => { es.forEach((e) => (e.target.__near = e.isIntersecting)); wake(); }, { rootMargin: '10%' }); parts.forEach((p) => near.observe(p));
  const paint = () => {
    pool.style.transform = `translate3d(${at[0]}px,${at[1]}px,0) scale(${.94 + glow * .06})`; pool.style.setProperty('--g', glow);
    for (const p of parts) if (p.__near) {
      // measured from the middle, so slanted parts (data-tilt, in degrees) are lit in the right place too
      const r = p.getBoundingClientRect(), t = (p.dataset.tilt || 0) * Math.PI / 180, dx = at[0] - r.left - r.width / 2, dy = at[1] - r.top - r.height / 2;
      p.style.setProperty('--x', dx * Math.cos(t) + dy * Math.sin(t) + p.offsetWidth / 2 + 'px'); p.style.setProperty('--y', dy * Math.cos(t) - dx * Math.sin(t) + p.offsetHeight / 2 + 'px'); p.style.setProperty('--g', glow);
    }
    hooks.forEach((f) => f(at));
  };
  const tick = (now) => {
    raf = 0; if (calm) { at = [...to]; return paint(); }
    const dt = Math.min(100, now - then), t = now / 1000, free = away && Date.now() - held > 900;
    // on its own the light only needs 30 drawings a second, which is easier on a phone's battery
    const quick = Math.abs(to[0] - at[0]) + Math.abs(to[1] - at[1]) > 3 && !free; if (!quick && dt < 30) return wake(); then = now;
    loose += ((free ? 1 : 0) - loose) * (1 - Math.exp(-dt / 900));
    const from = free && !touch ? rest() : to, A = touch ? [W * .3, H * .09] : [W * .23, H * .13];
    // drifting: sway around a point nearer the middle, so the wider swing stays on the screen
    const base = [from[0] + (W * .5 - from[0]) * (touch ? .85 : .15) * loose, from[1]];
    const goal = [base[0] + A[0] * loose * (Math.sin(t * .56) + .5 * Math.sin(t * .97 + 1)) / 1.5, base[1] + A[1] * loose * (Math.sin(t * .83 + 2) + .5 * Math.sin(t * .49)) / 1.5];
    const k = 1 - Math.exp(-dt / (free ? 700 : touch ? 270 : 185)); at = at.map((v, i) => v + (goal[i] - v) * k);
    glow = .9 + .055 * Math.sin(t * 2.3) + .04 * Math.sin(t * 4.1 + 1.3) + .035 * Math.sin(t * 7.3 + .5) + .02 * Math.sin(t * 11.9);
    paint(); wake();
  };
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  if (!calm) {
    const go = (e) => { away = false; if (e.pointerType === 'mouse') to = [e.clientX, e.clientY]; else { held = Date.now(); to = [e.clientX, e.clientY - 40]; } wake(); };
    const gone = (e) => { if (e.pointerType !== 'mouse') { away = true; held = Date.now(); } };
    addEventListener('pointermove', go, { passive: true }); addEventListener('pointerdown', go, { passive: true }); addEventListener('pointerup', gone); addEventListener('pointercancel', gone);
    document.documentElement.addEventListener('mouseleave', () => { away = true; });
    addEventListener('scroll', () => { if (touch && Date.now() - held > 500) to = path(scrollY); wake(); }, { passive: true });
  } else addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { W = innerWidth; H = innerHeight; to = rest(); wake(); });
  requestAnimationFrame(() => { pool.classList.add('on'); wake(); });

  /* The opening photograph is lit properly: the head and shoulders get a rough shape, so the light falls across the face. */
  const box = document.querySelector('.hero-img'), im = box?.querySelector('img'), c = document.createElement('canvas');
  const gl = im && c.getContext('webgl2', { antialias: false, failIfMajorPerformanceCaveat: true }); if (!gl) return;
  c.setAttribute('aria-hidden', 'true');
  const V = '#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}';
  const F = `#version 300 es
precision highp float;uniform sampler2D t;uniform vec2 R,I;uniform vec3 L;uniform float S,K;out vec4 o;
float l(vec2 u,float b){return dot(textureLod(t,u,b).rgb,vec3(.3,.59,.11));}
void main(){vec2 f=gl_FragCoord.xy/R;f.y=1.-f.y;float ra=R.x/R.y,ia=I.x/I.y;vec2 u=ra>ia?vec2(f.x,f.y*ia/ra+(1.-ia/ra)*.2):vec2((f.x-.5)*ra/ia+.5,f.y);
vec3 c=pow(texture(t,u).rgb,vec3(2.2));float a=pow(l(u,0.),2.1);vec2 q=vec2(u.x*ia,u.y);
vec2 h=(q-vec2(.525*ia,.335))/vec2(.197,.295);float d=dot(h,h);float head=smoothstep(1.14,.8,d);vec3 hn=normalize(vec3(h,sqrt(max(.05,1.-d*.8))));
vec2 b=(q-vec2(.5*ia,1.12))/vec2(.43,.45);float bd=dot(b,b);float body=smoothstep(1.12,.78,bd)*(1.-head);vec3 bn=normalize(vec3(b*.8,sqrt(max(.08,1.-bd*.8))));
vec2 k=(q-vec2(.51*ia,.68))/vec2(.125,.2);float neck=smoothstep(1.2,.6,k.x*k.x)*smoothstep(.56,.62,q.y)*smoothstep(.84,.74,q.y)*(1.-head);
vec3 n=normalize(mix(vec3(0,0,1),bn,body));n=normalize(mix(n,normalize(vec3(k.x,-.3,.8)),neck*.8));n=normalize(mix(n,hn,head));
vec2 e=1.6/I;vec2 g=vec2(0);for(int j=1;j<5;j++){float z=exp2(float(j)),m=float(j)-.5;vec2 w=e*z;g+=vec2(l(u+vec2(w.x,0),m)-l(u-vec2(w.x,0),m),l(u+vec2(0,w.y),m)-l(u-vec2(0,w.y),m))*(.8/z+.25);}
float fig=max(head,max(body,neck));n=normalize(n+vec3(-g*.6*fig,0));
float air=1.-max(smoothstep(1.02,.62,d),max(smoothstep(.95,.6,bd)*(1.-head),neck*neck));
vec3 T=L-vec3(q,.17*sqrt(max(0.,1.-d))*head+.08*body);T/=length(T);float df=smoothstep(-.55,1.05,dot(n,T));df=mix(.55,df*df,1.-air);float r=length(q-L.xy)/S,spot=exp(-r*r*2.3);
// black and white, until the lamp is over it: then the real colour, under the same straw gel as design 3 (#ffd08a)
vec3 G=vec3(1.,.631,.254);vec3 col=vec3(a)*mix(AMB,.17,spot)*(1.-air*.55)+vec3(.0008);col+=mix(c,vec3(a),.25)*G*df*spot*LIT*K;col+=G*spot*air*.026*K;
col=col/(1.+max(col.r,max(col.g,col.b))*.34);o=vec4(pow(col,vec3(1./2.2)),1);}`.replace('AMB', '.6').replace('LIT', '4.4');
  const P = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) return console.error(gl.getShaderInfoLog(x)); gl.attachShader(P, x); }
  gl.linkProgram(P); gl.useProgram(P); const U = (n) => gl.getUniformLocation(P, n), uR = U('R'), uI = U('I'), uL = U('L'), uS = U('S'), uK = U('K');
  let seen = true; new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(box);
  const draw = ([x, y]) => {
    if (!seen) return; const r = Math.min(devicePixelRatio, 1.5), b = box.getBoundingClientRect(), w = Math.round(b.width * r), h = Math.round(b.height * r);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
    const ra = w / h, ia = im.naturalWidth / im.naturalHeight, fx = (x - b.left) / b.width, fy = (y - b.top) / b.height;
    gl.uniform2f(uR, w, h); gl.uniform2f(uI, im.naturalWidth, im.naturalHeight);
    gl.uniform3f(uL, ...(ra > ia ? [fx * ia, fy * ia / ra + (1 - ia / ra) * .2] : [((fx - .5) * ra / ia + .5) * ia, fy]), .42);
    gl.uniform1f(uS, Math.max(W, H) * .23 / (ra > ia ? b.width / ia : b.height)); gl.uniform1f(uK, calm ? 1 : glow * 1.1); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const begin = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    im.after(c); hooks.push(draw); draw(at); requestAnimationFrame(() => c.classList.add('on')); wake();
  };
  c.addEventListener('webglcontextlost', () => c.remove());
  im.decode().then(begin).catch(() => {});
})();
