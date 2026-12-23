"use strict";
// ===== すれ違いタウン：小さな 3D（立体）えんじん（2026-12-23）=====
// ・外部の ライブラリは 使いません（WebGL を 直接）。 絵・モデルは ぜんぶ コードで 作った このアプリの オリジナル。 虫は 出ません。
// ・1まいの canvas を 使いまわします（ブラウザの「WebGL は 同時に 16こ まで」に ひっかからないように）。
// ・WebGL が 使えない 端末では、同じ 座標を 2D で かんたんに かきます（遊べなくは ならない）。
// 使い方： const v = PBG.d3.view(c.host, {w:360, h:420, eye:[0,9,9], at:[0,0,0]});  v.begin(); v.box(x,y,z, sx,sy,sz, "#fff"); v.end(dt);
(function(){
    const PBG = window.PBG = window.PBG || {games: []};
    const TAU = Math.PI * 2;
    const cache = {};
    function rgb(c){
        let v = cache[c];
        if(!v){ const h = c.length === 4 ? "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c, n = parseInt(h.slice(1), 16); v = cache[c] = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
        return v;
    }
    // ---------- 形（位置＋法線の 三角形の 並び）----------
    function geoBox(){
        const o = [], F = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];
        F.forEach(([n, u, w]) => { const p = (a, b) => [0, 1, 2].map((i) => (n[i] + a * u[i] + b * w[i]) * .5); [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => o.push(...p(a, b), ...n)); });
        return o;
    }
    function geoBall(sl, st){
        const o = [], p = (i, j) => { const th = j / st * Math.PI, ph = i / sl * TAU, x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph); return [x * .5, y * .5, z * .5, x, y, z]; };
        for(let j = 0; j < st; j++) for(let i = 0; i < sl; i++) o.push(...p(i, j), ...p(i + 1, j), ...p(i + 1, j + 1), ...p(i, j), ...p(i + 1, j + 1), ...p(i, j + 1));
        return o;
    }
    // rt＝上の 半径（0 なら 円すい）。 高さ 1・下の 直径 1
    function geoCyl(sl, rt){
        const o = [], rb = .5, ny = rb - rt * .5;
        for(let i = 0; i < sl; i++){
            const a = i / sl * TAU, b = (i + 1) / sl * TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), r2 = rt * .5;
            const A = [ca * rb, -.5, sa * rb, ca, ny, sa], B = [cb * rb, -.5, sb * rb, cb, ny, sb], C = [cb * r2, .5, sb * r2, cb, ny, sb], D = [ca * r2, .5, sa * r2, ca, ny, sa];
            o.push(...A, ...C, ...B, ...A, ...D, ...C);
            o.push(0, -.5, 0, 0, -1, 0, ca * rb, -.5, sa * rb, 0, -1, 0, cb * rb, -.5, sb * rb, 0, -1, 0);
            if(r2 > 0) o.push(0, .5, 0, 0, 1, 0, cb * r2, .5, sb * r2, 0, 1, 0, ca * r2, .5, sa * r2, 0, 1, 0);
        }
        return o;
    }
    function geoStar(){
        const o = [], P = []; for(let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .22 : .5; P.push([Math.cos(a) * r, -Math.sin(a) * r]); }
        for(let i = 0; i < 10; i++){
            const a = P[i], b = P[(i + 1) % 10];
            o.push(0, 0, .14, 0, 0, 1, a[0], a[1], 0, a[0], a[1], 1, b[0], b[1], 0, b[0], b[1], 1);
            o.push(0, 0, -.14, 0, 0, -1, b[0], b[1], 0, b[0], b[1], -1, a[0], a[1], 0, a[0], a[1], -1);
        }
        return o;
    }
    const GEO = {box: geoBox(), ball: geoBall(14, 10), cyl: geoCyl(16, 1), cone: geoCyl(16, 0), tub: geoCyl(16, .7), star: geoStar()};

    // ---------- 行列 ----------
    const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
    const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    function camera(eye, at){
        const z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
        return {x, y, z, eye, view: [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]};
    }
    const mul = (a, b) => { const o = new Array(16); for(let c = 0; c < 4; c++) for(let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };

    // ---------- WebGL（1つだけ）----------
    let G = null, failed = false;
    const VS = "attribute vec3 p;attribute vec3 n;uniform mat4 vp;uniform mat4 m;uniform mat3 nm;varying vec3 vn;varying vec3 vw;void main(){vec4 w=m*vec4(p,1.0);vw=w.xyz;vn=nm*n;gl_Position=vp*w;}";
    const FS = "precision mediump float;varying vec3 vn;varying vec3 vw;uniform vec3 col;uniform float emis;uniform float alpha;uniform vec3 eye;uniform vec3 fog;uniform vec2 fogr;"
        + "void main(){vec3 n=normalize(vn);vec3 l=normalize(vec3(.45,.85,.35));float d=max(dot(n,l),0.0);vec3 v=normalize(eye-vw);float rim=pow(1.0-max(dot(n,v),0.0),3.0);float spec=pow(max(dot(n,normalize(l+v)),0.0),30.0);"
        + "vec3 c=col*(0.42+0.16*n.y+0.6*d)+vec3(0.16)*rim+vec3(0.22)*spec;c=mix(c,col,emis)+col*emis*0.25;float f=smoothstep(fogr.x,fogr.y,distance(eye,vw));gl_FragColor=vec4(mix(c,fog,f),alpha);}";
    function initGL(){
        if(failed) return null;
        if(G && !G.gl.isContextLost()) return G;
        try{
            const cv = document.createElement("canvas"), gl = cv.getContext("webgl", {antialias: true, alpha: true, premultipliedAlpha: false});
            if(!gl) throw new Error("no webgl");
            const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if(!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
            const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
            if(!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
            gl.useProgram(pr);
            const geo = {}; Object.keys(GEO).forEach((k) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(GEO[k]), gl.STATIC_DRAW); geo[k] = {b, n: GEO[k].length / 6}; });
            const U = {}; ["vp", "m", "nm", "col", "emis", "alpha", "eye", "fog", "fogr"].forEach((k) => { U[k] = gl.getUniformLocation(pr, k); });
            const ap = gl.getAttribLocation(pr, "p"), an = gl.getAttribLocation(pr, "n"); gl.enableVertexAttribArray(ap); gl.enableVertexAttribArray(an);
            gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            G = {cv, gl, geo, U, ap, an};
        }catch(e){ console.warn("[ARE 3d]", e && e.message); failed = true; G = null; }
        return G;
    }

    // ---------- 1まいの 画面 ----------
    function view(host, o){
        o = o || {};
        const W = o.w || 360, H = o.h || 420, dpr = Math.min(2, window.devicePixelRatio || 1);
        const g = initGL(), wrap = document.createElement("div");
        wrap.style.cssText = "position:relative;width:100%;max-width:" + Math.round(Math.min(420, W * 1.17)) + "px;margin:6px auto;border-radius:14px;overflow:hidden;touch-action:none;background:linear-gradient(" + (o.sky || ["#1b2a5a", "#38508f"]).join(",") + ")";
        const cv = g ? g.cv : document.createElement("canvas");
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.dataset.lw = W; cv.dataset.lh = H;
        cv.style.cssText = "display:block;width:100%;max-width:none;margin:0;border-radius:0;background:transparent;touch-action:none";
        const ov = document.createElement("canvas"); ov.width = cv.width; ov.height = cv.height;
        ov.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;margin:0;background:transparent;pointer-events:none";
        wrap.appendChild(cv); wrap.appendChild(ov); host.appendChild(wrap);
        const o2 = ov.getContext("2d"), c2 = g ? null : cv.getContext("2d");
        const fog = rgb(o.fog || (o.sky ? o.sky[1] : "#38508f")), fogr = o.fogr || [30, 60];
        const fov = (o.fov || 40) * Math.PI / 180, asp = W / H, proj = persp(fov, asp, .2, 120);
        let cam = null, vp = null, curGeo = null, soft = [], labels = [], t = 0, shake = 0;
        const parts = [], pops = [];
        const mm = new Float32Array(16), nm = new Float32Array(9);
        function setCam(eye, at){ cam = camera(eye, at); vp = mul(proj, cam.view); }
        setCam(o.eye || [0, 9, 9], o.at || [0, 0, 0]);
        let baseEye = o.eye || [0, 9, 9], baseAt = o.at || [0, 0, 0];
        function project(x, y, z){
            const X = vp[0] * x + vp[4] * y + vp[8] * z + vp[12], Y = vp[1] * x + vp[5] * y + vp[9] * z + vp[13], Wc = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
            return Wc <= 0 ? null : [(X / Wc * .5 + .5) * W, (.5 - Y / Wc * .5) * H, Wc];
        }
        // 画面の 点（W×H の 座標）から、高さ planeY の 平面との 交わり
        function pick(px, py, planeY){
            const nx = px / W * 2 - 1, ny = 1 - py / H * 2, th = Math.tan(fov / 2);
            const d = [0, 1, 2].map((i) => -cam.z[i] + cam.x[i] * nx * th * asp + cam.y[i] * ny * th);
            const k = ((planeY || 0) - cam.eye[1]) / d[1];
            return k > 0 ? [cam.eye[0] + d[0] * k, cam.eye[2] + d[2] * k] : null;
        }
        // 形を 1つ かく。 opt = {ry, rx, rz, e(光る 0〜1), a(とうめい 0〜1)}
        function draw(kind, x, y, z, sx, sy, sz, col, opt){
            const ry = opt && opt.ry || 0, rx = opt && opt.rx || 0, rz = opt && opt.rz || 0, e = opt && opt.e || 0, a = opt && opt.a !== undefined ? opt.a : 1;
            if(!g){ soft.push({kind, x, y, z, s: Math.max(sx, sy, sz), col, a}); return; }
            const cy = Math.cos(ry), syy = Math.sin(ry), cx = Math.cos(rx), sxx = Math.sin(rx), cz = Math.cos(rz), szz = Math.sin(rz);
            // R = Ry * Rx * Rz（列ごと）
            const r0 = cy * cz + syy * sxx * szz, r1 = cx * szz, r2 = -syy * cz + cy * sxx * szz;
            const r3 = -cy * szz + syy * sxx * cz, r4 = cx * cz, r5 = syy * szz + cy * sxx * cz;
            const r6 = syy * cx, r7 = -sxx, r8 = cy * cx;
            mm[0] = r0 * sx; mm[1] = r1 * sx; mm[2] = r2 * sx; mm[3] = 0; mm[4] = r3 * sy; mm[5] = r4 * sy; mm[6] = r5 * sy; mm[7] = 0;
            mm[8] = r6 * sz; mm[9] = r7 * sz; mm[10] = r8 * sz; mm[11] = 0; mm[12] = x; mm[13] = y; mm[14] = z; mm[15] = 1;
            const ix = 1 / (sx || 1e-4), iy = 1 / (sy || 1e-4), iz = 1 / (sz || 1e-4);
            nm[0] = r0 * ix; nm[1] = r1 * ix; nm[2] = r2 * ix; nm[3] = r3 * iy; nm[4] = r4 * iy; nm[5] = r5 * iy; nm[6] = r6 * iz; nm[7] = r7 * iz; nm[8] = r8 * iz;
            const gl = g.gl, U = g.U, geo = g.geo[kind];
            if(curGeo !== geo){ gl.bindBuffer(gl.ARRAY_BUFFER, geo.b); gl.vertexAttribPointer(g.ap, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(g.an, 3, gl.FLOAT, false, 24, 12); curGeo = geo; }
            gl.uniformMatrix4fv(U.m, false, mm); gl.uniformMatrix3fv(U.nm, false, nm); gl.uniform3fv(U.col, rgb(col)); gl.uniform1f(U.emis, e); gl.uniform1f(U.alpha, a);
            if(a < 1){ gl.enable(gl.BLEND); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); }
            gl.drawArrays(gl.TRIANGLES, 0, geo.n);
        }
        const v = {
            W, H, canvas: cv, overlay: ov, ctx: o2, wrap, project, pick, draw,
            get time(){ return t; },
            cam(eye, at){ baseEye = eye; baseAt = at; setCam(eye, at); },
            shake(s){ shake = Math.max(shake, s || .25); },
            begin(){
                if(shake > 0){ const s = shake; setCam([baseEye[0] + (Math.random() - .5) * s, baseEye[1] + (Math.random() - .5) * s, baseEye[2]], baseAt); }
                labels.length = 0;
                if(g){ const gl = g.gl; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); curGeo = null; gl.uniformMatrix4fv(g.U.vp, false, new Float32Array(vp)); gl.uniform3fv(g.U.eye, cam.eye); gl.uniform3fv(g.U.fog, fog); gl.uniform2fv(g.U.fogr, fogr); }
                else { soft.length = 0; c2.clearRect(0, 0, cv.width, cv.height); }
            },
            box(x, y, z, sx, sy, sz, col, opt){ draw("box", x, y, z, sx, sy, sz, col, opt); },
            ball(x, y, z, sx, sy, sz, col, opt){ draw("ball", x, y, z, sx, sy, sz, col, opt); },
            cyl(x, y, z, sx, sy, sz, col, opt){ draw("cyl", x, y, z, sx, sy, sz, col, opt); },
            cone(x, y, z, sx, sy, sz, col, opt){ draw("cone", x, y, z, sx, sy, sz, col, opt); },
            tub(x, y, z, sx, sy, sz, col, opt){ draw("tub", x, y, z, sx, sy, sz, col, opt); },
            star(x, y, z, s, col, opt){ draw("star", x, y, z, s, s, s, col, opt); },
            shadow(x, z, r, y){ draw("cyl", x, (y || 0) + .012, z, r, .006, r, "#000000", {a: .28}); },
            label(x, y, z, text, opt){ labels.push({x, y, z, text, opt: opt || {}}); },
            // 光の つぶ・紙ふぶき
            burst(x, y, z, col, n, pow){ for(let i = 0; i < (n || 14); i++) parts.push({x, y, z, vx: (Math.random() - .5) * 5 * (pow || 1), vy: (2 + Math.random() * 4) * (pow || 1), vz: (Math.random() - .5) * 5 * (pow || 1), c: Array.isArray(col) ? col[i % col.length] : col, l: .7 + Math.random() * .5, r: Math.random() * 6}); },
            // ふわっと うかぶ 文字（+10 など）
            pop(x, y, z, text, color){ pops.push({x, y, z, text, color: color || "#fff", l: .9}); },
            end(dt){
                dt = dt || 0; t += dt; shake = Math.max(0, shake - dt * 1.6); if(shake === 0 && cam.eye !== baseEye) setCam(baseEye, baseAt);
                for(let i = parts.length - 1; i >= 0; i--){ const p = parts[i]; p.l -= dt; if(p.l <= 0){ parts.splice(i, 1); continue; } p.vy -= 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; draw("box", p.x, p.y, p.z, .13, .13, .05, p.c, {ry: p.r + t * 7, rx: t * 5, e: .5}); }
                if(!g) paintSoft();
                o2.setTransform(dpr, 0, 0, dpr, 0, 0); o2.clearRect(0, 0, W, H); o2.textAlign = "center"; o2.textBaseline = "middle";
                const text = (l, q) => { o2.font = "800 " + (l.size || 16) + "px system-ui,sans-serif"; o2.lineWidth = 3; o2.strokeStyle = l.stroke || "rgba(0,0,0,.6)"; o2.strokeText(l.text, q[0], q[1]); o2.fillStyle = l.color || "#fff"; o2.fillText(l.text, q[0], q[1]); };
                labels.forEach((l) => { const q = project(l.x, l.y, l.z); if(q) text({text: l.text, size: l.opt.size, color: l.opt.color}, q); });
                for(let i = pops.length - 1; i >= 0; i--){ const p = pops[i]; p.l -= dt; if(p.l <= 0){ pops.splice(i, 1); continue; } const q = project(p.x, p.y + (1 - p.l) * 1.2, p.z); if(q) text({text: p.text, size: 20, color: p.color}, q); }
                if(v.hud2d) v.hud2d(o2);
            }
        };
        function paintSoft(){
            c2.setTransform(dpr, 0, 0, dpr, 0, 0);
            soft.map((s) => ({s, q: project(s.x, s.y, s.z)})).filter((e) => e.q).sort((a, b) => b.q[2] - a.q[2]).forEach(({s, q}) => {
                const r = Math.max(1, s.s * H / (2 * Math.tan(fov / 2) * q[2]) / 2); c2.globalAlpha = s.a; c2.fillStyle = s.col;
                if(s.kind === "box") c2.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); else { c2.beginPath(); c2.arc(q[0], q[1], r, 0, TAU); c2.fill(); }
                c2.globalAlpha = 1;
            });
        }
        return v;
    }

    // ---------- モデル（ぜんぶ オリジナル）----------
    const M = {
        // まるい 主人公（ぼうし つき）。 x,z は 足もと
        hero(v, x, y, z, o){
            o = o || {}; const ry = o.ry || 0, s = o.s || 1, col = o.color || "#ff8a5c", hat = o.hat || "#3d7bff", sw = o.walk ? Math.sin(v.time * 14) * .12 * s : 0, bob = o.walk ? Math.abs(Math.sin(v.time * 14)) * .08 * s : Math.sin(v.time * 3) * .02 * s;
            const P = (dx, dy, dz) => [x + (dx * Math.cos(ry) + dz * Math.sin(ry)) * s, y + dy * s, z + (-dx * Math.sin(ry) + dz * Math.cos(ry)) * s];
            const ball = (p, a, b, c, col2, e) => v.ball(p[0], p[1] + bob, p[2], a * s, b * s, c * s, col2, {ry, e});
            v.shadow(x, z, .8 * s, o.floor !== undefined ? o.floor : y);
            ball(P(-.18, .1, sw), .24, .2, .34, "#5a3b2a"); ball(P(.18, .1, -sw), .24, .2, .34, "#5a3b2a");
            ball(P(0, .48, 0), .68, .66, .56, col); ball(P(-.4, .48, -sw), .18, .3, .18, col); ball(P(.4, .48, sw), .18, .3, .18, col);
            ball(P(0, 1.02, 0), .66, .62, .62, "#ffd9b8");
            ball(P(-.14, 1.04, .29), .09, .12, .06, "#222222"); ball(P(.14, 1.04, .29), .09, .12, .06, "#222222");
            ball(P(-.22, .93, .27), .1, .06, .05, "#ff9c9c"); ball(P(.22, .93, .27), .1, .06, .05, "#ff9c9c");
            ball(P(0, 1.24, -.02), .7, .36, .68, hat); ball(P(0, 1.46, -.02), .18, .18, .18, "#ffe066", .4);
        },
        hamster(v, x, y, z, o){
            o = o || {}; const s = o.s || 1, b = o.color || "#e8a85a";
            v.ball(x, y + .42 * s, z, .9 * s, .84 * s, .8 * s, b); v.ball(x, y + .3 * s, z + .2 * s, .62 * s, .52 * s, .5 * s, "#fff0d8");
            [-1, 1].forEach((k) => { v.ball(x + k * .3 * s, y + .84 * s, z, .26 * s, .28 * s, .14 * s, b); v.ball(x + k * .3 * s, y + .84 * s, z + .05 * s, .14 * s, .16 * s, .08 * s, "#ff9c9c"); v.ball(x + k * .17 * s, y + .55 * s, z + .38 * s, .1 * s, .12 * s, .08 * s, "#20160c"); v.ball(x + k * .3 * s, y + .38 * s, z + .33 * s, .14 * s, .09 * s, .08 * s, "#ff9c9c"); });
            v.ball(x, y + .43 * s, z + .43 * s, .09 * s, .07 * s, .07 * s, "#d96b7a");
        },
        bomb(v, x, y, z, s){
            s = s || 1; v.ball(x, y + .42 * s, z, .8 * s, .8 * s, .8 * s, "#2b2f3f"); v.cyl(x, y + .86 * s, z, .26 * s, .16 * s, .26 * s, "#8b90a0"); v.box(x + .1 * s, y + 1.03 * s, z, .06 * s, .22 * s, .06 * s, "#c9a36a", {rz: -.5});
            const f = .14 + Math.abs(Math.sin(v.time * 20)) * .1; v.star(x + .17 * s, y + 1.17 * s, z, f * 2 * s, "#ffd23a", {e: 1}); v.ball(x - .2 * s, y + .58 * s, z + .32 * s, .14 * s, .14 * s, .06 * s, "#9aa3c0", {e: .4});
        },
        tree(v, x, y, z, s, col){ s = s || 1; v.cyl(x, y + .35 * s, z, .22 * s, .7 * s, .22 * s, "#7a5232"); v.ball(x, y + 1.05 * s, z, 1 * s, .95 * s, 1 * s, col || "#3fae5a"); v.ball(x + .28 * s, y + .82 * s, z + .1 * s, .6 * s, .55 * s, .6 * s, col || "#379a4f"); },
        house(v, x, y, z, s, wall, roof){
            s = s || 1; v.box(x, y + .5 * s, z, 1.3 * s, 1 * s, 1.1 * s, wall || "#ffe4c0"); v.cone(x, y + 1.4 * s, z, 1.85 * s, .8 * s, 1.7 * s, roof || "#e0605a", {ry: .78});
            v.box(x, y + .28 * s, z + .56 * s, .3 * s, .56 * s, .06 * s, "#8a5a34"); [-.4, .4].forEach((k) => v.box(x + k * s, y + .6 * s, z + .56 * s, .26 * s, .26 * s, .05 * s, "#fff6a8", {e: .6}));
        },
        flower(v, x, y, z, kind, s){
            s = s || 1; const C = ["#ff9ec4", "#ffc93c", "#ff5d73", "#d6283c", "#fff1a8", "#f4f4ff"][kind % 6], h = .9 * s;
            v.cyl(x, y + h / 2, z, .08 * s, h, .08 * s, "#3f9a4a"); v.ball(x + .16 * s, y + h * .45, z, .34 * s, .1 * s, .18 * s, "#4fb65a", {rz: .5});
            const cy = y + h + .08 * s, k6 = kind % 6;
            if(k6 === 2 || k6 === 3){ v.tub(x, cy + .04 * s, z, .36 * s, .4 * s, .36 * s, C, {rx: Math.PI}); for(let i = 0; i < 3; i++){ const a = i * 2.1; v.ball(x + Math.cos(a) * .12 * s, cy + .2 * s, z + Math.sin(a) * .12 * s, .22 * s, k6 === 3 ? .2 * s : .34 * s, .22 * s, C); } }
            else { const n = [5, 10, 0, 0, 8, 6][k6]; for(let i = 0; i < n; i++){ const a = i / n * TAU; v.ball(x + Math.cos(a) * .22 * s, cy + Math.sin(a) * .22 * s, z, .26 * s, .2 * s, .1 * s, C, {rz: a}); } v.ball(x, cy, z + .06 * s, .24 * s, .24 * s, .18 * s, k6 === 1 ? "#7a4a1a" : "#ffdf4a"); }
        },
        chest(v, x, y, z, s, open){
            s = s || 1; v.box(x, y + .22 * s, z, .7 * s, .44 * s, .5 * s, "#9a5b2c"); v.box(x, y + .22 * s, z, .74 * s, .09 * s, .54 * s, "#ffcf4a");
            const a = open ? -1.1 : 0, ly = y + .44 * s + (open ? .2 * s : .08 * s), lz = z - (open ? .28 * s : 0);
            v.box(x, ly, lz, .72 * s, .17 * s, .52 * s, "#b06c34", {rx: a}); v.box(x, y + .4 * s, z + .27 * s, .14 * s, .18 * s, .05 * s, "#ffe27a", {e: .3});
            if(open){ for(let i = 0; i < 5; i++) v.ball(x + (i - 2) * .12 * s, y + .5 * s + (i % 2) * .06 * s, z, .18 * s, .12 * s, .18 * s, "#ffd84a", {e: .35}); v.star(x, y + 1.05 * s + Math.sin(v.time * 4) * .08, z, .5 * s, "#fff0a0", {e: 1, ry: v.time * 2}); }
        },
        crate(v, x, y, z, s, ok){
            s = s || 1; const a = ok ? "#57c46a" : "#c98b4a", b = ok ? "#2f8a45" : "#8a5a2a";
            v.box(x, y + s / 2, z, s * .9, s * .9, s * .9, a);
            [-.46, .46].forEach((k) => { v.box(x + k * s, y + s / 2, z + .45 * s, .08 * s, .94 * s, .06 * s, b); v.box(x, y + s / 2 + k * s, z + .45 * s, .94 * s, .08 * s, .06 * s, b); v.box(x + k * s, y + .96 * s, z, .08 * s, .05 * s, .94 * s, b); v.box(x, y + .96 * s, z + k * s, .94 * s, .05 * s, .08 * s, b); });
            v.box(x, y + s / 2, z + .455 * s, .09 * s, 1.1 * s, .04 * s, b, {rz: .78});
        },
        fish(v, x, y, z, s, col, o){
            o = o || {}; const ry = o.ry || 0, d = Math.cos(ry), wig = Math.sin(v.time * 10 + x) * .35;
            v.ball(x, y, z, .8 * s, .42 * s, .26 * s, col, {ry, rz: o.rz}); v.cone(x - .48 * s * d, y - (o.rz ? Math.sin(o.rz) * .48 * s : 0), z + .48 * s * Math.sin(ry), .34 * s, .32 * s, .1 * s, col, {ry: ry + wig, rz: -Math.PI / 2 + (o.rz || 0)});
            v.ball(x + .24 * s * d, y + .06 * s, z + .14 * s, .1 * s, .1 * s, .06 * s, "#ffffff"); v.ball(x + .26 * s * d, y + .06 * s, z + .17 * s, .05 * s, .05 * s, .03 * s, "#111111");
        },
        ghost(v, x, y, z, s, col){
            s = s || 1; const by = y + Math.sin(v.time * 3 + x) * .1; col = col || "#e9efff";
            v.ball(x, by + .9 * s, z, 1 * s, 1 * s, .9 * s, col, {e: .25}); v.tub(x, by + .5 * s, z, 1.2 * s, .9 * s, 1.05 * s, col, {e: .25});
            [-1, 1].forEach((k) => v.ball(x + k * .2 * s, by + .98 * s, z + .44 * s, .15 * s, .2 * s, .08 * s, "#232848")); v.ball(x, by + .7 * s, z + .48 * s, .2 * s, .14 * s, .08 * s, "#232848");
        }
    };
    // モンスター（ファミリーの 番号で 色と かたちが かわる）。 face＝顔の 向き（-1 左・1 右）
    const FC = ["#f0e6c8", "#4aa8ff", "#ff8fc0", "#6a5ad0", "#4cbf6a", "#d9824a", "#9aa0b0", "#c0c8e0", "#b05ad6", "#7fd0d0", "#ffd23a", "#e8f0ff", "#ff9a7a", "#ff5a3a", "#8fd8ff", "#ffe25a", "#ff8a3c", "#c87aff", "#8a93a8", "#d9a46a"];
    M.monster = (v, x, y, z, o) => {
        const s = o.s || 1, f = o.f || 0, c = FC[f % 20], d = o.face || -1, bob = o.still ? 0 : Math.abs(Math.sin(v.time * 4 + x * 3 + z)) * .1;
        if(o.down){ v.ball(x, y + .12, z, .9 * s, .24, .8 * s, "#77708a"); return; }
        v.shadow(x, z, 1 * s, y); v.ball(x, y + .55 * s + bob, z, 1 * s, .9 * s, .9 * s, c);
        [-.2, .2].forEach((e) => { v.ball(x + d * .42 * s, y + .68 * s + bob, z + e * s, .14 * s, .2 * s, .18 * s, "#ffffff"); v.ball(x + d * .49 * s, y + .66 * s + bob, z + e * s, .08 * s, .11 * s, .1 * s, "#201030"); });
        if(f % 4 === 0) [-.25, .25].forEach((e) => v.cone(x, y + 1.1 * s + bob, z + e * s, .24 * s, .42 * s, .24 * s, c)); else if(f % 4 === 1) v.cone(x, y + 1.12 * s + bob, z, .3 * s, .5 * s, .3 * s, "#fff0c0"); else if(f % 4 === 2) [-.55, .55].forEach((e) => v.ball(x - d * .1, y + .7 * s + bob, z + e * s, .34 * s, .5 * s, .16 * s, c)); else v.ball(x, y + 1.12 * s + bob, z, .34 * s, .24 * s, .34 * s, "#ffe27a", {e: .5});
        if(o.boss) v.cyl(x, y + 1.45 * s + bob, z, .5, .2, .5, "#ffd23a", {e: .4});
    };
    PBG.d3 = {view, M, rgb, ok: () => !!initGL()};
})();
