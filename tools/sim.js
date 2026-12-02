#!/usr/bin/env node
// sim.js — roda um programa Kotlin como o editor do guia rodaria (o MESMO motor:
// assets/kotlin/*.js), e mostra o terminal da caixa e o código de saída.
//
//   timeout 60 node tools/sim.js main.kt [Contas.kt dados.txt…] [opções]
//   timeout 60 node tools/sim.js -e 'fun main() = println(1)' [opções]
//   timeout 60 node tools/sim.js - [Contas.kt…] [opções] < programa.kt   (o programa vem da entrada; vira main.kt)
//
// Todos os .kt são compilados juntos (kotlinc main.kt Contas.kt …); os outros arquivos vão
// para a pasta da Ana (/home/ana), mantendo a subpasta relativa à do 1º.
//   --stdin TEXTO     o data-stdin da caixa ("Ana\n30": \n = Enter). O que o readln() lê.
//   --digitar TEXTO   o leitor DIGITANDO no terminal da caixa (sem data-stdin): uma linha por \n
//   --args "a 'b c'"  o data-args (fun main(args: Array<String>): args[0], args[1]…)
//   --goal META       o data-goal: diz se a missão passaria e qual meta falhou
//   --tempo MS        limite (padrão 10000, como o editor)
//   --json            o resultado em JSON (saida, kotlinc, exit, excecao, traceback…)
//   --js              mostra o JavaScript que o motor gerou (para achar defeitos do motor)
// Sem --stdin nem --digitar, o readln() recebe "fim de entrada", como
// `java -jar main.jar < /dev/null`. No editor o leitor digitaria.
"use strict";
const fs = require("fs");
const path = require("path");
const KotlinSim = require("../assets/kotlinsim.js");

const a = process.argv.slice(2);
const arqs = [];
let codigo = null, stdin = null, digitar = null, args = [], goal = null, tempo = 10000, json = false, verJs = false;
function uso(c) {
  console.error("uso: timeout 60 node tools/sim.js main.kt [outros…] [--stdin TEXTO | --digitar TEXTO] [--args \"a b\"] [--goal META] [--tempo MS] [--json] [--js]\n" +
    "     timeout 60 node tools/sim.js -e 'CÓDIGO' […]\n" +
    "     timeout 60 node tools/sim.js - […] < programa.kt");
  process.exit(c);
}
for (let i = 0; i < a.length; i++) {
  const x = a[i];
  if (x === "-e" || x === "-c") codigo = a[++i];
  else if (x === "--stdin") stdin = a[++i];
  else if (x === "--digitar") digitar = a[++i];
  else if (x === "--args") args = KotlinSim.dividirArgs(a[++i]);
  else if (x === "--goal") goal = a[++i];
  else if (x === "--tempo") tempo = +a[++i];
  else if (x === "--json") json = true;
  else if (x === "--js") verJs = true;
  else if (x === "-h" || x === "--help") uso(0);
  else if (x.startsWith("--")) { console.error("opção desconhecida: " + x); uso(2); }
  else arqs.push(x);
}
if (codigo === null && !arqs.length) uso(2);
const arquivos = [];
if (codigo !== null) arquivos.push({ nome: "main.kt", codigo: codigo.endsWith("\n") ? codigo : codigo + "\n" });
let base = null;
for (const p of arqs) {
  if (p === "-") { arquivos.push({ nome: "main.kt", codigo: fs.readFileSync(0, "utf8") }); if (base === null) base = process.cwd(); continue; }
  if (!fs.existsSync(p)) { console.error("não achei " + p); process.exit(2); }
  const c = fs.readFileSync(p, "utf8");
  let nome = path.basename(p);
  if (base === null) base = path.dirname(path.resolve(p));
  else {
    const rel = path.relative(base, path.resolve(p));
    if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) nome = rel.split(path.sep).join("/");
  }
  arquivos.push({ nome, codigo: /\.kt$/i.test(p) || !arquivos.length ? c : KotlinSim.comEnter(c) });
}
if (!arquivos.length) arquivos.push({ nome: "main.kt", codigo: "" });

(async () => {
  const { abrirMotor } = await import("./motor-node.mjs");
  if (verJs) {
    const E = require("../assets/kotlin/executar.js");
    const K = globalThis.KotlinGuia;
    const c = K.compilar(arquivos.filter((x) => /\.kt$/i.test(x.nome)));
    console.log(c.erros ? "(erros de compilação)\n" + c.erros : c.js);
    console.log("-----");
  }
  const m = await abrirMotor();
  const req = {
    arquivos, args,
    stdin: stdin !== null ? KotlinSim.textoEntrada(stdin) : null,
    conferir: goal ? KotlinSim.arquivosDaMeta(goal) : [],
  };
  const linhas = digitar !== null ? KotlinSim.decodificarAttr(digitar).replace(/\n$/, "").split("\n") : null;
  let linhaJava = false;
  function mostrarJava() { if (!linhaJava && !json) { linhaJava = true; process.stdout.write("ana@notebook:~$ " + KotlinSim.linhaJava(args) + "\n"); } }
  if (!json) process.stdout.write("ana@notebook:~$ " + KotlinSim.linhaKotlinc(arquivos) + "\n");
  const r = await m.rodar(req, {
    digitar: linhas, tempo,
    aoCompilado: () => mostrarJava(),
    aoSaida: json ? null : (t, s) => process.stdout.write(s),
    aoEco: json ? null : (s) => process.stdout.write(s),
  });
  await m.fechar();
  let falhas = null;
  if (goal && !r.interrompido) {
    falhas = KotlinSim.checarMeta(goal, { out: r.saida, excecao: r.excecao, traceback: r.traceback, exit: r.exit, src: arquivos.map((x) => x.codigo.replace(/\n$/, "")).join("\n"), arquivos: r.arquivos });
  }
  if (json) {
    console.log(JSON.stringify({ saida: r.saida, kotlinc: r.kotlinc, segs: r.segs, eco: r.eco, exit: r.exit, excecao: r.excecao, compilacao: !!r.compilacao, traceback: r.traceback, interrompido: r.interrompido, motivo: r.motivo, arquivos: r.arquivos, ms: r.ms, kotlin: m.info.kotlin, interno: r.interno || null, falhas }, null, 1));
  } else {
    if ((r.saida || r.kotlinc) && !/\n$/.test(r.segs.length ? r.segs[r.segs.length - 1].s : "\n")) process.stdout.write("\n");
    if (r.interrompido) {
      console.log(r.motivo === "tempo" ? "(o editor parou o programa: ele rodou mais de " + tempo / 1000 + " segundos sem terminar — laço infinito?)\n[programa interrompido]"
        : r.motivo === "limite" ? "(o programa escreveu demais: mais de 2 milhões de caracteres; o editor o parou)\n[programa interrompido]"
        : "(o Kotlin do editor falhou: " + String(r.msg || r.motivo).split("\n")[0] + ")\n[programa interrompido]");
    } else console.log("[código de saída: " + r.exit + "]");
    const extra = [];
    if (r.compilacao) extra.push("erro de compilação (o java -jar não roda)");
    else if (r.excecao) extra.push("exceção não tratada");
    if (r.interno) extra.push("ERRO INTERNO do motor: " + String(r.interno).split("\n").slice(0, 3).join(" | "));
    if (stdin === null && digitar === null && /readln|readLine/.test(arquivos.map((x) => x.codigo).join("\n")))
      extra.push("sem --stdin/--digitar o readln() recebe fim de entrada; no editor, sem data-stdin, o leitor digita");
    console.log("-- editor: Kotlin " + m.info.kotlin + " (motor do guia), " + r.ms + " ms" + (extra.length ? "; " + extra.join("; ") : ""));
    if (goal) {
      if (falhas === null) console.log("-- meta: não avaliada (o programa foi interrompido)");
      else if (!falhas.length) console.log("-- meta \"" + goal + "\": CUMPRIDA");
      else console.log("-- meta \"" + goal + "\": NÃO cumprida; falharam: " + falhas.join(" ;; ") + (r.eco && r.eco.length ? "  (lembre: o out: não inclui o eco do que foi lido/digitado)" : ""));
    }
  }
  process.exitCode = r.interrompido ? 3 : (falhas && falhas.length ? 1 : 0);
})().catch((e) => { console.error("erro: " + (e.stack || e)); process.exitCode = 2; });
