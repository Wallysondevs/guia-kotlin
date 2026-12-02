/* =====================================================================
   executar.js — roda um programa Kotlin no editor, como
     kotlinc main.kt … -include-runtime -d main.jar && java -jar main.jar
   compila (motor.js), cria a biblioteca (runtime-*.js) e roda o main().
   Usado pelo worker do navegador (kotlin-worker.js) e pelo Node
   (tools/motor-node.mjs). Entrada digitada: o programa é rodado de novo
   desde o começo com as linhas já digitadas (a saída repetida não é
   mostrada outra vez), como no editor do Guia Dart.
   Saídas: io.saida("kc", …) = mensagens do kotlinc (avisos, erros);
           io.saida("out"|"err", …) = o programa (java).
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia;
  if (!K && typeof require === "function") {
    ["lexer.js", "parser.js", "verificar.js", "gerar.js", "gerar-cmd.js", "gerar-expr.js", "gerar-chamada.js", "runtime-base.js", "runtime-colecoes.js", "runtime-extra.js", "runtime-corrotinas.js", "motor.js"].forEach(function (f) { require("./" + f); });
    K = (typeof globalThis !== "undefined" ? globalThis : raiz).KotlinGuia;
  }
  var LIMITE = 2000000;

  /* req: { arquivos: [{nome, codigo}], args: [], stdin: texto|null, conferir: [nomes] }
     io:  { saida(t, s), eco(s), pedirLinha() → Promise<string|null>, limite() }
     → Promise<{ exit, excecao, traceback, compilacao, kotlinc, arquivos, ms }> */
  function executar(req, io) {
    var t0 = Date.now();
    var arqs = req.arquivos || [];
    var kts = arqs.filter(function (a) { return /\.kt$/i.test(a.nome); });
    if (!kts.length && arqs.length) kts = [arqs[0]];
    var comp;
    try { comp = K.compilar(kts); }
    catch (e) {
      var m = "Erro interno do editor do guia (não é do seu programa): " + (e && e.message ? e.message : String(e)) + "\n";
      io.saida("kc", m);
      return Promise.resolve({ exit: 1, excecao: true, traceback: m, compilacao: true, kotlinc: m, interno: String(e && e.stack || e), arquivos: arquivosFinais(req, null), ms: Date.now() - t0 });
    }
    if (comp.avisos) io.saida("kc", comp.avisos);
    if (comp.erros) {
      io.saida("kc", comp.erros);
      return Promise.resolve({ exit: 1, excecao: true, traceback: comp.erros, compilacao: true, kotlinc: (comp.avisos || "") + comp.erros, arquivos: arquivosFinais(req, null), ms: Date.now() - t0 });
    }
    if (io.compilado) io.compilado();
    var entradas = [];       // linhas digitadas (null = Ctrl+D)
    var emitidos = 0;        // caracteres já mostrados (das tentativas anteriores)
    var total = 0;
    var semente = Math.floor(Math.random() * 2147483647);
    var relogio0 = Date.now();
    var stdinTexto = req.stdin === null || req.stdin === undefined ? null : String(req.stdin);
    var ecoados = 0;

    return new Promise(function (resolver) {
      function tentativa() {
        var produzidos = 0, acabou = false, lidas = 0, posStdin = 0;
        var fs = {};
        arqs.forEach(function (a) { if (!/\.kt$/i.test(a.nome)) fs[a.nome] = a.codigo; });
        var R;
        var ctx = {
          arquivos: fs,
          semente: function () { return semente; },
          agora: function () { return relogio0 + (Date.now() - relogio0); },
          escrever: function (t, s) {
            if (acabou || !s) return;
            var ini = produzidos; produzidos += s.length;
            if (produzidos <= emitidos) return;
            var parte = ini < emitidos ? s.slice(emitidos - ini) : s;
            emitidos = produzidos; total += parte.length;
            io.saida(t, parte);
            if (total > LIMITE) { acabou = true; if (R) R.parar(); if (io.limite) io.limite(); throw new R.Sinal("parado"); }
          },
          lerLinha: function () {
            if (stdinTexto !== null) {
              if (posStdin >= stdinTexto.length) return null;
              var f = stdinTexto.indexOf("\n", posStdin);
              var linha = f < 0 ? stdinTexto.slice(posStdin) : stdinTexto.slice(posStdin, f);
              var eco = f < 0 ? stdinTexto.slice(posStdin) : stdinTexto.slice(posStdin, f + 1);
              posStdin = f < 0 ? stdinTexto.length : f + 1;
              // o eco aparece no terminal como se a Ana tivesse digitado (só na 1ª vez)
              if (lidas >= ecoados) { ecoados++; if (io.eco) io.eco(eco + (f < 0 ? "\n" : "")); }
              lidas++;
              return linha.replace(/\r$/, "");
            }
            if (lidas < entradas.length) { var l = entradas[lidas]; if (l === null) return null; lidas++; return l; }
            throw new R.Sinal("entrada");
          },
          // o programa ficou parado para sempre (corrotina esperando algo que não vem, ou o tempo
          // virtual passou do limite): como no Kotlin real, o editor o para pelo limite de tempo
          limite: function () { if (!acabou && io.tempo) { acabou = true; io.tempo(); } },
          despejar: function () { if (io.despejar) io.despejar(); },
        };
        R = K.criarRuntime(ctx);
        var prog;
        try { prog = new Function("$R", comp.js)(R); }
        catch (e) { return fim(e, null); }
        function fim(e, p) {
          if (acabou) return;
          if (e instanceof R.Sinal && e.tipo === "entrada") {
            acabou = true; R.parar();
            Promise.resolve(io.pedirLinha()).then(function (l) { entradas.push(l === undefined ? null : l); tentativa(); });
            return;
          }
          acabou = true; R.parar();
          var res = { exit: 0, excecao: false, traceback: "", arquivos: null, ms: Date.now() - t0, kotlinc: comp.avisos || "" };
          if (e instanceof R.Sinal) {
            if (e.tipo === "exit") res.exit = e.v;
            else if (e.tipo === "parado") res.exit = 0;
          } else if (e) {
            var lan = null;
            try { lan = R.exc(e); } catch (x) { lan = null; }
            if (lan) {
              var texto = "Exception in thread \"main\" " + R.textoPilha(lan);
              acabou = false; try { ctx.escrever("err", texto); } catch (x) {} acabou = true;
              res.exit = 1; res.excecao = true; res.traceback = texto;
            } else if (e instanceof R.Ret || e instanceof R.Brk || e instanceof R.Cont) {
              res.exit = 0;
            } else {
              // erro interno do editor (bug): mostra o que der
              var msg = "Erro interno do editor do guia (não é do seu programa): " + (e && e.message ? e.message : String(e)) + "\n";
              acabou = false; try { ctx.escrever("err", msg); } catch (x) {} acabou = true;
              res.exit = 1; res.excecao = true; res.traceback = msg; res.interno = String(e && e.stack || e);
            }
          }
          res.arquivos = arquivosFinais(req, fs);
          resolver(res);
        }
        try {
          if (!prog.main) {
            acabou = false; ctx.escrever("err", "nenhum atributo de manifesto principal em main.jar\n"); acabou = true;
            resolver({ exit: 1, excecao: true, traceback: "nenhum atributo de manifesto principal em main.jar\n", arquivos: arquivosFinais(req, fs), ms: Date.now() - t0, kotlinc: comp.avisos || "" });
            return;
          }
          if (prog.mainInvalido) {
            // fun main() = runBlocking { …; launch { } }: o main devolve Job, e a JVM não o aceita como main
            var txtM = "Erro: o método main não é " + prog.classeMain + " na classe javafx.application.Application; defina o método main como:\n   public static void main(String[] args)\n";
            acabou = false; ctx.escrever("err", txtM); acabou = true;
            resolver({ exit: 1, excecao: true, traceback: txtM, arquivos: arquivosFinais(req, fs), ms: Date.now() - t0, kotlinc: comp.avisos || "" });
            return;
          }
          if (prog.ponte) { R.ponte = prog.classeMain + ".main(" + prog.arqMain + ")"; R.ponteNome = prog.classeMain + ".main"; }
          prog.init();
          var args = (req.args || []).slice();
          var rv = prog.nargs ? prog.main(R.arr(args, "String")) : prog.main();
          // suspend fun main(): roda como um runBlocking
          if (rv && typeof rv.next === "function" && typeof rv.throw === "function" && R.B.runBlocking) R.B.runBlocking(function () { return rv; });
          if (R.esperarCorrotinas) R.esperarCorrotinas();
          fim(null);
        } catch (e) {
          fim(e);
        }
      }
      tentativa();
    });
  }
  function arquivosFinais(req, fs) {
    var r = {};
    (req.conferir || []).forEach(function (n) { r[n] = fs && Object.prototype.hasOwnProperty.call(fs, n) ? fs[n] : null; });
    return r;
  }

  /* o protocolo do worker (o mesmo do Guia Dart): navegador (kotlin-worker.js) e Node (motor-node.mjs)
     recebe {op:"carregar"} {op:"executar", id, req} {op:"entrada", texto} {op:"eof"}
     manda  {ev:"pronto", info} {ev:"saida", id, partes:[{t,s}]} {ev:"eco", id, texto} {ev:"espera", id}
            {ev:"compilado", id} {ev:"limite", id} {ev:"tempo", id} {ev:"fim", id, res} {ev:"falha", id, msg}
     (t = "kc": mensagens do kotlinc; "out"/"err": o programa) */
  function servir(enviar, aoReceber) {
    var esperaLinha = null, fila = [], ultimo = 0, idAtual = 0, timerFila = null;
    function despejar() {
      if (timerFila) { clearTimeout(timerFila); timerFila = null; }
      if (!fila.length) return;
      var p = fila; fila = [];
      enviar({ ev: "saida", id: idAtual, partes: p });
      ultimo = Date.now();
    }
    aoReceber(function (m) {
      if (m.op === "carregar") { enviar({ ev: "pronto", info: { kotlin: K.VERSAO } }); return; }
      if (m.op === "entrada" || m.op === "eof") {
        if (esperaLinha) { var f = esperaLinha; esperaLinha = null; f(m.op === "eof" ? null : String(m.texto).replace(/\n$/, "")); }
        return;
      }
      if (m.op === "executar") {
        idAtual = m.id;
        var id = m.id;
        var io = {
          saida: function (t, s) {
            var u = fila[fila.length - 1];
            if (u && u.t === t) u.s += s; else fila.push({ t: t, s: s });
            if (Date.now() - ultimo > 40) despejar();
            else if (!timerFila) timerFila = setTimeout(despejar, 30);
          },
          compilado: function () { despejar(); enviar({ ev: "compilado", id: id }); },
          eco: function (s) { despejar(); enviar({ ev: "eco", id: id, texto: s }); },
          pedirLinha: function () { despejar(); enviar({ ev: "espera", id: id }); return new Promise(function (ok) { esperaLinha = ok; }); },
          limite: function () { despejar(); enviar({ ev: "limite", id: id }); },
          tempo: function () { despejar(); enviar({ ev: "tempo", id: id }); },
          despejar: despejar,
        };
        var r;
        try { r = executar(m.req, io); }
        catch (e) { despejar(); enviar({ ev: "falha", id: id, msg: String(e && e.stack || e) }); return; }
        r.then(function (res) { despejar(); enviar({ ev: "fim", id: id, res: res }); }, function (e) { despejar(); enviar({ ev: "falha", id: id, msg: String(e && e.stack || e) }); });
      }
    });
  }

  var exp = { executar: executar, servir: servir, VERSAO: K.VERSAO };
  if (typeof module === "object" && module.exports) module.exports = exp;
  else raiz.KotlinExecutar = exp;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));
