/* kotlin-worker.js — o Web Worker do editor do Guia Kotlin (assets/kotlinsim.js o cria).
   Carrega o compilador (lexer, parser, verificar, gerar*), a biblioteca (runtime-*) e o executor. */
"use strict";
var v = (self.location.search.match(/[?&]v=([^&]*)/) || [])[1] || "";
importScripts.apply(null, ["lexer.js", "parser.js", "verificar.js", "gerar.js", "gerar-cmd.js", "gerar-expr.js", "gerar-chamada.js",
  "runtime-base.js", "runtime-colecoes.js", "runtime-extra.js", "runtime-corrotinas.js", "motor.js", "executar.js"].map(function (f) { return f + "?v=" + v; }));
self.KotlinExecutar.servir(function (m) { self.postMessage(m); }, function (f) { self.onmessage = function (e) { f(e.data); }; });
