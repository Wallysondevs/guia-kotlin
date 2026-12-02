#!/usr/bin/env node
// testar-navegador.js — abre páginas do Guia Kotlin num Chromium headless (na VPS) e confere o site e o editor.
//
//   timeout 900 node tools/testar-navegador.js pagina.html [outra.html…]
//   timeout 3600 node tools/testar-navegador.js --todas        (as páginas da NIVEIS que existem)
//   --celular     tela de celular (375 px): confere também que a página não rola para o lado
//   --sem-caixas  não roda as caixas (só erros de JS, menu, pager, layout)
//   --fotos DIR   salva um print de página inteira de cada uma em DIR (claro e escuro)
//   -q            mostra só as páginas com problema (e o resumo)
//
// Sobe um servidor HTTP estático próprio em 127.0.0.1, numa porta livre escolhida pelo sistema (morre
// junto com o script). Em cada página: erro de JS, de console ou HTTP = problema; menu (site.js) montado;
// pager com Anterior/Próximo; um <h1>; cada .trykotlin montada pelo editor; e, quando o editor
// (assets/kotlinsim.js) já existe, roda cada caixa no editor de verdade (Web Worker):
// missão = o inicial NÃO cumpre e a solução cumpre, com o "Missão cumprida" na tela; caixa livre = roda
// até o fim (erro vira nota). Um readln() sem data-stdin recebe o data-digitar e depois fim de entrada.
// O Chromium é o chrome-headless-shell baixado com @puppeteer/browsers (veja tools/FERRAMENTAS.md),
// sem nada instalado no sistema. Variáveis: CHROMIUM (o executável), PUPPETEER_DIR (o puppeteer-core).
// Código de saída: 0 = tudo ok; 1 = alguma página com problema; 2 = uso errado.
"use strict";
const fs = require("fs");
const path = require("path");
const http = require("http");
const os = require("os");

const RAIZ = path.join(__dirname, "..");
const PUP = process.env.PUPPETEER_DIR || path.join(os.homedir(), "rascunho/coord/cdp/node_modules/puppeteer-core");
function acharChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const base = path.join(os.homedir(), "rascunho/kotlin/navegador/chrome-headless-shell");
  try {
    const vs = fs.readdirSync(base).filter((d) => /^linux-[\d.]+$/.test(d)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    for (const v of vs.reverse()) { const b = path.join(base, v, "chrome-headless-shell-linux64/chrome-headless-shell"); if (fs.existsSync(b)) return b; }
  } catch (e) { /* nada */ }
  return null;
}

const args = process.argv.slice(2);
let fotos = null, quieto = false, celular = false, semCaixas = false, todas = false;
const paginas = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--todas") todas = true;
  else if (a === "--fotos") fotos = path.resolve(args[++i] || "fotos");
  else if (a === "-q") quieto = true;
  else if (a === "--celular") celular = true;
  else if (a === "--sem-caixas") semCaixas = true;
  else if (a === "-h" || a === "--help") paginas.length = 0, i = args.length;
  else if (a.startsWith("-")) { console.error("opção desconhecida: " + a); process.exit(2); }
  else paginas.push(fs.existsSync(path.join(RAIZ, a)) ? a : path.basename(a));
}
function lerNiveis() {
  try {
    const js = fs.readFileSync(path.join(RAIZ, "assets/site.js"), "utf8");
    const ini = js.indexOf("var NIVEIS"), fim = js.indexOf("\n];", ini);
    return [...new Set([...js.slice(ini, fim).matchAll(/\[\s*"([^"]+\.html)"/g)].map((m) => m[1]))];
  } catch (e) { return []; }
}
const NIVEIS = lerNiveis();
if (todas) NIVEIS.filter((p) => fs.existsSync(path.join(RAIZ, p))).forEach((p) => paginas.push(p));
if (!paginas.length) {
  console.error("uso: timeout 900 node tools/testar-navegador.js [--celular] [--sem-caixas] [--fotos DIR] [-q] pagina.html…|--todas");
  process.exit(2);
}
if (fotos) fs.mkdirSync(fotos, { recursive: true });

/* ------------------------------------------------------ servidor estático */
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".json": "application/json", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8" };
function servidor() {
  const srv = http.createServer((req, res) => {
    let p;
    try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch (e) { res.writeHead(400); res.end(); return; }
    if (p.endsWith("/")) p += "index.html";
    const arq = path.join(RAIZ, path.normalize(p).replace(/^(\.\.[/\\])+/, ""));
    if (!arq.startsWith(RAIZ) || /[/\\]\.git([/\\]|$)/.test(arq) || !fs.existsSync(arq) || !fs.statSync(arq).isFile()) { res.writeHead(404); res.end("404"); return; }
    // como o GitHub Pages: cache curto (o worker novo depois de um Parar reaproveita os arquivos)
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(arq)] || "application/octet-stream", "Cache-Control": "max-age=600" });
    fs.createReadStream(arq).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, "127.0.0.1", () => ok(srv)));
}
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/* ----------------------------------------- roda uma caixa pela API do editor */
// qual = "inicial" | "solucao"; um readln() sem data-stdin recebe o data-digitar e depois fim de entrada
async function rodarCaixa(pg, i, qual, limite = 25000) {
  await pg.evaluate((i, qual) => { window.__res = window.__res || {}; window.__res[i] = null; Promise.resolve(KotlinSim.caixas[i].testar(qual)).then((r) => { window.__res[i] = r || {}; }, (e) => { window.__res[i] = { erroTeste: String(e && e.message || e) }; }); }, i, qual);
  const t0 = Date.now();
  let fimEntrada = 0;
  const dig = await pg.evaluate((i) => { const b = KotlinSim.caixas[i].box; if (b.hasAttribute("data-stdin") || !b.hasAttribute("data-digitar")) return null; return b.getAttribute("data-digitar").replace(/\\(n|t|\\)/g, (t, c) => (c === "n" ? "\n" : c === "t" ? "\t" : "\\")).replace(/\n$/, "").split("\n"); }, i);
  while (Date.now() - t0 < limite) {
    const st = await pg.evaluate((i) => { const c = KotlinSim.caixas[i]; return { r: window.__res[i], esp: typeof c.esperando === "function" ? !!c.esperando() : false }; }, i);
    if (st.r) return Object.assign(st.r, { fimEntrada });
    if (st.esp) {
      if (dig && dig.length) { const l = dig.shift(); await pg.evaluate((i, l) => KotlinSim.caixas[i].digitar(l), i, l); }
      else { await pg.evaluate((i) => KotlinSim.caixas[i].fimDaEntrada(), i); fimEntrada++; }
    }
    await dormir(60);
  }
  await pg.evaluate((i) => { const c = KotlinSim.caixas[i]; if (c.parar) c.parar(); }, i);
  return { semResposta: true };
}

/* ------------------------------------------------- o teste de cada página */
async function testarPagina(nav, base, pagina) {
  const pg = await nav.newPage();
  const erros = [], problemas = [], notas = [], tempos = { primeiro: 0, rodadas: [] };
  const L = celular ? 375 : 1280;
  await pg.setViewport(celular ? { width: 375, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1280, height: 900 });
  pg.on("pageerror", (e) => erros.push("JS: " + e.message));
  pg.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) erros.push("console: " + m.text()); });
  // enquanto o editor não existe, o site.js pede o assets/kotlinsim.js e leva 404: isso não é problema da página
  const semEditor = !fs.existsSync(path.join(RAIZ, "assets/kotlinsim.js"));
  const ignorar = (u) => /favicon/.test(u) || (semEditor && /assets\/kotlinsim\.js/.test(u));
  pg.on("requestfailed", (r) => { if (!ignorar(r.url())) erros.push("falhou: " + r.url().replace(base, "") + " " + (r.failure() || {}).errorText); });
  pg.on("response", (r) => { if (r.status() >= 400 && !ignorar(r.url())) erros.push("HTTP " + r.status() + ": " + r.url().replace(base, "")); });
  pg.on("dialog", (d) => { erros.push("diálogo inesperado: " + d.message()); d.dismiss().catch(() => {}); });
  try {
    await pg.goto(base + pagina, { waitUntil: "load", timeout: 30000 });
    const temCaixa = await pg.evaluate(() => !!document.querySelector(".trykotlin"));
    const t0carga = Date.now();
    let temEditor = false;
    if (temCaixa && semEditor) notas.push("editor ainda não entregue (assets/kotlinsim.js): as caixas não rodaram");
    else if (temCaixa) {
      temEditor = await pg.waitForFunction(() => window.KotlinSim && KotlinSim.montado, { timeout: 20000 }).then(() => true, () => false);
      if (!temEditor) problemas.push("o editor (KotlinSim) não montou as caixas em 20 s");
    }
    await dormir(150);
    const info = await pg.evaluate(() => ({
      menu: document.querySelectorAll(".sidebar a").length,
      pager: [...document.querySelectorAll(".pager a")].map((a) => a.getAttribute("href")),
      h1: document.querySelectorAll("h1").length,
      titulo: document.title,
      caixas: document.querySelectorAll(".trykotlin").length,
      montadas: window.KotlinSim && KotlinSim.caixas ? KotlinSim.caixas.length : 0,
    }));
    if (info.menu < Math.min(100, NIVEIS.length)) problemas.push("menu com " + info.menu + " links (o site.js não montou?)");
    const idx = NIVEIS.indexOf(pagina);
    if (idx >= 0) {
      const ant = NIVEIS[idx - 1], prox = NIVEIS[idx + 1];
      if (ant && !info.pager.includes(ant)) problemas.push("pager sem o link Anterior (" + ant + ")");
      if (prox && !info.pager.includes(prox)) problemas.push("pager sem o link Próximo (" + prox + ")");
    } else notas.push("a página não está na NIVEIS (sem pager)");
    if (info.h1 !== 1) problemas.push(info.h1 + " <h1> na página");
    if (temEditor && info.montadas !== info.caixas) problemas.push("caixas montadas " + info.montadas + "/" + info.caixas);

    // celular: nada pode passar da largura da tela (a não ser dentro de blocos que rolam, como os <pre>)
    if (celular) {
      const lado = await pg.evaluate(() => {
        const W = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
        const fora = [];
        if (sw > W + 1) {
          // o elemento mais de fora que passa da tela (o pai cabe), fora de blocos que rolam
          const passa = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > W + 1; };
          const tipos = new Map();
          for (const e of document.querySelectorAll("body *")) {
            if (!passa(e)) continue;
            let p = e.parentElement, rola = false;
            while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden") { rola = true; break; } p = p.parentElement; }
            if (rola) continue;
            if (e.parentElement && e.parentElement !== document.body && passa(e.parentElement) && !/^(main|div)$/i.test(e.parentElement.tagName)) continue;
            let s = e.tagName.toLowerCase() + (e.className && typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/)[0] : "");
            if (/^table/.test(s) && !(e.parentElement && e.parentElement.classList.contains("table-wrap"))) s += " (sem div.table-wrap)";
            const ant = tipos.get(s);
            const dir = Math.round(e.getBoundingClientRect().right);
            tipos.set(s, { n: (ant ? ant.n : 0) + 1, max: Math.max(ant ? ant.max : 0, dir) });
          }
          for (const [s, v] of tipos) if (!/^(div|main|body|html)\b/.test(s)) fora.push(s + (v.n > 1 ? " ×" + v.n : "") + " (até " + v.max + " px)");
          if (!fora.length) for (const [s, v] of tipos) fora.push(s + " (até " + v.max + " px)");
          if (!fora.length) {
            // nada fora de blocos que rolam: mostra os que vão mais longe
            const todos = [...document.querySelectorAll("body *")].filter(passa).map((e) => ({ s: e.tagName.toLowerCase() + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/)[0] : "") + (e.closest("pre") ? " (em pre." + (e.closest("pre").className || "") + ")" : ""), d: Math.round(e.getBoundingClientRect().right) }))
              .sort((a, b) => b.d - a.d);
            const vistos = new Set();
            for (const t of todos) { if (vistos.has(t.s)) continue; vistos.add(t.s); fora.push(t.s + " (até " + t.d + " px)"); if (fora.length >= 3) break; }
          }
        }
        return { W, sw, fora };
      });
      if (lado.sw > lado.W + 1) problemas.push("rola para o lado no celular: largura " + lado.sw + " px numa tela de " + lado.W + " px" + (lado.fora.length ? "; passam da tela: " + lado.fora.slice(0, 6).join(", ") : ""));
    }

    if (temEditor && !semCaixas) {
      for (let i = 0; i < info.montadas; i++) {
        const c = await pg.evaluate((i) => { const c = KotlinSim.caixas[i]; return { id: c.box.id || "", meta: c.meta || c.box.getAttribute("data-goal") || "", sol: !!c.box.querySelector("pre.solucao"), semFim: c.box.hasAttribute("data-sem-fim"), digitar: c.box.hasAttribute("data-digitar") }; }, i);
        const nome = "caixa " + (i + 1) + (c.id ? " #" + c.id : "");
        if (c.semFim) { notas.push(nome + ": data-sem-fim (laço infinito de propósito), não rodada"); continue; }
        const tr = Date.now();
        const ini = await rodarCaixa(pg, i, "inicial");
        if (!tempos.primeiro) tempos.primeiro = Date.now() - t0carga;
        tempos.rodadas.push(Date.now() - tr);
        if (ini.erroTeste) { problemas.push(nome + ": o testar() do editor falhou: " + ini.erroTeste); continue; }
        if (ini.semResposta) { problemas.push(nome + ": o inicial não terminou em 25 s"); continue; }
        if (ini.interrompido) { problemas.push(nome + ": o inicial foi interrompido: " + (ini.motivo || "")); continue; }
        if (ini.fimEntrada && !c.digitar) notas.push(nome + ": o inicial leu o teclado sem data-stdin (recebeu fim de entrada " + ini.fimEntrada + "×)");
        if (c.meta) {
          if (ini.falhas && !ini.falhas.length) problemas.push(nome + ": o inicial já cumpre a meta");
          if (!c.sol) { problemas.push(nome + ": missão sem solução"); continue; }
          const sol = await rodarCaixa(pg, i, "solucao");
          if (sol.semResposta || sol.interrompido || sol.erroTeste) { problemas.push(nome + ": a solução não terminou (" + (sol.motivo || sol.erroTeste || "sem resposta") + ")"); continue; }
          if (sol.falhas && sol.falhas.length) problemas.push(nome + ": a solução não cumpre " + sol.falhas.join(" ;; ") + " (saída: " + JSON.stringify(String(sol.saida || "").slice(0, 120)) + ")");
          const ok = await pg.evaluate((i) => { const st = KotlinSim.caixas[i].box.querySelector(".sim-status"); return !st || st.classList.contains("ok"); }, i);
          if (!ok) problemas.push(nome + ': o aviso "Missão cumprida" não apareceu');
        } else {
          if (ini.excecao) notas.push(nome + " (livre): termina com erro: " + String(ini.traceback || "").split("\n")[0]);
          if (c.sol) {
            const sol = await rodarCaixa(pg, i, "solucao");
            if (sol.semResposta || sol.interrompido) problemas.push(nome + ": a solução não terminou");
            else if (sol.excecao) problemas.push(nome + ": a solução termina com erro: " + String(sol.traceback || "").split("\n")[0]);
          }
        }
      }
    }
    if (tempos.rodadas.length) {
      const ord = tempos.rodadas.slice().sort((a, b) => a - b);
      notas.push("tempo: 1º Rodar (com a carga do Kotlin) " + tempos.primeiro + " ms; cada Rodar: mediana " + ord[Math.floor(ord.length / 2)] + " ms (máx. " + ord[ord.length - 1] + " ms)");
    }
    if (fotos) {
      const nome = pagina.replace(/\.html$/, "") + (celular ? "-celular" : "");
      await pg.evaluate(() => window.scrollTo(0, 0));
      await pg.screenshot({ path: path.join(fotos, nome + ".png"), fullPage: true });
      await pg.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
      await pg.screenshot({ path: path.join(fotos, nome + "-escuro.png"), fullPage: true });
    }
    void L;
    return { info, erros, problemas, notas };
  } finally { await pg.close(); }
}

/* --------------------------------------------------------------- principal */
(async () => {
  let puppeteer;
  try { puppeteer = require(PUP); } catch (e) { console.error("não achei o puppeteer-core (" + path.basename(PUP) + "; defina PUPPETEER_DIR)"); process.exit(2); }
  const exe = acharChromium();
  if (!exe) { console.error("não achei o Chromium (chrome-headless-shell); veja tools/FERRAMENTAS.md ou defina CHROMIUM"); process.exit(2); }
  const srv = await servidor();
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  const nav = await puppeteer.launch({ executablePath: exe, headless: "shell", args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] });
  let ruins = 0;
  try {
    for (const p of paginas) {
      if (!fs.existsSync(path.join(RAIZ, p))) { console.log("✗ " + p + "  página não existe"); ruins++; continue; }
      const t0 = Date.now();
      let r;
      try { r = await testarPagina(nav, base, p); }
      catch (e) { r = { info: {}, erros: [], problemas: ["o teste quebrou: " + String(e && e.message || e).split("\n")[0]], notas: [] }; }
      const ruim = r.erros.length || r.problemas.length;
      if (ruim) ruins++;
      if (ruim || !quieto) {
        const i = r.info;
        console.log((ruim ? "✗ " : "✓ ") + p + "  caixas=" + (i.montadas ?? "?") + "/" + (i.caixas ?? "?") + "  (" + ((Date.now() - t0) / 1000).toFixed(1) + " s)");
        r.erros.concat(r.problemas).forEach((x) => console.log("    " + x));
        if (!quieto) r.notas.forEach((x) => console.log("    · " + x));
      }
    }
  } finally {
    await nav.close();
    srv.close();
  }
  console.log("\n" + paginas.length + " página(s), " + ruins + " com problema" + (celular ? " (celular, 375 px)" : "") + (fotos ? "; prints em " + fotos : ""));
  process.exitCode = ruins ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; process.exit(1); });
