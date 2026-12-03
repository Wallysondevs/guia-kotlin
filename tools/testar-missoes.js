#!/usr/bin/env node
// testar-missoes.js — confere as páginas do Guia Kotlin antes do commit.
//
//   timeout 300 node tools/testar-missoes.js pagina.html [outra.html…]
//   timeout 900 node tools/testar-missoes.js --nativo pagina.html   (+ roda no Kotlin do lab)
//   timeout 1800 node tools/testar-missoes.js --todas               (as páginas da NIVEIS que existem)
//   -q / --quieto     mostra só FALHA e aviso (e o resumo)
//   --sem-editor      não roda no editor (só as checagens estáticas e, com --nativo, o lab)
//
// Para cada página:
//   - estático: HTML bem formado no básico (tags abertas/fechadas), "<" ">" "&" escapados dentro
//     de <pre> e dos atributos, links internos só para páginas da NIVEIS (e âncoras que existem),
//     cada .trykotlin com pre.script, missão (data-goal) com pre.solucao, metas da §3 do
//     CONTRIBUINDO com sintaxe válida, placeholders, privacidade (padrões lidos de um arquivo
//     fora do git: ~/.guia-proibido, um por linha), pelo menos dois .trykotlin por aula;
//   - editor (tools/motor-node.mjs, o MESMO motor do navegador): o código INICIAL não cumpre a
//     meta e a SOLUÇÃO cumpre; caixa livre roda; data-stdin, data-digitar, data-args, data-sem-fim
//     e as abas são respeitados;
//   - --nativo: o inicial e a solução também no Kotlin de verdade do lab (kotlinc de todas as abas
//     .kt + java -jar main.jar ARGS < entrada), as mesmas metas contra a saída real; todas as
//     caixas da página numa só chamada do lab; diferenças editor × lab em tools/DIFERENCAS.md.
// Saída: uma linha por caixa/achado (ok / FALHA / aviso) e o resumo "N ok, N FALHA, N avisos".
// Código de saída: 0 = sem FALHA; 1 = alguma FALHA; 2 = uso errado / página inexistente.
"use strict";
const fs = require("fs");
const path = require("path");
const os = require("os");

const RAIZ = path.join(__dirname, "..");
const DIFERENCAS = path.join(RAIZ, "tools/DIFERENCAS.md");
const MOTOR = path.join(__dirname, "motor-node.mjs");

/* ------------------------------------------------------------------ args */
const args = process.argv.slice(2);
let nativo = false, quieto = false, todas = false, semEditor = false;
const paginas = [];
for (const a of args) {
  if (a === "--nativo") nativo = true;
  else if (a === "-q" || a === "--quieto") quieto = true;
  else if (a === "--todas") todas = true;
  else if (a === "--sem-editor") semEditor = true;
  else if (a === "-h" || a === "--help") uso(0);
  else if (a.startsWith("-")) { console.error("opção desconhecida: " + a); uso(2); }
  else paginas.push(a);
}
function uso(cod) {
  console.error("uso: timeout 300 node tools/testar-missoes.js [--nativo] [-q] [--sem-editor] pagina.html [outra.html…]\n" +
    "     timeout 1800 node tools/testar-missoes.js [--nativo] [-q] [--sem-editor] --todas");
  process.exit(cod);
}

/* ------------------------------------------------------------- NIVEIS */
// { pagina: idDoNivel } na ordem do menu (assets/site.js)
function lerNiveis() {
  try {
    const js = fs.readFileSync(path.join(RAIZ, "assets/site.js"), "utf8");
    const ini = js.indexOf("var NIVEIS"), fim = js.indexOf("\n];", ini);
    if (ini < 0 || fim < 0) return null;
    const mapa = new Map();
    let nivel = "?";
    for (const m of js.slice(ini, fim).matchAll(/\bid:\s*"([^"]+)"|\[\s*"([^"]+\.html)"/g)) {
      if (m[1]) nivel = m[1]; else if (!mapa.has(m[2])) mapa.set(m[2], nivel);
    }
    return mapa;
  } catch (e) { return null; }
}
const NIVEIS = lerNiveis();
if (todas) {
  if (!NIVEIS) { console.error("--todas: não consegui ler a NIVEIS de assets/site.js"); process.exit(2); }
  for (const p of NIVEIS.keys()) if (fs.existsSync(path.join(RAIZ, p))) paginas.push(p);
}
if (!paginas.length) uso(2);

/* ------------------------------------------------------- metas (§3) */
// As regras da §3 do CONTRIBUINDO, escritas aqui de novo (o testador não depende do editor).
const K = {};
K.TEMPO_MAX = 10000;
const ENTIDADES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–", laquo: "«", raquo: "»", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", bull: "•", middot: "·", deg: "°", times: "×", divide: "÷", euro: "€", pound: "£", cent: "¢", sect: "§", para: "¶", ordf: "ª", ordm: "º", larr: "←", rarr: "→", uarr: "↑", darr: "↓", harr: "↔", rArr: "⇒", lArr: "⇐", check: "✓", aacute: "á", Aacute: "Á", eacute: "é", Eacute: "É", iacute: "í", Iacute: "Í", oacute: "ó", Oacute: "Ó", uacute: "ú", Uacute: "Ú", atilde: "ã", Atilde: "Ã", otilde: "õ", Otilde: "Õ", ccedil: "ç", Ccedil: "Ç", acirc: "â", Acirc: "Â", ecirc: "ê", Ecirc: "Ê", ocirc: "ô", Ocirc: "Ô", agrave: "à", Agrave: "À", uuml: "ü", Uuml: "Ü", ntilde: "ñ", Ntilde: "Ñ", le: "≤", ge: "≥", ne: "≠", shy: "\u00ad", zwj: "\u200d", thinsp: "\u2009", ensp: "\u2002", emsp: "\u2003", minus: "−", plusmn: "±", infin: "∞", sup2: "²", sup3: "³", frac12: "½", micro: "µ", iexcl: "¡", iquest: "¿" };
K.decodificarEntidades = (s) => String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (t, n) => {
  if (n[0] === "#") { const c = n[1].toLowerCase() === "x" ? parseInt(n.slice(2), 16) : parseInt(n.slice(1), 10); try { return String.fromCodePoint(c); } catch (e) { return t; } }
  return Object.prototype.hasOwnProperty.call(ENTIDADES, n) ? ENTIDADES[n] : t;
});
K.META_NOMES = ["out", "outre", "semerro", "erro", "exit", "src", "arquivo"];
K.dividirMetas = (meta) => String(meta || "").split(";;").map((x) => x.replace(/^\s+/, "")).filter(Boolean);
K.partesMeta = (g) => { const i = g.indexOf(":"); return { tipo: (i < 0 ? g : g.slice(0, i)).trim(), val: i < 0 ? "" : g.slice(i + 1), temValor: i >= 0 }; };
K.regexDe = (v) => { const m = /^\/([\s\S]*)\/([dimsuvy]*)$/.exec(v); return m ? new RegExp(m[1], m[2]) : null; };
K.validarMeta = (meta) => {
  const probs = [];
  const lista = K.dividirMetas(meta);
  if (!lista.length) probs.push("data-goal vazio");
  for (const g of lista) {
    const p = K.partesMeta(g);
    if (!K.META_NOMES.includes(p.tipo)) { probs.push('meta desconhecida "' + p.tipo + '" em "' + g + '" (só ' + K.META_NOMES.join(", ") + "; várias metas se separam com ;;)"); continue; }
    if (p.tipo === "semerro") { if (p.temValor) probs.push('"semerro" não leva valor: "' + g + '"'); continue; }
    if (!p.val) { probs.push('meta sem valor: "' + g + '"'); continue; }
    try {
      if (p.tipo === "outre") new RegExp(p.val);
      else if (p.tipo === "src") new RegExp(p.val, "m");
      else if (p.tipo === "erro" && /^\//.test(p.val) && !K.regexDe(p.val)) probs.push('erro:/REGEX/ sem a "/" final (ou com flag que não existe): "' + g + '"');
      else if (p.tipo === "erro") K.regexDe(p.val);
    } catch (e) { probs.push('regex inválida em "' + g + '": ' + e.message); }
    if (p.tipo === "exit" && !/^\s*\d{1,3}\s*$/.test(p.val)) probs.push('exit: precisa de um número: "' + g + '"');
    if (p.tipo === "arquivo") {
      const nome = p.val.split("~")[0];
      if (!nome || /^\/|(^|\/)\.\.(\/|$)/.test(nome)) probs.push('arquivo: o nome é relativo à pasta do programa: "' + g + '"');
    }
  }
  return probs;
};
K.arquivosDaMeta = (meta) => K.dividirMetas(meta).map(K.partesMeta).filter((p) => p.tipo === "arquivo" && p.val).map((p) => p.val.split("~")[0]);
/* ctx: { out: saída do PROGRAMA (stdout+stderr do java, na ordem; sem os avisos do kotlinc nem o eco
          da entrada), excecao: erro de compilação ou exceção não tratada, traceback: a mensagem,
          exit, src: código de todas as abas, arquivos: {nome: texto|null} } → as metas que falharam */
K.checarMeta = (meta, ctx) => {
  const falhas = [];
  const out = ctx.out === null || ctx.out === undefined ? null : String(ctx.out);
  for (const g of K.dividirMetas(meta)) {
    const p = K.partesMeta(g), val = p.val;
    let ok = false;
    try {
      switch (p.tipo) {
        case "out": ok = out !== null && out.includes(val); break;
        case "outre": ok = out !== null && new RegExp(val).test(out); break;
        case "semerro": ok = out !== null && !ctx.excecao; break;
        case "erro": { const re = K.regexDe(val); const tb = String(ctx.traceback || ""); ok = !!ctx.excecao && (re ? re.test(tb) : tb.includes(val)); break; }
        case "exit": ok = ctx.exit !== null && ctx.exit !== undefined && String(ctx.exit) === val.trim(); break;
        case "src": ok = new RegExp(val, "m").test(ctx.src || ""); break;
        case "arquivo": {
          const i = val.indexOf("~"), nome = i < 0 ? val : val.slice(0, i), txt = i < 0 ? null : val.slice(i + 1);
          const a = ctx.arquivos ? ctx.arquivos[nome] : null;
          ok = a !== null && a !== undefined && (txt === null || String(a).includes(txt));
          break;
        }
        default: ok = false;
      }
    } catch (e) { ok = false; }
    if (!ok) falhas.push(g);
  }
  return falhas;
};
// texto do atributo: "\n" = Enter, "\t" = Tab, "\\" = uma barra
K.decodificarAttr = (s) => String(s).replace(/\\(n|t|\\)/g, (t, c) => (c === "n" ? "\n" : c === "t" ? "\t" : "\\"));
K.textoEntrada = (s) => { s = K.decodificarAttr(s); return s === "" || /\n$/.test(s) ? s : s + "\n"; };
K.dividirArgs = (s) => {
  const r = []; let cur = null, i = 0;
  s = String(s || "");
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { if (cur !== null) { r.push(cur); cur = null; } i++; continue; }
    if (cur === null) cur = "";
    if (c === "'") { let f = s.indexOf("'", i + 1); if (f < 0) f = s.length; cur += s.slice(i + 1, f); i = f + 1; continue; }
    if (c === '"') { i++; while (i < s.length && s[i] !== '"') { if (s[i] === "\\" && /["\\$`]/.test(s[i + 1] || "")) i++; cur += s[i]; i++; } i++; continue; }
    if (c === "\\" && i + 1 < s.length) { cur += s[i + 1]; i += 2; continue; }
    cur += c; i++;
  }
  if (cur !== null) r.push(cur);
  return r;
};
K.comEnter = (c) => (c !== "" && c.slice(-1) !== "\n" ? c + "\n" : c);

// O editor de verdade (assets/kotlinsim.js), se já existir e carregar no Node: as metas são
// conferidas também com ele, para achar diferenças entre o testador e o navegador.
let KotlinSim = null;
try {
  const ks = path.join(RAIZ, "assets/kotlinsim.js");
  if (fs.existsSync(ks)) { const m = require(ks); if (m && typeof m.checarMeta === "function") KotlinSim = m; }
} catch (e) { KotlinSim = null; }
if (KotlinSim && KotlinSim.TEMPO_MAX) K.TEMPO_MAX = KotlinSim.TEMPO_MAX;

/* ------------------------------------------------------- privacidade */
// Os padrões ficam FORA do git (um por linha; "re:" no começo = regex; "#" = comentário).
const PROIBIDOS = (() => {
  try {
    return fs.readFileSync(path.join(os.homedir(), ".guia-proibido"), "utf8").split("\n").map((x) => x.trim()).filter((x) => x && !x.startsWith("#"))
      .map((x) => (x.startsWith("re:") ? new RegExp(x.slice(3), "i") : new RegExp(x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")));
  } catch (e) { return null; }
})();
function acharProibido(linha) {
  if (!PROIBIDOS) return null;
  for (const re of PROIBIDOS) {
    const m = re.exec(linha);
    if (!m) continue;
    // o endereço público dos guias (…devs.github.io) pode aparecer
    if (/^devs\.github\.io/i.test(linha.slice(m.index + m[0].length))) continue;
    return m[0];
  }
  return null;
}
function esconder(s) { if (!PROIBIDOS) return s; let r = String(s); for (const re of PROIBIDOS) r = r.replace(new RegExp(re.source, "gi"), "…"); return r; }

/* ------------------------------------------------------------- utilidades */
function atributos(s) {
  const r = {};
  const re = /([a-zA-Z_:@][-a-zA-Z0-9_:.@]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(s))) r[m[1].toLowerCase()] = K.decodificarEntidades(m[2] ?? m[3] ?? m[4] ?? "");
  return r;
}
function classes(at) { return (at["class"] || "").split(/\s+/).filter(Boolean); }
function trecho(s, i, n = 30) { return JSON.stringify(s.slice(Math.max(0, i - n), i + n).replace(/\s+/g, " ")); }
// o texto que o navegador (e o kotlinsim) enxerga dentro de um <pre>
function textoPre(cru) {
  let t = K.decodificarEntidades(cru.replace(/<[^>]*>/g, ""));
  t = t.replace(/^\r?\n/, "");                     // o parser de HTML come o 1º \n depois de <pre>
  return t.replace(/^\n/, "").replace(/\n$/, "");  // e o editor tira mais um de cada ponta
}
const ENT_OK = new Set(Object.keys(ENTIDADES));
const VAZIOS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr", "param"]);
// fechamento opcional no HTML (o navegador fecha sozinho)
const OPCIONAIS = new Set(["p", "li", "dt", "dd", "tr", "td", "th", "thead", "tbody", "tfoot", "option", "optgroup", "colgroup", "caption", "rt", "rp", "html", "head", "body"]);
const RE_TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g;
const RE_LEITURA = /\breadln(OrNull)?\s*\(|\breadLine\s*\(|System\.`in`|\bScanner\s*\(|System\.in\b/;

/* ------------------------------------------------------- leitura da página */
function analisarHtml(html, nomePag, existe) {
  // comentários HTML viram espaço (mantendo as quebras de linha, p/ os números de linha)
  let src = html.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, " "));
  // o conteúdo de <script> e <style> não é HTML
  src = src.replace(/(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2\s*>)/gi, (t, a, n, c, f) => a + c.replace(/[^\n]/g, " ") + f);
  const quebras = [];
  for (let i = 0; i < src.length; i++) if (src.charCodeAt(i) === 10) quebras.push(i);
  const linhaDe = (pos) => { let lo = 0, hi = quebras.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (quebras[mid] < pos) lo = mid + 1; else hi = mid; } return lo + 1; };
  const problemas = [];
  const F = (pos, msg) => problemas.push({ grav: "FALHA", linha: linhaDe(pos), msg });
  const A = (pos, msg) => problemas.push({ grav: "aviso", linha: linhaDe(pos), msg });

  // ---- <pre> (o conteúdo é texto; só algumas tags de marcação nos que não são código do editor)
  const pres = [];
  const rePre = /<pre\b((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*>([\s\S]*?)<\/pre\s*>/gi;
  let m;
  while ((m = rePre.exec(src))) {
    const at = atributos(m[1]);
    const ini = m.index + m[0].indexOf(">", 4 + m[1].length) + 1;
    pres.push({ at, cls: classes(at), cru: m[2], ini, fim: ini + m[2].length, pos: m.index, linha: linhaDe(m.index) });
  }
  const reTagOk = /^<\/?(mark|b|strong|em|i|u|span|kbd|sup|sub|br|a|code|s|del|ins|small)((?:\s+[\w-]+(?:\s*=\s*("[^"]*"|'[^']*'))?)*)\s*\/?>/i;
  for (const p of pres) {
    const nome = "<pre" + (p.at["class"] ? ' class="' + p.at["class"] + '"' : "") + ">";
    const codigoEditor = p.cls.includes("script") || p.cls.includes("solucao");
    // tira as tags permitidas para olhar só o texto
    let texto = "", i = 0, achouLt = false;
    while (i < p.cru.length) {
      const c = p.cru[i];
      if (c === "<") {
        const t = !codigoEditor && reTagOk.exec(p.cru.slice(i));
        if (t) { texto += " ".repeat(t[0].length); i += t[0].length; continue; }
        if (!achouLt) { F(p.ini + i, '"<" sem escape dentro de ' + nome + (codigoEditor ? " (o código do editor não pode ter tags)" : "") + " (escreva &lt;): " + trecho(p.cru, i)); achouLt = true; }
      }
      texto += c; i++;
    }
    const gt = texto.indexOf(">");
    if (gt >= 0) F(p.ini + gt, '">" sem escape dentro de ' + nome + " (escreva &gt;): " + trecho(p.cru, gt));
    let j = -1;
    while ((j = texto.indexOf("&", j + 1)) >= 0) {
      const ent = /^&(#\d+|#[xX][0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/.exec(texto.slice(j));
      if (ent && (ent[1][0] === "#" || ENT_OK.has(ent[1]))) continue;
      if (ent) F(p.ini + j, "entidade " + ent[0] + " que o testador não conhece, dentro de " + nome + " (use &lt; &gt; &amp; &quot; ou o caractere direto)");
      else F(p.ini + j, '"&" sem escape dentro de ' + nome + " (escreva &amp;): " + trecho(p.cru, j));
      break;
    }
    if (/\t/.test(p.cru) && codigoEditor) A(p.ini + p.cru.indexOf("\t"), "tabulação dentro de " + nome + " (a convenção do Kotlin é 4 espaços)");
  }
  // regiões dos <pre> (para pular o conteúdo na checagem de tags)
  const dentroDePre = (pos) => pres.some((p) => pos >= p.ini && pos < p.fim);

  // ---- tags: abertas e fechadas, e os atributos
  const pilha = [];
  const ids = new Set();
  const hrefs = [];
  RE_TAG.lastIndex = 0;
  while ((m = RE_TAG.exec(src))) {
    if (dentroDePre(m.index)) continue;
    const fecha = m[1] === "/", tag = m[2].toLowerCase(), cruAt = m[3] || "";
    // atributos: < > & escapados
    for (const v of cruAt.matchAll(/([^\s"'>\/=]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
      const val = v[3] ?? v[4] ?? "", pos = m.index + m[0].indexOf(v[0]);
      if (/[<>]/.test(val)) F(pos, 'atributo ' + v[1] + ' com "' + /[<>]/.exec(val)[0] + '" sem escape (escreva ' + (/</.test(val) ? "&lt;" : "&gt;") + "): " + JSON.stringify(val.slice(0, 60)));
      const e = /&(?!(#\d+|#[xX][0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);)/.exec(val);
      if (e) F(pos, 'atributo ' + v[1] + ' com "&" sem escape (escreva &amp;): ' + JSON.stringify(val.slice(Math.max(0, e.index - 20), e.index + 20)));
      else for (const en of val.matchAll(/&([A-Za-z][A-Za-z0-9]*);/g)) if (!ENT_OK.has(en[1])) { F(pos, "atributo " + v[1] + " com a entidade &" + en[1] + "; que o testador não conhece"); break; }
    }
    if (!fecha) {
      const at = atributos(cruAt);
      if (at.id !== undefined) { if (ids.has(at.id)) A(m.index, 'id="' + at.id + '" repetido'); ids.add(at.id); }
      if (tag === "a" && at.name) ids.add(at.name);
      if (at.href !== undefined) hrefs.push({ pos: m.index, href: at.href });
      if ((tag === "img" || tag === "source") && at.src !== undefined) hrefs.push({ pos: m.index, src: at.src });
      if (tag === "img" && at.alt === undefined) A(m.index, "<img> sem alt");
    }
    if (VAZIOS.has(tag)) continue;
    if (!fecha) {
      if (m[4] === "/") continue; // <x/> (svg)
      pilha.push({ tag, pos: m.index });
      if (tag === "pre") pilha.pop(); // os <pre> já foram lidos inteiros
      continue;
    }
    if (tag === "pre") continue;
    let k = pilha.length - 1;
    while (k >= 0 && pilha[k].tag !== tag) k--;
    if (k < 0) { if (!OPCIONAIS.has(tag)) F(m.index, "</" + tag + "> sem o <" + tag + "> de abertura"); continue; }
    for (let j = pilha.length - 1; j > k; j--) if (!OPCIONAIS.has(pilha[j].tag)) F(pilha[j].pos, "<" + pilha[j].tag + "> aberto aqui e não fechado antes do </" + tag + "> da linha " + linhaDe(m.index));
    pilha.length = k;
  }
  for (const t of pilha) if (!OPCIONAIS.has(t.tag)) F(t.pos, "<" + t.tag + "> aberto aqui e nunca fechado");
  // "<" solto fora de tag (ex.: "x < 10" no texto)
  for (const lt of src.matchAll(/<(?![a-zA-Z\/!])/g)) if (!dentroDePre(lt.index)) { F(lt.index, '"<" sem escape no texto (escreva &lt;): ' + trecho(src, lt.index)); break; }
  for (const am of src.matchAll(/&(?!(#\d+|#[xX][0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);)/g)) {
    if (dentroDePre(am.index)) continue;
    // dentro de uma tag (atributo) já foi visto
    const antes = src.lastIndexOf("<", am.index), depois = src.lastIndexOf(">", am.index);
    if (antes > depois) continue;
    F(am.index, '"&" sem escape no texto (escreva &amp;): ' + trecho(src, am.index)); break;
  }

  // ---- tabelas: no celular, só a div.table-wrap rola para o lado (§3: div.table-wrap > table.ref)
  for (const t of src.matchAll(/<table\b[^>]*>/gi)) {
    if (dentroDePre(t.index)) continue;
    const antes = src.slice(0, t.index).replace(/\s+$/, "");
    if (!/<div\b[^>]*class="[^"]*\btable-wrap\b[^"]*"[^>]*>$/.test(antes)) A(t.index, "<table> fora de <div class=\"table-wrap\"> (no celular a página inteira rola para o lado)");
  }

  // ---- estrutura da página
  if (!/<title>[^<]*\| Guia Kotlin\s*<\/title>/.test(src)) A(0, 'o <title> não termina com "| Guia Kotlin" (§1)');
  if (!/<h1\b/.test(src)) A(0, "a página não tem <h1>");
  if (!/<script\s+src="assets\/site\.js"/.test(src)) F(0, 'falta <script src="assets/site.js"></script> no fim (menu, pager e editor)');
  for (const v of src.matchAll(/class="[^"]*\b(trydart|trypy|trysql|tryc|trycpp|tryhtml|trycs|tryscript|tryphp|tryjshell|trylua|tryjava|tryjs|tryts)\b/g))
    F(v.index, 'caixa "' + v[1] + '" é de outro guia: aqui é <div class="trykotlin">');
  for (const v of src.matchAll(/Guia Dart|\bdart run\b|main\.dart|pubspec\.yaml/g)) A(v.index, 'resto do Guia Dart? "' + v[0] + '"');

  // ---- links internos
  for (const h of hrefs) {
    if (h.src !== undefined) {
      if (!/^(https?:|data:|\/\/)/.test(h.src) && !fs.existsSync(path.join(RAIZ, h.src.split(/[?#]/)[0]))) A(h.pos, 'imagem "' + h.src + '" não existe no repositório (ainda?)');
      continue;
    }
    const v = h.href;
    if (/^(https?:|mailto:|tel:|javascript:|\/\/|data:)/i.test(v)) continue;
    if (v === "" || v === "#") continue;
    const [arq, ancora] = (() => { const i = v.indexOf("#"); return i < 0 ? [v.split("?")[0], null] : [v.slice(0, i).split("?")[0], v.slice(i + 1)]; })();
    if (arq === "") {
      if (ancora && !ids.has(decodeURIComponent(ancora))) F(h.pos, 'âncora "#' + ancora + '" não existe nesta página');
      continue;
    }
    if (/\.html$/.test(arq)) {
      if (arq.includes("/")) { F(h.pos, 'link "' + v + '": as páginas ficam todas na raiz (sem pasta)'); continue; }
      if (NIVEIS && !NIVEIS.has(arq)) { F(h.pos, 'link para "' + arq + '", que não está na NIVEIS (assets/site.js)'); continue; }
      if (ancora && existe(arq)) {
        const ids2 = idsDe(arq);
        if (ids2 && !ids2.has(decodeURIComponent(ancora))) F(h.pos, 'âncora "#' + ancora + '" não existe em ' + arq);
      }
      continue;
    }
    if (!fs.existsSync(path.join(RAIZ, arq))) A(h.pos, 'link para "' + arq + '", que não existe no repositório');
  }

  // ---- placeholders e privacidade (linha a linha, no HTML original)
  const linhasSrc = html.split("\n");
  if (!PROIBIDOS) problemas.push({ grav: "aviso", linha: 1, msg: "não achei a lista de dados proibidos (~/.guia-proibido): a privacidade não foi conferida" });
  for (let k = 0; k < linhasSrc.length; k++) {
    const ph = /@@|PREENCHER|DESCREVER|\bTODO\b(?!\s*\()|alt="ALT|ERR[0-9]/.exec(linhasSrc[k]);
    if (ph) problemas.push({ grav: "FALHA", linha: k + 1, msg: 'placeholder esquecido: "' + ph[0] + '" ' + trecho(linhasSrc[k], ph.index) });
    const p = acharProibido(linhasSrc[k]);
    if (p) problemas.push({ grav: "FALHA", linha: k + 1, msg: 'dado da máquina real na página: "' + p + '" (use só /home/ana e ana@notebook)' });
  }

  // ---- as caixas .trykotlin (contando os <div> aninhados)
  const caixas = [];
  const reDiv = /<div\b((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*>/gi;
  while ((m = reDiv.exec(src))) {
    const at = atributos(m[1]);
    if (!classes(at).includes("trykotlin")) continue;
    const reTok = /<(\/?)div\b[^>]*>/gi;
    reTok.lastIndex = m.index + m[0].length;
    let prof = 1, t, fim = -1;
    while ((t = reTok.exec(src))) { if (dentroDePre(t.index)) continue; prof += t[1] ? -1 : 1; if (!prof) { fim = t.index; break; } }
    const linha = linhaDe(m.index);
    if (fim < 0) { F(m.index, '<div class="trykotlin"> sem o </div> de fechamento'); continue; }
    const ini = m.index + m[0].length;
    const dentro = pres.filter((p) => p.ini > ini && p.fim < fim);
    const tarefa = /class="[^"]*\btry-task\b/.test(src.slice(ini, fim));
    caixas.push({ at, linha, goal: at["data-goal"], tarefa, script: dentro.filter((p) => p.cls.includes("script")), solucao: dentro.filter((p) => p.cls.includes("solucao")) });
    dentro.forEach((p) => { p.naCaixa = true; });
  }
  pres.filter((p) => !p.naCaixa && (p.cls.includes("solucao") || p.cls.includes("script"))).forEach((p) => {
    A(p.pos, '<pre class="' + p.at["class"] + '"> fora de uma caixa .trykotlin (o editor ignora)');
  });
  void nomePag;
  return { caixas, problemas };
}
const cacheIds = new Map();
function idsDe(arq) {
  if (cacheIds.has(arq)) return cacheIds.get(arq);
  let r = null;
  try {
    const h = fs.readFileSync(path.join(RAIZ, arq), "utf8").replace(/<!--[\s\S]*?-->/g, "");
    r = new Set();
    for (const m of h.matchAll(/\s(?:id|name)\s*=\s*"([^"]*)"/g)) r.add(K.decodificarEntidades(m[1]));
  } catch (e) { r = null; }
  cacheIds.set(arq, r);
  return r;
}

/* ---------------------------------------------------------- arquivos da caixa */
// os .kt terminam com Enter (como o editor grava); os de dados também
function arquivosDe(abas) { return abas.map((a) => ({ nome: a.nome, codigo: K.comEnter(a.codigo) })); }

/* --------------------------------------------------------- DIFERENCAS.md */
const CABECALHO_DIF = `# Diferenças: editor do guia (motor do guia) × Kotlin do lab

Mantido pelo \`tools/testar-missoes.js --nativo\`. O editor roda o **Kotlin do guia**: um tradutor de
Kotlin para JavaScript (\`assets/kotlin/\`) que imita o \`kotlinc main.kt -include-runtime -d main.jar\`
\`&& java -jar main.jar\` do **Kotlin 2.5.0 + Temurin 25** do laboratório. O testador roda o código
inicial e a solução de cada caixa nos dois, com o mesmo stdin e os mesmos argumentos, e compara a
saída do programa (stdout + stderr do \`java\`), o código de saída e, quando não compila, os
cabeçalhos das mensagens do \`kotlinc\` (\`main.kt:L:C: error: …\`).

## Diferenças conhecidas (esperadas)
Estão na §4 do \`CONTRIBUINDO.md\`: \`Random\` sem semente, data e hora, \`hashCode\` padrão
(\`Pessoa@1b6d3586\`), ordem do \`HashMap\`, tempo medido, profundidade da pilha, as linhas internas
do stack trace e as partes do Kotlin que o editor não tem.
Uma diferença que **não** está lá é um achado: avise o agente do motor.

## Diferenças encontradas
<!-- AUTO: cada página tem a sua seção, reescrita a cada --nativo. Página sem diferença não aparece. -->
`;
function travar(fn) {
  const lock = DIFERENCAS + ".lock";
  for (let t = 0; t < 150; t++) {
    try {
      const fd = fs.openSync(lock, "wx");
      try { return fn(); } finally { fs.closeSync(fd); fs.unlinkSync(lock); }
    } catch (e) {
      if (e.code !== "EEXIST") throw e;
      try { if (Date.now() - fs.statSync(lock).mtimeMs > 30000) fs.unlinkSync(lock); } catch (e2) { /* ok */ }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200);
    }
  }
  throw new Error("não consegui travar " + DIFERENCAS + ".lock");
}
function cerca(s) { const n = Math.max(3, ...(String(s).match(/`+/g) || [""]).map((x) => x.length + 1)); return "`".repeat(n); }
function bloco(s) { s = esconder(String(s).replace(/\n$/, "")); return cerca(s) + "\n" + s + "\n" + cerca(s) + "\n"; }
function gravarDiferencas(pagina, lista) {
  travar(() => {
    let txt = fs.existsSync(DIFERENCAS) ? fs.readFileSync(DIFERENCAS, "utf8") : CABECALHO_DIF;
    const marca = txt.indexOf("<!-- AUTO:");
    if (marca >= 0) txt = CABECALHO_DIF + txt.slice(txt.indexOf("\n", marca) + 1);
    const abre = "<!-- pagina:" + pagina + " -->", fecha = "<!-- /pagina:" + pagina + " -->";
    const a = txt.indexOf(abre), f = txt.indexOf(fecha);
    if (a >= 0 && f > a) txt = txt.slice(0, a).replace(/\n+$/, "\n") + txt.slice(f + fecha.length).replace(/^\n+/, "\n");
    if (lista.length) {
      let s = "\n" + abre + "\n### " + pagina + " (" + new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC)\n";
      for (const d of lista) {
        const cod = esconder(d.codigo);
        s += "\n**" + d.onde + "** — " + esconder(d.motivo) + (d.esperado.length ? " (esperado: " + d.esperado.join("; ") + ")" : "") + "\n\n" +
          cerca(cod) + "kotlin\n" + cod + "\n" + cerca(cod) + "\n\n" +
          // as mensagens do kotlinc (erros e avisos) vêm antes da saída do java, como no terminal
          "- editor (código de saída " + d.editor.exit + "):\n\n" + bloco(String(d.editor.kotlinc || "") + String(d.editor.saida || "")) +
          "- lab, kotlinc + java (código de saída " + d.lab.exit + "):\n\n" + bloco(String((d.lab.kotlinc && d.lab.kotlinc.saida) || "") + String(d.lab.saida || ""));
      }
      txt = txt.replace(/\n*$/, "\n") + s + fecha + "\n";
    }
    fs.writeFileSync(DIFERENCAS, txt);
  });
}

/* ------------------------------------------------------------- o teste */
const curto = (s) => { s = String(s).replace(/\n/g, "↵"); return s.length > 90 ? s.slice(0, 87) + "…" : s; };
// a 1ª linha da mensagem de erro ("main.kt:3:9: error: …" ou a da exceção)
const linhaErro = (r) => {
  const tb = String(r.traceback || "");
  const l = tb.split("\n").find((x) => /: error: |Exception in thread|^error: /.test(x)) || tb.split("\n")[0];
  return curto(l.trim());
};
// heurísticas da §3: metas que não podem depender de coisas que mudam
function avisosDependencia(goal, codigo) {
  const r = [];
  const usaSaida = K.dividirMetas(goal).some((g) => /^(out|outre)$/.test(K.partesMeta(g).tipo));
  if (!usaSaida) return r;
  if (/\bRandom\s*\(\s*\)|Random\.next|\.random\(\)|\.shuffled\(\)|Math\.random/.test(codigo)) r.push("Random sem semente");
  if (/\b(LocalDate|LocalDateTime|LocalTime|Instant|ZonedDateTime)\.now|currentTimeMillis|nanoTime|measureTime/.test(codigo)) r.push("data, hora ou tempo medido");
  if (/\b(HashMap|HashSet|hashMapOf|hashSetOf)\b/.test(codigo)) r.push("ordem de HashMap/HashSet");
  if (/Dispatchers\.(Default|IO)|newFixedThreadPool|\bthread\s*\{|Thread\(/.test(codigo)) r.push("ordem de threads em paralelo");
  return r;
}

async function testarPagina(arq, motor, lab) {
  const html = fs.readFileSync(arq, "utf8");
  const nomePag = path.basename(arq);
  const { caixas, problemas } = analisarHtml(html, nomePag, (p) => fs.existsSync(path.join(RAIZ, p)));
  const itens = problemas.slice();
  const difs = [];
  let nComparados = 0;
  const nivel = NIVEIS ? NIVEIS.get(nomePag) : undefined;
  if (NIVEIS && nivel === undefined && nomePag !== "404.html") itens.push({ grav: "aviso", linha: 1, msg: "a página não está na NIVEIS (não aparece no menu)" });

  // 1) monta as execuções de cada caixa
  const plano = []; // {cx, k, nome, L, abas, abasSol, sols, goal, tipo}
  for (let k = 0; k < caixas.length; k++) {
    const cx = caixas[k];
    const nome = "caixa " + (k + 1), L = cx.linha, goal = cx.goal;
    const fal = (msg) => itens.push({ grav: "FALHA", linha: L, msg: nome + ": " + msg });
    const avi = (msg) => itens.push({ grav: "aviso", linha: L, msg: nome + ": " + msg });
    if (!cx.script.length) { fal('sem <pre class="script" data-file="main.kt"> (o código inicial da caixa)'); continue; }
    const abas = cx.script.map((p, i) => ({ nome: p.at["data-file"] || (i === 0 ? "main.kt" : "arquivo" + i + ".txt"), codigo: textoPre(p.cru) }));
    cx.script.forEach((p, i) => { if (!p.at["data-file"]) avi('o <pre class="script"> nº ' + (i + 1) + ' não tem data-file (o editor chama de "' + abas[i].nome + '")'); });
    const nomes = abas.map((a) => a.nome);
    let ruim = false;
    if (!abas.some((a) => /\.kt$/i.test(a.nome))) { fal("nenhuma aba .kt (o kotlinc compila as abas .kt: data-file=\"main.kt\")"); ruim = true; }
    if (new Set(nomes).size !== nomes.length) { fal("duas abas com o mesmo data-file: " + nomes.join(", ")); ruim = true; }
    for (const n of nomes) if (/^\/|(^|\/)\.\.(\/|$)/.test(n)) { fal('data-file="' + n + '": o nome é relativo à pasta do programa (/home/ana)'); ruim = true; }
    if (ruim) continue;
    const kts = abas.filter((a) => /\.kt$/i.test(a.nome));
    if (!kts.some((a) => /\bfun\s+main\s*\(/.test(a.codigo)) && goal !== undefined) avi("nenhuma aba .kt tem fun main( (o kotlinc não gera um jar que roda)");
    const sols = cx.solucao.map((p, i) => ({ nome: p.at["data-file"] || (abas[i] ? abas[i].nome : "main.kt"), codigo: textoPre(p.cru), linha: p.linha }));
    sols.forEach((s) => { if (!nomes.includes(s.nome)) avi('a solução tem data-file="' + s.nome + '", que não é nenhuma aba (vira uma aba nova no "Ver solução")'); });
    const abasSol = abas.map((a) => { const s = sols.find((x) => x.nome === a.nome); return s ? { nome: a.nome, codigo: s.codigo } : a; })
      .concat(sols.filter((s) => !nomes.includes(s.nome)).map((s) => ({ nome: s.nome, codigo: s.codigo })));
    if ("data-stdin" in cx.at && /\\[^nt\\]/.test(cx.at["data-stdin"])) avi('data-stdin tem uma "\\" que não é \\n, \\t nem \\\\ (fica como está)');
    if ("data-stdin" in cx.at && "data-digitar" in cx.at) avi("tem data-stdin e data-digitar: com data-stdin o programa lê dali e o data-digitar é ignorado");
    const todoCod = abas.concat(abasSol).map((a) => a.codigo).join("\n");
    if (RE_LEITURA.test(todoCod) && !("data-stdin" in cx.at) && !("data-digitar" in cx.at))
      avi("lê o teclado (readln) e a caixa não tem data-stdin nem data-digitar: no editor o leitor digita; o testador manda fim de entrada (o readln() lança exceção)");
    if (goal !== undefined && goal.trim() !== "") {
      const probs = K.validarMeta(goal);
      if (probs.length) { probs.forEach(fal); continue; }
      if (!sols.length) { fal('missão (data-goal="' + goal + '") sem <pre class="solucao">'); continue; }
      if (!cx.tarefa) avi('missão sem <p class="try-task"> (o leitor não sabe o que fazer)');
      const dep = avisosDependencia(goal, todoCod);
      if (dep.length) avi("a meta olha a saída e o código usa " + dep.join(", ") + " (§3: a meta não pode depender disso)");
      plano.push({ cx, k, nome, L, abas, abasSol, sols, goal, tipo: "missao" });
    } else {
      if (goal !== undefined) avi("data-goal vazio (tire o atributo para uma caixa livre)");
      plano.push({ cx, k, nome, L, abas, abasSol: sols.length ? abasSol : null, sols, goal: null, tipo: "livre" });
    }
  }

  // 2) as requisições (as mesmas no editor e no lab)
  const reqDe = (cx, abas) => {
    const stdinAttr = cx.at["data-stdin"];
    const dig = stdinAttr === undefined && cx.at["data-digitar"] !== undefined ? K.decodificarAttr(cx.at["data-digitar"]).replace(/\n$/, "").split("\n") : null;
    return {
      req: {
        arquivos: arquivosDe(abas),
        args: cx.at["data-args"] !== undefined ? K.dividirArgs(cx.at["data-args"]) : [],
        stdin: stdinAttr !== undefined ? K.textoEntrada(stdinAttr) : null,
        conferir: cx.goal ? K.arquivosDaMeta(cx.goal) : [],
      },
      dig,
      semFim: "data-sem-fim" in cx.at,
    };
  };
  const execs = []; // { p, qual: "ini"|"sol", abas, req, dig, semFim, ed, lab }
  for (const p of plano) {
    execs.push(Object.assign({ p, qual: "ini", abas: p.abas }, reqDe(p.cx, p.abas)));
    if (p.abasSol) execs.push(Object.assign({ p, qual: "sol", abas: p.abasSol }, reqDe(p.cx, p.abasSol)));
  }

  // 3) editor
  if (motor) {
    for (const e of execs) {
      let pediu = false;
      try {
        e.ed = await motor.rodar(e.req, { tempo: e.semFim ? 3000 : K.TEMPO_MAX, digitar: e.dig, aoEspera: () => { pediu = true; } });
      } catch (err) { e.ed = { interrompido: true, motivo: "falha", msg: String(err && err.message || err) }; }
      e.ed.pediuTeclado = pediu;
    }
  }
  // 4) lab: todas as execuções da página numa só chamada
  let erroLab = null;
  if (lab && execs.length) {
    try {
      const res = lab.rodarLote(execs.map((e) => ({
        arquivos: e.req.arquivos, args: e.req.args,
        stdin: e.req.stdin !== null ? e.req.stdin : e.dig ? e.dig.join("\n") + "\n" : "",
        conferir: e.req.conferir, tempo: e.semFim ? 3 : 10,
      })));
      res.forEach((r, i) => { execs[i].lab = r; });
    } catch (err) { erroLab = String(err && err.message || err); itens.push({ grav: "FALHA", linha: 1, msg: "--nativo: o lab falhou: " + curto(erroLab) }); }
  }

  // 5) avaliação, caixa por caixa
  const ctxDe = (r, abas) => ({ out: r.saida, excecao: r.excecao, traceback: r.traceback, exit: r.exit, src: abas.map((a) => a.codigo).join("\n"), arquivos: r.arquivos || {} });
  for (const p of plano) {
    const ei = execs.find((e) => e.p === p && e.qual === "ini"), es = execs.find((e) => e.p === p && e.qual === "sol");
    const msgs = [];       // [grav, texto]
    const ondeEd = [], ondeLab = [];
    // ---- uma execução: problemas de rodar (tempo, sem-fim, teclado)
    const ver = (e, quem) => {
      const r = quem === "editor" ? e.ed : e.lab;
      if (!r) return null;
      const rot = quem + " (" + (e.qual === "ini" ? "código inicial" : "solução") + ")";
      if (e.semFim) {
        if (!r.interrompido) msgs.push(["FALHA", rot + ": tem data-sem-fim (laço infinito de propósito) mas terminou (código de saída " + r.exit + ")"]);
        else if (r.motivo && r.motivo !== "tempo") msgs.push(["FALHA", rot + ": tem data-sem-fim mas foi interrompido por outro motivo: " + r.motivo]);
        return null;
      }
      if (r.interrompido) {
        msgs.push(["FALHA", rot + ": " + (r.motivo === "tempo" ? "não terminou em " + (quem === "editor" ? K.TEMPO_MAX / 1000 : 10) + " s (laço infinito? sem data-sem-fim)" : r.motivo === "limite" ? "escreveu demais (o editor para o programa)" : "o motor falhou: " + String(r.msg || "").split("\n")[0])]);
        return null;
      }
      if (quem === "editor" && r.ms > 3000) msgs.push(["aviso", rot + ": levou " + r.ms + " ms (o editor para em " + K.TEMPO_MAX / 1000 + " s; o navegador do leitor pode ser mais lento)"]);
      return r;
    };
    const comparar = (e) => {
      if (!lab || !e.ed || !e.lab || e.ed.interrompido || e.lab.interrompido) return;
      nComparados++;
      const d = lab.comparar(e.ed, e.lab, e.req.arquivos.map((a) => a.codigo).join("\n"));
      if (!d) return;
      const onde = p.nome + ", " + (e.qual === "ini" ? "código inicial" : "solução");
      difs.push({ onde: onde + " (linha " + p.L + ")", codigo: e.req.arquivos.map((a, i) => (e.req.arquivos.length > 1 ? "// ---- " + a.nome + "\n" : "") + a.codigo.replace(/\n$/, "") + (i < e.req.arquivos.length - 1 ? "\n" : "")).join(""), editor: { saida: e.ed.saida, kotlinc: e.ed.kotlinc, exit: e.ed.exit }, lab: e.lab, motivo: d.motivo, esperado: d.esperado });
      msgs.push([d.esperado.length ? "ok" : "aviso", (e.qual === "ini" ? "código inicial" : "solução") + ": o editor difere do lab (" + curto(d.motivo) + ")" + (d.esperado.length ? " — esperado: " + d.esperado.join("; ") : " — veja tools/DIFERENCAS.md [motor]")]);
    };

    if (p.tipo === "livre") {
      for (const [quem, campo] of [["editor", "ed"], ["lab", "lab"]]) {
        const r = ei[campo] ? ver(ei, quem) : null;
        if (r && r.excecao) msgs.push(["aviso", quem + ": caixa livre que termina com erro (de propósito? o leitor vê a mensagem em vermelho): " + linhaErro(r)]);
        if (es && es[campo]) { const rs = ver(es, quem); if (rs && rs.excecao) msgs.push(["FALHA", quem + ": a solução termina com erro: " + linhaErro(rs)]); }
        if (r && quem === "editor" && r.pediuTeclado && ei.req.stdin === null && !ei.dig) msgs.push(["aviso", "editor: pediu o teclado e o testador mandou fim de entrada" + (r.excecao ? "; terminou com: " + linhaErro(r) : "")]);
      }
      comparar(ei); if (es) comparar(es);
      const ok = !msgs.some((x) => x[0] === "FALHA");
      const sf = "data-sem-fim" in p.cx.at;
      const quem = [motor ? "editor" : null, lab && ei.lab ? "lab" : null].filter(Boolean);
      if (ok) itens.push({ grav: "ok", linha: p.L, msg: p.nome + " (livre" + (sf ? ", data-sem-fim" : "") + ")" + (quem.length ? (sf ? ": não termina no " + quem.join(" nem no ") + ", como esperado" : ": roda no " + quem.join(" e no ") + (ei.lab ? " (código de saída " + ei.lab.exit + ")" : "")) : ": estático ok") });
    } else {
      // missão: o inicial NÃO cumpre e a solução cumpre, no editor e no lab
      for (const [quem, campo, lista] of [["editor", "ed", ondeEd], ["lab", "lab", ondeLab]]) {
        if (!ei[campo] && !es[campo]) continue;
        const ri = ver(ei, quem), rs = ver(es, quem);
        if (ri) {
          const fi = K.checarMeta(p.goal, ctxDe(ri, ei.abas));
          if (!fi.length) msgs.push(["FALHA", quem + ': o código INICIAL já cumpre a meta "' + curto(p.goal) + '" (a missão não pede nada; mude o inicial ou a meta)']);
          else lista.push("o inicial falha (" + curto(fi.join(" ;; ")) + ")");
          if (KotlinSim && quem === "editor") { const f2 = KotlinSim.checarMeta(p.goal, ctxDe(ri, ei.abas)); if (f2.length !== fi.length) msgs.push(["aviso", "o kotlinsim.js avalia a meta do inicial diferente do testador (" + f2.length + " × " + fi.length + " falhas) [motor]"]); }
        } else if (!ei.semFim) lista.push(null);
        if (rs) {
          const fs_ = K.checarMeta(p.goal, ctxDe(rs, es.abas));
          for (const f of fs_) {
            const t = K.partesMeta(f).tipo;
            const dica = t === "semerro" ? " (a solução termina com erro: " + linhaErro(rs) + ")"
              : (t === "out" || t === "outre") ? " (saída da solução: " + curto(rs.saida) + ")"
              : t === "exit" ? " (código de saída da solução: " + rs.exit + ")"
              : t === "erro" ? (rs.excecao ? " (a mensagem de erro da solução: " + linhaErro(rs) + ")" : " (a solução roda sem erro)")
              : t === "arquivo" ? " (arquivos depois de rodar: " + curto(JSON.stringify(rs.arquivos || {})) + ")" : "";
            msgs.push(["FALHA", quem + ': a solução NÃO cumpre "' + f + '"' + dica]);
          }
          if (!fs_.length) lista.push("a solução cumpre");
          if (KotlinSim && quem === "editor") { const f2 = KotlinSim.checarMeta(p.goal, ctxDe(rs, es.abas)); if (f2.length !== fs_.length) msgs.push(["aviso", "o kotlinsim.js avalia a meta da solução diferente do testador [motor]"]); }
        }
        if (quem === "editor" && ((ri && ri.pediuTeclado) || (rs && rs.pediuTeclado)) && ei.req.stdin === null && !ei.dig)
          msgs.push(["aviso", "editor: pediu o teclado e o testador mandou fim de entrada (ponha data-stdin ou data-digitar)"]);
      }
      // culpa: o lab cumpre e o editor não → motor
      const falhaEd = msgs.some((x) => x[0] === "FALHA" && x[1].startsWith("editor"));
      const falhaLab = msgs.some((x) => x[0] === "FALHA" && x[1].startsWith("lab"));
      if (falhaEd && lab && ei.lab && !falhaLab) msgs.forEach((x) => { if (x[0] === "FALHA" && x[1].startsWith("editor")) x[1] += " [motor: no lab a missão está certa]"; });
      comparar(ei); comparar(es);
      if (!msgs.some((x) => x[0] === "FALHA")) {
        const partes = [];
        if (ondeEd.length) partes.push("editor: " + ondeEd.filter(Boolean).join(", "));
        if (ondeLab.length) partes.push("lab: " + ondeLab.filter(Boolean).join(", "));
        itens.push({ grav: "ok", linha: p.L, msg: p.nome + ' (missão "' + curto(p.goal) + '")' + (partes.length ? ": " + partes.join("; ") : ": estático ok") });
      }
    }
    for (const [g, t] of msgs) itens.push({ grav: g, linha: p.L, msg: p.nome + ": " + t });
  }

  // 6) quantidade de caixas
  const ehRef = nivel === "ref", ehInicio = nomePag === "index.html";
  if (!caixas.length) itens.push({ grav: ehRef || ehInicio ? "aviso" : "FALHA", linha: 1, msg: "a página não tem nenhuma caixa .trykotlin (§2: pelo menos dois Experimente por aula)" });
  else {
    if (!caixas.some((c) => c.goal && c.goal.trim()) && !ehRef) itens.push({ grav: "aviso", linha: 1, msg: "nenhuma caixa é missão (data-goal); a §2 pede uma missão no fim da aula" });
    if (caixas.length < 2 && !ehInicio) itens.push({ grav: ehRef ? "aviso" : "FALHA", linha: 1, msg: "só " + caixas.length + " caixa .trykotlin; a §2 pede pelo menos dois Experimente por aula" + (ehRef ? " (Referência: 1 ou 2)" : "") });
  }
  if (!motor && caixas.length && !semEditor) itens.push({ grav: "aviso", linha: 1, msg: "editor: motor ainda não entregue (tools/motor-node.mjs): as caixas não rodaram no editor" + (lab ? "" : "; rode com --nativo para conferir no Kotlin do lab") });
  if (lab && !erroLab) gravarDiferencas(nomePag, difs);
  return { itens: itens.sort((a, b) => a.linha - b.linha), nDif: difs.length, nComparados, nExecLab: lab && !erroLab ? execs.length : 0 };
}

/* ------------------------------------------------------------- principal */
function achar(p) {
  const cands = [p, path.join(RAIZ, p), path.join(RAIZ, path.basename(p))];
  return cands.find((c) => fs.existsSync(c) && fs.statSync(c).isFile());
}

(async () => {
  let lab = null;
  if (nativo) {
    lab = require("./lab-nativo.js");
    const prob = lab.problema();
    if (prob) { console.error("--nativo: " + prob); process.exit(2); }
  }
  let motor = null;
  if (!semEditor && fs.existsSync(MOTOR)) {
    try { const { abrirMotor } = await import(MOTOR); motor = await abrirMotor(); }
    catch (e) { console.log("aviso: o motor (tools/motor-node.mjs) não abriu: " + String(e && e.message || e).split("\n")[0] + " — sigo sem o editor"); motor = null; }
  }
  let totFalha = 0, totAviso = 0, totOk = 0, faltando = 0, totDif = 0, totLab = 0;
  const ruins = [];
  const contaMsg = new Map();
  const t0 = Date.now();
  for (const p of paginas) {
    const arq = achar(p);
    console.log("== " + p);
    if (!arq) { console.log("  FALHA  página não encontrada (mandou com o enviar?)"); faltando++; ruins.push(p); continue; }
    let r;
    try { r = await testarPagina(arq, motor, lab); }
    catch (e) { console.log("  FALHA  erro do testador: " + (e.stack || e)); totFalha++; ruins.push(p); continue; }
    const c = { ok: 0, FALHA: 0, aviso: 0 };
    for (const it of r.itens) {
      c[it.grav]++;
      if (it.grav === "FALHA") {
        const chave = it.msg.replace(/^caixa \d+: /, "").replace(/"[^"]*"/g, '"…"').replace(/\(.*$/, "").replace(/\d+/g, "N").slice(0, 70);
        contaMsg.set(chave, (contaMsg.get(chave) || 0) + 1);
      }
      if (quieto && it.grav === "ok") continue;
      console.log("  " + (it.grav + "      ").slice(0, 6) + " linha " + it.linha + ": " + it.msg.replace(/\n/g, "↵"));
    }
    console.log("  -> " + c.ok + " ok, " + c.FALHA + " FALHA, " + c.aviso + " aviso" + (c.aviso === 1 ? "" : "s") + (lab ? "; lab: " + r.nExecLab + " execuções, " + r.nComparados + " comparadas com o editor, " + r.nDif + " diferença(s)" : ""));
    totOk += c.ok; totFalha += c.FALHA; totAviso += c.aviso; totDif += r.nDif; totLab += r.nExecLab;
    if (c.FALHA) ruins.push(p);
  }
  if (motor) await motor.fechar();
  if (paginas.length > 1) {
    console.log("\nTOTAL: " + paginas.length + " página(s), " + totOk + " ok, " + totFalha + " FALHA, " + totAviso + " avisos" +
      (lab ? ", " + totLab + " execuções no lab, " + totDif + " diferença(s) editor × lab" : "") + " (" + Math.round((Date.now() - t0) / 1000) + " s)" +
      (ruins.length ? "\ncom FALHA (" + ruins.length + "): " + ruins.join(" ") : ""));
    if (contaMsg.size) {
      console.log("FALHAs mais comuns:");
      [...contaMsg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([k, n]) => console.log("  " + String(n).padStart(4) + "  " + k));
    }
    if (todas && NIVEIS) { const falta = [...NIVEIS.keys()].filter((x) => !fs.existsSync(path.join(RAIZ, x))); if (falta.length) console.log("(" + falta.length + " página(s) da NIVEIS ainda não existem)"); }
  } else console.log(totOk + " ok, " + totFalha + " FALHA, " + totAviso + " avisos");
  if (lab && totDif) console.log("diferenças registradas em tools/DIFERENCAS.md");
  console.log("(editor: " + (motor ? "Kotlin " + ((motor.info && (motor.info.kotlin || motor.info.versao)) || "?") + ", motor do guia" : semEditor ? "não rodou (--sem-editor)" : "motor ainda não entregue") + (lab ? "; lab: Kotlin real" : "") + ")");
  process.exitCode = faltando ? 2 : totFalha ? 1 : 0;
})().catch((e) => { console.error("erro do testador: " + (e.stack || e)); process.exitCode = 2; });
