/* =====================================================================
   runtime-base.js — o núcleo da biblioteca do Kotlin do editor:
   números (Int 32 bits, Long BigInt, Double/Float com o toString do
   Java), Char, String, toString/equals/hashCode, exceções do Java com
   os nomes e mensagens reais, pilha (stack trace), classes, objetos,
   enums, data classes, delegados, entrada e saída (println, readln),
   String.format com o Locale pt_BR.
   Outros arquivos (runtime-*.js) acrescentam métodos com K.instalar(f).
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});
  K.instaladores = K.instaladores || [];
  K.instalar = function (f) { K.instaladores.push(f); };
  // nomes globais (o gerador precisa saber o que existe)
  K.GLOBAIS = K.GLOBAIS || [];
  K.CONST_GLOBAIS = K.CONST_GLOBAIS || {};
  K.OBJ_GLOBAIS = K.OBJ_GLOBAIS || {};
  K.globais = function (lista) { lista.split(/\s+/).forEach(function (n) { if (n && K.GLOBAIS.indexOf(n) < 0) K.GLOBAIS.push(n); }); };
  K.PACOTES_EXC = {
      Throwable: "java.lang", Exception: "java.lang", RuntimeException: "java.lang", Error: "java.lang", ArithmeticException: "java.lang", IllegalArgumentException: "java.lang",
      IllegalStateException: "java.lang", NumberFormatException: "java.lang", IndexOutOfBoundsException: "java.lang", ArrayIndexOutOfBoundsException: "java.lang",
      StringIndexOutOfBoundsException: "java.lang", NullPointerException: "java.lang", ClassCastException: "java.lang", UnsupportedOperationException: "java.lang",
      StackOverflowError: "java.lang", OutOfMemoryError: "java.lang", AssertionError: "java.lang", InterruptedException: "java.lang", NegativeArraySizeException: "java.lang", CloneNotSupportedException: "java.lang",
      NoSuchElementException: "java.util", ConcurrentModificationException: "java.util", InputMismatchException: "java.util", EmptyStackException: "java.util",
      IOException: "java.io", FileNotFoundException: "java.io", UncheckedIOException: "java.io", EOFException: "java.io",
      UninitializedPropertyAccessException: "kotlin", NotImplementedError: "kotlin", NoWhenBranchMatchedException: "kotlin", KotlinNullPointerException: "kotlin", ReadAfterEOFException: "kotlin.io",
      CancellationException: "java.util.concurrent", TimeoutCancellationException: "kotlinx.coroutines", DateTimeException: "java.time", DateTimeParseException: "java.time.format", ArithmeticExceptionX: "java.lang",
      NoSuchFileException: "java.nio.file", FileAlreadyExistsException: "kotlin.io", JobCancellationException: "kotlinx.coroutines", ClosedReceiveChannelException: "kotlinx.coroutines.channels"
    };
  K.globais("Scanner LinkedList");
  K.globais("println print readln readlnOrNull readLine require check requireNotNull checkNotNull error TODO assert exitProcess repeat maxOf minOf run with lazy Pair Triple Char IntRange LongRange CharRange");
  K.CONST_GLOBAIS.Unit = "Unit";
  K.globais(Object.keys(K.PACOTES_EXC).join(" "));

  /* ---------- valores ---------- */
  function D(v) { this.v = v; }            // Double
  function F(v) { this.v = v; }            // Float
  function Ch(c) { this.c = c; }           // Char
  function Unit() {}
  K.D = D; K.F = F; K.Ch = Ch;
  var CHARS = [];
  function ch(c) { var x = CHARS[c]; if (!x) x = CHARS[c] = new Ch(c); return x; }
  K.ch = ch;

  /* ---------- toString do Java para Double e Float ---------- */
  function digitosJs(x) {
    // "1.2345e-7" → {d: "12345", e: -7} (d sem zeros à esquerda; x > 0 e finito)
    var s = x.toExponential();
    var m = /^(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(s);
    var d = m[1] + (m[2] || ""), e = parseInt(m[3], 10);
    return { d: d.replace(/0+$/, "") || "0", e: e };
  }
  function formatoJava(neg, d, e) {
    // d: dígitos significativos, e: expoente do 1º dígito (x = 0.d × 10^(e+1))
    var r;
    if (e >= -3 && e < 7) {
      if (e >= 0) {
        var inteira = d.slice(0, e + 1); while (inteira.length < e + 1) inteira += "0";
        var frac = d.slice(e + 1) || "0";
        r = inteira + "." + frac;
      } else {
        r = "0." + "0".repeat(-e - 1) + d;
      }
    } else {
      r = d.charAt(0) + "." + (d.slice(1) || "0") + "E" + e;
    }
    return (neg ? "-" : "") + r;
  }
  function doubleStr(x) {
    if (x !== x) return "NaN";
    if (x === 5e-324) return "4.9E-324";
    if (x === -5e-324) return "-4.9E-324";
    if (x === Infinity) return "Infinity";
    if (x === -Infinity) return "-Infinity";
    if (x === 0) return Object.is(x, -0) ? "-0.0" : "0.0";
    var neg = x < 0; if (neg) x = -x;
    var g = digitosJs(x);
    return formatoJava(neg, g.d, g.e);
  }
  K.doubleStr = doubleStr;
  function floatStr(x) {
    if (x !== x) return "NaN";
    if (x === Infinity) return "Infinity";
    if (x === -Infinity) return "-Infinity";
    if (x === 0) return Object.is(x, -0) ? "-0.0" : "0.0";
    var neg = x < 0; if (neg) x = -x;
    var s = null;
    for (var p = 1; p <= 9; p++) { var t = x.toPrecision(p); if (Math.fround(parseFloat(t)) === x) { s = t; break; } }
    var g = digitosJs(parseFloat(s));
    return formatoJava(neg, g.d, g.e);
  }
  K.floatStr = floatStr;

  /* ---------- hash do Java ---------- */
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0; return h; }
  var bufD = new DataView(new ArrayBuffer(8));
  function hashDouble(x) {
    if (x !== x) { bufD.setUint32(0, 0x7ff80000); bufD.setUint32(4, 0); } else bufD.setFloat64(0, x === 0 && !Object.is(x, -0) ? 0 : x);
    return (bufD.getUint32(0) ^ bufD.getUint32(4)) | 0;
  }
  function hashLong(v) { var u = BigInt.asUintN(64, v); return Number(BigInt.asIntN(32, u ^ (u >> 32n))); }
  K.hashStr = hashStr;

  /* =====================================================================
     criarRuntime(ctx): um runtime novo por execução
     ctx: { escrever(t, s), lerLinha() → string|null, arquivos, semente(), agora(), arquivo }
     ===================================================================== */
  K.criarRuntime = function (ctx) {
    var R = {};
    var B = R.B = {};          // funções globais (println, listOf…)
    var KC = R.K = {};         // classes do runtime por nome (Exception, StringBuilder…)
    R.D = function (v) { return new D(v); };
    R.F = function (v) { return new F(Math.fround(v)); };
    R.ch = ch; R.DC = D; R.FC = F; R.ChC = Ch;
    R.Unit = new Unit();
    R.ctx = ctx;

    /* ---------- sinais internos ---------- */
    function Sinal(tipo, v) { this.tipo = tipo; this.v = v; }
    R.Sinal = Sinal;
    R.Ret = function (id, v) { this.id = id; this.v = v; };
    R.Brk = function (id) { this.id = id; };
    R.Cont = function (id) { this.id = id; };
    var parado = false;
    R.parar = function () { parado = true; };
    var passos = 0;
    R.passo = function () { if (++passos > 200000) { passos = 0; if (parado) throw new Sinal("parado"); if (ctx.verificar) ctx.verificar(); } };

    /* ---------- pilha (stack trace) ---------- */
    var pilha = [];
    R.pilha = pilha;
    R.ent = function (n, arq) {
      if (parado) throw new Sinal("parado");
      var f = { n: n, a: arq, l: 0 };
      pilha.push(f);
      if (pilha.length > 2600) { pilha.pop(); var e = novaExc("StackOverflowError", null); pilha.length = 0; throw e; }
      return f;
    };
    R.sai = function (f) { var i = pilha.length - 1; if (pilha[i] === f) pilha.length = i; else { var k = pilha.lastIndexOf(f); if (k >= 0) pilha.length = k; } };
    function fotoPilha() {
      if (R.coFoto) { var rc = R.coFoto(); if (rc) return rc; }
      var r = [];
      for (var i = pilha.length - 1; i >= 0; i--) r.push({ n: pilha[i].n, a: pilha[i].a, l: pilha[i].l });
      return r;
    }
    R.fotoPilha = fotoPilha;

    /* ---------- classes ---------- */
    function KObj() {}
    KObj.prototype.$i = function () {};
    KObj.prototype.$ini = function () {};
    KObj.prototype.$corpo = function () {};
    KObj.prototype.$tipos = { Any: true };
    KObj.prototype.$nome = "Any";
    R.KObj = KObj;
    var idHash = 0x1b6d3586, semHash = 1;
    function hashIdent(o) {
      if (!o.$hash) { semHash = (Math.imul(semHash, 1103515245) + 12345) | 0; o.$hash = ((idHash ^ (semHash >>> 1)) & 0x7fffffff) || 1; idHash = (idHash + 0x2f3a5c1) & 0x7fffffff; }
      return o.$hash;
    }
    R.hashIdent = hashIdent;
    KObj.prototype.m_toString = function () { return nomeJava(this) + "@" + (hashIdent(this) >>> 0).toString(16); };
    KObj.prototype.m_hashCode = function () { return hashIdent(this); };
    KObj.prototype.m_equals = function (o) { return this === o; };
    function nomeJava(o) { return o.$nomeJava || o.$nome; }
    // classe(C, Base, nome, supertipos, interfaces, opções)
    R.classe = function (C, Base, nome, sups, ifaces, op) {
      if (Base) { C.prototype = Object.create(Base.prototype); }
      else { C.prototype = Object.create(KObj.prototype); }
      C.prototype.constructor = C;
      var tipos = Object.create(Base ? Base.prototype.$tipos : KObj.prototype.$tipos);
      sups.forEach(function (s) { tipos[s] = true; });
      (ifaces || []).forEach(function (I) { for (var k in I.prototype.$tipos) tipos[k] = true; });
      tipos.Any = true;
      C.prototype.$tipos = tipos;
      C.prototype.$nome = nome;
      C.prototype.$nomeJava = (op && op.pac ? op.pac + "." : "") + nome.replace(/\./g, "$");
      C.$op = op || {};
      C.$nome = nome;
      // métodos padrão das interfaces (se a classe/base não tem)
      (ifaces || []).forEach(function (I) {
        Object.getOwnPropertyNames(I.prototype).forEach(function (k) {
          if (k === "constructor" || k === "$tipos" || k === "$nome" || k === "$nomeJava") return;
          var temNaBase = false;
          for (var p = C.prototype; p && p !== KObj.prototype && p !== Object.prototype; p = Object.getPrototypeOf(p)) if (Object.prototype.hasOwnProperty.call(p, k)) { temNaBase = true; break; }
          if (!temNaBase) Object.defineProperty(C.prototype, k, Object.getOwnPropertyDescriptor(I.prototype, k));
        });
      });
      if (op && op.kind === "interface") { C.prototype.$ini = undefined; }
      return C;
    };
    R.refClasse = function (C) { return { $refClasse: C }; };
    R.delegarInterface = function (o, alvo, I, nomesI) {
      // class X(b: B) : I by b — os métodos de I que X não define vão para b
      var nomes = nomesI ? nomesI.slice() : [];
      if (I && !nomesI) { for (var p = I.prototype; p && p !== KObj.prototype; p = Object.getPrototypeOf(p)) Object.getOwnPropertyNames(p).forEach(function (k) { if (/^[mp]_/.test(k)) nomes.push(k); }); }
      for (var q = Object.getPrototypeOf(alvo); q && q !== KObj.prototype && q !== Object.prototype; q = Object.getPrototypeOf(q)) Object.getOwnPropertyNames(q).forEach(function (k) { if (/^[mp]_/.test(k) && nomes.indexOf(k) < 0 && (!I || false)) nomes.push(k); });
      nomes.forEach(function (k) {
        var proprio = false;
        for (var p = Object.getPrototypeOf(o); p && p !== KObj.prototype; p = Object.getPrototypeOf(p)) { if (Object.prototype.hasOwnProperty.call(p, k) && !(I && Object.prototype.hasOwnProperty.call(I.prototype, k) && p === I.prototype)) { var d = Object.getOwnPropertyDescriptor(p, k); if (d && (d.get || (typeof d.value === "function" && !(I && I.prototype[k] === d.value)))) { proprio = true; break; } } }
        if (proprio) return;
        if (k.charAt(0) === "m") Object.defineProperty(o, k, { value: function () { return alvo[k].apply(alvo, arguments); }, configurable: true, writable: true });
        else Object.defineProperty(o, k, { get: function () { return alvo[k]; }, set: function (v) { alvo[k] = v; }, configurable: true });
      });
    };
    // despacho de overloads: [fn, obrigatórios, máximo, tipos]
    R.despachar = function (casos, self, args) {
      var n = args.length;
      while (n > 0 && args[n - 1] === undefined) n--;
      var cand = casos.filter(function (c) { return n >= c[1] && n <= c[2]; });
      if (cand.length > 1) {
        var c2 = cand.filter(function (c) { for (var i = 0; i < n; i++) { var t = c[3][i]; if (t && !R.is(args[i], t.replace(/[?]$/, "").replace(/<.*>/, ""), /\?$/.test(t))) return false; } return true; });
        if (c2.length) cand = c2;
        // o candidato que não usa valores padrão ganha
        var c3 = cand.filter(function (c) { return c[2] === n; });
        if (c3.length) cand = c3;
      }
      var f = (cand[0] || casos[0])[0];
      return f.apply(self, Array.prototype.slice.call(args, 0, Math.max(n, 0)));
    };
    R.despacharCtor = function (o, casos, args, P) {
      var n = args.length;
      while (n > 0 && args[n - 1] === undefined) n--;
      var cand = casos.filter(function (c) { return n >= c[1] && n <= c[2]; });
      if (cand.length > 1) {
        var c2 = cand.filter(function (c) { for (var i = 0; i < n; i++) { var t = c[3][i]; if (t && !R.is(args[i], t.replace(/[?]$/, "").replace(/<.*>/, ""), /\?$/.test(t))) return false; } return true; });
        if (c2.length) cand = c2;
        var c3 = cand.filter(function (c) { return c[2] === n; });
        if (c3.length) cand = c3;
      }
      return (P || o)[(cand[0] || casos[0])[0]].apply(o, Array.prototype.slice.call(args, 0, n));
    };
    // data class
    R.dataClass = function (C, nome, props) {
      var P = C.prototype;
      if (!Object.prototype.hasOwnProperty.call(P, "m_toString")) P.m_toString = function () { var o = this; return nome + "(" + props.map(function (p) { return p + "=" + R.str(o["p_" + p]); }).join(", ") + ")"; };
      if (!Object.prototype.hasOwnProperty.call(P, "m_equals")) P.m_equals = function (x) { if (x === this) return true; if (!x || x.constructor !== this.constructor) return false; var o = this; return props.every(function (p) { return R.eq(o["p_" + p], x["p_" + p]); }); };
      if (!Object.prototype.hasOwnProperty.call(P, "m_hashCode")) P.m_hashCode = function () { var o = this, h = 0; props.forEach(function (p, i) { h = i ? (Math.imul(h, 31) + R.hash(o["p_" + p])) | 0 : R.hash(o["p_" + p]); }); return h; };
      P.m_copy = function () {
        var o = this, a = arguments;
        var vals = props.map(function (p, i) { return a[i] !== undefined ? a[i] : o["p_" + p]; });
        var n = new C(); n.$ini.apply(n, vals); return n;
      };
      P.m_copy.$p = props;
      props.forEach(function (p, i) { P["m_component" + (i + 1)] = function () { return this["p_" + p]; }; });
      C.$data = props;
    };
    // enum
    function KEnum() {}
    R.classe(KEnum, null, "Enum", ["Enum", "Comparable"], [], {});
    KEnum.prototype.m_toString = function () { return this.$en; };
    KEnum.prototype.m_compareTo = function (o) { return this.$ord - o.$ord; };
    KEnum.prototype.m_hashCode = function () { return hashIdent(this); };
    Object.defineProperty(KEnum.prototype, "p_name", { get: function () { return this.$en; } });
    Object.defineProperty(KEnum.prototype, "p_ordinal", { get: function () { return this.$ord; } });
    R.KEnum = KEnum;
    R.entradaEnum = function (lista, C, nome, ord, args) {
      var o = new C(); o.$en = nome; o.$ord = ord;
      lista.push(o);
      o.$ini.apply(o, args);
      return o;
    };
    R.enumValueOf = function (lista, s, nomeEnum) {
      for (var i = 0; i < lista.length; i++) if (lista[i].$en === s) return lista[i];
      var e = novaExc("IllegalArgumentException", "No enum constant " + nomeEnum + "." + s);
      e.$pilha.unshift({ n: nomeEnum.replace(/\./g, "$") + ".valueOf", a: e.$pilha.length ? e.$pilha[0].a : "main.kt", l: 0 });
      e.$nativos = ["java.base/java.lang.Enum.valueOf(Enum.java:293)"];
      throw e;
    };
    R.arrEnum = function (lista) { return R.arr(lista.slice(), lista.length ? lista[0].$nome : "Object"); };
    R.lista = function (a) { var r = a.slice(); r.$imut = true; return r; };
    R.semRamo = function () { throw novaExc("NoWhenBranchMatchedException", null); };

    /* ---------- exceções ---------- */
    var PACOTES = K.PACOTES_EXC;
    var BASES_EXC = {
      Exception: "Throwable", Error: "Throwable", RuntimeException: "Exception", ArithmeticException: "RuntimeException", IllegalArgumentException: "RuntimeException", IllegalStateException: "RuntimeException",
      NumberFormatException: "IllegalArgumentException", IndexOutOfBoundsException: "RuntimeException", ArrayIndexOutOfBoundsException: "IndexOutOfBoundsException", StringIndexOutOfBoundsException: "IndexOutOfBoundsException",
      NullPointerException: "RuntimeException", ClassCastException: "RuntimeException", UnsupportedOperationException: "RuntimeException", StackOverflowError: "Error", OutOfMemoryError: "Error", AssertionError: "Error",
      InterruptedException: "Exception", NegativeArraySizeException: "RuntimeException", CloneNotSupportedException: "Exception", NoSuchElementException: "RuntimeException", ConcurrentModificationException: "RuntimeException",
      InputMismatchException: "NoSuchElementException", EmptyStackException: "RuntimeException", IOException: "Exception", FileNotFoundException: "IOException", UncheckedIOException: "RuntimeException", EOFException: "IOException",
      UninitializedPropertyAccessException: "RuntimeException", NotImplementedError: "Error", NoWhenBranchMatchedException: "RuntimeException", KotlinNullPointerException: "NullPointerException",
      ReadAfterEOFException: "RuntimeException", CancellationException: "IllegalStateException", TimeoutCancellationException: "CancellationException", JobCancellationException: "CancellationException", DateTimeException: "RuntimeException", DateTimeParseException: "DateTimeException",
      NoSuchFileException: "IOException", FileAlreadyExistsException: "IOException", ClosedReceiveChannelException: "IllegalStateException"
    };
    function Throwable() {}
    R.classe(Throwable, null, "Throwable", ["Throwable"], [], {});
    Throwable.prototype.$nomeJava = "java.lang.Throwable";
    Throwable.prototype.$i = function (msg, causa) {
      if (msg !== undefined && msg !== null && typeof msg === "object" && msg instanceof Throwable && causa === undefined) { causa = msg; msg = R.str(msg); }
      this.p_message = msg === undefined ? null : msg;
      this.p_cause = causa === undefined ? null : causa;
      var f = fotoPilha();
      // tira os construtores (<init>) da própria exceção
      while (f.length && /\.<init>$/.test(f[0].n) && this instanceof Throwable && isThrowableNome(f[0].n.replace(/\.<init>$/, ""))) f.shift();
      this.$pilha = f;
      this.$nativos = [];
    };
    function isThrowableNome(n) { var C = classesUsuarioExc[n]; return !!C; }
    var classesUsuarioExc = {};
    Throwable.prototype.$ini = Throwable.prototype.$i;
    Throwable.prototype.m_toString = function () { var m = this.$msgLocal !== undefined ? this.$msgLocal : R.gp(this, "message"); return nomeJava(this) + (m !== null && m !== undefined ? ": " + R.str(m) : ""); };
    Object.defineProperty(Throwable.prototype, "p_localizedMessage", { get: function () { return this.p_message; } });
    Object.defineProperty(Throwable.prototype, "p_stackTrace", { get: function () { return R.arr(this.$pilha.map(function (x) { return x.n; }), "StackTraceElement"); } });
    Throwable.prototype.m_printStackTrace = function () { ctx.escrever("err", R.textoPilha(this)); return R.Unit; };
    Throwable.prototype.m_addSuppressed = function () { return R.Unit; };
    KC.Throwable = Throwable;
    function classeExc(nome) {
      if (KC[nome]) return KC[nome];
      var base = BASES_EXC[nome] ? classeExc(BASES_EXC[nome]) : Throwable;
      var C = function () {};
      R.classe(C, base, nome, [nome], [], {});
      C.prototype.$nomeJava = (PACOTES[nome] ? PACOTES[nome] + "." : "") + nome;
      KC[nome] = C;
      return C;
    }
    Object.keys(PACOTES).forEach(classeExc);
    R.classeRt = function (n) {
      if (KC[n]) {
        return KC[n];
      }
      if (/Exception$|Error$/.test(n)) return classeExc(n);
      return KObj;
    };
    // classe do usuário que herda de exceção: registra para tirar o <init> da pilha
    var classeOrig = R.classe;
    R.classe = function (C, Base, nome, sups, ifaces, op) {
      var r = classeOrig(C, Base, nome, sups, ifaces, op);
      if (Base && Base.prototype instanceof Throwable || Base === Throwable) { classesUsuarioExc[(op && op.pac ? op.pac + "." : "") + nome.replace(/\./g, "$")] = C; C.prototype.$nomeJava = (op && op.pac ? op.pac + "." : "") + nome.replace(/\./g, "$"); }
      return r;
    };
    function novaExc(nome, msg, causa) {
      var C = classeExc(nome);
      var o = new C(); o.$i(msg === undefined ? null : msg, causa);
      return o;
    }
    R.novaExc = novaExc;
    R.Throwable = Throwable;
    R.lancavel = function (v) {
      if (v instanceof Throwable) return v;
      if (v === null) return novaExc("NullPointerException", null);
      return v;
    };
    R.lancar = function (v) { throw R.lancavel(v); };
    // erro do JavaScript → exceção do Kotlin
    R.exc = function (e) {
      if (e instanceof Throwable) return e;
      if (e instanceof Sinal || e instanceof R.Ret || e instanceof R.Brk || e instanceof R.Cont) throw e;
      if (e instanceof RangeError && /call stack/i.test(e.message)) { var so = novaExc("StackOverflowError", null); return so; }
      throw e;
    };
    R.nativos = function (e, linhas) { e.$nativos = linhas; return e; };
    R.textoPilha = function (e, prefixo) {
      var s = (prefixo || "") + R.str(e) + "\n";
      var fs = e.$pilha || [];
      (e.$nativos || []).forEach(function (l) { s += "\tat " + l + "\n"; });
      var lim = fs.length > 1024 ? 1024 : fs.length;
      for (var i = 0; i < lim; i++) {
        var f = fs[i];
        s += "\tat " + f.n + "(" + f.a.replace(/^.*\//, "") + (f.l ? ":" + f.l : "") + ")\n";
      }
      if (R.ponte && fs.length && fs.length <= 1024 && fs[fs.length - 1].n === R.ponteNome) s += "\tat " + R.ponte + "\n";
      // causas, como o Java: os quadros em comum com a de fora viram "... N more"
      var c = e.p_cause, fora = fs, vistos = [e];
      while (c && vistos.indexOf(c) < 0) {
        vistos.push(c);
        s += "Caused by: " + R.str(c) + "\n";
        var cf = c.$pilha || [];
        (c.$nativos || []).forEach(function (l) { s += "\tat " + l + "\n"; });
        var m = cf.length - 1, n = fora.length - 1;
        while (m >= 0 && n >= 0 && cf[m].n === fora[n].n && cf[m].a === fora[n].a && cf[m].l === fora[n].l) { m--; n--; }
        for (var k = 0; k <= m; k++) s += "\tat " + cf[k].n + "(" + cf[k].a.replace(/^.*\//, "") + (cf[k].l ? ":" + cf[k].l : "") + ")\n";
        if (cf.length - 1 - m > 0) s += "\t... " + (cf.length - 1 - m) + " more\n";
        fora = cf; c = c.p_cause;
      }
      return s;
    };
    R.lateinit = function (n, getter, arq, linha) {
      var e = novaExc("UninitializedPropertyAccessException", "lateinit property " + n + " has not been initialized");
      if (getter) e.$pilha.unshift({ n: getter, a: arq, l: linha });
      throw e;
    };
    R.aLong = function (v) { return typeof v === "number" ? BigInt(v) : v; };
    R.naoNuloPlat = function (v, oque) { if (v === null || v === undefined) throw novaExc("NullPointerException", oque + " must not be null"); return v; };
    R.nn = function (v) { if (v === null || v === undefined) throw novaExc("NullPointerException", null); return v; };
    R.passoInvalido = function (p) { throw novaExc("IllegalArgumentException", "Step must be positive, was: " + p + "."); };

    /* ---------- tipos em tempo de execução ---------- */
    function tipoV(v) {
      if (v === null || v === undefined) return "Null";
      switch (typeof v) {
        case "number": return "Int";
        case "string": return "String";
        case "boolean": return "Boolean";
        case "bigint": return "Long";
        case "function": return "Function";
      }
      if (v instanceof D) return "Double";
      if (v instanceof Ch) return "Char";
      if (v instanceof F) return "Float";
      if (Array.isArray(v)) return "List";
      if (v instanceof Unit) return "Unit";
      if (v.$kind) return v.$kind;
      return "Obj";
    }
    R.tipoV = tipoV;
    var NUMS = { Int: 1, Long: 1, Double: 1, Float: 1 };
    var GRUPOS = {
      Number: function (t) { return !!NUMS[t]; },
      Comparable: function (t, v) { return !!NUMS[t] || t === "String" || t === "Char" || t === "Boolean" || (t === "Obj" && v.$tipos && v.$tipos.Comparable); },
      CharSequence: function (t, v) { return t === "String" || (t === "Obj" && v.$tipos && v.$tipos.CharSequence); },
      Any: function () { return true; },
      List: function (t) { return t === "List"; }, MutableList: function (t) { return t === "List"; }, ArrayList: function (t) { return t === "List"; },
      Collection: function (t) { return t === "List" || t === "Set"; }, Iterable: function (t) { return t === "List" || t === "Set" || t === "Range"; }, MutableCollection: function (t) { return t === "List" || t === "Set"; },
      Set: function (t) { return t === "Set"; }, MutableSet: function (t) { return t === "Set"; }, HashSet: function (t) { return t === "Set"; }, LinkedHashSet: function (t) { return t === "Set"; },
      Map: function (t) { return t === "Map"; }, MutableMap: function (t) { return t === "Map"; }, HashMap: function (t) { return t === "Map"; }, LinkedHashMap: function (t) { return t === "Map"; },
      Array: function (t, v) { return t === "Array" && !v.$prim; }, IntArray: function (t, v) { return t === "Array" && v.$prim === "I"; }, DoubleArray: function (t, v) { return t === "Array" && v.$prim === "D"; },
      CharArray: function (t, v) { return t === "Array" && v.$prim === "C"; }, BooleanArray: function (t, v) { return t === "Array" && v.$prim === "Z"; }, LongArray: function (t, v) { return t === "Array" && v.$prim === "J"; },
      IntRange: function (t) { return t === "Range"; }, CharRange: function (t) { return t === "Range"; }, LongRange: function (t) { return t === "Range"; }, IntProgression: function (t) { return t === "Range"; }, ClosedRange: function (t) { return t === "Range"; },
      Sequence: function (t) { return t === "Seq"; }, Function: function (t) { return t === "Function"; },
      Short: function (t) { return t === "Int"; }, Byte: function (t) { return t === "Int"; },
    };
    R.isClasse = function (v, nome, nulavel) {
      if (v === null || v === undefined) return !!nulavel;
      return !!(v.$tipos && v.$tipos[nome]);
    };
    R.asClasse = function (v, nome, nulavel, seguro) {
      return R.as(v, nome, nulavel, seguro, true);
    };
    R.is = function (v, nome, nulavel) {
      if (v === null || v === undefined) return !!nulavel || nome === "Nothing?";
      var t = tipoV(v);
      if (t === nome) return true;
      if (nome.length === 1 || nome === "T") return true; // genérico apagado
      if (/^Function\d*$|^\(/.test(nome) || /->/.test(nome)) return t === "Function";
      var g = GRUPOS[nome];
      if (g) return g(t, v);
      if (v.$tipos) return !!v.$tipos[nome] || !!v.$tipos[nome.replace(/^.*\./, "")];
      return false;
    };
    var NOMES_JAVA = { Int: "java.lang.Integer", Long: "java.lang.Long", Double: "java.lang.Double", Float: "java.lang.Float", String: "java.lang.String", Boolean: "java.lang.Boolean", Char: "java.lang.Character", List: "java.util.List", Map: "java.util.Map", Set: "java.util.Set", Unit: "kotlin.Unit", Short: "java.lang.Short", Byte: "java.lang.Byte" };
    function nomeJavaV(v) {
      var t = tipoV(v);
      if (t === "List") return v.$imut ? "java.util.Arrays$ArrayList" : "java.util.ArrayList";
      if (t === "Map") return v.$hash ? "java.util.HashMap" : "java.util.LinkedHashMap";
      if (t === "Set") return v.$hash ? "java.util.HashSet" : "java.util.LinkedHashSet";
      if (NOMES_JAVA[t]) return NOMES_JAVA[t];
      if (v && v.$nomeJava) return v.$nomeJava;
      return t;
    }
    R.nomeJavaV = nomeJavaV;
    R.as = function (v, nome, nulavel, seguro, rigido) {
      if (v === null || v === undefined) {
        if (nulavel) return null;
        throw novaExc("NullPointerException", "null cannot be cast to non-null type " + (NOMES_KOTLIN[nome] || nome));
      }
      if (rigido ? R.isClasse(v, nome) : R.is(v, nome)) return v;
      if (seguro) return null;
      var de = nomeJavaV(v), para = NOMES_JAVA[nome] || (KC[nome] && KC[nome].prototype.$nomeJava) || nome;
      var mod = /^java\./.test(de) && /^java\./.test(para) ? " (" + de + " and " + para + " are in module java.base of loader 'bootstrap')" : /^java\./.test(de) ? " (" + de + " is in module java.base of loader 'bootstrap'; " + para + " is in unnamed module of loader 'app')" : /^java\./.test(para) ? " (" + de + " is in unnamed module of loader 'app'; " + para + " is in module java.base of loader 'bootstrap')" : " (" + de + " and " + para + " are in unnamed module of loader 'app')";
      throw novaExc("ClassCastException", "class " + de + " cannot be cast to class " + para + mod);
    };
    var NOMES_KOTLIN = { Int: "kotlin.Int", String: "kotlin.String", Double: "kotlin.Double", Long: "kotlin.Long", Boolean: "kotlin.Boolean", Char: "kotlin.Char" };

    /* ---------- toString ---------- */
    function str(v) {
      if (v === null || v === undefined) return "null";
      switch (typeof v) {
        case "string": return v;
        case "number": return String(v);
        case "boolean": return v ? "true" : "false";
        case "bigint": return v.toString();
        case "function": return v.$nomeRef ? v.$nomeRef : "Function" + (v.length) + "<" + Array(v.length + 1).join("*, ") + "*>".replace(/^, /, "");
      }
      if (v instanceof D) return doubleStr(v.v);
      if (v instanceof Ch) return String.fromCharCode(v.c);
      if (v instanceof F) return floatStr(v.v);
      if (Array.isArray(v)) return strIter(v, v);
      if (v instanceof Unit) return "kotlin.Unit";
      if (typeof v.m_toString === "function") return v.m_toString();
      if (v.$refClasse) return "class " + v.$refClasse.$nome;
      return String(v);
    }
    function strIter(arr, eu) {
      var s = "[";
      for (var i = 0; i < arr.length; i++) { if (i) s += ", "; s += arr[i] === eu ? "(this Collection)" : str(arr[i]); }
      return s + "]";
    }
    R.str = str; R.strIter = strIter;
    function strFn(v) { return str(v); }
    R.doubleStr = doubleStr; R.floatStr = floatStr;

    /* ---------- igualdade e hash ---------- */
    function eq(a, b) {
      if (a === b) return a === a || typeof a !== "number" || true;
      if (a === null || b === null || a === undefined || b === undefined) return false;
      var ta = typeof a;
      if (ta === "number" || ta === "string" || ta === "boolean" || ta === "bigint") return false;
      if (a instanceof D) return b instanceof D && (a.v === b.v);
      if (a instanceof F) return b instanceof F && a.v === b.v;
      if (a instanceof Ch) return false;
      if (Array.isArray(a)) {
        if (!Array.isArray(b) || a.length !== b.length) return false;
        for (var i = 0; i < a.length; i++) if (!eq(a[i], b[i])) return false;
        return true;
      }
      if (typeof a.m_equals === "function") return !!a.m_equals(b);
      return false;
    }
    R.eq = eq;
    R.ident = function (a, b) { if (a instanceof D && b instanceof D) return a.v === b.v && false || a === b; return a === b; };
    function hash(v) {
      if (v === null || v === undefined) return 0;
      switch (typeof v) {
        case "number": return v | 0;
        case "string": return hashStr(v);
        case "boolean": return v ? 1231 : 1237;
        case "bigint": return hashLong(v);
      }
      if (v instanceof D) return hashDouble(v.v);
      if (v instanceof Ch) return v.c;
      if (v instanceof F) { var b = new DataView(new ArrayBuffer(4)); b.setFloat32(0, v.v); return b.getInt32(0); }
      if (Array.isArray(v)) { var h = 1; for (var i = 0; i < v.length; i++) h = (Math.imul(31, h) + hash(v[i])) | 0; return h; }
      if (typeof v.m_hashCode === "function") return v.m_hashCode() | 0;
      return 0;
    }
    R.hash = hash;

    /* ---------- números ---------- */
    function num(v) {
      if (typeof v === "number") return v;
      if (v instanceof D || v instanceof F) return v.v;
      if (typeof v === "bigint") return Number(v);
      if (v instanceof Ch) return v.c;
      return NaN;
    }
    R.num = num;
    var w64 = function (x) { return BigInt.asIntN(64, x); };
    R.w64 = w64;
    function big(v) { if (typeof v === "bigint") return v; if (typeof v === "number") return BigInt(v); if (v instanceof Ch) return BigInt(v.c); return BigInt(Math.trunc(num(v))); }
    R.big = big;
    function zero() { return novaExc("ArithmeticException", "/ by zero"); }
    R.idiv = function (a, b) { if (b === 0) throw zero(); return (a / b) | 0; };
    R.irem = function (a, b) { if (b === 0) throw zero(); return (a % b) | 0; };
    function arit(op, a, b) {
      var ta = typeof a, tb = typeof b;
      if (ta === "number" && tb === "number") {
        switch (op) {
          case 0: return (a + b) | 0; case 1: return (a - b) | 0; case 2: return Math.imul(a, b);
          case 3: if (b === 0) throw zero(); return (a / b) | 0;
          case 4: if (b === 0) throw zero(); return (a % b) | 0;
        }
      }
      if (ta === "string" && op === 0) return a + str(b);
      if (a instanceof D || b instanceof D) {
        var x = num(a), y = num(b), r;
        switch (op) { case 0: r = x + y; break; case 1: r = x - y; break; case 2: r = x * y; break; case 3: r = x / y; break; case 4: r = x % y; break; }
        return new D(r);
      }
      if (a instanceof F || b instanceof F) {
        var x2 = num(a), y2 = num(b), r2;
        switch (op) { case 0: r2 = x2 + y2; break; case 1: r2 = x2 - y2; break; case 2: r2 = x2 * y2; break; case 3: r2 = x2 / y2; break; case 4: r2 = x2 % y2; break; }
        return new F(Math.fround(r2));
      }
      if (a instanceof Ch) {
        if (op === 0 && tb === "number") return ch((a.c + b) & 0xffff);
        if (op === 1 && tb === "number") return ch((a.c - b) & 0xffff);
        if (op === 1 && b instanceof Ch) return a.c - b.c;
      }
      if (ta === "bigint" || tb === "bigint") {
        if ((ta === "bigint" || ta === "number") && (tb === "bigint" || tb === "number")) {
          var p = big(a), q2 = big(b);
          switch (op) {
            case 0: return w64(p + q2); case 1: return w64(p - q2); case 2: return w64(p * q2);
            case 3: if (q2 === 0n) throw zero(); return w64(p / q2);
            case 4: if (q2 === 0n) throw zero(); return w64(p % q2);
          }
        }
      }
      if (a && typeof a === "object") {
        var nomes = ["plus", "minus", "times", "div", "rem"];
        return R.inv(a, nomes[op], [b]);
      }
      if (ta === "number" && b && typeof b === "object" && !(b instanceof Ch)) {
        var nomes2 = ["plus", "minus", "times", "div", "rem"];
        return R.inv(a, nomes2[op], [b]);
      }
      throw new Error("operação inválida: " + str(a) + " " + ["+", "-", "*", "/", "%"][op] + " " + str(b));
    }
    R.plus = function (a, b) { return arit(0, a, b); };
    R.minus = function (a, b) { return arit(1, a, b); };
    R.times = function (a, b) { return arit(2, a, b); };
    R.div = function (a, b) { return arit(3, a, b); };
    R.rem = function (a, b) { return arit(4, a, b); };
    R.op = function (n, a, b) { return R[n](a, b); };
    R.atribOp = function (atual, n, v) {
      // lista += x (MutableList): plusAssign; senão a = a + v
      if (atual && typeof atual === "object" && (Array.isArray(atual) && !atual.$imut || atual.$kind === "Set" || atual.$kind === "Map") && (n === "plus" || n === "minus")) {
        R.inv(atual, n === "plus" ? "plusAssign" : "minusAssign", [v]); return atual;
      }
      return R[n](atual, v);
    };
    R.neg = function (a) {
      if (typeof a === "number") return (-a) | 0;
      if (typeof a === "bigint") return w64(-a);
      if (a instanceof D) return new D(-a.v);
      if (a instanceof F) return new F(-a.v);
      return R.inv(a, "unaryMinus", []);
    };
    R.inc = function (a) {
      if (typeof a === "number") return (a + 1) | 0;
      if (typeof a === "bigint") return w64(a + 1n);
      if (a instanceof D) return new D(a.v + 1);
      if (a instanceof F) return new F(Math.fround(a.v + 1));
      if (a instanceof Ch) return ch((a.c + 1) & 0xffff);
      return R.inv(a, "inc", []);
    };
    R.dec = function (a) {
      if (typeof a === "number") return (a - 1) | 0;
      if (typeof a === "bigint") return w64(a - 1n);
      if (a instanceof D) return new D(a.v - 1);
      if (a instanceof F) return new F(Math.fround(a.v - 1));
      if (a instanceof Ch) return ch((a.c - 1) & 0xffff);
      return R.inv(a, "dec", []);
    };
    function cmp(a, b) {
      var ta = typeof a;
      if (ta === "number" && typeof b === "number") return a < b ? -1 : a > b ? 1 : 0;
      if (ta === "string" && typeof b === "string") return cmpStr(a, b);
      if (ta === "bigint" || typeof b === "bigint") { if ((ta === "bigint" || ta === "number") && (typeof b === "bigint" || typeof b === "number")) { var x = big(a), y = big(b); return x < y ? -1 : x > y ? 1 : 0; } }
      if (a instanceof Ch && b instanceof Ch) return a.c - b.c;
      if (ta === "boolean") return (a ? 1 : 0) - (b ? 1 : 0);
      if (a instanceof D || a instanceof F || b instanceof D || b instanceof F || ta === "number") {
        var p = num(a), q = num(b);
        if (p !== p) return q !== q ? 0 : 1;
        if (q !== q) return -1;
        return p < q ? -1 : p > q ? 1 : (p === 0 && q === 0 ? (Object.is(p, -0) ? (Object.is(q, -0) ? 0 : -1) : (Object.is(q, -0) ? 1 : 0)) : 0);
      }
      if (a && typeof a.m_compareTo === "function") return a.m_compareTo(b);
      throw novaExc("ClassCastException", "class " + nomeJavaV(a) + " cannot be cast to class java.lang.Comparable");
    }
    function cmpStr(a, b) {
      var n = Math.min(a.length, b.length);
      for (var i = 0; i < n; i++) { var d = a.charCodeAt(i) - b.charCodeAt(i); if (d) return d; }
      return a.length - b.length;
    }
    R.cmp = cmp; R.cmpStr = cmpStr;
    R.bit = function (op, a, b) {
      if (typeof a === "boolean") { if (op === "and") return a && b; if (op === "or") return a || b; if (op === "xor") return a !== b; }
      if (typeof a === "bigint") {
        switch (op) { case "and": return a & big(b); case "or": return a | big(b); case "xor": return a ^ big(b); case "shl": return w64(a << BigInt(b & 63)); case "shr": return a >> BigInt(b & 63); case "ushr": return w64(BigInt.asUintN(64, a) >> BigInt(b & 63)); }
      }
      switch (op) { case "and": return a & b; case "or": return a | b; case "xor": return a ^ b; case "shl": return a << b; case "shr": return a >> b; case "ushr": return (a >>> b) | 0; }
    };
    R.estatico = function (tipo, nome) {
      var t = {
        Int: { MAX_VALUE: 2147483647, MIN_VALUE: -2147483648, SIZE_BITS: 32, SIZE_BYTES: 4 },
        Long: { MAX_VALUE: 9223372036854775807n, MIN_VALUE: -9223372036854775808n, SIZE_BITS: 64 },
        Double: { MAX_VALUE: new D(Number.MAX_VALUE), MIN_VALUE: new D(5e-324), POSITIVE_INFINITY: new D(Infinity), NEGATIVE_INFINITY: new D(-Infinity), NaN: new D(NaN) },
        Float: { MAX_VALUE: new F(3.4028234663852886e38), MIN_VALUE: new F(1.401298464324817e-45), POSITIVE_INFINITY: new F(Infinity), NEGATIVE_INFINITY: new F(-Infinity), NaN: new F(NaN) },
        Short: { MAX_VALUE: 32767, MIN_VALUE: -32768 }, Byte: { MAX_VALUE: 127, MIN_VALUE: -128 },
        Char: { MAX_VALUE: ch(0xffff), MIN_VALUE: ch(0) }, String: { CASE_INSENSITIVE_ORDER: function (a, b) { return cmpStr(a.toLowerCase(), b.toLowerCase()); } },
        Boolean: {}, UInt: { MAX_VALUE: R.uns ? R.uns(4294967295n, 32) : 4294967295, MIN_VALUE: R.uns ? R.uns(0n, 32) : 0 },
        ULong: R.uns ? { MAX_VALUE: R.uns(18446744073709551615n, 64), MIN_VALUE: R.uns(0n, 64) } : {},
        UByte: R.uns ? { MAX_VALUE: R.uns(255n, 8), MIN_VALUE: R.uns(0n, 8) } : {}, UShort: R.uns ? { MAX_VALUE: R.uns(65535n, 16), MIN_VALUE: R.uns(0n, 16) } : {}
      }[tipo];
      if (t && nome in t) return t[nome];
      throw new Error("Unresolved reference '" + nome + "'");
    };

    /* ---------- despacho dinâmico de membros ---------- */
    var TAB = R.TAB = {};   // TAB[tipo][nome] = function (recv, …args)
    function tab(n) { return TAB[n] || (TAB[n] = Object.create(null)); }
    R.tab = tab;
    // ordem de procura por tipo
    var CADEIA = {
      Int: ["Int", "Num", "Comparable", "Any"], Long: ["Long", "Num", "Comparable", "Any"], Double: ["Double", "Num", "Comparable", "Any"], Float: ["Float", "Double", "Num", "Comparable", "Any"],
      Char: ["Char", "Comparable", "Any"], String: ["String", "Comparable", "Any"], Boolean: ["Boolean", "Comparable", "Any"],
      List: ["List", "Iter", "Any"], Set: ["Set", "Iter", "Any"], Map: ["Map", "Any"], Array: ["Array", "Iter", "Any"], Range: ["Range", "Iter", "Any"], Seq: ["Seq", "Any"],
      Function: ["Function", "Any"], Unit: ["Any"], Null: ["Null", "Any"], Obj: ["Obj", "Any"]
    };
    R.CADEIA = CADEIA;
    function achar(t, n) {
      var c = CADEIA[t] || [t, "Any"];
      for (var i = 0; i < c.length; i++) { var x = TAB[c[i]]; if (x && x[n]) return x[n]; }
      return null;
    }
    R.achar = achar;
    function erroMembro(o, n) {
      return new Error("o editor ainda não conhece '" + n + "' em " + (nomeJavaV(o) || tipoV(o)));
    }
    R.inv = function (o, n, a, nm) {
      var f;
      if (o !== null && o !== undefined && typeof o === "object" && !(o instanceof D) && !(o instanceof Ch) && !(o instanceof F) && !Array.isArray(o)) {
        f = o["m_" + n];
        if (typeof f === "function") return nm ? chamarNomeado(f, o, a, nm, 0) : f.apply(o, a);
        // propriedade que guarda uma função: obj.acao()
        var pv = o["p_" + n];
        if (typeof pv === "function") return pv.apply(null, a);
        if (o.$refClasse) return R.invClasse(o.$refClasse, n, a);
      }
      var t = tipoV(o);
      f = achar(t, n);
      if (!f) {
        if (o && o.$kind && o.$tipos) f = achar("Obj", n);
        if (!f) throw erroMembro(o, n);
      }
      if (nm) return chamarNomeado(f, null, [o].concat(a), nm, 1);
      switch (a.length) {
        case 0: return f(o);
        case 1: return f(o, a[0]);
        case 2: return f(o, a[0], a[1]);
        default: return f.apply(null, [o].concat(a));
      }
    };
    function chamarNomeado(f, self, pos, nm, desloc) {
      var ps = f.$p;
      if (!ps) throw new Error("argumentos nomeados não suportados aqui");
      var args = pos.slice();
      Object.keys(nm).forEach(function (k) {
        var i = ps.indexOf(k);
        if (i < 0) throw new Error("parâmetro '" + k + "' desconhecido");
        while (args.length < i + desloc) args.push(undefined);
        args[i + desloc] = nm[k];
      });
      return f.apply(self, args);
    }
    R.nomeados = function (f, pos, nm) { return chamarNomeado(f, null, pos, nm, 0); };
    R.gp = function (o, n) {
      if (typeof o === "function" && ("p_" + n) in o) return o["p_" + n];
      if (o !== null && o !== undefined && typeof o === "object" && !(o instanceof D) && !(o instanceof Ch) && !Array.isArray(o)) {
        var k = "p_" + n;
        if (k in o) return o[k];
      }
      var f = achar(tipoV(o), "$" + n);
      if (f) return f(o);
      if (o === null || o === undefined) throw novaExc("NullPointerException", null);
      // getters do Java como propriedade: f.isDirectory → isDirectory(), x.name → getName()
      if (typeof o === "object") {
        if (/^is[A-Z]/.test(n) && typeof o["m_" + n] === "function") return o["m_" + n]();
        var gt = "m_get" + n.charAt(0).toUpperCase() + n.slice(1);
        if (typeof o[gt] === "function") return o[gt]();
      }
      throw erroMembro(o, n);
    };
    R.sp = function (o, n, v) {
      if (o === null || o === undefined) throw novaExc("NullPointerException", null);
      var f = achar(tipoV(o), "$set" + n);
      if (f) { f(o, v); return; }
      o["p_" + n] = v;
    };
    // receptores implícitos sem tipo conhecido (apply/with/buildString…): procura do mais interno para fora
    function temMembro(o, n) {
      if (o === null || o === undefined) return false;
      if (typeof o === "object" && !(o instanceof D) && !(o instanceof Ch) && !Array.isArray(o) && (("m_" + n) in o)) return true;
      return !!achar(tipoV(o), n);
    }
    function temProp(o, n) {
      if (o === null || o === undefined) return false;
      if (typeof o === "object" && !(o instanceof D) && !(o instanceof Ch) && !Array.isArray(o) && (("p_" + n) in o)) return true;
      return !!achar(tipoV(o), "$" + n);
    }
    R.chamarDin = function (recs, n, a, fora) {
      if (!Array.isArray(recs) || recs.$kind) recs = [recs];
      for (var i = recs.length - 1; i >= 0; i--) if (temMembro(recs[i], n)) return R.inv(recs[i], n, a);
      if (fora) return fora.apply(null, a);
      throw new Error("unresolved reference '" + n + "'");
    };
    R.gpDin = function (recs, n) {
      for (var i = recs.length - 1; i >= 0; i--) if (temProp(recs[i], n)) return R.gp(recs[i], n);
      throw new Error("unresolved reference '" + n + "'");
    };
    R.spDin = function (recs, n, v) {
      for (var i = recs.length - 1; i >= 0; i--) if (temProp(recs[i], n)) return R.sp(recs[i], n, v);
      throw new Error("unresolved reference '" + n + "'");
    };
    R.incDin = function (recs, n, f, pre) { var v = R.gpDin(recs, n); var nv = R[f](v); R.spDin(recs, n, nv); return pre ? nv : v; };
    R.chamarExt = function (cands, o, a, n) {
      for (var i = 0; i < cands.length; i++) if (R.is(o, cands[i][1])) return cands[i][0].apply(null, [o].concat(a));
      return cands[0][0].apply(null, [o].concat(a));
    };
    R.extProp = function (cands, o) {
      for (var i = 0; i < cands.length; i++) if (R.is(o, cands[i][1])) return cands[i][0](o);
      return cands[0][0](o);
    };
    R.call = function (f) {
      var a = Array.prototype.slice.call(arguments, 1);
      if (typeof f === "function") return f.apply(null, a);
      if (f && typeof f.m_invoke === "function") return f.m_invoke.apply(f, a);
      if (f === null || f === undefined) throw novaExc("NullPointerException", null);
      throw new Error("isto não é uma função: " + str(f));
    };
    R.ligar = function (o, n) {
      var f = function () { return R.inv(o, n, Array.prototype.slice.call(arguments)); };
      return f;
    };
    R.refMembro = function (n) { return function (o) { var a = Array.prototype.slice.call(arguments, 1); if (!a.length && temProp(o, n) && !temMembro(o, n)) return R.gp(o, n); return R.inv(o, n, a); }; };
    // ::prop dentro da classe (ou obj::prop): get(), set(), name, isInitialized (lateinit)
    R.refPropDe = function (o, n, nk) {
      var f = function () { return o["p_" + n]; };
      f.p_name = nk;
      Object.defineProperty(f, "p_isInitialized", { get: function () { return o["b_" + n] !== undefined; } });
      f.m_get = function () { return o["p_" + n]; };
      f.m_set = function (v) { o["p_" + n] = v; return R.Unit; };
      f.m_invoke = f.m_get;
      return f;
    };
    R.refProp = function (get, n) { var f = function () { return get(); }; f.p_name = n; return f; };
    R.superChamar = function (Base, o, n, a) {
      var f = Base.prototype["m_" + n];
      if (f) return f.apply(o, a);
      return R.inv(o, n, a);
    };
    R.invClasse = function (C, n, a) { throw new Error("membro estático desconhecido: " + n); };
    R.comp = function (o, i) {
      if (Array.isArray(o)) { if (i - 1 >= o.length) throw novaExc("ArrayIndexOutOfBoundsException", "Index " + (i - 1) + " out of bounds for length " + o.length); return o[i - 1]; }
      return R.inv(o, "component" + i, []);
    };

    /* ---------- delegados (by lazy, Delegates.observable, getValue/setValue) ---------- */
    R.delegado = function (d, dono, nome) { return { d: d, dono: dono, nome: nome }; };
    function kprop(nome) { var p = new KObj(); p.p_name = nome; p.m_toString = function () { return "property " + nome; }; return p; }
    R.delegGet = function (h, dono, nome, getter, arq, linha) {
      if (getter) {
        // delegado da biblioteca (notNull, by map) que lança: o quadro do getter vem antes do main
        try { return R.delegGet(h, dono, nome); }
        catch (e) { if (e && e.$pilha && h.d && (h.d.$rtDeleg || h.d.$kind === "Map")) e.$pilha.unshift({ n: getter, a: arq, l: linha }); throw e; }
      }
      var d = h.d;
      if (d && d.$lazy) return d.m_getValue();
      if (d && typeof d.m_getValue === "function") return d.m_getValue(h.dono, kprop(h.nome));
      if (d && d.$kind === "Map") return R.inv(d, "getValue", [h.nome]);
      throw new Error("delegado sem getValue");
    };
    R.delegSet = function (h, dono, nome, v) {
      var d = h.d;
      if (d && typeof d.m_setValue === "function") return d.m_setValue(h.dono, kprop(h.nome), v);
      if (d && d.$kind === "Map") return R.inv(d, "put", [h.nome, v]);
      throw new Error("delegado sem setValue");
    };
    R.kprop = kprop;

    /* ---------- saída e entrada ---------- */
    var bufSaida = "";
    function escrever(s) { ctx.escrever("out", s); }
    R.escrever = escrever;
    B.println = function (v) { escrever((arguments.length ? (Array.isArray(v) ? strIter(v, v) : str(v)) : "") + "\n"); return R.Unit; };
    B.print = function (v) { escrever(str(v)); return R.Unit; };
    B.readln = function () {
      var l = ctx.lerLinha();
      if (l === null) throw R.nativos(novaExc("ReadAfterEOFException", "EOF has already been reached"), ["kotlin.io.ConsoleKt.readln(Console.kt:152)"]);
      return l;
    };
    B.readlnOrNull = function () { return ctx.lerLinha(); };
    // java.util.Scanner(System.`in`): nextLine/next/nextInt/nextDouble como no Java (nextInt deixa o resto da linha)
    B.Scanner = function () {
      var o = new KObj(); o.$nome = "Scanner"; o.$nomeJava = "java.util.Scanner";
      var resto = null;
      function token() {
        while (resto === null || /^\s*$/.test(resto)) { var l = ctx.lerLinha(); if (l === null) throw novaExc("NoSuchElementException", null); resto = l; }
        var m = /^\s*(\S+)/.exec(resto); resto = resto.slice(m[0].length); return m[1];
      }
      function temToken() { while (resto === null || /^\s*$/.test(resto)) { var l = ctx.lerLinha(); if (l === null) return false; resto = l; } return true; }
      o.m_nextLine = function () { if (resto !== null) { var r = resto; resto = null; return r; } var l = ctx.lerLinha(); if (l === null) throw novaExc("NoSuchElementException", "No line found"); return l; };
      o.m_next = function () { return token(); };
      o.m_nextInt = function () { var t = token(); if (!/^[-+]?\d+$/.test(t)) { resto = t + resto; throw novaExc("InputMismatchException", null); } var v = parseInt(t, 10); if (v > 2147483647 || v < -2147483648) throw novaExc("InputMismatchException", "For input string: \"" + t + "\""); return v; };
      o.m_nextLong = function () { var t = token(); if (!/^[-+]?\d+$/.test(t)) { resto = t + resto; throw novaExc("InputMismatchException", null); } return BigInt(t); };
      o.m_nextDouble = function () { var t = token(); var tn = t.replace(",", "."); if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(tn)) { resto = t + resto; throw novaExc("InputMismatchException", null); } return new D(parseFloat(tn)); };
      o.m_nextBoolean = function () { var t = token(); if (!/^(true|false)$/i.test(t)) { resto = t + resto; throw novaExc("InputMismatchException", null); } return t.toLowerCase() === "true"; };
      o.m_hasNextLine = function () { if (resto !== null) return true; var l = ctx.lerLinha(); if (l === null) return false; resto = l; return true; };
      o.m_hasNext = function () { return temToken(); };
      o.m_hasNextInt = function () { if (!temToken()) return false; return /^\s*[-+]?\d+(\s|$)/.test(resto); };
      o.m_close = function () { return R.Unit; };
      return o;
    };
    B.readLine = B.readlnOrNull;

    /* ---------- funções globais básicas ---------- */
    B.require = function (c, msg) { if (!c) throw novaExc("IllegalArgumentException", msg ? str(msg()) : "Failed requirement."); return R.Unit; };
    B.check = function (c, msg) { if (!c) throw novaExc("IllegalStateException", msg ? str(msg()) : "Check failed."); return R.Unit; };
    B.requireNotNull = function (v, msg) { if (v === null || v === undefined) throw novaExc("IllegalArgumentException", msg ? str(msg()) : "Required value was null."); return v; };
    B.checkNotNull = function (v, msg) { if (v === null || v === undefined) throw novaExc("IllegalStateException", msg ? str(msg()) : "Required value was null."); return v; };
    B.error = function (m) { throw novaExc("IllegalStateException", str(m)); };
    B.TODO = function (m) { throw novaExc("NotImplementedError", "An operation is not implemented" + (m !== undefined ? ": " + str(m) : ".")); };
    B.assert = function (c, msg) { return R.Unit; };
    B.exitProcess = function (n) { throw new Sinal("exit", n | 0); };
    B.repeat = function (n, f) { for (var i = 0; i < n; i++) { R.passo(); f(i); } return R.Unit; };
    B.maxOf = function (a, b) { if (arguments.length > 2) { var m = a; for (var i = 1; i < arguments.length; i++) if (cmp(arguments[i], m) > 0) m = arguments[i]; return m; } if (a instanceof D && b instanceof D) return new D(Math.max(a.v, b.v)); return cmp(a, b) >= 0 ? a : b; };
    B.minOf = function (a, b) { if (arguments.length > 2) { var m = a; for (var i = 1; i < arguments.length; i++) if (cmp(arguments[i], m) < 0) m = arguments[i]; return m; } if (a instanceof D && b instanceof D) return new D(Math.min(a.v, b.v)); return cmp(a, b) <= 0 ? a : b; };
    B.run = function (f) { return f(); };
    B.Char = function (n) { return ch(typeof n === "number" ? n : Number(n)); };
    B.IntRange = function (a, b) { return R.faixa(a, b, false); };
    B.LongRange = function (a, b) { return R.faixa(a, b, false); };
    B.CharRange = function (a, b) { return R.faixa(a, b, false); };
    B.Unit = R.Unit;
    // fun interface criada de uma lambda (conversão SAM)
    R.sam = function (I, m, f) { var o = new I(); o[m] = function () { return f.apply(null, arguments); }; return o; };
    // ::class
    function KClasse(nomeK, nomeJ) { this.nk = nomeK; this.nj = nomeJ; }
    R.classe(KClasse, null, "KClass", ["KClass"], [], {});
    KClasse.prototype.$nomeJava = "kotlin.jvm.internal.ClassReference";
    Object.defineProperty(KClasse.prototype, "p_simpleName", { get: function () { return this.nk.replace(/^.*[.$]/, ""); } });
    Object.defineProperty(KClasse.prototype, "p_qualifiedName", { get: function () { return this.nk.replace(/\$/g, "."); } });
    Object.defineProperty(KClasse.prototype, "p_java", { get: function () { var nj = this.nj; var o = new KObj(); o.$nome = "Class"; o.p_simpleName = nj.replace(/^.*[.$]/, ""); o.p_name = nj; o.m_getSimpleName = function () { return o.p_simpleName; }; o.m_getName = function () { return nj; }; o.m_toString = function () { return "class " + nj; }; return o; } });
    KClasse.prototype.m_toString = function () { return "class " + this.nk.replace(/\$/g, "."); };
    KClasse.prototype.m_equals = function (o) { return o instanceof KClasse && o.nj === this.nj; };
    KClasse.prototype.m_hashCode = function () { return R.hashStr ? R.hashStr(this.nj) : 1; };
    var KNOMES = { Int: ["kotlin.Int", "java.lang.Integer"], String: ["kotlin.String", "java.lang.String"], Double: ["kotlin.Double", "java.lang.Double"], Boolean: ["kotlin.Boolean", "java.lang.Boolean"], Char: ["kotlin.Char", "java.lang.Character"], Long: ["kotlin.Long", "java.lang.Long"], Float: ["kotlin.Float", "java.lang.Float"], Unit: ["kotlin.Unit", "kotlin.Unit"], Any: ["kotlin.Any", "java.lang.Object"] };
    R.kclass = function (C) { var nj = C.prototype.$nomeJava || C.$nome; return new KClasse(nj.indexOf(".") >= 0 && /^(java|kotlin)/.test(nj) ? nj : (C.$nome || nj), nj); };
    R.kclassReif = function (n) { return R.kclassNome(n); };
    R.kclassNome = function (n) { var k = KNOMES[n]; if (k) return new KClasse(k[0], k[1]); if (KC[n]) return R.kclass(KC[n]); return new KClasse(n, n); };
    R.kclassDe = function (v) {
      if (v === null || v === undefined) throw novaExc("NullPointerException", null);
      var t = tipoV(v);
      if (KNOMES[t]) return R.kclassNome(t);
      var nj = nomeJavaV(v);
      if (v && v.$nome && !/^(java|kotlin)\./.test(nj)) return new KClasse(v.$nome, nj);
      return new KClasse(nj, nj);
    };
    B.with_ = function (o, f) { return f(o); };
    B.lazy = function (a, b) { var f = typeof a === "function" ? a : b; var o = new KObj(); o.$lazy = true; var feito = false, val; o.m_getValue = function () { if (!feito) { val = f(); feito = true; } return val; }; o.p_value = undefined; Object.defineProperty(o, "p_value", { get: function () { return o.m_getValue(); } }); o.m_isInitialized = function () { return feito; }; o.m_toString = function () { return feito ? str(val) : "Lazy value not initialized yet."; }; return o; };
    B.Pair = function (a, b) { return R.par(a, b); };
    B.Triple = function (a, b, c) { return R.trio(a, b, c); };
    // construtores das exceções: Exception("msg"), IllegalArgumentException()…
    Object.keys(PACOTES).forEach(function (n) {
      B[n] = function (msg, causa) { var C = classeExc(n); var o = new C(); o.$i(msg === undefined ? null : msg, causa); return o; };
      KC[n] = classeExc(n);
    });

    /* ---------- Pair / Triple ---------- */
    function Par() {}
    R.classe(Par, null, "kotlin.Pair", ["Pair"], [], {});
    Par.prototype.$nomeJava = "kotlin.Pair";
    Par.prototype.$ini = Par.prototype.$i = function (a, b) { this.p_first = a; this.p_second = b; };
    Par.prototype.m_toString = function () { return "(" + str(this.p_first) + ", " + str(this.p_second) + ")"; };
    Par.prototype.m_equals = function (o) { return o instanceof Par && eq(this.p_first, o.p_first) && eq(this.p_second, o.p_second); };
    Par.prototype.m_hashCode = function () { return (Math.imul(hash(this.p_first), 31) + hash(this.p_second)) | 0; };
    Par.prototype.m_component1 = function () { return this.p_first; };
    Par.prototype.m_component2 = function () { return this.p_second; };
    Par.prototype.m_copy = function (a, b) { return R.par(a === undefined ? this.p_first : a, b === undefined ? this.p_second : b); };
    Par.prototype.m_copy.$p = ["first", "second"];
    Par.prototype.m_toList = function () { return [this.p_first, this.p_second]; };
    R.par = function (a, b) { var p = new Par(); p.p_first = a; p.p_second = b; return p; };
    function Trio() {}
    R.classe(Trio, null, "kotlin.Triple", ["Triple"], [], {});
    Trio.prototype.$nomeJava = "kotlin.Triple";
    Trio.prototype.m_toString = function () { return "(" + str(this.p_first) + ", " + str(this.p_second) + ", " + str(this.p_third) + ")"; };
    Trio.prototype.m_equals = function (o) { return o instanceof Trio && eq(this.p_first, o.p_first) && eq(this.p_second, o.p_second) && eq(this.p_third, o.p_third); };
    Trio.prototype.m_hashCode = function () { return (Math.imul((Math.imul(hash(this.p_first), 31) + hash(this.p_second)) | 0, 31) + hash(this.p_third)) | 0; };
    Trio.prototype.m_component1 = function () { return this.p_first; };
    Trio.prototype.m_component2 = function () { return this.p_second; };
    Trio.prototype.m_component3 = function () { return this.p_third; };
    Trio.prototype.m_toList = function () { return [this.p_first, this.p_second, this.p_third]; };
    R.trio = function (a, b, c) { var p = new Trio(); p.p_first = a; p.p_second = b; p.p_third = c; return p; };
    KC.Pair = Par; KC.Triple = Trio;

    /* ---------- String.format (Locale pt_BR: vírgula decimal, ponto de milhar) ---------- */
    function agrupar(s, sep) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, sep); }
    // arredonda os dígitos do toString (como o Formatter do Java: HALF_UP sobre o valor decimal mais curto)
    function fixo(x, casas) {
      if (x !== x) return "NaN";
      if (!isFinite(x)) return x > 0 ? "Infinity" : "-Infinity";
      var neg = x < 0 || Object.is(x, -0); if (neg) x = -x;
      if (x === 0) return (neg ? "-" : "") + "0" + (casas > 0 ? "." + "0".repeat(casas) : "");
      var g = digitosJs(x);
      // valor = 0.d × 10^(e+1)
      var d = g.d, e = g.e;
      var intLen = e + 1;
      var todos; // dígitos com o ponto em intLen
      if (intLen <= 0) { todos = "0".repeat(-intLen) + d; intLen = 0; } else todos = d.length < intLen ? d + "0".repeat(intLen - d.length) : d;
      var corte = intLen + casas;
      var digs = todos.slice(0, corte);
      while (digs.length < corte) digs += "0";
      var resto = todos.charAt(corte);
      if (resto && resto >= "5") {
        // soma 1 no último
        var arr = digs.split(""), i = arr.length - 1;
        while (i >= 0) { if (arr[i] === "9") { arr[i] = "0"; i--; } else { arr[i] = String(+arr[i] + 1); break; } }
        digs = arr.join("");
        if (i < 0) { digs = "1" + digs; intLen++; }
      }
      var ip = digs.slice(0, intLen) || "0", fp = digs.slice(intLen);
      ip = ip.replace(/^0+(?=\d)/, "");
      return (neg ? "-" : "") + ip + (casas > 0 ? "." + fp : "");
    }
    R.fixo = fixo;
    function formatar(fmt, args) {
      var i = 0;
      return String(fmt).replace(/%(\d+\$)?([-#+ 0,(]*)(\d+)?(\.\d+)?([a-zA-Z%])/g, function (t, pos, flags, larg, prec, conv) {
        if (conv === "%") return "%";
        if (conv === "n") return "\n";
        var a;
        if (pos) a = args[parseInt(pos, 10) - 1]; else { if (i >= args.length) throw novaExc("MissingFormatArgumentException", "Format specifier '" + t + "'"); a = args[i++]; }
        var p = prec ? parseInt(prec.slice(1), 10) : null;
        var s;
        var neg = false;
        switch (conv) {
          case "d": {
            if (!(typeof a === "number" || typeof a === "bigint")) throw novaExc("IllegalFormatConversionException", "d != " + nomeJavaV(a));
            var v = typeof a === "bigint" ? a : BigInt(a);
            neg = v < 0n; s = (neg ? -v : v).toString();
            if (flags.indexOf(",") >= 0) s = agrupar(s, ".");
            break;
          }
          case "f": case "e": case "E": case "g": {
            var x = num(a);
            if (typeof a === "number" || typeof a === "bigint") throw novaExc("IllegalFormatConversionException", conv + " != " + nomeJavaV(a));
            if (conv === "f") { s = fixo(x, p === null ? 6 : p); }
            else {
              var pe = p === null ? 6 : p;
              var ex = x === 0 ? 0 : Math.floor(Math.log10(Math.abs(x)));
              var m = fixo(x / Math.pow(10, ex), pe);
              if (/^-?10/.test(m)) { ex++; m = fixo(x / Math.pow(10, ex), pe); }
              s = m + "e" + (ex < 0 ? "-" : "+") + String(Math.abs(ex)).padStart(2, "0");
              if (conv === "E") s = s.toUpperCase();
            }
            neg = s.charAt(0) === "-"; if (neg) s = s.slice(1);
            var partes = s.split(".");
            if (flags.indexOf(",") >= 0) partes[0] = agrupar(partes[0], ".");
            s = partes[0] + (partes.length > 1 ? "," + partes[1] : "");
            break;
          }
          case "s": case "S": s = str(a); if (p !== null) s = s.slice(0, p); if (conv === "S") s = s.toUpperCase(); break;
          case "c": s = a instanceof Ch ? String.fromCharCode(a.c) : String.fromCharCode(num(a)); break;
          case "b": case "B": s = a === null || a === undefined ? "false" : typeof a === "boolean" ? String(a) : "true"; break;
          case "x": case "X": { var vx = typeof a === "bigint" ? BigInt.asUintN(64, a).toString(16) : (num(a) >>> 0).toString(16); s = conv === "X" ? vx.toUpperCase() : vx; break; }
          case "o": s = (num(a) >>> 0).toString(8); break;
          default: s = str(a);
        }
        var sinal = neg ? "-" : (flags.indexOf("+") >= 0 && /[dfeEg]/.test(conv) ? "+" : (flags.indexOf(" ") >= 0 && /[dfeEg]/.test(conv) ? " " : ""));
        if (neg && flags.indexOf("(") >= 0) { s = "(" + s + ")"; sinal = ""; }
        var w = larg ? parseInt(larg, 10) : 0;
        var corpo = sinal + s;
        if (corpo.length < w) {
          if (flags.indexOf("-") >= 0) corpo = corpo + " ".repeat(w - corpo.length);
          else if (flags.indexOf("0") >= 0 && /[dfeEgxXo]/.test(conv)) corpo = sinal + "0".repeat(w - corpo.length) + s;
          else corpo = " ".repeat(w - corpo.length) + corpo;
        }
        return corpo;
      });
    }
    R.formatar = formatar;

    /* ---------- tempo e relógio ---------- */
    R.relogioVirtual = 0; R.relogioDormido = 0;
    R.agoraMs = function () { return (ctx.agora ? ctx.agora() : Date.now()) + R.relogioVirtual - R.relogioDormido; };

    // os outros arquivos do runtime
    K.instaladores.forEach(function (f) { f(R, ctx, { D: D, F: F, Ch: Ch, ch: ch, str: str, eq: eq, hash: hash, cmp: cmp, num: num, big: big, novaExc: novaExc, KObj: KObj, tab: tab, Sinal: Sinal, formatar: formatar, fixo: fixo, doubleStr: doubleStr, floatStr: floatStr, hashStr: hashStr, w64: w64, nomeJavaV: nomeJavaV, Unit: Unit }); });
    return R;
  };

  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));
