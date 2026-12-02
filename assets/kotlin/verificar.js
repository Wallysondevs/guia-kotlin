/* =====================================================================
   verificar.js — tipos estáticos (o pouco que o editor confere), nomes
   que exigem import, e a formatação dos erros no jeito do kotlinc 2.5:
     main.kt:2:13: error: unresolved reference 'idade'.
         println(idade)
                 ^^^^^
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});

  /* ---------- tipos ---------- */
  function T(n, args, nul) { return { n: n, args: args || [], nul: !!nul }; }
  K.T = T;
  var NUMERICOS = { Int: 1, Long: 1, Double: 1, Float: 1, Short: 1, Byte: 1, UInt: 1, ULong: 1 };
  K.NUMERICOS = NUMERICOS;
  var PRIMITIVOS = { Int: 1, Long: 1, Double: 1, Float: 1, Short: 1, Byte: 1, Boolean: 1, Char: 1, String: 1, Unit: 1, UInt: 1, ULong: 1 };
  K.PRIMITIVOS = PRIMITIVOS;
  // aliases de nomes qualificados
  var ALIAS = { "kotlin.Int": "Int", "kotlin.String": "String", "kotlin.collections.List": "List", "kotlin.collections.MutableList": "MutableList", "java.io.File": "File", "kotlin.random.Random": "Random", "Map.Entry": "Map.Entry", "kotlin.Any": "Any" };
  function nomeT(t) {
    if (!t) return "?";
    if (t.fn) {
      return (t.fn.susp ? "suspend " : "") + (t.fn.recv ? nomeT(t.fn.recv) + "." : "") + "(" + t.fn.params.map(nomeT).join(", ") + ") -> " + nomeT(t.fn.ret) + (t.nul ? "?" : "");
    }
    var n = ALIAS[t.n] || t.n;
    return n + (t.args && t.args.length ? "<" + t.args.map(function (a) { return a.n === "*" ? "*" : (a.vari ? a.vari + " " : "") + nomeT(a); }).join(", ") + ">" : "") + (t.nul ? "?" : "");
  }
  K.nomeT = nomeT;
  function semNul(t) { return t && t.nul ? Object.assign({}, t, { nul: false }) : t; }
  K.semNul = semNul;
  function comNul(t) { return t && !t.nul ? Object.assign({}, t, { nul: true }) : t; }
  K.comNul = comNul;

  // a é atribuível a b? (só responde "não" quando tem certeza; null = não sei)
  function atribuivel(de, para, classes) {
    if (!de || !para) return true;
    if (para.n === "Any" || para.n === "*" ) return !(de.nul && !para.nul) || de.n === "Nothing";
    if (de.n === "Nothing") return true;
    if (de.n === "Null") return !!para.nul || para.n.length === 1;
    if (de.nul && !para.nul && PRIMITIVOS[para.n]) return false;
    var a = ALIAS[de.n] || de.n, b = ALIAS[para.n] || para.n;
    if (para.fn || de.fn) return true;
    if (a === b) return true;
    // só compara tipos que o editor conhece bem
    if (PRIMITIVOS[a] && PRIMITIVOS[b]) return false;
    if (PRIMITIVOS[a] && (b === "List" || b === "MutableList" || b === "Map" || b === "Set" || b === "Array")) return false;
    if (/^(List|MutableList|ArrayList|Set|MutableSet|Map|MutableMap|HashMap|Array|IntArray|DoubleArray|LongArray|CharArray|BooleanArray)$/.test(a) && PRIMITIVOS[b]) return false;
    if (/^(IntArray|DoubleArray|LongArray|CharArray|BooleanArray)$/.test(b) && /^(Array|List|MutableList)$/.test(a)) return false;
    if (/^(Array)$/.test(b) && /^(List|MutableList|Set|IntArray|DoubleArray)$/.test(a)) return false;
    if (b === "Number" && PRIMITIVOS[a]) return !!NUMERICOS[a];
    if (b === "Comparable" || b === "CharSequence") return a === "String" || !!NUMERICOS[a] || a === "Char" || !PRIMITIVOS[a];
    if (classes) {
      var ca = classes[a], cb = classes[b];
      if (ca && PRIMITIVOS[b]) return false;
      if (cb && PRIMITIVOS[a]) return false;
      if (ca && cb) return K.subtipo(ca, b);
    }
    return true;
  }
  K.atribuivel = atribuivel;
  // o tipo de um parâmetro vararg dentro da função: IntArray, DoubleArray… ou Array<out T>
  K.tipoVararg = function (tp) {
    var P = { Int: "IntArray", Double: "DoubleArray", Long: "LongArray", Char: "CharArray", Boolean: "BooleanArray", Float: "FloatArray", Short: "ShortArray", Byte: "ByteArray" };
    if (tp && !tp.nul && P[tp.n]) return T(P[tp.n]);
    return T("Array", [tp ? Object.assign({}, tp, { vari: "out" }) : T("Any")]);
  };

  /* ---------- nomes que exigem import (o kotlinc diz unresolved reference) ---------- */
  var IMPORTS = {
    sqrt: "kotlin.math", pow: "kotlin.math", abs: "kotlin.math", PI: "kotlin.math", E: "kotlin.math", round: "kotlin.math", floor: "kotlin.math", ceil: "kotlin.math",
    sin: "kotlin.math", cos: "kotlin.math", tan: "kotlin.math", asin: "kotlin.math", acos: "kotlin.math", atan: "kotlin.math", atan2: "kotlin.math", ln: "kotlin.math", log10: "kotlin.math", log2: "kotlin.math", log: "kotlin.math", exp: "kotlin.math",
    hypot: "kotlin.math", cbrt: "kotlin.math", sign: "kotlin.math", truncate: "kotlin.math", roundToInt: "kotlin.math", roundToLong: "kotlin.math", absoluteValue: "kotlin.math", max: "kotlin.math", min: "kotlin.math",
    Random: "kotlin.random", nextInt: null,
    File: "java.io", FileNotFoundException: "java.io", IOException: "java.io", BufferedReader: "java.io",
    exitProcess: "kotlin.system", measureTimeMillis: "kotlin.system", measureNanoTime: "kotlin.system",
    Delegates: "kotlin.properties", ReadOnlyProperty: "kotlin.properties", ReadWriteProperty: "kotlin.properties",
    KProperty: "kotlin.reflect",
    runBlocking: "kotlinx.coroutines", launch: "kotlinx.coroutines", async: "kotlinx.coroutines", delay: "kotlinx.coroutines", coroutineScope: "kotlinx.coroutines", withContext: "kotlinx.coroutines", Dispatchers: "kotlinx.coroutines",
    Job: "kotlinx.coroutines", Deferred: "kotlinx.coroutines", withTimeout: "kotlinx.coroutines", withTimeoutOrNull: "kotlinx.coroutines", TimeoutCancellationException: "kotlinx.coroutines", CancellationException: "kotlinx.coroutines",
    supervisorScope: "kotlinx.coroutines", yield: null, awaitAll: "kotlinx.coroutines", joinAll: "kotlinx.coroutines", CoroutineScope: "kotlinx.coroutines", GlobalScope: "kotlinx.coroutines", isActive: "kotlinx.coroutines", ensureActive: "kotlinx.coroutines", SupervisorJob: "kotlinx.coroutines", CoroutineExceptionHandler: "kotlinx.coroutines", Channel: "kotlinx.coroutines.channels",
    flow: "kotlinx.coroutines.flow", flowOf: "kotlinx.coroutines.flow", asFlow: "kotlinx.coroutines.flow", Flow: "kotlinx.coroutines.flow", collect: null, MutableStateFlow: "kotlinx.coroutines.flow", StateFlow: "kotlinx.coroutines.flow", toList: null,
    Base64: "kotlin.io.encoding", LocalDate: "java.time", LocalDateTime: "java.time", LocalTime: "java.time", Duration: "java.time", DateTimeFormatter: "java.time.format", ChronoUnit: "java.time.temporal",
    Locale: "java.util", Scanner: "java.util", LinkedList: "java.util", Vector: "java.util", TreeMap: "java.util", TreeSet: "java.util", BigDecimal: "java.math", BigInteger: "java.math", RoundingMode: "java.math", thread: "kotlin.concurrent", AtomicInteger: "java.util.concurrent.atomic",
  };
  IMPORTS = Object.assign(Object.create(null), IMPORTS);
  K.IMPORTS = IMPORTS;
  function importado(nome, imports) {
    var pac = Object.prototype.hasOwnProperty.call(IMPORTS, nome) ? IMPORTS[nome] : null;
    if (!pac) return true;
    return imports.some(function (im) {
      var full = im.partes.join(".");
      if (im.tudo) return full === pac || (pac.indexOf(full + ".") === 0 && false);
      if (im.alias) return im.alias === nome;
      return full === pac + "." + nome || (im.partes[im.partes.length - 1] === nome && full.indexOf(pac) === 0);
    });
  }
  K.importado = importado;

  /* ---------- formatação dos erros ---------- */
  function linhaCol(src, p) {
    var l = 1, ini = 0;
    for (var i = 0; i < p && i < src.length; i++) if (src.charCodeAt(i) === 10) { l++; ini = i + 1; }
    return { l: l, c: p - ini + 1, ini: ini };
  }
  K.linhaCol = linhaCol;
  // e: {msg, p, f, arq, sev}
  function formatarDiag(e, fontes) {
    var src = fontes[e.arq] || "";
    var lc = linhaCol(src, e.p);
    var fimLinha = src.indexOf("\n", lc.ini); if (fimLinha < 0) fimLinha = src.length;
    var linha = src.slice(lc.ini, fimLinha).replace(/\r$/, "");
    var f = Math.min(e.f === undefined ? e.p + 1 : e.f, fimLinha);
    var n = Math.max(1, f - e.p);
    var r = e.arq + ":" + lc.l + ":" + lc.c + ": " + (e.sev || "error") + ": " + e.msg + "\n";
    // como o kotlinc: a linha do código e o ^^^ embaixo (tabs viram espaço na régua)
    var antes = linha.slice(0, lc.c - 1).replace(/[^\t]/g, " ");
    if (e.p >= src.length && !linha) { r += "\n^\n"; return r; }
    r += linha + "\n" + antes + "^".repeat(Math.min(n, Math.max(1, linha.length - (lc.c - 1)))) + "\n";
    return r;
  }
  K.formatarDiag = formatarDiag;

  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));
