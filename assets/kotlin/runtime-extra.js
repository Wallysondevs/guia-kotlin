/* =====================================================================
   runtime-extra.js — kotlin.random (XorWow, os mesmos números do
   Kotlin real com semente), Sequence (asSequence, generateSequence,
   sequence { yield }), java.io.File em memória (a pasta da Ana) e
   measureTimeMillis / Delegates.
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});
  K.globais("Random File sequenceOf generateSequence sequence emptySequence measureTimeMillis measureNanoTime");
  K.OBJ_GLOBAIS.Random = 1; K.OBJ_GLOBAIS.Delegates = 1;

  K.instalar(function (R, ctx, X) {
    var B = R.B, KC = R.K, D = X.D, F = X.F, Ch = X.Ch, ch = X.ch, str = X.str, eq = X.eq, cmp = X.cmp, num = X.num, big = X.big, novaExc = X.novaExc, KObj = X.KObj, tab = X.tab;

    /* ---------- Random (XorWow do Kotlin) ---------- */
    function Rnd() {}
    R.classe(Rnd, null, "Random", ["Random"], [], {});
    Rnd.prototype.$nomeJava = "kotlin.random.XorWowRandom";
    function iniciar(o, s1, s2) {
      o.x = s1 | 0; o.y = s2 | 0; o.z = 0; o.w = 0; o.v = (~s1) | 0; o.ad = ((s1 << 10) ^ (s2 >>> 4)) | 0;
      for (var i = 0; i < 64; i++) o.prox();
    }
    Rnd.prototype.prox = function () {
      var t = this.x;
      t = t ^ (t >>> 2);
      this.x = this.y; this.y = this.z; this.z = this.w;
      var v0 = this.v;
      this.w = v0;
      t = (t ^ (t << 1)) ^ v0 ^ (v0 << 4);
      this.v = t | 0;
      this.ad = (this.ad + 362437) | 0;
      return (t + this.ad) | 0;
    };
    Rnd.prototype.bits = function (n) { var r = this.prox(); return n === 0 ? 0 : ((r >>> (32 - n)) & ((-n) >> 31)); };
    function log2(n) { return 31 - Math.clz32(n); }
    function faixaInvalida(a, b) { return novaExc("IllegalArgumentException", "Random range is empty: [" + str(a) + ", " + str(b) + ")."); }
    Rnd.prototype.m_nextInt = function (a, b) {
      if (a instanceof R.KRange) {
        var r = a;
        if (r.vazio()) throw novaExc("IllegalArgumentException", "Cannot get random in empty range: " + str(r));
        if (r.l < 2147483647) return this.m_nextInt(r.f, r.l + 1);
        if (r.f > -2147483648) return (this.m_nextInt(r.f - 1, r.l) + 1) | 0;
        return this.prox();
      }
      if (a === undefined) return this.prox();
      if (b === undefined) { b = a; a = 0; if (b <= 0) throw novaExc("IllegalArgumentException", "Bound must be positive."); }
      if (!(b > a)) throw faixaInvalida(a, b);
      var n = (b - a) | 0;
      if (n > 0 || n === -2147483648) {
        var rnd;
        if ((n & -n) === n) rnd = this.bits(log2(n));
        else {
          var bits, v;
          do { bits = this.prox() >>> 1; v = bits % n; } while (((bits - v + (n - 1)) | 0) < 0);
          rnd = v;
        }
        return (a + rnd) | 0;
      }
      while (true) { var x = this.prox(); if (x >= a && x < b) return x; }
    };
    Rnd.prototype.m_nextLong = function (a, b) {
      if (a === undefined) return BigInt.asIntN(64, (BigInt(this.prox()) << 32n) + BigInt(this.prox()));
      if (a instanceof R.KRange) { return this.m_nextLong(a.f, a.l + 1n); }
      a = big(a); if (b === undefined) { b = a; a = 0n; } b = big(b);
      if (!(b > a)) throw faixaInvalida(a, b);
      var n = b - a, rnd;
      if ((n & -n) === n) {
        var nLow = Number(BigInt.asIntN(32, n)), nHigh = Number(BigInt.asIntN(32, n >> 32n));
        if (nLow !== 0) rnd = BigInt(this.bits(log2(nLow))) & 0xffffffffn;
        else if (nHigh === 1) rnd = BigInt(this.prox()) & 0xffffffffn;
        else rnd = (BigInt(this.bits(log2(nHigh))) << 32n) + (BigInt(this.prox()) & 0xffffffffn);
      } else {
        var bits, v;
        do { bits = BigInt.asUintN(64, this.m_nextLong()) >> 1n; v = bits % n; } while (BigInt.asIntN(64, bits - v + (n - 1n)) < 0n);
        rnd = v;
      }
      return BigInt.asIntN(64, a + rnd);
    };
    Rnd.prototype.m_nextBoolean = function () { return this.bits(1) !== 0; };
    Rnd.prototype.m_nextDouble = function (a, b) {
      var d = (this.bits(26) * 134217728 + this.bits(27)) / 9007199254740992;
      if (a === undefined) return new D(d);
      var x = num(a), y;
      if (b === undefined) { y = x; x = 0; } else y = num(b);
      if (!(y > x)) throw faixaInvalida(new D(x), new D(y));
      var r = x + d * (y - x);
      return new D(r >= y ? y - Number.EPSILON * Math.abs(y) : r);
    };
    Rnd.prototype.m_nextFloat = function () { return new F(Math.fround(this.bits(24) / 16777216)); };
    Rnd.prototype.m_nextBytes = function (n) { var a = []; for (var i = 0; i < n; i++) a.push((this.bits(8) << 24) >> 24); return new R.KArr(a, "B"); };
    function novoRandom(s) {
      var o = new Rnd();
      if (typeof s === "bigint") iniciar(o, Number(BigInt.asIntN(32, s)), Number(BigInt.asIntN(32, s >> 32n)));
      else iniciar(o, s | 0, (s | 0) >> 31);
      return o;
    }
    B.Random = function (s) { return novoRandom(s === undefined ? Math.floor(Math.random() * 2147483647) : s); };
    var padrao = novoRandom(ctx.semente ? ctx.semente() : Math.floor(Math.random() * 2147483647));
    padrao.m_toString = function () { return "kotlin.random.Random$Default@" + (R.hashIdent(this) >>> 0).toString(16); };
    KC.Random = padrao;
    padrao.p_Default = padrao;
    R.aleatorio = function () { return padrao.m_nextDouble().v; };
    R.sortearIndice = function (n, rnd) { return (rnd || padrao).m_nextInt(n); };
    R.sortearFaixa = function (r, rnd) { if (r.t === "Char") return ch((rnd || padrao).m_nextInt(r.f, r.l + 1)); if (r.t === "Long") return (rnd || padrao).m_nextLong(r.f, r.l + 1n); return (rnd || padrao).m_nextInt(r); };
    R.embaralhar = function (a, rnd) { rnd = rnd || padrao; for (var i = a.length - 1; i >= 1; i--) { var j = rnd.m_nextInt(i + 1); var t = a[j]; a[j] = a[i]; a[i] = t; } };

    /* ---------- Sequence ---------- */
    function Seq(gerar) { this.g = gerar; }
    Seq.prototype.$kind = "Seq";
    Seq.prototype.iterJs = function () { var g = this.g; return { [Symbol.iterator]: function () { return g(); } }; };
    Seq.prototype.lista = function () { var r = [], it = this.g(), x; while (!(x = it.next()).done) { r.push(x.value); if (r.length > 10000000) throw novaExc("OutOfMemoryError", "Java heap space"); R.passo(); } return r; };
    Seq.prototype.m_toString = function () { return "kotlin.sequences.Sequence@" + (R.hashIdent(this) >>> 0).toString(16); };
    R.Seq = Seq;
    R.seqDe = function (c) { return new Seq(function () { var a = R.els(c); var i = 0; return { next: function () { return i < a.length ? { value: a[i++], done: false } : { done: true }; } }; }); };
    function deIt(f) { return new Seq(f); }
    B.sequenceOf = function () { return R.seqDe(Array.prototype.slice.call(arguments)); };
    B.emptySequence = function () { return R.seqDe([]); };
    B.generateSequence = function (a, b) {
      if (b === undefined) { var f = a; return deIt(function () { return { next: function () { var v = f(); return v === null || v === undefined ? { done: true } : { value: v, done: false }; } }; }); }
      var semente = a, prox = b;
      return deIt(function () {
        var atual, comecou = false, acabou = false;
        return { next: function () {
          if (acabou) return { done: true };
          if (!comecou) { comecou = true; atual = typeof semente === "function" ? semente() : semente; } else atual = prox(atual);
          if (atual === null || atual === undefined) { acabou = true; return { done: true }; }
          return { value: atual, done: false };
        } };
      });
    };
    // sequence { yield(x) } — o bloco é um gerador
    B.sequence = function (bloco) {
      return deIt(function () {
        var escopo = new KObj(); escopo.$nome = "SequenceScope";
        escopo.m_yield = function* (v) { yield { $valor: v }; return R.Unit; };
        escopo.m_yieldAll = function* (c) { var a = c instanceof Seq ? c.iterJs() : R.iter(c); for (var x of a) yield { $valor: x }; return R.Unit; };
        var g = bloco(escopo);
        return { next: function () {
          while (true) {
            var r = g.next();
            if (r.done) return { done: true };
            if (r.value && "$valor" in r.value) return { value: r.value.$valor, done: false };
          }
        } };
      });
    };
    B.iterator = function (bloco) { var s = B.sequence(bloco); return s.m_iterator(); };
    Seq.prototype.m_iterator = function () { var it = this.g(), prox = null; var o = new KObj(); o.$nome = "Iterator"; o.m_hasNext = function () { if (!prox) prox = it.next(); return !prox.done; }; o.m_next = function () { if (!prox) prox = it.next(); if (prox.done) throw novaExc("NoSuchElementException", null); var v = prox.value; prox = null; return v; }; return o; };
    var TQ = tab("Seq"), TI = tab("Iter");
    function op(f) { return function (s) { var a = Array.prototype.slice.call(arguments, 1); return deIt(function () { return f.apply(null, [s.g()].concat(a)); }); }; }
    TQ.map = op(function (it, f) { return { next: function () { var x = it.next(); return x.done ? x : { value: f(x.value), done: false }; } }; });
    TQ.mapIndexed = op(function (it, f) { var i = 0; return { next: function () { var x = it.next(); return x.done ? x : { value: f(i++, x.value), done: false }; } }; });
    TQ.mapNotNull = op(function (it, f) { return { next: function () { while (true) { var x = it.next(); if (x.done) return x; var v = f(x.value); if (v !== null && v !== undefined) return { value: v, done: false }; } } }; });
    TQ.filter = op(function (it, f) { return { next: function () { while (true) { var x = it.next(); if (x.done || f(x.value)) return x; } } }; });
    TQ.filterNot = op(function (it, f) { return { next: function () { while (true) { var x = it.next(); if (x.done || !f(x.value)) return x; } } }; });
    TQ.filterIndexed = op(function (it, f) { var i = 0; return { next: function () { while (true) { var x = it.next(); if (x.done || f(i++, x.value)) return x; } } }; });
    TQ.onEach = op(function (it, f) { return { next: function () { var x = it.next(); if (!x.done) f(x.value); return x; } }; });
    TQ.take = op(function (it, n) { var i = 0; return { next: function () { if (i++ >= n) return { done: true }; return it.next(); } }; });
    TQ.takeWhile = op(function (it, f) { var fim = false; return { next: function () { if (fim) return { done: true }; var x = it.next(); if (x.done || !f(x.value)) { fim = true; return { done: true }; } return x; } }; });
    TQ.drop = op(function (it, n) { var pulou = false; return { next: function () { if (!pulou) { pulou = true; for (var i = 0; i < n; i++) if (it.next().done) return { done: true }; } return it.next(); } }; });
    TQ.dropWhile = op(function (it, f) { var pulando = true; return { next: function () { while (true) { var x = it.next(); if (x.done) return x; if (pulando && f(x.value)) continue; pulando = false; return x; } } }; });
    TQ.distinct = op(function (it) { var vistos = R.setDe([], false); return { next: function () { while (true) { var x = it.next(); if (x.done) return x; if (vistos.add(x.value)) return x; } } }; });
    TQ.distinctBy = op(function (it, f) { var vistos = R.setDe([], false); return { next: function () { while (true) { var x = it.next(); if (x.done) return x; if (vistos.add(f(x.value))) return x; } } }; });
    TQ.flatMap = op(function (it, f) { var dentro = null; return { next: function () { while (true) { if (dentro) { var y = dentro.next(); if (!y.done) return y; dentro = null; } var x = it.next(); if (x.done) return x; var c = f(x.value); dentro = c instanceof Seq ? c.g() : R.els(c)[Symbol.iterator](); } } }; });
    TQ.withIndex = op(function (it) { var i = 0; return { next: function () { var x = it.next(); if (x.done) return x; return { value: R.inv(TI.withIndex([x.value])[0], "copyIdx", [i++]), done: false }; } }; });
    TQ.zip = op(function (it, o, f) { var it2 = o instanceof Seq ? o.g() : R.els(o)[Symbol.iterator](); return { next: function () { var a = it.next(), b = it2.next(); if (a.done || b.done) return { done: true }; return { value: f ? f(a.value, b.value) : R.par(a.value, b.value), done: false }; } }; });
    TQ.chunked = function (s, n, f) { return R.seqDe(TI.chunked(s.lista(), n, f)); };
    TQ.windowed = function (s, n, p, parc, f) { return R.seqDe(TI.windowed(s.lista(), n, p, parc, f)); };
    TQ.sorted = function (s) { return R.seqDe(TI.sorted(s.lista())); };
    TQ.sortedBy = function (s, f) { return R.seqDe(TI.sortedBy(s.lista(), f)); };
    TQ.sortedDescending = function (s) { return R.seqDe(TI.sortedDescending(s.lista())); };
    TQ.sortedByDescending = function (s, f) { return R.seqDe(TI.sortedByDescending(s.lista(), f)); };
    TQ.plus = function (s, o) { return R.seqDe(s.lista().concat(R.els(o))); };
    TQ.forEach = function (s, f) { var it = s.g(), x; while (!(x = it.next()).done) { R.passo(); f(x.value); } return R.Unit; };
    TQ.first = function (s, f) { var it = s.g(), x; while (!(x = it.next()).done) if (!f || f(x.value)) return x.value; throw novaExc("NoSuchElementException", f ? "Sequence contains no element matching the predicate." : "Sequence is empty."); };
    TQ.firstOrNull = TQ.find = function (s, f) { var it = s.g(), x; while (!(x = it.next()).done) if (!f || f(x.value)) return x.value; return null; };
    TQ.any = function (s, f) { var it = s.g(), x; while (!(x = it.next()).done) if (!f || f(x.value)) return true; return false; };
    TQ.none = function (s, f) { return !TQ.any(s, f); };
    TQ.all = function (s, f) { var it = s.g(), x; while (!(x = it.next()).done) if (!f(x.value)) return false; return true; };
    TQ.elementAt = function (s, n) { var it = s.g(), x, i = 0; while (!(x = it.next()).done) if (i++ === n) return x.value; throw novaExc("IndexOutOfBoundsException", "Sequence doesn't contain element at index " + n + "."); };
    TQ.iterator = function (s) { return s.m_iterator(); };
    TQ.toList = function (s) { return s.lista(); };
    TQ.toMutableList = TQ.toList;
    TQ.asIterable = TQ.toList;
    TQ.asSequence = function (s) { return s; };
    TQ.constrainOnce = function (s) { return s; };
    // o resto: materializa (sequência finita) e usa a versão das coleções
    ["count", "sum", "sumOf", "average", "max", "min", "maxOrNull", "minOrNull", "maxBy", "minBy", "maxByOrNull", "minByOrNull", "joinToString", "toSet", "toMutableSet", "last", "lastOrNull", "fold", "reduce", "groupBy", "associate", "associateBy", "associateWith", "partition", "single", "singleOrNull", "indexOf", "contains", "toHashSet", "maxOf", "minOf", "toSortedSet", "average", "sumBy", "toMap", "unzip", "isEmpty", "isNotEmpty", "forEachIndexed", "reduceOrNull", "runningFold", "scan"].forEach(function (n) {
      if (!TQ[n]) TQ[n] = function (s) { return TI[n].apply(null, [s.lista()].concat(Array.prototype.slice.call(arguments, 1))); };
    });
    TQ.joinToString.$p = TI.joinToString.$p;

    /* ---------- UInt / ULong / UByte / UShort (BigInt com o número de bits) ---------- */
    var NOMES_U = { 8: "UByte", 16: "UShort", 32: "UInt", 64: "ULong" };
    function Un() {}
    R.classe(Un, null, "UInt", ["UInt", "ULong", "UByte", "UShort", "Comparable"], [], {});
    function uns(v, bits) { var o = new Un(); o.v = BigInt.asUintN(bits, BigInt(v)); o.bits = bits; o.$nome = NOMES_U[bits]; o.$nomeJava = "kotlin." + NOMES_U[bits]; return o; }
    R.uns = uns;
    R.U = function (v) { return uns(BigInt(v), 32); };
    R.UL = function (v) { return uns(BigInt(v), 64); };
    function vu(x) { return x instanceof Un ? x.v : BigInt(x); }
    function bitsDe(a, b) { var ba = a instanceof Un ? (a.bits < 32 ? 32 : a.bits) : 32, bb = b instanceof Un ? (b.bits < 32 ? 32 : b.bits) : 32; return Math.max(ba, bb); }
    Un.prototype.m_toString = function () { return this.v.toString(); };
    Un.prototype.m_equals = function (o) { return o instanceof Un && o.v === this.v && o.bits === this.bits; };
    Un.prototype.m_hashCode = function () { return Number(BigInt.asIntN(32, this.v)); };
    Un.prototype.m_compareTo = function (o) { var a = this.v, b = vu(o); return a < b ? -1 : a > b ? 1 : 0; };
    Un.prototype.m_plus = function (o) { return uns(this.v + vu(o), bitsDe(this, o)); };
    Un.prototype.m_minus = function (o) { return uns(this.v - vu(o), bitsDe(this, o)); };
    Un.prototype.m_times = function (o) { return uns(this.v * vu(o), bitsDe(this, o)); };
    Un.prototype.m_div = function (o) { var b = vu(o); if (b === 0n) throw novaExc("ArithmeticException", "/ by zero"); return uns(this.v / b, bitsDe(this, o)); };
    Un.prototype.m_rem = function (o) { var b = vu(o); if (b === 0n) throw novaExc("ArithmeticException", "/ by zero"); return uns(this.v % b, bitsDe(this, o)); };
    Un.prototype.m_toInt = function () { return Number(BigInt.asIntN(32, this.v)); };
    Un.prototype.m_toLong = function () { return BigInt.asIntN(64, this.v); };
    Un.prototype.m_toDouble = function () { return new D(Number(this.v)); };
    Un.prototype.m_toUInt = function () { return uns(this.v, 32); };
    Un.prototype.m_toULong = function () { return uns(this.v, 64); };
    Un.prototype.m_toUByte = function () { return uns(this.v, 8); };
    Un.prototype.m_toUShort = function () { return uns(this.v, 16); };
    Un.prototype.m_inc = function () { return uns(this.v + 1n, this.bits); };
    Un.prototype.m_dec = function () { return uns(this.v - 1n, this.bits); };
    ["Int", "Long"].forEach(function (t) {
      var TT = tab(t);
      TT.toUInt = function (n) { return uns(BigInt(n), 32); };
      TT.toULong = function (n) { return uns(BigInt(n), 64); };
      TT.toUByte = function (n) { return uns(BigInt(n), 8); };
      TT.toUShort = function (n) { return uns(BigInt(n), 16); };
    });
    tab("String").toUInt = function (s) { if (!/^\+?[0-9]+$/.test(s) || BigInt(s) > 4294967295n) throw novaExc("NumberFormatException", "For input string: \"" + s + "\""); return uns(BigInt(s), 32); };
    tab("String").toUIntOrNull = function (s) { try { return tab("String").toUInt(s); } catch (e) { return null; } };

    /* ---------- classes do Java que o editor ainda não tem ---------- */
    R.naoTem = function (nome) { throw new Error("o editor do guia ainda não tem '" + nome + "' (" + (K.IMPORTS[nome] || "") + "); rode este exemplo no lab"); };

    /* ---------- measureTimeMillis ---------- */
    B.measureTimeMillis = function (f) { var t0 = R.agoraMs(); f(); return BigInt(Math.round(R.agoraMs() - t0)); };
    B.measureNanoTime = function (f) { var t0 = R.agoraMs(); f(); return BigInt(Math.round((R.agoraMs() - t0) * 1e6)); };

    /* ---------- Delegates ---------- */
    var Dlg = new KObj(); Dlg.$nome = "Delegates";
    Dlg.m_observable = function (ini, f) { var o = new KObj(); o.$nome = "ObservableProperty"; var v = ini; o.m_getValue = function () { return v; }; o.m_setValue = function (dono, p, nv) { var a = v; v = nv; f(p, a, nv); return R.Unit; }; return o; };
    Dlg.m_vetoable = function (ini, f) { var o = new KObj(); var v = ini; o.m_getValue = function () { return v; }; o.m_setValue = function (dono, p, nv) { if (f(p, v, nv)) v = nv; return R.Unit; }; return o; };
    Dlg.m_notNull = function () { var o = new KObj(); o.$rtDeleg = true; var v; o.m_getValue = function (dono, p) { if (v === undefined) throw novaExc("IllegalStateException", "Property " + p.p_name + " should be initialized before get."); return v; }; o.m_setValue = function (dono, p, nv) { v = nv; return R.Unit; }; return o; };
    KC.Delegates = Dlg;

    /* ---------- java.io.File (em memória: a pasta da Ana) ---------- */
    var fs = ctx.arquivos || {};
    var HOME = "/home/ana";
    function caminho(p) {
      var s = String(p);
      if (s.charAt(0) !== "/") s = HOME + "/" + s;
      var partes = [];
      s.split("/").forEach(function (x) { if (!x || x === ".") return; if (x === "..") partes.pop(); else partes.push(x); });
      return "/" + partes.join("/");
    }
    function chave(p) { var c = caminho(p); return c.indexOf(HOME + "/") === 0 ? c.slice(HOME.length + 1) : c; }
    var pastas = {};
    function Arq() {}
    R.classe(Arq, null, "File", ["File", "Comparable"], [], {});
    Arq.prototype.$nomeJava = "java.io.File";
    Arq.prototype.$i = Arq.prototype.$ini = function (a, b) { this.p = b !== undefined ? (a instanceof Arq ? a.p : str(a)) + "/" + str(b) : str(a); };
    function existe(f) { return Object.prototype.hasOwnProperty.call(fs, chave(f.p)) && fs[chave(f.p)] !== null; }
    function naoAchou(f) { var e = novaExc("FileNotFoundException", f.p + " (Arquivo ou diretório inexistente)"); return e; }
    function ler(f) { if (!existe(f)) { if (pastas[chave(f.p)]) throw novaExc("FileNotFoundException", f.p + " (Is a directory)"); throw naoAchou(f); } return fs[chave(f.p)]; }
    function gravar(f, t) {
      var c = chave(f.p);
      var pai = c.indexOf("/") >= 0 ? c.slice(0, c.lastIndexOf("/")) : "";
      if (pai && !pastas[pai] && !Object.keys(fs).some(function (k) { return k.indexOf(pai + "/") === 0 && fs[k] !== null; })) throw novaExc("FileNotFoundException", f.p + " (Arquivo ou diretório inexistente)");
      fs[c] = t;
    }
    Arq.prototype.m_readText = function () { return ler(this); };
    Arq.prototype.m_readLines = function () { var t = ler(this); if (t === "") return []; var l = t.split("\n"); if (l[l.length - 1] === "") l.pop(); return l.map(function (x) { return x.replace(/\r$/, ""); }); };
    Arq.prototype.m_forEachLine = function (f) { this.m_readLines().forEach(function (l) { f(l); }); return R.Unit; };
    Arq.prototype.m_useLines = function (f) { return f(R.seqDe(this.m_readLines())); };
    Arq.prototype.m_writeText = function (t) { gravar(this, str(t)); return R.Unit; };
    Arq.prototype.m_appendText = function (t) { gravar(this, (existe(this) ? fs[chave(this.p)] : "") + str(t)); return R.Unit; };
    Arq.prototype.m_writeLines = function (ls) { gravar(this, R.els(ls).map(function (x) { return str(x) + "\n"; }).join("")); return R.Unit; };
    Arq.prototype.m_appendLines = null;
    Arq.prototype.m_exists = function () { return existe(this) || !!pastas[chave(this.p)]; };
    Arq.prototype.m_isFile = function () { return existe(this); };
    Arq.prototype.m_isDirectory = function () { return !!pastas[chave(this.p)] || chave(this.p) === "" || caminho(this.p) === HOME; };
    Arq.prototype.m_canRead = Arq.prototype.m_exists;
    Arq.prototype.m_delete = function () { if (existe(this)) { fs[chave(this.p)] = null; return true; } if (pastas[chave(this.p)]) { delete pastas[chave(this.p)]; return true; } return false; };
    Arq.prototype.m_createNewFile = function () { if (existe(this)) return false; gravar(this, ""); return true; };
    Arq.prototype.m_mkdir = Arq.prototype.m_mkdirs = function () { if (pastas[chave(this.p)]) return false; pastas[chave(this.p)] = true; return true; };
    Arq.prototype.m_length = function () { return existe(this) ? BigInt(new TextEncoder().encode(fs[chave(this.p)]).length) : 0n; };
    Arq.prototype.m_listFiles = function () { var base = chave(this.p); var pre = base ? base + "/" : ""; var nomes = {}; Object.keys(fs).forEach(function (k) { if (fs[k] !== null && k.indexOf(pre) === 0) nomes[k.slice(pre.length).split("/")[0]] = 1; }); Object.keys(pastas).forEach(function (k) { if (k.indexOf(pre) === 0 && k !== base) nomes[k.slice(pre.length).split("/")[0]] = 1; }); var self = this; return new R.KArr(Object.keys(nomes).sort().map(function (n) { return B.File(self.p + "/" + n); }), null, "File"); };
    Arq.prototype.m_list = function () { return new R.KArr(R.els(this.m_listFiles()).map(function (f) { return f.p.split("/").pop(); }), null, "String"); };
    Arq.prototype.m_toString = function () { return this.p; };
    Arq.prototype.m_equals = function (o) { return o instanceof Arq && o.p === this.p; };
    Arq.prototype.m_hashCode = function () { return X.hashStr(this.p) ^ 1234321; };
    Arq.prototype.m_compareTo = function (o) { return R.cmpStr(this.p, o.p); };
    Arq.prototype.m_renameTo = function (o) { if (!existe(this)) return false; fs[chave(o.p)] = fs[chave(this.p)]; fs[chave(this.p)] = null; return true; };
    Arq.prototype.m_copyTo = function (o) { gravar(o, ler(this)); return o; };
    Object.defineProperty(Arq.prototype, "p_name", { get: function () { return this.p.split("/").pop(); } });
    Object.defineProperty(Arq.prototype, "p_path", { get: function () { return this.p; } });
    Object.defineProperty(Arq.prototype, "p_absolutePath", { get: function () { return caminho(this.p); } });
    Object.defineProperty(Arq.prototype, "p_extension", { get: function () { var n = this.p.split("/").pop(); var i = n.lastIndexOf("."); return i < 0 ? "" : n.slice(i + 1); } });
    Object.defineProperty(Arq.prototype, "p_nameWithoutExtension", { get: function () { var n = this.p.split("/").pop(); var i = n.lastIndexOf("."); return i < 0 ? n : n.slice(0, i); } });
    Object.defineProperty(Arq.prototype, "p_parent", { get: function () { var i = this.p.lastIndexOf("/"); return i < 0 ? null : this.p.slice(0, i); } });
    Object.defineProperty(Arq.prototype, "p_parentFile", { get: function () { var i = this.p.lastIndexOf("/"); return i < 0 ? null : B.File(this.p.slice(0, i)); } });
    Arq.prototype.m_bufferedReader = Arq.prototype.m_reader = function () {
      var linhas = this.m_readLines(), i = 0, t = ler(this), pos = 0;
      var o = new KObj(); o.$nome = "BufferedReader"; o.$tipos = Object.create(KObj.prototype.$tipos); o.$tipos.BufferedReader = true; o.$tipos.Closeable = true;
      o.m_readLine = function () { return i < linhas.length ? linhas[i++] : null; };
      o.m_readLines = function () { var r = linhas.slice(i); i = linhas.length; return r; };
      o.m_readText = function () { i = linhas.length; return t; };
      o.m_lineSequence = function () { return R.seqDe(linhas.slice(i)); };
      o.m_lines = function () { return R.seqDe(linhas.slice(i)); };
      o.m_forEachLine = function (f) { linhas.slice(i).forEach(function (l) { f(l); }); i = linhas.length; return R.Unit; };
      o.m_useLines = function (f) { return f(R.seqDe(linhas)); };
      o.m_close = function () { return R.Unit; };
      o.m_use = function (f) { try { return f(o); } finally { o.m_close(); } };
      o.m_read = function () { return pos < t.length ? t.charCodeAt(pos++) : -1; };
      return o;
    };
    function escritor(f, anexar) {
      var buf = anexar && existe(f) ? fs[chave(f.p)] : "";
      gravar(f, buf);
      var o = new KObj(); o.$nome = "BufferedWriter"; o.$tipos = Object.create(KObj.prototype.$tipos); o.$tipos.Closeable = true;
      function poe(s) { buf += s; fs[chave(f.p)] = buf; }
      o.m_write = function (s) { poe(typeof s === "number" ? String.fromCharCode(s) : str(s)); return R.Unit; };
      o.m_append = function (s) { poe(str(s)); return o; };
      o.m_appendLine = function (s) { poe((s === undefined ? "" : str(s)) + "\n"); return o; };
      o.m_newLine = function () { poe("\n"); return R.Unit; };
      o.m_println = function (s) { poe((arguments.length ? str(s) : "") + "\n"); return R.Unit; };
      o.m_print = function (s) { poe(str(s)); return R.Unit; };
      o.m_printf = function (fm) { poe(R.formatar(fm, Array.prototype.slice.call(arguments, 1))); return o; };
      o.m_flush = o.m_close = function () { return R.Unit; };
      o.m_use = function (g) { try { return g(o); } finally { o.m_close(); } };
      return o;
    }
    Arq.prototype.m_bufferedWriter = Arq.prototype.m_writer = function () { return escritor(this, false); };
    Arq.prototype.m_printWriter = function () { return escritor(this, false); };
    Arq.prototype.m_appendWriter = function () { return escritor(this, true); };
    B.File = function (a, b) { var o = new Arq(); o.$i(a, b); return o; };
    KC.File = Arq;
    R.fs = fs;
  });

  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));
