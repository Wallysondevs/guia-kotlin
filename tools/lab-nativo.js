/* lab-nativo.js — roda programas no Kotlin OFICIAL do laboratório (lab da Ana: Ubuntu 26.04,
   Temurin 25 e Kotlin 2.5.0) para comparar com o editor do guia.
   Usado por tools/testar-missoes.js --nativo e tools/diferencial.js --sdk.

   rodarLote([{ arquivos:[{nome, codigo}], args:[…], stdin:"texto", conferir:["saida.txt"], tempo:10 }, …])
     → [{ compilou, kotlinc:{saida, exit}, saida (stdout+stderr do java, na ordem), exit,
          excecao, traceback, avisos:[…], erros:[…], interrompido, arquivos:{nome: texto|null}, versao }]

   Todas as execuções de uma chamada vão numa SÓ chamada do lab (cada kotlinc leva 4–6 s):
   os kotlinc rodam em paralelo (3 por vez) em /tmp da caixa; depois cada programa roda,
   um por vez, na pasta da Ana (/home/ana) com só os arquivos das abas e o main.jar, como o leitor:
     kotlinc main.kt Outro.kt -include-runtime -d main.jar
     java -jar main.jar ARGS < entrada
   Com kotlinx.coroutines no código, compila com -cp do jar da biblioteca (pasta de libs, veja
   tools/FERRAMENTAS.md) e roda com java -cp main.jar:BIBLIOTECA CLASSE-MAIN.
   Pasta pessoal própria e única por execução (vários autores rodam ao mesmo tempo), sem rede (-N),
   apagada quando o processo termina. */
"use strict";
const { spawnSync } = require("child_process");
const os = require("os");
const path = require("path");
const fs = require("fs");

const LAB = process.env.KOTLIN_LAB || path.join(os.homedir(), "guia-kotlin-lab/lab");
const LIBS = process.env.KOTLIN_LIBS || path.join(os.homedir(), "rascunho/kotlin/libs");
const NOME = "nativo-" + process.pid + "-" + Math.random().toString(36).slice(2, 7);
const PASTA = path.join(path.dirname(LAB), "homes", NOME);
const PARALELO = +(process.env.KOTLIN_PARALELO || 3);
let usada = false;
function limpar() { if (usada) { try { fs.rmSync(PASTA, { recursive: true, force: true }); } catch (e) { /* ok */ } } }
process.on("exit", limpar);
for (const sinal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sinal, () => { limpar(); process.exit(130); });

function b64(s) { return Buffer.from(String(s), "utf8").toString("base64"); }
function deB64(s) { return Buffer.from(s || "", "base64").toString("utf8"); }
function q(s) { return "'" + String(s).replace(/'/g, "'\\''") + "'"; }

function problema() { return fs.existsSync(LAB) ? null : "laboratório não encontrado (" + path.basename(path.dirname(LAB)) + "/lab; defina KOTLIN_LAB)"; }

// o jar mais novo do kotlinx-coroutines-core-jvm na pasta de libs (ou null)
function jarCoroutines() {
  try {
    const js = fs.readdirSync(LIBS).filter((f) => /^kotlinx-coroutines-core-jvm-[\d.]+\.jar$/.test(f)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    return js.length ? path.join(LIBS, js[js.length - 1]) : null;
  } catch (e) { return null; }
}
const USA_COROUTINES = /\bkotlinx\.coroutines\b/;

// "main.kt:2:13: error: …" / "warning: …" (cabeçalhos das mensagens do kotlinc)
const RE_DIAG = /^(?:\S+\.kts?:\d+:\d+: )?(error|warning): .*$/gm;
function diagnosticos(txt, tipo) { return (String(txt).match(RE_DIAG) || []).filter((l) => new RegExp("(^|: )" + tipo + ": ").test(l)); }
// sem "^": depois de um print("Seu palpite: ") sem Enter, a exceção sai na mesma linha do prompt
// (Seu palpite: Exception in thread "main" kotlin.io.ReadAfterEOFException: …)
const RE_EXC = /Exception in thread "[^"]*" .*$/m;

function rodarLote(lista) {
  if (!lista.length) return [];
  usada = true;
  fs.rmSync(PASTA, { recursive: true, force: true });
  const jar = lista.some((r) => r.arquivos.some((a) => USA_COROUTINES.test(a.codigo))) ? jarCoroutines() : null;
  const sh = [
    "set +e; umask 022",
    "mkdir -p /tmp/k /tmp/libs",
    "if [ -d /home/ana/.guia-libs ]; then mv /home/ana/.guia-libs/* /tmp/libs/ 2>/dev/null; rm -rf /home/ana/.guia-libs; fi",
    "cp -a /home/ana /tmp/casa-modelo",
  ];
  lista.forEach((r, i) => {
    const d = "/tmp/k/" + i;
    sh.push("mkdir -p " + d + "/f");
    for (const a of r.arquivos) sh.push('mkdir -p "$(dirname ' + q(d + "/f/" + a.nome) + ')" && printf %s ' + q(b64(a.codigo)) + " | base64 -d > " + q(d + "/f/" + a.nome));
    sh.push("printf %s " + q(b64(r.stdin || "")) + " | base64 -d > " + d + "/entrada");
    const kts = r.arquivos.filter((a) => /\.kt$/i.test(a.nome)).map((a) => q(a.nome)).join(" ");
    const usaJar = jar && r.arquivos.some((a) => USA_COROUTINES.test(a.codigo));
    sh.push("printf %s " + q(b64((usaJar ? "-cp /tmp/libs/" + q(path.basename(jar)) + " " : "") + kts)) + " | base64 -d > " + d + "/kargs");
  });
  sh.push(
    "compilar() { cd /tmp/k/$1/f && eval \"timeout 180 kotlinc $(cat ../kargs) -include-runtime -d main.jar\" > ../kotlinc.txt 2>&1 < /dev/null; echo $? > ../kotlinc.exit; }",
    "export -f compilar",
    "seq 0 " + (lista.length - 1) + " | xargs -P " + PARALELO + " -I{} bash -c 'compilar {}'",
  );
  lista.forEach((r, i) => {
    const d = "/tmp/k/" + i;
    const usaJar = jar && r.arquivos.some((a) => USA_COROUTINES.test(a.codigo));
    const args = (r.args || []).map(q).join(" ");
    const tempo = r.tempo || 10;
    const cmd = usaJar
      ? "java -cp main.jar:/tmp/libs/" + q(path.basename(jar)) + ' "$(unzip -p main.jar META-INF/MANIFEST.MF | sed -n \'s/^Main-Class: *//p\' | tr -d \'\\r\')" ' + args
      : "java -jar main.jar " + args;
    sh.push(
      "if [ \"$(cat " + d + "/kotlinc.exit)\" = 0 ]; then",
      "  find /home/ana -mindepth 1 -delete 2>/dev/null; cp -a /tmp/casa-modelo/. /home/ana/",
      "  cp -a " + d + "/f/. /home/ana/ && cd /home/ana",
      "  timeout -k 2 " + tempo + " " + cmd + " < " + d + "/entrada > " + d + "/java.txt 2>&1; echo $? > " + d + "/java.exit",
      ...(r.conferir || []).map((n) => "  if [ -f " + q(n) + " ]; then base64 -w0 " + q(n) + " > " + d + "/arq-" + b64(n).replace(/\//g, "_") + "; else echo -n '@@NADA@@' > " + d + "/arq-" + b64(n).replace(/\//g, "_") + "; fi"),
      "  cd /tmp",
      "fi",
      "rm -rf " + d + "/f",
    );
  });
  sh.push(
    "echo; echo \"@@VERSAO $(sed -n 1p /opt/kotlinc/build.txt 2>/dev/null) | $(java -version 2>&1 | sed -n 1p)\"",
    "for d in $(seq 0 " + (lista.length - 1) + "); do",
    "  echo \"@@R $d $(cat /tmp/k/$d/kotlinc.exit 2>/dev/null || echo x) $(cat /tmp/k/$d/java.exit 2>/dev/null || echo x)\"",
    "  echo \"@@K $(base64 -w0 /tmp/k/$d/kotlinc.txt 2>/dev/null)\"",
    "  echo \"@@J $(base64 -w0 /tmp/k/$d/java.txt 2>/dev/null)\"",
    "  for f in /tmp/k/$d/arq-*; do [ -e \"$f\" ] && echo \"@@F ${f##*/arq-} $(cat \"$f\")\"; done",
    "done",
    "echo @@FIM",
  );
  fs.mkdirSync(PASTA, { recursive: true });
  // a caixa (-n NOME) é criada pelo lab a partir do modelo; o jar vai junto, numa pasta escondida
  const r1 = spawnSync("timeout", ["60", LAB, "-n", NOME, "-r", "-N", "--", "true"], { encoding: "utf8" });
  if (r1.status !== 0) throw new Error("o lab não abriu: " + (r1.stderr || r1.stdout || r1.status));
  if (jar) { fs.mkdirSync(path.join(PASTA, ".guia-libs"), { recursive: true }); fs.copyFileSync(jar, path.join(PASTA, ".guia-libs", path.basename(jar))); try { fs.chownSync(path.join(PASTA, ".guia-libs"), fs.statSync(PASTA).uid, fs.statSync(PASTA).gid); fs.chownSync(path.join(PASTA, ".guia-libs", path.basename(jar)), fs.statSync(PASTA).uid, fs.statSync(PASTA).gid); } catch (e) { /* ok */ } }
  const limite = Math.min(1700, 90 + Math.ceil(lista.length / PARALELO) * 25 + lista.reduce((s, r) => s + (r.tempo || 10) + 3, 0));
  const r = spawnSync("timeout", [String(limite), LAB, "-n", NOME, "-N", "--", "bash", "-s"], { input: sh.join("\n") + "\n", encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (r.error) throw r.error;
  const s = (r.stdout || "") + (r.stderr || "");
  if (!/@@FIM/.test(s)) throw new Error("o lab não terminou (código " + r.status + (r.status === 124 ? ", tempo esgotado: " + limite + " s" : "") + "): " + s.slice(-400));
  const versao = (/@@VERSAO (.*)/.exec(s) || ["", "?"])[1].trim();
  const res = [];
  const blocos = s.split(/^@@R /m).slice(1);
  for (const b of blocos) {
    const [cab, ...linhas] = b.split("\n");
    const [i, kexit, jexit] = cab.trim().split(" ");
    const pega = (t) => { const l = linhas.find((x) => x.startsWith("@@" + t + " ")); return l ? deB64(l.slice(4)) : ""; };
    const arquivos = {};
    for (const l of linhas.filter((x) => x.startsWith("@@F "))) {
      const [, nomeB, cont] = l.split(" ");
      arquivos[deB64(nomeB.replace(/_/g, "/"))] = cont === "@@NADA@@" ? null : deB64(cont);
    }
    const ksaida = pega("K"), jsaida = pega("J");
    const compilou = kexit === "0";
    const ex = compilou ? +jexit : +kexit;
    const m = RE_EXC.exec(jsaida);
    const interrompido = compilou && (ex === 124 || ex === 137);
    res[+i] = {
      compilou,
      kotlinc: { saida: ksaida, exit: +kexit },
      saida: compilou ? jsaida : "",
      exit: interrompido ? null : ex,
      interrompido, motivo: interrompido ? "tempo" : undefined,
      excecao: !compilou || (!!m && ex !== 0),
      traceback: !compilou ? ksaida : m ? jsaida.slice(m.index) : "",
      erros: diagnosticos(ksaida, "error"),
      avisos: diagnosticos(ksaida, "warning"),
      arquivos, versao,
    };
  }
  for (let i = 0; i < lista.length; i++) if (!res[i]) throw new Error("o lab não devolveu o resultado da execução " + i);
  return res;
}

function rodar(arquivos, opts) { return rodarLote([Object.assign({ arquivos }, opts || {})])[0]; }

// Diferenças conhecidas entre o editor (motor do guia) e o Kotlin do lab
const CONHECIDAS = [
  [/@[0-9a-f]{5,8}\b/, "hashCode padrão (Classe@1b6d3586)"],
  [/^\s+at (java\.|jdk\.|kotlin\.|kotlinx\.|sun\.)/, "linhas internas da biblioteca no stack trace"],
  [/^\s+\.\.\. \d+ more/, "linhas internas da biblioteca no stack trace"],
];
function classificar(dif, fonte) {
  const r = new Set();
  for (const l of dif) for (const [re, t] of CONHECIDAS) if (re.test(l.slice(2))) r.add(t);
  if (fonte) {
    if (/\bRandom\s*\(\s*\)|Random\.next|\.random\(\)|\.shuffled\(\)|Math\.random/.test(fonte)) r.add("Random sem semente");
    if (/\b(LocalDate|LocalDateTime|LocalTime|Instant|ZonedDateTime)\.now|currentTimeMillis|nanoTime|measureTime|measureTimeMillis|TimeSource/.test(fonte)) r.add("data, hora e tempo medido");
    if (/\.hashCode\(\)|identityHashCode/.test(fonte)) r.add("hashCode padrão dos objetos");
    if (/\b(HashMap|HashSet|hashMapOf|hashSetOf)\b/.test(fonte)) r.add("ordem do HashMap/HashSet");
    if (/availableProcessors|maxMemory|totalMemory|freeMemory|System\.getenv|System\.getProperty|Thread\.currentThread\(\)\.name|Dispatchers\.(Default|IO)/.test(fonte)) r.add("informações do sistema e das threads");
    if (/StackOverflowError|tailrec/.test(fonte)) r.add("profundidade da pilha (StackOverflowError)");
  }
  return Array.from(r);
}

// Diferenças linha a linha (LCS simples).  "- " = editor, "+ " = lab
function diferencas(a, b) {
  if (String(a) === String(b)) return [];
  const linhas = (s) => { s = String(s).replace(/\n$/, ""); return s === "" ? [] : s.split("\n").slice(0, 600); };
  const A = linhas(a), B = linhas(b);
  const n = A.length, m = B.length, L = [];
  for (let i = 0; i <= n; i++) L.push(new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const r = []; let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { i++; j++; }
    else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { r.push("+ " + B[j]); j++; }
    else { r.push("- " + A[i]); i++; }
  }
  return r;
}

// As mensagens do kotlinc no editor: r.kotlinc (texto); r.compilacao = true quando não compilou
function kotlincDoEditor(editor) {
  if (typeof editor.kotlinc === "string") return editor.kotlinc;
  if (typeof editor.compilacao === "string") return editor.compilacao;
  return editor.compilacao ? String(editor.traceback || "") : "";
}
// A saída do programa no editor, sem as mensagens do kotlinc (se o motor as puser junto)
function saidaPrograma(editor) {
  let s = String(editor.saida || "");
  const k = kotlincDoEditor(editor);
  if (k && s.startsWith(k)) s = s.slice(k.length);
  return s;
}

/** editor: resultado do motor; lab: resultado de rodarLote() → null (iguais) ou {motivo, esperado:[…], linhas} */
function comparar(editor, lab, fonte) {
  const motivos = [];
  let d = [];
  if (lab.compilou) {
    d = diferencas(saidaPrograma(editor), lab.saida);
    if (d.length) motivos.push("saída diferente: " + d.slice(0, 4).join(" | ").slice(0, 200));
  } else {
    // erro de compilação: compara os cabeçalhos "main.kt:L:C: error: …"
    const ed = diagnosticos(kotlincDoEditor(editor) + "\n" + String(editor.traceback || ""), "error");
    const edU = Array.from(new Set(ed));
    d = diferencas(edU.join("\n"), lab.erros.join("\n"));
    if (d.length) motivos.push("erros de compilação diferentes: " + d.slice(0, 4).join(" | ").slice(0, 200));
  }
  if (editor.exit !== lab.exit) motivos.push("código de saída " + editor.exit + " no editor, " + lab.exit + " no lab");
  if (!!editor.excecao !== !!lab.excecao) motivos.push(lab.excecao ? "o lab termina com erro e o editor não" : "o editor termina com erro e o lab não");
  if (!motivos.length) return null;
  return { motivo: motivos.join("; "), esperado: classificar(d, fonte), linhas: d };
}

module.exports = { rodar, rodarLote, comparar, diferencas, classificar, diagnosticos, kotlincDoEditor, problema, jarCoroutines, LAB, LIBS };
