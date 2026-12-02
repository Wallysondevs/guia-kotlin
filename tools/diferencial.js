#!/usr/bin/env node
// diferencial.js — o teste diferencial do motor do editor contra o Kotlin de verdade do lab.
//
//   timeout 600 node tools/diferencial.js              compara o editor com tools/testes/*.esperado
//   timeout 600 node tools/diferencial.js -v           idem, mostrando o diff inteiro de cada teste
//   timeout 600 node tools/diferencial.js -q           só os diferentes (e o resumo)
//   timeout 600 node tools/diferencial.js --estrito    compara também as linhas internas do stack trace
//   timeout 600 node tools/diferencial.js 003 erro-    só os testes cujo nome contém "003" ou "erro-"
//   timeout 1800 node tools/diferencial.js --sdk [nome…]   (re)gera os .esperado rodando no lab
//
// Cada teste: tools/testes/NNN-assunto.kt, que roda como main.kt (a mensagem de erro diz main.kt:L:C),
//   ou uma pasta tools/testes/NNN-assunto/ com várias abas (main.kt, Conta.kt, dados.txt…),
//   + NNN-assunto.stdin (opcional): o que o readln() lê (sem ele, a entrada está vazia);
//   + NNN-assunto.args  (opcional): os argumentos do java -jar main.jar (uma linha, como no bash);
//   + NNN-assunto.corte (opcional): um número N; o .esperado guarda só as N primeiras linhas e
//     "[...]" (para o StackOverflowError, que tem 1024 linhas de stack trace).
// O .esperado é o que o terminal mostra depois de
//     kotlinc main.kt -include-runtime -d main.jar     (as mensagens do kotlinc: erros e avisos)
//     java -jar main.jar ARGS < NNN-assunto.stdin      (stdout + stderr, na ordem)
// e, na última linha, "[exit N]" (o código do kotlinc se não compilou; senão, o do java).
// No editor, o texto comparado é o mesmo: as mensagens do kotlinc + a saída do programa.
"use strict";
const fs = require("fs");
const path = require("path");
const PASTA = path.join(__dirname, "testes");
const args = process.argv.slice(2);
const sdk = args.includes("--sdk");
const verbose = args.includes("-v");
// o stack trace pode ser aproximado (CONTRIBUINDO §4): sem --estrito, as linhas internas da biblioteca
// ("\tat java.base/…", "\tat kotlin.…", "\tat kotlinx.…", "\t... 3 more") ficam de fora da comparação
const estrito = args.includes("--estrito");
const RE_INTERNA = /^\t(at (java\.base\/|java\.|jdk\.|sun\.|kotlin\.|kotlinx\.)|\.\.\. \d+ more)/;
const normalizar = (t) => (estrito ? t : t.split("\n").filter((l) => !RE_INTERNA.test(l)).join("\n"));
const so = args.filter((a) => !a.startsWith("-"));
const quietoOk = args.includes("-q");
// um teste é NNN-assunto.kt (vira main.kt) ou uma pasta NNN-assunto/ com várias abas (main.kt primeiro;
// as .kt são compiladas juntas; as outras ficam na pasta da Ana, como as abas de dados da caixa)
const nomes = fs.readdirSync(PASTA).filter((f) => f.endsWith(".kt") || (/^\d{3}-/.test(f) && fs.statSync(path.join(PASTA, f)).isDirectory()))
  .map((f) => f.replace(/\.kt$/, "")).filter((n) => !so.length || so.some((s) => n.includes(s))).sort();
if (!nomes.length) { console.error("nenhum teste" + (so.length ? " com " + so.join(", ") : "")); process.exit(2); }

const ler = (n, ext) => { const f = path.join(PASTA, n + ext); return fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null; };
function dividirArgs(s) {
  const r = []; let cur = null, i = 0;
  s = String(s || "").replace(/\n+$/, "");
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
}
function abas(n) {
  const dir = path.join(PASTA, n);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [{ nome: "main.kt", codigo: ler(n, ".kt") }];
  return fs.readdirSync(dir).sort((a, b) => (a === "main.kt" ? -1 : b === "main.kt" ? 1 : a.localeCompare(b)))
    .map((f) => ({ nome: f, codigo: fs.readFileSync(path.join(dir, f), "utf8") }));
}
const pedido = (n) => ({ arquivos: abas(n), args: dividirArgs(ler(n, ".args") || ""), stdin: ler(n, ".stdin") || "" });
function cortar(txt, n) {
  if (!n) return txt;
  const l = txt.replace(/\n$/, "").split("\n");
  return l.length <= n ? txt : l.slice(0, n).join("\n") + "\n[...]\n";
}
const comEnter = (s) => (s && !s.endsWith("\n") ? s + "\n" : s);

(async () => {
  if (sdk) {
    const lab = require("./lab-nativo.js");
    const prob = lab.problema();
    if (prob) { console.error(prob); process.exit(2); }
    const LOTE = 30;
    for (let i = 0; i < nomes.length; i += LOTE) {
      const parte = nomes.slice(i, i + LOTE);
      const t0 = Date.now();
      const res = lab.rodarLote(parte.map((n) => Object.assign(pedido(n), { tempo: 20 })));
      parte.forEach((n, k) => {
        const r = res[k];
        const corte = +(ler(n, ".corte") || 0);
        const txt = comEnter(r.kotlinc.saida) + cortar(comEnter(r.saida), corte) + "[exit " + (r.interrompido ? "tempo" : r.exit) + "]\n";
        fs.writeFileSync(path.join(PASTA, n + ".esperado"), txt);
        console.log("gerado " + n + " (" + (r.compilou ? "java" : "kotlinc") + ", exit " + (r.interrompido ? "tempo" : r.exit) + ")");
      });
      console.log("  (" + parte.length + " testes em " + Math.round((Date.now() - t0) / 1000) + " s; " + res[0].versao + ")");
    }
    return;
  }
  const motorArq = path.join(__dirname, "motor-node.mjs");
  if (!fs.existsSync(motorArq)) { console.error("o motor ainda não foi entregue (tools/motor-node.mjs)"); process.exit(2); }
  const { abrirMotor } = await import(motorArq);
  const m = await abrirMotor();
  let ok = 0, ruins = 0, sem = 0;
  const porTipo = { "erro de compilação": 0, "exceção": 0, "saída": 0, "código de saída": 0, "interrompido": 0 };
  for (const n of nomes) {
    const realCru = ler(n, ".esperado");
    const real = realCru === null ? null : normalizar(realCru);
    if (real === null) { console.log("??  " + n + ": sem .esperado (rode com --sdk)"); sem++; continue; }
    let r;
    try { r = await m.rodar(pedido(n), { tempo: 10000 }); }
    catch (e) { r = { interrompido: true, motivo: "falha", msg: String(e && e.message || e) }; }
    const corte = /\n\[\.\.\.\]\n\[exit [^\]]*\]\n$/.test(real) ? +(ler(n, ".corte") || 0) : 0;
    const k = typeof r.kotlinc === "string" ? r.kotlinc : typeof r.compilacao === "string" ? r.compilacao : "";
    const comp = k ? comEnter(k) : "";
    const editorCru = r.interrompido ? "(interrompido: " + r.motivo + (r.msg ? ": " + String(r.msg).split("\n")[0] : "") + ")\n[exit tempo]\n"
      : comp + cortar(comEnter(r.saida || ""), corte) + "[exit " + r.exit + "]\n";
    const editor = normalizar(editorCru);
    if (editor === real) { ok++; if (!quietoOk) console.log("ok  " + n); continue; }
    ruins++;
    const tipo = r.interrompido ? "interrompido" : /: error: /.test(real) ? "erro de compilação" : /^Exception in thread/m.test(real) ? "exceção" : editor.replace(/\[exit.*\n$/, "") === real.replace(/\[exit.*\n$/, "") ? "código de saída" : "saída";
    porTipo[tipo]++;
    console.log("DIF " + n + "  (" + tipo + ")");
    const a = editor.split("\n"), b = real.split("\n");
    if (verbose) {
      const { diferencas } = require("./lab-nativo.js");
      for (const l of diferencas(editor, real)) console.log("    " + l);
    } else {
      for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { console.log("    linha " + (i + 1) + ":\n      editor: " + JSON.stringify(a[i]) + "\n      lab:    " + JSON.stringify(b[i])); break; }
    }
  }
  await m.fechar();
  console.log("\n" + ok + " iguais, " + ruins + " diferentes" + (sem ? ", " + sem + " sem .esperado" : "") + " (de " + nomes.length + ")" +
    (estrito ? "" : " (sem as linhas internas do stack trace; --estrito compara tudo)") +
    (ruins ? "\ndiferentes por tipo: " + Object.entries(porTipo).filter((x) => x[1]).map((x) => x[0] + " " + x[1]).join(", ") : ""));
  process.exitCode = ruins ? 1 : 0;
})().catch((e) => { console.error(e.stack || e); process.exitCode = 2; });
