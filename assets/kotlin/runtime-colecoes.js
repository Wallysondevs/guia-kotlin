/* =====================================================================
   runtime-colecoes.js — List (Array do JS), Set e Map (LinkedHashMap /
   HashMap com a ordem do Java), Array do Kotlin (IntArray…), intervalos
   (1..10, downTo, step), Map.Entry, e os métodos de String, Char,
   números e coleções (map, filter, sortedBy, groupBy, joinToString…).
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});
  K.globais("KotlinVersion ArrayDeque TreeMap TreeSet");
  K.globais("listOf mutableListOf arrayListOf emptyList listOfNotNull setOf mutableSetOf hashSetOf linkedSetOf sortedSetOf emptySet mapOf mutableMapOf hashMapOf linkedMapOf emptyMap sortedMapOf " +
    "arrayOf intArrayOf doubleArrayOf charArrayOf booleanArrayOf longArrayOf floatArrayOf arrayOfNulls emptyArray IntArray DoubleArray CharArray BooleanArray LongArray Array List MutableList " +
    "buildList buildMap buildSet buildString StringBuilder ArrayList HashMap HashSet LinkedHashMap LinkedHashSet compareBy compareByDescending naturalOrder reverseOrder Comparator Regex " +
    "abs sqrt pow sin cos tan asin acos atan atan2 ln log10 log2 log exp floor ceil round hypot cbrt sign truncate max min enumValues enumValueOf mutableStateOf");
  K.CONST_GLOBAIS.PI = "Double"; K.CONST_GLOBAIS.E = "Double";
  ["String", "Integer", "Math", "System", "Thread", "Character", "Double", "Locale", "Objects", "Arrays", "Collections", "Long", "LocalDate", "ChronoUnit", "KotlinVersion", "Base64"].forEach(function (n) { K.OBJ_GLOBAIS[n] = 1; });
  delete K.OBJ_GLOBAIS.Double; delete K.OBJ_GLOBAIS.Long; delete K.OBJ_GLOBAIS.String;
  K.OBJ_GLOBAIS_EXTRA = { String: 1 };

  K.instalar(function (R, ctx, X) {
    var B = R.B, KC = R.K, D = X.D, F = X.F, Ch = X.Ch, ch = X.ch, str = X.str, eq = X.eq, hash = X.hash, cmp = X.cmp, num = X.num, big = X.big, novaExc = X.novaExc, KObj = X.KObj, tab = X.tab;
    var TI = tab("Iter"), TL = tab("List"), TS = tab("Set"), TM = tab("Map"), TA = tab("Array"), TR = tab("Range"), TSt = tab("String"), TC = tab("Char"), TN = tab("Num"), TAny = tab("Any"), TNull = tab("Null"), TFn = tab("Function");
    var TInt = tab("Int"), TLong = tab("Long"), TDouble = tab("Double"), TFloat = tab("Float"), TBool = tab("Boolean");
    function vazia() { return novaExc("NoSuchElementException", "List is empty."); }
    function semElem(o) { return novaExc("NoSuchElementException", (o && o.$kind === "Seq") ? "Sequence is empty." : (Array.isArray(o) ? "List is empty." : (o && o.$kind === "Array") ? "Array is empty." : "Collection is empty.")); }

    /* ---------- Map (LinkedHashMap; HashMap com a ordem do Java) ---------- */
    var NULO = { nulo: true };
    function KMap(ehHash, cap) { this.m = new Map(); this.bk = null; this.$hash = !!ehHash; this.cap = cap || 16; this.n = 0; }
    KMap.prototype.$kind = "Map";
    function simples(k) { var t = typeof k; return t === "string" || t === "number" || t === "bigint" || t === "boolean" || k instanceof Ch; }
    KMap.prototype.chave = function (k, criar) {
      if (k === null || k === undefined) return NULO;
      if (simples(k)) return k;
      if (!this.bk) this.bk = new Map();
      var h = hash(k), b = this.bk.get(h);
      if (b) for (var i = 0; i < b.length; i++) if (eq(b[i], k)) return b[i];
      if (!criar) return undefined;
      if (!b) this.bk.set(h, b = []);
      b.push(k);
      return k;
    };
    KMap.prototype.get = function (k) { var c = this.chave(k, false); if (c === undefined) return undefined; var e = this.m.get(c); return e ? e.v : undefined; };
    KMap.prototype.tem = function (k) { var c = this.chave(k, false); return c !== undefined && this.m.has(c); };
    KMap.prototype.put = function (k, v) {
      var c = this.chave(k, true), e = this.m.get(c);
      if (e) { var ant = e.v; e.v = v; return ant; }
      this.m.set(c, { k: k, v: v });
      if (this.$hash && this.m.size > this.cap * 0.75) this.cap *= 2;
      return null;
    };
    KMap.prototype.del = function (k) {
      var c = this.chave(k, false); if (c === undefined) return null;
      var e = this.m.get(c); if (!e) return null;
      this.m.delete(c);
      if (c !== NULO && !simples(c) && this.bk) { var h = hash(c), b = this.bk.get(h); if (b) { var i = b.indexOf(c); if (i >= 0) b.splice(i, 1); } }
      return e.v;
    };
    KMap.prototype.entradas = function () {
      var r = Array.from(this.m.values());
      if (this.$ord) return r.sort(function (a, b) { return cmp(a.k, b.k); });
      if (this.$hash) {
        var cap = this.cap;
        r = r.map(function (e, i) { var h = hash(e.k); h = h ^ (h >>> 16); return { e: e, b: h & (cap - 1), i: i }; }).sort(function (a, b) { return a.b - b.b || a.i - b.i; }).map(function (x) { return x.e; });
      }
      return r;
    };
    KMap.prototype.m_toString = function () { var self = this; return "{" + this.entradas().map(function (e) { return (e.k === self ? "(this Map)" : str(e.k)) + "=" + (e.v === self ? "(this Map)" : str(e.v)); }).join(", ") + "}"; };
    KMap.prototype.m_equals = function (o) {
      if (!(o instanceof KMap) || o.m.size !== this.m.size) return false;
      var ok = true; this.m.forEach(function (e) { if (!o.tem(e.k) || !eq(o.get(e.k), e.v)) ok = false; });
      return ok;
    };
    KMap.prototype.m_hashCode = function () { var h = 0; this.m.forEach(function (e) { h = (h + (hash(e.k) ^ hash(e.v))) | 0; }); return h; };
    R.KMap = KMap;
    function capacidade(n) { var c = n < 3 ? n + 1 : Math.floor(n / 0.75 + 1); var p = 1; while (p < c) p *= 2; return p; }
    function novoMapa(hash, n) { return new KMap(hash, hash ? (n === undefined ? 16 : capacidade(n)) : 16); }
    R.novoMapa = novoMapa;
    function Entrada(e, mapa) { this.e = e; this.mapa = mapa; }
    Entrada.prototype = Object.create(KObj.prototype);
    Entrada.prototype.$tipos = { "Map.Entry": true, Entry: true, Any: true };
    Entrada.prototype.$nome = "Map.Entry";
    Object.defineProperty(Entrada.prototype, "p_key", { get: function () { return this.e.k; } });
    Object.defineProperty(Entrada.prototype, "p_value", { get: function () { return this.e.v; } });
    Entrada.prototype.m_toString = function () { return str(this.e.k) + "=" + str(this.e.v); };
    Entrada.prototype.m_component1 = function () { return this.e.k; };
    Entrada.prototype.m_component2 = function () { return this.e.v; };
    Entrada.prototype.m_setValue = function (v) { var a = this.e.v; this.e.v = v; return a; };
    Entrada.prototype.m_equals = function (o) { return o instanceof Entrada && eq(this.e.k, o.e.k) && eq(this.e.v, o.e.v); };
    Entrada.prototype.m_hashCode = function () { return hash(this.e.k) ^ hash(this.e.v); };
    Entrada.prototype.m_toPair = function () { return R.par(this.e.k, this.e.v); };
    function entradas(m) { return m.entradas().map(function (e) { return new Entrada(e, m); }); }

    /* ---------- Set ---------- */
    function KSet(ehHash, cap) { this.mp = new KMap(ehHash, cap); this.$hash = !!ehHash; }
    KSet.prototype.$kind = "Set";
    KSet.prototype.add = function (x) { if (this.mp.tem(x)) return false; this.mp.put(x, true); return true; };
    KSet.prototype.has = function (x) { return this.mp.tem(x); };
    KSet.prototype.del = function (x) { if (!this.mp.tem(x)) return false; this.mp.del(x); return true; };
    KSet.prototype.els = function () { return this.mp.entradas().map(function (e) { return e.k; }); };
    KSet.prototype.m_toString = function () { return R.strIter(this.els(), this); };
    KSet.prototype.m_equals = function (o) { if (!(o instanceof KSet) || o.mp.m.size !== this.mp.m.size) return false; var self = this; return o.els().every(function (x) { return self.has(x); }); };
    KSet.prototype.m_hashCode = function () { var h = 0; this.els().forEach(function (x) { h = (h + hash(x)) | 0; }); return h; };
    function novoSet(ehHash, n) { return new KSet(ehHash, ehHash ? (n === undefined ? 16 : capacidade(n)) : 16); }
    function setDe(els, ehHash) { var s = novoSet(ehHash, ehHash ? els.length : undefined); els.forEach(function (x) { s.add(x); }); return s; }
    R.KSet = KSet; R.setDe = setDe;

    /* ---------- Array do Kotlin ---------- */
    function KArr(a, prim, el) { this.a = a; this.$prim = prim || null; this.$el = el || null; }
    KArr.prototype.$kind = "Array";
    var PRIM_JAVA = { I: "[I", D: "[D", C: "[C", Z: "[Z", J: "[J", F: "[F" };
    var EL_JAVA = { Int: "java.lang.Integer", String: "java.lang.String", Double: "java.lang.Double", Char: "java.lang.Character", Boolean: "java.lang.Boolean", Long: "java.lang.Long" };
    KArr.prototype.m_toString = function () {
      var n = this.$prim ? PRIM_JAVA[this.$prim] : "[L" + (EL_JAVA[this.$el] || (this.$el && KC[this.$el] && KC[this.$el].prototype.$nomeJava) || this.$el || "java.lang.Object") + ";";
      return n + "@" + (R.hashIdent(this) >>> 0).toString(16);
    };
    KArr.prototype.m_hashCode = function () { return R.hashIdent(this); };
    KArr.prototype.m_equals = function (o) { return o === this; };
    R.KArr = KArr;
    R.arr = function (a, el) { var t = el ? el.replace(/\?$/, "") : null; var prim = null; return new KArr(a, prim, t || (a.length ? R.tipoV(a[0]) : null)); };

    /* ---------- intervalos ---------- */
    function KRange(first, last, step, tipo) { this.f = first; this.l = last; this.s = step; this.t = tipo; }
    KRange.prototype.$kind = "Range";
    function ultimoProg(a, b, s) {
      // getProgressionLastElement
      if (s > 0) { if (a >= b) return b; var m = ((b % s) + s) % s - ((a % s) + s) % s; m = ((m % s) + s) % s; return b - m; }
      if (a <= b) return b;
      var s2 = -s; var m2 = ((a % s2) + s2) % s2 - ((b % s2) + s2) % s2; m2 = ((m2 % s2) + s2) % s2; return b + m2;
    }
    function ultimoProgL(a, b, s) {
      function mod(x, m) { var r = x % m; return r < 0n ? r + m : r; }
      if (s > 0n) { if (a >= b) return b; return b - mod(mod(b, s) - mod(a, s), s); }
      if (a <= b) return b;
      var s2 = -s; return b + mod(mod(a, s2) - mod(b, s2), s2);
    }
    function valR(x, t) { return t === "Char" ? ch(x) : t === "Long" ? x : x; }
    KRange.prototype.els = function () {
      var r = [], f = this.f, l = this.l, s = this.s, t = this.t;
      if (t === "Long") { if (s > 0n) for (var i = f; i <= l; i += s) r.push(i); else for (var j = f; j >= l; j += s) r.push(j); return r; }
      if (s > 0) { for (var k = f; k <= l; k += s) { r.push(t === "Char" ? ch(k) : k); if (r.length > 50000000) throw novaExc("OutOfMemoryError", "Java heap space"); } }
      else for (var k2 = f; k2 >= l; k2 += s) r.push(t === "Char" ? ch(k2) : k2);
      return r;
    };
    KRange.prototype[Symbol.iterator] = function* () {
      var f = this.f, l = this.l, s = this.s, t = this.t;
      if (t === "Long") { if (s > 0n) { for (var i = f; i <= l; i += s) yield i; } else { for (var j = f; j >= l; j += s) yield j; } return; }
      if (s > 0) { for (var k = f; k <= l; k += s) yield t === "Char" ? ch(k) : k; }
      else { for (var k2 = f; k2 >= l; k2 += s) yield t === "Char" ? ch(k2) : k2; }
    };
    KRange.prototype.vazio = function () { return this.s > 0 ? this.f > this.l : this.f < this.l; };
    KRange.prototype.m_toString = function () {
      var a = this.t === "Char" ? String.fromCharCode(this.f) : String(this.f), b = this.t === "Char" ? String.fromCharCode(this.l) : String(this.l);
      if (this.s === 1 || this.s === 1n) return a + ".." + b;
      if (this.s > 0) return a + ".." + b + " step " + this.s;
      return a + " downTo " + b + " step " + (-this.s);
    };
    KRange.prototype.m_equals = function (o) { return o instanceof KRange && ((this.vazio() && o.vazio()) || (this.f === o.f && this.l === o.l && this.s === o.s)); };
    KRange.prototype.m_hashCode = function () { return this.vazio() ? -1 : (Math.imul(31, (Math.imul(31, Number(this.f)) + Number(this.l)) | 0) + Number(this.s)) | 0; };
    function cod(x) { return x instanceof Ch ? x.c : x; }
    R.faixa = function (a, b, excl) {
      if (typeof a === "bigint" || typeof b === "bigint") { var x = big(a), y = big(b); return new KRange(x, excl ? y - 1n : y, 1n, "Long"); }
      if (a instanceof Ch) return new KRange(a.c, excl ? cod(b) - 1 : cod(b), 1, "Char");
      if (a instanceof D || b instanceof D) { var r = new KRange(num(a), num(b), 1, "Double"); r.$dbl = true; return r; }
      if (typeof a === "string") return new KRange(a, b, 1, "String");
      return new KRange(a, excl ? b - 1 : b, 1, "Int");
    };
    B.until = R.until = function (a, b) { return R.faixa(a, b, true); };
    R.downTo = function (a, b) {
      if (typeof a === "bigint" || typeof b === "bigint") return new KRange(big(a), big(b), -1n, "Long");
      if (a instanceof Ch) return new KRange(a.c, cod(b), -1, "Char");
      return new KRange(a, b, -1, "Int");
    };
    R.step = function (r, s) {
      if (r.t === "Long") { var sl = big(s); if (sl <= 0n) throw novaExc("IllegalArgumentException", "Step must be positive, was: " + sl + "."); var st = r.s > 0n ? sl : -sl; return new KRange(r.f, ultimoProgL(r.f, r.l, st), st, "Long"); }
      if (s <= 0) throw novaExc("IllegalArgumentException", "Step must be positive, was: " + s + ".");
      var st2 = r.s > 0 ? s : -s;
      return new KRange(r.f, ultimoProg(r.f, r.l, st2), st2, r.t);
    };
    R.KRange = KRange;

    /* ---------- elementos de qualquer coleção ---------- */
    function els(x) {
      if (Array.isArray(x)) return x;
      if (x instanceof KSet) return x.els();
      if (x instanceof KArr) return x.a;
      if (x instanceof KRange) return x.els();
      if (x instanceof KMap) return entradas(x);
      if (typeof x === "string") { var r = []; for (var i = 0; i < x.length; i++) r.push(ch(x.charCodeAt(i))); return r; }
      if (x && x.$kind === "Seq") return x.lista();
      if (x && typeof x.m_iterator === "function") { var it = x.m_iterator(), out = []; while (it.m_hasNext()) out.push(it.m_next()); return out; }
      if (x === null || x === undefined) throw novaExc("NullPointerException", null);
      throw new Error("não é uma coleção: " + str(x));
    }
    R.els = els;
    // for (x in coleção)
    R.iter = function (x) {
      if (Array.isArray(x)) return x.slice ? iterLista(x) : x;
      if (x instanceof KRange) return x;
      if (x instanceof KMap) return entradas(x);
      if (x && x.$kind === "Seq") return x.iterJs();
      if (x && typeof x.m_iterator === "function") { var it = x.m_iterator(); return { [Symbol.iterator]: function () { return { next: function () { return it.m_hasNext() ? { value: it.m_next(), done: false } : { value: undefined, done: true }; } }; } }; }
      return els(x);
    };
    // iterar uma lista que muda durante o for: ConcurrentModificationException (ArrayList)
    function iterLista(a) {
      if (a.$imut) return a;
      var n0 = a.length;
      return { [Symbol.iterator]: function () { var i = 0; return { next: function () { if (a.length !== n0) throw novaExc("ConcurrentModificationException", null); return i < a.length ? { value: a[i++], done: false } : { value: undefined, done: true }; } }; } };
    }
    function lista(a) { return a; }
    function imut(a) { a.$imut = a.length === 0 ? "vazia" : a.length === 1 ? "um" : true; return a; }
    R.imut = imut;

    /* ---------- índices ---------- */
    function foraLista(a, i) {
      if (a.$imut === "vazia") return novaExc("IndexOutOfBoundsException", "Empty list doesn't contain element at index " + i + ".");
      if (a.$imut === "um") return novaExc("IndexOutOfBoundsException", "Index: " + i + ", Size: " + a.length);
      if (a.$imut) return R.nativos(novaExc("ArrayIndexOutOfBoundsException", "Index " + i + " out of bounds for length " + a.length), ["java.base/java.util.Arrays$ArrayList.get(Arrays.java:4225)"]);
      return R.nativos(novaExc("IndexOutOfBoundsException", "Index " + i + " out of bounds for length " + a.length), ["java.base/jdk.internal.util.Preconditions.outOfBounds(Preconditions.java:100)", "java.base/jdk.internal.util.Preconditions.outOfBoundsCheckIndex(Preconditions.java:106)", "java.base/jdk.internal.util.Preconditions.checkIndex(Preconditions.java:302)", "java.base/java.util.Objects.checkIndex(Objects.java:385)", "java.base/java.util.ArrayList.get(ArrayList.java:434)"]);
    }
    R.idx1 = function (c, i) {
      if (Array.isArray(c)) { if (typeof i === "number" && i >= 0 && i < c.length) return c[i]; throw foraLista(c, i); }
      if (typeof c === "string") { if (i >= 0 && i < c.length) return ch(c.charCodeAt(i)); throw novaExc("StringIndexOutOfBoundsException", "Index " + i + " out of bounds for length " + c.length); }
      if (c instanceof KArr) { if (i >= 0 && i < c.a.length) return c.a[i]; throw novaExc("ArrayIndexOutOfBoundsException", "Index " + i + " out of bounds for length " + c.a.length); }
      if (c instanceof KMap) { var v = c.get(i); return v === undefined ? null : v; }
      if (c === null || c === undefined) throw novaExc("NullPointerException", null);
      return R.inv(c, "get", [i]);
    };
    R.idx = function (c, is) { if (is.length === 1) return R.idx1(c, is[0]); return R.inv(c, "get", is); };
    R.sidx = function (c, is, v) {
      var i = is[0];
      if (Array.isArray(c)) { if (c.$imut) throw novaExc("UnsupportedOperationException", null); if (i >= 0 && i < c.length) { c[i] = v; return; } throw foraLista(c, i); }
      if (c instanceof KArr) { if (i >= 0 && i < c.a.length) { c.a[i] = v; return; } throw novaExc("ArrayIndexOutOfBoundsException", "Index " + i + " out of bounds for length " + c.a.length); }
      if (c instanceof KMap) { c.put(i, v); return; }
      R.inv(c, "set", is.concat([v]));
    };
    R.contem = function (c, x) {
      if (c instanceof KRange) {
        if (c.t === "Long") { var b = big(x); return c.s > 0n ? b >= c.f && b <= c.l && (c.s === 1n || (b - c.f) % c.s === 0n) : b <= c.f && b >= c.l; }
        if (c.t === "String") return R.cmp(x, c.f) >= 0 && R.cmp(x, c.l) <= 0;
        var v = x instanceof Ch ? x.c : num(x);
        if (c.$dbl) return v >= c.f && v <= c.l;
        return c.s > 0 ? v >= c.f && v <= c.l && (c.s === 1 || (v - c.f) % c.s === 0) : v <= c.f && v >= c.l && ((c.f - v) % (-c.s) === 0);
      }
      if (typeof c === "string") return typeof x === "string" ? c.indexOf(x) >= 0 : c.indexOf(String.fromCharCode(x.c)) >= 0;
      if (c instanceof KMap) return c.tem(x);
      if (c instanceof KSet) return c.has(x);
      if (Array.isArray(c)) { for (var i = 0; i < c.length; i++) if (eq(c[i], x)) return true; return false; }
      if (c instanceof KArr) { for (var j = 0; j < c.a.length; j++) if (eq(c.a[j], x)) return true; return false; }
      return !!R.inv(c, "contains", [x]);
    };

    /* ---------- construtores globais ---------- */
    function args(a) { return Array.prototype.slice.call(a); }
    function spread(a) { var r = []; a.forEach(function (x) { if (x instanceof KArr) r.push.apply(r, x.a); else r.push(x); }); return r; }
    B.listOf = function () { var a = args(arguments); if (a.length === 1 && a[0] instanceof KArr) a = a[0].a.slice(); return imut(a); };
    B.emptyList = function () { return imut([]); };
    B.listOfNotNull = function () { return imut(args(arguments).filter(function (x) { return x !== null && x !== undefined; })); };
    B.mutableListOf = B.arrayListOf = function () { var a = args(arguments); if (a.length === 1 && a[0] instanceof KArr) a = a[0].a.slice(); return a; };
    B.LinkedList = B.ArrayDeque = B.Vector = function (x) { if (x && typeof x === "object") return els(x).slice(); return []; };
    B.ArrayList = function (x) { if (x && typeof x === "object") return els(x).slice(); return []; };
    B.List = function (n, f) { var r = []; for (var i = 0; i < n; i++) r.push(f(i)); return imut(r); };
    B.MutableList = function (n, f) { var r = []; for (var i = 0; i < n; i++) r.push(f(i)); return r; };
    B.setOf = function () { return setDe(args(arguments), false); };
    B.emptySet = function () { return setDe([], false); };
    B.mutableSetOf = B.linkedSetOf = function () { return setDe(args(arguments), false); };
    B.LinkedHashSet = function () { var a = args(arguments); if (a.length === 1 && a[0] && typeof a[0] === "object" && !(a[0] instanceof Ch) && !(a[0] instanceof D)) return setDe(els(a[0]), false); return setDe(a, false); };
    B.hashSetOf = function () { return setDe(args(arguments), true); };
    B.HashSet = function (x) { if (x && typeof x === "object") { var e = els(x); var s = novoSet(true, Math.max(e.length, 12)); s.mp.cap = Math.max(16, capacidade(Math.floor(e.length / 0.75) + 1)); e.forEach(function (y) { s.add(y); }); return s; } return novoSet(true); };
    B.sortedSetOf = function () { return setDe(args(arguments).slice().sort(cmp), false); };
    function mapaDe(pares, ehHash) {
      var m = novoMapa(ehHash, ehHash ? pares.length : undefined);
      pares.forEach(function (p) { m.put(p.p_first, p.p_second); });
      return m;
    }
    R.mapaDe = mapaDe;
    B.mapOf = function () { return mapaDe(args(arguments), false); };
    B.emptyMap = function () { return mapaDe([], false); };
    B.mutableMapOf = B.linkedMapOf = function () { return mapaDe(args(arguments), false); };
    B.LinkedHashMap = function (x) { var m = novoMapa(false); if (x instanceof KMap) x.entradas().forEach(function (e) { m.put(e.k, e.v); }); return m; };
    B.hashMapOf = function () { return mapaDe(args(arguments), true); };
    B.HashMap = function (x) { var m = novoMapa(true); if (x instanceof KMap) { m.cap = capacidade(x.m.size); x.entradas().forEach(function (e) { m.put(e.k, e.v); }); } return m; };
    B.sortedMapOf = function () { var a = args(arguments).slice().sort(function (p, q) { return cmp(p.p_first, q.p_first); }); var m = mapaDe(a, false); m.$ord = true; m.$nomeJava = "java.util.TreeMap"; return m; };
    // java.util.TreeMap / TreeSet: sempre em ordem da chave
    B.TreeMap = function (x) { var m = novoMapa(false); m.$ord = true; m.$nomeJava = "java.util.TreeMap"; if (x && x.$kind === "Map") x.entradas().forEach(function (e) { m.put(e.k, e.v); }); return m; };
    B.TreeSet = function (x) { var st = novoSet(false); st.mp.$ord = true; st.$nomeJava = "java.util.TreeSet"; if (x && typeof x === "object") els(x).forEach(function (y) { st.add(y); }); return st; };
    B.sortedSetOf = function () { return B.TreeSet(args(arguments)); };
    B.arrayOf = function () { var a = args(arguments); return new KArr(a, null, a.length ? R.tipoV(a[0]) : "Object"); };
    B.emptyArray = function () { return new KArr([], null, "Object"); };
    B.arrayOfNulls = function (n) { return new KArr(new Array(n).fill(null), null, "Object"); };
    B.intArrayOf = function () { return new KArr(args(arguments), "I"); };
    B.doubleArrayOf = function () { return new KArr(args(arguments), "D"); };
    B.floatArrayOf = function () { return new KArr(args(arguments), "F"); };
    B.longArrayOf = function () { return new KArr(args(arguments), "J"); };
    B.charArrayOf = function () { return new KArr(args(arguments), "C"); };
    B.booleanArrayOf = function () { return new KArr(args(arguments), "Z"); };
    function arrN(n, f, prim, zero) {
      if (n < 0) throw novaExc("NegativeArraySizeException", String(n));
      var a = new Array(n); for (var i = 0; i < n; i++) a[i] = f ? f(i) : zero; return new KArr(a, prim);
    }
    B.IntArray = function (n, f) { return arrN(n, f, "I", 0); };
    B.DoubleArray = function (n, f) { return arrN(n, f, "D", new D(0)); };
    B.LongArray = function (n, f) { return arrN(n, f, "J", 0n); };
    B.CharArray = function (n, f) { return arrN(n, f, "C", ch(0)); };
    B.BooleanArray = function (n, f) { return arrN(n, f, "Z", false); };
    B.Array = function (n, f) { var r = arrN(n, f, null, null); r.$el = n && r.a.length ? R.tipoV(r.a[0]) : "Object"; return r; };
    B.buildList = function (f) { var a = []; f(a); return imut(a); };
    B.buildSet = function (f) { var s = setDe([], false); f(s); return s; };
    B.buildMap = function (f) { var m = novoMapa(false); f(m); return m; };
    B.enumValues = function () { throw new Error("enumValues<T>() ainda não"); };

    /* ---------- comparadores ---------- */
    function comparador(f) { f.$cmp = true; return f; }
    // object X : Comparator<T> { override fun compare(…) } também serve onde se espera um comparador
    function fnCmp(k) { return typeof k === "function" ? k : (k && typeof k.m_compare === "function" ? function (a, b) { return k.m_compare(a, b); } : k); }
    R.fnCmp = fnCmp;
    function porChave(seletores, desc) {
      return comparador(function (a, b) {
        for (var i = 0; i < seletores.length; i++) { var x = seletores[i](a), y = seletores[i](b); var c = cmpNul(x, y); if (c) return desc ? -c : c; }
        return 0;
      });
    }
    function cmpNul(x, y) { if (x === null || x === undefined) return y === null || y === undefined ? 0 : -1; if (y === null || y === undefined) return 1; return cmp(x, y); }
    R.cmpNul = cmpNul;
    B.compareBy = function () { return porChave(args(arguments), false); };
    B.compareByDescending = function () { return porChave(args(arguments), true); };
    B.naturalOrder = function () { return comparador(function (a, b) { return cmp(a, b); }); };
    B.reverseOrder = function () { return comparador(function (a, b) { return cmp(b, a); }); };
    B.Comparator = function (f) { return comparador(f); };
    TFn.thenBy = function (c, f) { return comparador(function (a, b) { return c(a, b) || cmpNul(f(a), f(b)); }); };
    TFn.thenByDescending = function (c, f) { return comparador(function (a, b) { return c(a, b) || cmpNul(f(b), f(a)); }); };
    TFn.thenComparing = function (c, f) { return comparador(function (a, b) { return c(a, b) || f(a, b); }); };
    TFn.reversed = function (c) { return comparador(function (a, b) { return c(b, a); }); };
    TFn.compare = function (c, a, b) { return c(a, b); };
    TFn.invoke = function (f) { return f.apply(null, Array.prototype.slice.call(arguments, 1)); };
    TFn.$name = function (f) { return f.p_name; };

    /* ---------- funções das coleções (Iter) ---------- */
    function chamar2(f, e) { return f.length === 2 && e instanceof Entrada ? f(e.e.k, e.e.v) : f(e); }
    TI.forEach = function (c, f) {
      if (c instanceof KMap) { c.entradas().forEach(function (e) { R.passo(); if (f.length === 2) f(e.k, e.v); else f(new Entrada(e, c)); }); return R.Unit; }
      var a = c instanceof KRange ? c : els(c);
      if (Array.isArray(a)) { var n0 = a.length; for (var i = 0; i < a.length; i++) { R.passo(); f(a[i]); if (Array.isArray(c) && !c.$imut && c.length !== n0) throw novaExc("ConcurrentModificationException", null); } }
      else for (var x of a) { R.passo(); f(x); }
      return R.Unit;
    };
    TI.forEachIndexed = function (c, f) { els(c).forEach(function (x, i) { R.passo(); f(i, x); }); return R.Unit; };
    TI.onEach = function (c, f) { TI.forEach(c, f); return c; };
    TI.map = function (c, f) { var a = els(c), r = new Array(a.length); for (var i = 0; i < a.length; i++) { R.passo(); r[i] = f(a[i]); } return r; };
    TI.mapIndexed = function (c, f) { return els(c).map(function (x, i) { return f(i, x); }); };
    TI.mapNotNull = function (c, f) { return els(c).map(function (x) { return f(x); }).filter(function (x) { return x !== null && x !== undefined; }); };
    TI.mapIndexedNotNull = function (c, f) { return els(c).map(function (x, i) { return f(i, x); }).filter(function (x) { return x !== null && x !== undefined; }); };
    TI.filter = function (c, f) { var a = els(c), r = []; for (var i = 0; i < a.length; i++) { R.passo(); if (f(a[i])) r.push(a[i]); } return r; };
    TI.filterNot = function (c, f) { return els(c).filter(function (x) { return !f(x); }); };
    TI.filterIndexed = function (c, f) { return els(c).filter(function (x, i) { return f(i, x); }); };
    TI.filterNotNull = function (c) { return els(c).filter(function (x) { return x !== null && x !== undefined; }); };
    TI.filterIsInstance = function (c, t) { return els(c).filter(function (x) { return R.is(x, t); }); };
    TI.any = function (c, f) { var a = els(c); if (!f) return a.length > 0; for (var i = 0; i < a.length; i++) if (f(a[i])) return true; return false; };
    TI.all = function (c, f) { var a = els(c); for (var i = 0; i < a.length; i++) if (!f(a[i])) return false; return true; };
    TI.none = function (c, f) { var a = els(c); if (!f) return a.length === 0; for (var i = 0; i < a.length; i++) if (f(a[i])) return false; return true; };
    TI.count = function (c, f) { var a = els(c); if (!f) return a.length; var n = 0; for (var i = 0; i < a.length; i++) if (f(a[i])) n++; return n; };
    TI.find = TI.firstOrNull = function (c, f) { var a = els(c); if (!f) return a.length ? a[0] : null; for (var i = 0; i < a.length; i++) if (f(a[i])) return a[i]; return null; };
    TI.findLast = TI.lastOrNull = function (c, f) { var a = els(c); if (!f) return a.length ? a[a.length - 1] : null; for (var i = a.length - 1; i >= 0; i--) if (f(a[i])) return a[i]; return null; };
    TI.first = function (c, f) {
      var a = els(c);
      if (!f) { if (!a.length) throw (c instanceof KRange ? novaExc("NoSuchElementException", "Progression " + str(c) + " is empty.") : typeof c === "string" ? novaExc("NoSuchElementException", "Char sequence is empty.") : semElem(c)); return a[0]; }
      for (var i = 0; i < a.length; i++) if (f(a[i])) return a[i];
      throw novaExc("NoSuchElementException", (typeof c === "string" ? "Char sequence" : Array.isArray(c) ? "Collection" : "Collection") + " contains no element matching the predicate.");
    };
    TI.last = function (c, f) {
      var a = els(c);
      if (!f) { if (!a.length) throw (typeof c === "string" ? novaExc("NoSuchElementException", "Char sequence is empty.") : semElem(c)); return a[a.length - 1]; }
      for (var i = a.length - 1; i >= 0; i--) if (f(a[i])) return a[i];
      throw novaExc("NoSuchElementException", (Array.isArray(c) ? "List" : "Collection") + " contains no element matching the predicate.");
    };
    TI.single = function (c, f) {
      var a = f ? els(c).filter(function (x) { return f(x); }) : els(c);
      if (!a.length) throw f ? novaExc("NoSuchElementException", "Collection contains no element matching the predicate.") : semElem(c);
      if (a.length > 1) throw novaExc("IllegalArgumentException", f ? "Collection contains more than one matching element." : (Array.isArray(c) ? "List has more than one element." : "Collection has more than one element."));
      return a[0];
    };
    TI.singleOrNull = function (c, f) { var a = f ? els(c).filter(function (x) { return f(x); }) : els(c); return a.length === 1 ? a[0] : null; };
    TI.indexOf = function (c, x) { var a = els(c); for (var i = 0; i < a.length; i++) if (eq(a[i], x)) return i; return -1; };
    TI.lastIndexOf = function (c, x) { var a = els(c); for (var i = a.length - 1; i >= 0; i--) if (eq(a[i], x)) return i; return -1; };
    TI.indexOfFirst = function (c, f) { var a = els(c); for (var i = 0; i < a.length; i++) if (f(a[i])) return i; return -1; };
    TI.indexOfLast = function (c, f) { var a = els(c); for (var i = a.length - 1; i >= 0; i--) if (f(a[i])) return i; return -1; };
    TI.contains = function (c, x) { return R.contem(c, x); };
    TI.containsAll = function (c, o) { return els(o).every(function (x) { return R.contem(c, x); }); };
    TI.elementAt = function (c, i) { var a = els(c); if (i < 0 || i >= a.length) throw novaExc("IndexOutOfBoundsException", "Index " + i + " out of bounds for length " + a.length); return a[i]; };
    TI.elementAtOrNull = TI.getOrNull = function (c, i) { var a = els(c); return i >= 0 && i < a.length ? a[i] : null; };
    TI.elementAtOrElse = function (c, i, f) { var a = els(c); return i >= 0 && i < a.length ? a[i] : f(i); };
    TI.getOrElse = function (c, i, f) { var a = els(c); return i >= 0 && i < a.length ? a[i] : f(i); };
    function soma(a) {
      if (!a.length) return 0;
      var t = a[0];
      if (t instanceof D) { var s = 0; a.forEach(function (x) { s += num(x); }); return new D(s); }
      if (t instanceof F) { var s2 = 0; a.forEach(function (x) { s2 = Math.fround(s2 + num(x)); }); return new F(s2); }
      if (typeof t === "bigint") { var s3 = 0n; a.forEach(function (x) { s3 = BigInt.asIntN(64, s3 + x); }); return s3; }
      var s4 = 0; a.forEach(function (x) { s4 = (s4 + x) | 0; }); return s4;
    }
    TI.sum = function (c) { return soma(els(c)); };
    TI.sumOf = function (c, f) {
      var a = els(c);
      if (!a.length) return 0;
      var r = a.map(function (x) { return f(x); });
      return soma(r);
    };
    TI.sumBy = function (c, f) { return soma(els(c).map(function (x) { return f(x); })); };
    TI.average = function (c) { var a = els(c); if (!a.length) return new D(NaN); var s = 0; a.forEach(function (x) { s += num(x); }); return new D(s / a.length); };
    function maxMin(c, sinal, f, nulo) {
      var a = els(c);
      if (!a.length) { if (nulo) return null; throw semElem(c); }
      var m = a[0], km = f ? f(m) : m;
      for (var i = 1; i < a.length; i++) { var k = f ? f(a[i]) : a[i]; if (cmp(k, km) * sinal > 0) { m = a[i]; km = k; } }
      return m;
    }
    // max()/min() de coleção vazia: NoSuchElementException sem mensagem (Kotlin 2)
    TI.max = function (c) { if (!els(c).length) throw novaExc("NoSuchElementException", null); return maxMin(c, 1, null, false); };
    TI.min = function (c) { if (!els(c).length) throw novaExc("NoSuchElementException", null); return maxMin(c, -1, null, false); };
    TI.maxOrNull = function (c) { return maxMin(c, 1, null, true); };
    TI.minOrNull = function (c) { return maxMin(c, -1, null, true); };
    TI.maxBy = function (c, f) { return maxMin(c, 1, f, false); };
    TI.minBy = function (c, f) { return maxMin(c, -1, f, false); };
    TI.maxByOrNull = function (c, f) { return maxMin(c, 1, f, true); };
    TI.minByOrNull = function (c, f) { return maxMin(c, -1, f, true); };
    TI.maxOf = function (c, f) { var a = els(c); if (!a.length) throw semElem(c); return maxMin(a.map(function (x) { return f(x); }), 1, null, false); };
    TI.minOf = function (c, f) { var a = els(c); if (!a.length) throw semElem(c); return maxMin(a.map(function (x) { return f(x); }), -1, null, false); };
    TI.maxOfOrNull = function (c, f) { var a = els(c); return a.length ? TI.maxOf(c, f) : null; };
    TI.minOfOrNull = function (c, f) { var a = els(c); return a.length ? TI.minOf(c, f) : null; };
    TI.maxWith = function (c, k) { k = fnCmp(k); var a = els(c); if (!a.length) throw semElem(c); var m = a[0]; a.forEach(function (x) { if (k(x, m) > 0) m = x; }); return m; };
    TI.minWith = function (c, k) { k = fnCmp(k); var a = els(c); if (!a.length) throw semElem(c); var m = a[0]; a.forEach(function (x) { if (k(x, m) < 0) m = x; }); return m; };
    TI.sorted = function (c) { return els(c).slice().sort(cmp); };
    TI.sortedDescending = function (c) { return els(c).slice().sort(function (a, b) { return cmp(b, a); }); };
    TI.sortedBy = function (c, f) { return els(c).slice().sort(function (a, b) { return cmpNul(f(a), f(b)); }); };
    TI.sortedByDescending = function (c, f) { return els(c).slice().sort(function (a, b) { return cmpNul(f(b), f(a)); }); };
    TI.sortedWith = function (c, k) { k = fnCmp(k); return els(c).slice().sort(function (a, b) { return k(a, b); }); };
    TI.reversed = TI.asReversed = function (c) { return els(c).slice().reverse(); };
    TI.distinct = function (c) { return setDe(els(c), false).els(); };
    TI.distinctBy = function (c, f) { var vistos = novoSet(false), r = []; els(c).forEach(function (x) { if (vistos.add(f(x))) r.push(x); }); return r; };
    TI.take = function (c, n) { if (n < 0) throw novaExc("IllegalArgumentException", "Requested element count " + n + " is less than zero."); return els(c).slice(0, n); };
    TI.takeLast = function (c, n) { var a = els(c); return n <= 0 ? [] : a.slice(Math.max(0, a.length - n)); };
    TI.takeWhile = function (c, f) { var a = els(c), r = []; for (var i = 0; i < a.length && f(a[i]); i++) r.push(a[i]); return r; };
    TI.drop = function (c, n) { if (n < 0) throw novaExc("IllegalArgumentException", "Requested element count " + n + " is less than zero."); return els(c).slice(n); };
    TI.dropLast = function (c, n) { var a = els(c); return a.slice(0, Math.max(0, a.length - n)); };
    TI.dropWhile = function (c, f) { var a = els(c), i = 0; while (i < a.length && f(a[i])) i++; return a.slice(i); };
    TI.takeLastWhile = function (c, f) { var a = els(c), i = a.length; while (i > 0 && f(a[i - 1])) i--; return a.slice(i); };
    TI.dropLastWhile = function (c, f) { var a = els(c), i = a.length; while (i > 0 && f(a[i - 1])) i--; return a.slice(0, i); };
    TI.chunked = function (c, n, f) { if (!(n > 0)) throw novaExc("IllegalArgumentException", "size " + n + " must be greater than zero."); var a = els(c), r = []; for (var i = 0; i < a.length; i += n) { var p = a.slice(i, i + n); r.push(f ? f(p) : p); } return r; };
    TI.windowed = function (c, n, passo, parciais, f) {
      if (typeof passo === "function") { f = passo; passo = 1; }
      if (!(n > 0)) throw novaExc("IllegalArgumentException", "size " + n + " must be greater than zero.");
      if (passo !== undefined && passo !== null && !(passo > 0)) throw novaExc("IllegalArgumentException", "step " + passo + " must be greater than zero.");
      passo = passo || 1;
      var a = els(c), r = [];
      for (var i = 0; i < a.length; i += passo) { if (i + n > a.length && !parciais) break; var p = a.slice(i, i + n); r.push(f ? f(p) : p); }
      return r;
    };
    TI.windowed.$p = ["size", "step", "partialWindows", "transform"];
    TI.zip = function (c, o, f) { var a = els(c), b = els(o), n = Math.min(a.length, b.length), r = []; for (var i = 0; i < n; i++) r.push(f ? f(a[i], b[i]) : R.par(a[i], b[i])); return r; };
    TI.zipWithNext = function (c, f) { var a = els(c), r = []; for (var i = 0; i + 1 < a.length; i++) r.push(f ? f(a[i], a[i + 1]) : R.par(a[i], a[i + 1])); return r; };
    TI.unzip = function (c) { var a = els(c); return R.par(a.map(function (p) { return p.p_first; }), a.map(function (p) { return p.p_second; })); };
    TI.flatMap = function (c, f) { var r = []; els(c).forEach(function (x) { var y = f(x); r.push.apply(r, els(y)); }); return r; };
    TI.flatten = function (c) { var r = []; els(c).forEach(function (x) { r.push.apply(r, els(x)); }); return r; };
    TI.groupBy = function (c, f, g) { var m = novoMapa(false); els(c).forEach(function (x) { var k = f(x); var l = m.get(k); if (l === undefined) m.put(k, l = []); l.push(g ? g(x) : x); }); return m; };
    TI.groupingBy = function (c, f) { var o = new KObj(); o.$nome = "Grouping"; o.m_eachCount = function () { var m = novoMapa(false); els(c).forEach(function (x) { var k = f(x); m.put(k, (m.get(k) || 0) + 1); }); return m; }; o.m_fold = function (ini, g) { var m = novoMapa(false); els(c).forEach(function (x) { var k = f(x); var v = m.tem(k) ? m.get(k) : (typeof ini === "function" ? ini(k, x) : ini); m.put(k, g(v, x)); }); return m; }; o.m_reduce = function (g) { var m = novoMapa(false); els(c).forEach(function (x) { var k = f(x); m.put(k, m.tem(k) ? g(k, m.get(k), x) : x); }); return m; }; return o; };
    TI.associate = function (c, f) { var m = novoMapa(false); els(c).forEach(function (x) { var p = f(x); m.put(p.p_first, p.p_second); }); return m; };
    TI.associateBy = function (c, f, g) { var m = novoMapa(false); els(c).forEach(function (x) { m.put(f(x), g ? g(x) : x); }); return m; };
    TI.associateWith = function (c, f) { var m = novoMapa(false); els(c).forEach(function (x) { m.put(x, f(x)); }); return m; };
    TI.partition = function (c, f) { var s = [], n = []; els(c).forEach(function (x) { (f(x) ? s : n).push(x); }); return R.par(s, n); };
    TI.fold = function (c, ini, f) { var acc = ini; els(c).forEach(function (x) { R.passo(); acc = f(acc, x); }); return acc; };
    TI.foldIndexed = function (c, ini, f) { var acc = ini; els(c).forEach(function (x, i) { acc = f(i, acc, x); }); return acc; };
    TI.foldRight = function (c, ini, f) { var acc = ini, a = els(c); for (var i = a.length - 1; i >= 0; i--) acc = f(a[i], acc); return acc; };
    TI.reduce = function (c, f) { var a = els(c); if (!a.length) throw novaExc("UnsupportedOperationException", "Empty collection can't be reduced."); var acc = a[0]; for (var i = 1; i < a.length; i++) acc = f(acc, a[i]); return acc; };
    TI.reduceOrNull = function (c, f) { var a = els(c); return a.length ? TI.reduce(c, f) : null; };
    TI.reduceIndexed = function (c, f) { var a = els(c); if (!a.length) throw novaExc("UnsupportedOperationException", "Empty collection can't be reduced."); var acc = a[0]; for (var i = 1; i < a.length; i++) acc = f(i, acc, a[i]); return acc; };
    TI.runningFold = TI.scan = function (c, ini, f) { var acc = ini, r = [ini]; els(c).forEach(function (x) { acc = f(acc, x); r.push(acc); }); return r; };
    TI.runningReduce = function (c, f) { var a = els(c), r = []; if (!a.length) return r; var acc = a[0]; r.push(acc); for (var i = 1; i < a.length; i++) { acc = f(acc, a[i]); r.push(acc); } return r; };
    function juntar(c, sep, pre, pos, limite, trunc, f) {
      sep = sep === undefined ? ", " : str(sep); pre = pre === undefined ? "" : str(pre); pos = pos === undefined ? "" : str(pos);
      var a = els(c), s = pre, n = 0;
      if (limite === undefined) limite = -1;
      for (var i = 0; i < a.length; i++) {
        if (limite >= 0 && n >= limite) { s += sep + (trunc === undefined ? "..." : str(trunc)); break; }
        if (n) s += sep;
        s += f ? str(f(a[i])) : str(a[i]);
        n++;
      }
      if (limite >= 0 && a.length > limite) s = s.replace(new RegExp(escRe(sep + (trunc === undefined ? "..." : str(trunc))) + "$"), (limite > 0 ? sep : "") + (trunc === undefined ? "..." : str(trunc)));
      return s + pos;
    }
    function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
    TI.joinToString = function (c, sep, pre, pos, lim, trunc, f) { if (typeof sep === "function") { f = sep; sep = undefined; } return juntar(c, sep, pre, pos, lim, trunc, f); };
    TI.joinToString.$p = ["separator", "prefix", "postfix", "limit", "truncated", "transform"];
    TI.toList = function (c) { return els(c).slice(); };
    TI.toMutableList = function (c) { return els(c).slice(); };
    TI.toSet = function (c) { return setDe(els(c), false); };
    TI.toMutableSet = function (c) { return setDe(els(c), false); };
    TI.toHashSet = function (c) { return setDe(els(c), true); };
    TI.toSortedSet = function (c) { return setDe(els(c).slice().sort(cmp), false); };
    TI.toTypedArray = function (c) { var a = els(c).slice(); return new KArr(a, null, a.length ? R.tipoV(a[0]) : "Object"); };
    TI.toIntArray = function (c) { return new KArr(els(c).slice(), "I"); };
    TI.toDoubleArray = function (c) { return new KArr(els(c).slice(), "D"); };
    TI.toCharArray = function (c) { return new KArr(els(c).slice(), "C"); };
    TI.toMap = function (c) { return mapaDe(els(c), false); };
    TI.toMutableMap = TI.toMap;
    TI.withIndex = function (c) { return els(c).map(function (x, i) { return indexado(i, x); }); };
    function indexado(i, x) { var o = new KObj(); o.$nome = "IndexedValue"; o.p_index = i; o.p_value = x; o.m_component1 = function () { return i; }; o.m_component2 = function () { return x; }; o.m_toString = function () { return "IndexedValue(index=" + i + ", value=" + str(x) + ")"; }; return o; }
    TI.plus = function (c, x) {
      var a = els(c).slice();
      if (Array.isArray(x) || x instanceof KSet || x instanceof KArr || (x instanceof KRange)) a.push.apply(a, els(x)); else a.push(x);
      if (c instanceof KSet) return setDe(a, c.$hash);
      return a;
    };
    TI.minus = function (c, x) {
      var a = els(c);
      var r;
      if (Array.isArray(x) || x instanceof KSet || x instanceof KArr) { var tira = els(x); r = a.filter(function (y) { return !tira.some(function (z) { return eq(y, z); }); }); }
      else { var feito = false; r = a.filter(function (y) { if (!feito && eq(y, x)) { feito = true; return false; } return true; }); }
      if (c instanceof KSet) return setDe(r, c.$hash);
      return r;
    };
    TI.intersect = function (c, o) { var b = els(o); return setDe(els(c).filter(function (x) { return b.some(function (y) { return eq(x, y); }); }), false); };
    TI.union = function (c, o) { return setDe(els(c).concat(els(o)), false); };
    TI.subtract = function (c, o) { var b = els(o); return setDe(els(c).filter(function (x) { return !b.some(function (y) { return eq(x, y); }); }), false); };
    TI.shuffled = function (c, rnd) { var a = els(c).slice(); R.embaralhar(a, rnd); return a; };
    TI.random = function (c, rnd) { var a = els(c); if (!a.length) throw novaExc("NoSuchElementException", "Collection is empty."); return a[R.sortearIndice(a.length, rnd)]; };
    TI.randomOrNull = function (c, rnd) { var a = els(c); if (!a.length) return null; return a[R.sortearIndice(a.length, rnd)]; };
    TI.isEmpty = function (c) { return els(c).length === 0; };
    TI.isNotEmpty = function (c) { return els(c).length > 0; };
    TI.isNullOrEmpty = TI.isEmpty;
    TI.orEmpty = function (c) { return c; };
    TI.ifEmpty = function (c, f) { return els(c).length ? c : f(); };
    TI.iterator = function (c) { return iterador(els(c)); };
    TI.asIterable = function (c) { return c; };
    TI.slice = function (c, idx) { var a = els(c); return els(idx).map(function (i) { return R.idx1(a, i); }); };
    TI.$size = function (c) { return els(c).length; };
    TI.$indices = function (c) { return new KRange(0, els(c).length - 1, 1, "Int"); };
    TI.$lastIndex = function (c) { return els(c).length - 1; };
    TI.toString = function (c) { return str(c); };
    TI.asSequence = function (c) { return R.seqDe(c); };
    TI.chunkedSeq = null;
    TI.sumOfDouble = null;
    function iterador(a) {
      var i = 0, o = new KObj(); o.$nome = "Iterator";
      o.m_hasNext = function () { return i < a.length; };
      o.m_next = function () { if (i >= a.length) throw novaExc("NoSuchElementException", null); return a[i++]; };
      o.m_remove = function () { a.splice(--i, 1); return R.Unit; };
      return o;
    }
    R.iterador = iterador;

    /* ---------- List (mutável) ---------- */
    function mut(a) { if (a.$imut) throw novaExc("UnsupportedOperationException", null); }
    TL.get = function (a, i) { return R.idx1(a, i); };
    TL.set = function (a, i, v) { mut(a); var ant = R.idx1(a, i); a[i] = v; return ant; };
    TL.add = function (a, i, v) { mut(a); if (arguments.length === 3) { if (i < 0 || i > a.length) throw novaExc("IndexOutOfBoundsException", "Index: " + i + ", Size: " + a.length); a.splice(i, 0, v); return R.Unit; } a.push(i); return true; };
    TL.addAll = function (a, i, c) { mut(a); if (arguments.length === 3) { a.splice.apply(a, [i, 0].concat(els(c))); return true; } var e = els(i); a.push.apply(a, e); return e.length > 0; };
    TL.addFirst = function (a, v) { a.unshift(v); return R.Unit; };
    TL.addLast = function (a, v) { a.push(v); return R.Unit; };
    TL.plusAssign = function (a, x) { mut(a); if (Array.isArray(x) || x instanceof KSet || x instanceof KArr) a.push.apply(a, els(x)); else a.push(x); return R.Unit; };
    TL.minusAssign = function (a, x) { mut(a); if (Array.isArray(x) || x instanceof KSet) { var t = els(x); for (var i = a.length - 1; i >= 0; i--) if (t.some(function (y) { return eq(y, a[i]); })) a.splice(i, 1); } else TL.remove(a, x); return R.Unit; };
    TL.remove = function (a, x) { mut(a); for (var i = 0; i < a.length; i++) if (eq(a[i], x)) { a.splice(i, 1); return true; } return false; };
    TL.removeAt = function (a, i) { mut(a); if (i < 0 || i >= a.length) throw novaExc("IndexOutOfBoundsException", "Index " + i + " out of bounds for length " + a.length); return a.splice(i, 1)[0]; };
    TL.removeFirst = function (a) { if (!a.length) throw novaExc("NoSuchElementException", "List is empty."); return a.shift(); };
    TL.removeLast = function (a) { if (!a.length) throw novaExc("NoSuchElementException", "List is empty."); return a.pop(); };
    TL.removeFirstOrNull = function (a) { return a.length ? a.shift() : null; };
    TL.removeLastOrNull = function (a) { return a.length ? a.pop() : null; };
    TL.removeAll = function (a, x) { mut(a); var n = a.length; var f = typeof x === "function" ? x : function (y) { return R.contem(x, y); }; for (var i = a.length - 1; i >= 0; i--) if (f(a[i])) a.splice(i, 1); return a.length !== n; };
    TL.removeIf = TL.removeAll;
    TL.retainAll = function (a, x) { mut(a); var n = a.length; var f = typeof x === "function" ? x : function (y) { return R.contem(x, y); }; for (var i = a.length - 1; i >= 0; i--) if (!f(a[i])) a.splice(i, 1); return a.length !== n; };
    TL.clear = function (a) { mut(a); a.length = 0; return R.Unit; };
    TL.sort = function (a) { a.sort(cmp); return R.Unit; };
    TL.sortDescending = function (a) { a.sort(function (x, y) { return cmp(y, x); }); return R.Unit; };
    TL.sortBy = function (a, f) { a.sort(function (x, y) { return cmpNul(f(x), f(y)); }); return R.Unit; };
    TL.sortByDescending = function (a, f) { a.sort(function (x, y) { return cmpNul(f(y), f(x)); }); return R.Unit; };
    TL.sortWith = function (a, k) { k = fnCmp(k); a.sort(function (x, y) { return k(x, y); }); return R.Unit; };
    TL.reverse = function (a) { a.reverse(); return R.Unit; };
    TL.shuffle = function (a, rnd) { R.embaralhar(a, rnd); return R.Unit; };
    TL.fill = function (a, v) { a.fill(v); return R.Unit; };
    TL.subList = function (a, i, j) {
      if (i < 0) throw novaExc("IndexOutOfBoundsException", "fromIndex = " + i);
      if (j > a.length) throw novaExc("IndexOutOfBoundsException", "toIndex = " + j);
      if (i > j) throw novaExc("IllegalArgumentException", "fromIndex(" + i + ") > toIndex(" + j + ")");
      return a.slice(i, j);
    };
    TL.binarySearch = function (a, x) { var lo = 0, hi = a.length - 1; while (lo <= hi) { var m = (lo + hi) >>> 1, c = cmp(a[m], x); if (c < 0) lo = m + 1; else if (c > 0) hi = m - 1; else return m; } return -(lo + 1); };
    TL.equals = function (a, b) { return eq(a, b); };
    TL.hashCode = function (a) { return hash(a); };
    TL.$size = function (a) { return a.length; };
    TL.first = function (a, f) { if (!f) { if (!a.length) throw vazia(); return a[0]; } return TI.first(a, f); };
    TL.last = function (a, f) { if (!f) { if (!a.length) throw vazia(); return a[a.length - 1]; } return TI.last(a, f); };
    TL.contentToString = function (a) { return str(a); };

    /* ---------- Array ---------- */
    TA.get = function (a, i) { return R.idx1(a, i); };
    TA.set = function (a, i, v) { R.sidx(a, [i], v); return R.Unit; };
    TA.$size = function (a) { return a.a.length; };
    TA.contentToString = function (a) { return R.strIter(a.a, null); };
    TA.contentDeepToString = function (a) { return "[" + a.a.map(function (x) { return x instanceof KArr ? TA.contentDeepToString(x) : str(x); }).join(", ") + "]"; };
    TA.contentEquals = function (a, b) { return eq(a.a, b.a); };
    TA.sort = function (a) { a.a.sort(cmp); return R.Unit; };
    TA.sortDescending = function (a) { a.a.sort(function (x, y) { return cmp(y, x); }); return R.Unit; };
    TA.fill = function (a, v) { a.a.fill(v); return R.Unit; };
    TA.reverse = function (a) { a.a.reverse(); return R.Unit; };
    TA.copyOf = function (a, n) { var b = a.a.slice(0, n === undefined ? a.a.length : n); while (b.length < (n || 0)) b.push(a.$prim === "I" ? 0 : null); return new KArr(b, a.$prim, a.$el); };
    TA.plus = function (a, x) { var b = a.a.slice(); if (x instanceof KArr || Array.isArray(x)) b.push.apply(b, els(x)); else b.push(x); return new KArr(b, a.$prim, a.$el); };
    TA.toList = function (a) { return a.a.slice(); };
    TA.asList = function (a) { return imut(a.a); };
    TA.sumOf = function (a, f) { return TI.sumOf(a.a, f); };
    TA.sortedArray = function (a) { return new KArr(a.a.slice().sort(cmp), a.$prim, a.$el); };
    TA.sliceArray = function (a, r) { return new KArr(els(r).map(function (i) { return a.a[i]; }), a.$prim, a.$el); };

    /* ---------- Set ---------- */
    TS.add = function (s, x) { return s.add(x); };
    TS.addAll = function (s, c) { var m = false; els(c).forEach(function (x) { if (s.add(x)) m = true; }); return m; };
    TS.remove = function (s, x) { return s.del(x); };
    TS.removeAll = function (s, c) { var m = false; if (typeof c === "function") { s.els().forEach(function (x) { if (c(x)) { s.del(x); m = true; } }); return m; } els(c).forEach(function (x) { if (s.del(x)) m = true; }); return m; };
    TS.removeIf = TS.removeAll;
    TS.retainAll = function (s, c) { var m = false; s.els().forEach(function (x) { if (!R.contem(c, x)) { s.del(x); m = true; } }); return m; };
    TS.clear = function (s) { s.mp = new KMap(s.$hash, 16); return R.Unit; };
    TS.contains = function (s, x) { return s.has(x); };
    TS.plusAssign = function (s, x) { if (Array.isArray(x) || x instanceof KSet) els(x).forEach(function (y) { s.add(y); }); else s.add(x); return R.Unit; };
    TS.minusAssign = function (s, x) { if (Array.isArray(x) || x instanceof KSet) els(x).forEach(function (y) { s.del(y); }); else s.del(x); return R.Unit; };
    TS.$size = function (s) { return s.mp.m.size; };
    TS.isEmpty = function (s) { return s.mp.m.size === 0; };
    TS.equals = function (s, o) { return s.m_equals(o); };

    /* ---------- Map ---------- */
    function valOuNull(v) { return v === undefined ? null : v; }
    TM.get = function (m, k) { return valOuNull(m.get(k)); };
    TM.withDefault = TM.withDefaultMutable = function (m, f) { var r = novoMapa(m.$hash); m.entradas().forEach(function (e) { r.put(e.k, e.v); }); r.$def = f; return r; };
    TM.getValue = function (m, k) { if (!m.tem(k) && m.$def) return m.$def(k); if (!m.tem(k)) throw novaExc("NoSuchElementException", "Key " + str(k) + " is missing in the map."); return m.get(k); };
    TM.getOrDefault = function (m, k, d) { return m.tem(k) ? m.get(k) : d; };
    TM.getOrElse = function (m, k, f) { return m.tem(k) ? m.get(k) : f(); };
    TM.getOrPut = function (m, k, f) { if (m.tem(k)) return m.get(k); var v = f(); m.put(k, v); return v; };
    TM.put = function (m, k, v) { return valOuNull(m.put(k, v)); };
    TM.set = function (m, k, v) { m.put(k, v); return R.Unit; };
    TM.putAll = function (m, o) { if (o instanceof KMap) o.entradas().forEach(function (e) { m.put(e.k, e.v); }); else els(o).forEach(function (p) { m.put(p.p_first, p.p_second); }); return R.Unit; };
    TM.putIfAbsent = function (m, k, v) { if (m.tem(k)) return m.get(k); m.put(k, v); return null; };
    TM.remove = function (m, k) { return m.tem(k) ? m.del(k) : null; };
    TM.clear = function (m) { m.m.clear(); m.bk = null; return R.Unit; };
    TM.containsKey = function (m, k) { return m.tem(k); };
    TM.containsValue = function (m, v) { return m.entradas().some(function (e) { return eq(e.v, v); }); };
    TM.contains = TM.containsKey;
    TM.isEmpty = function (m) { return m.m.size === 0; };
    TM.isNotEmpty = function (m) { return m.m.size > 0; };
    TM.isNullOrEmpty = TM.isEmpty;
    TM.count = function (m, f) { if (!f) return m.m.size; return entradas(m).filter(function (e) { return f(e); }).length; };
    TM.$size = function (m) { return m.m.size; };
    TM.$keys = function (m) { var s = setDe(m.entradas().map(function (e) { return e.k; }), false); s.$visao = m; return s; };
    TM.$values = function (m) { return m.entradas().map(function (e) { return e.v; }); };
    TM.$entries = function (m) { return setDe(entradas(m), false); };
    TM.forEach = function (m, f) { return TI.forEach(m, f); };
    TM.map = function (m, f) { return entradas(m).map(function (e) { return chamar2(f, e); }); };
    TM.mapNotNull = function (m, f) { return entradas(m).map(function (e) { return f(e); }).filter(function (x) { return x !== null; }); };
    TM.flatMap = function (m, f) { var r = []; entradas(m).forEach(function (e) { r.push.apply(r, els(f(e))); }); return r; };
    TM.filter = function (m, f) { var r = novoMapa(false); entradas(m).forEach(function (e) { if (chamar2(f, e)) r.put(e.e.k, e.e.v); }); return r; };
    TM.filterNot = function (m, f) { var r = novoMapa(false); entradas(m).forEach(function (e) { if (!chamar2(f, e)) r.put(e.e.k, e.e.v); }); return r; };
    TM.filterKeys = function (m, f) { var r = novoMapa(false); m.entradas().forEach(function (e) { if (f(e.k)) r.put(e.k, e.v); }); return r; };
    TM.filterValues = function (m, f) { var r = novoMapa(false); m.entradas().forEach(function (e) { if (f(e.v)) r.put(e.k, e.v); }); return r; };
    TM.mapValues = function (m, f) { var r = novoMapa(false); entradas(m).forEach(function (e) { r.put(e.e.k, f(e)); }); return r; };
    TM.mapKeys = function (m, f) { var r = novoMapa(false); entradas(m).forEach(function (e) { r.put(f(e), e.e.v); }); return r; };
    TM.any = function (m, f) { return f ? entradas(m).some(function (e) { return chamar2(f, e); }) : m.m.size > 0; };
    TM.all = function (m, f) { return entradas(m).every(function (e) { return chamar2(f, e); }); };
    TM.none = function (m, f) { return f ? !entradas(m).some(function (e) { return chamar2(f, e); }) : m.m.size === 0; };
    TM.maxByOrNull = function (m, f) { return TI.maxByOrNull(entradas(m), f); };
    TM.minByOrNull = function (m, f) { return TI.minByOrNull(entradas(m), f); };
    TM.maxBy = function (m, f) { return TI.maxBy(entradas(m), f); };
    TM.minBy = function (m, f) { return TI.minBy(entradas(m), f); };
    TM.toList = function (m) { return m.entradas().map(function (e) { return R.par(e.k, e.v); }); };
    TM.toMap = TM.toMutableMap = function (m) { var r = novoMapa(false); m.entradas().forEach(function (e) { r.put(e.k, e.v); }); return r; };
    TM.toSortedMap = function (m) { var r = B.TreeMap(); m.entradas().forEach(function (e) { r.put(e.k, e.v); }); return r; };
    TM.firstKey = function (m) { var es = m.entradas(); if (!es.length) throw novaExc("NoSuchElementException", null); return es[0].k; };
    TM.lastKey = function (m) { var es = m.entradas(); if (!es.length) throw novaExc("NoSuchElementException", null); return es[es.length - 1].k; };
    TM.firstEntry = function (m) { var es = entradas(m); return es.length ? es[0] : null; };
    TM.lastEntry = function (m) { var es = entradas(m); return es.length ? es[es.length - 1] : null; };
    TM.floorKey = function (m, k) { var r = null; m.entradas().forEach(function (e) { if (cmp(e.k, k) <= 0) r = e.k; }); return r; };
    TM.ceilingKey = function (m, k) { var es = m.entradas(); for (var i = 0; i < es.length; i++) if (cmp(es[i].k, k) >= 0) return es[i].k; return null; };
    TM.plus = function (m, x) { var r = TM.toMap(m); if (x instanceof KMap) x.entradas().forEach(function (e) { r.put(e.k, e.v); }); else if (Array.isArray(x)) x.forEach(function (p) { r.put(p.p_first, p.p_second); }); else r.put(x.p_first, x.p_second); return r; };
    TM.minus = function (m, k) { var r = TM.toMap(m); if (Array.isArray(k)) k.forEach(function (x) { r.del(x); }); else r.del(k); return r; };
    TM.plusAssign = function (m, x) { if (x instanceof KMap) x.entradas().forEach(function (e) { m.put(e.k, e.v); }); else if (Array.isArray(x)) x.forEach(function (p) { m.put(p.p_first, p.p_second); }); else m.put(x.p_first, x.p_second); return R.Unit; };
    TM.minusAssign = function (m, k) { m.del(k); return R.Unit; };
    TM.entries = TM.$entries;
    TM.iterator = function (m) { return iterador(entradas(m)); };
    TM.sumOf = function (m, f) { return TI.sumOf(entradas(m), f); };
    TM.sortedBy = function (m, f) { return TI.sortedBy(entradas(m), f); };
    TM.joinToString = function (m, a, b, c, d, e2, f) { return TI.joinToString(entradas(m), a, b, c, d, e2, f); };
    TM.joinToString.$p = TI.joinToString.$p;
    TM.equals = function (m, o) { return m.m_equals(o); };
    TM.asSequence = function (m) { return R.seqDe(entradas(m)); };
    TM.groupBy = function (m, f) { return TI.groupBy(entradas(m), f); };

    /* ---------- Range ---------- */
    TR.$first = function (r) { return valR(r.f, r.t) === r.f && r.t === "Char" ? ch(r.f) : r.f; };
    TR.$last = function (r) { return r.t === "Char" ? ch(r.l) : r.l; };
    TR.$start = TR.$first;
    TR.$endInclusive = TR.$last;
    TR.$step = function (r) { return r.s; };
    TR.contains = function (r, x) { return R.contem(r, x); };
    TR.isEmpty = function (r) { return r.vazio(); };
    TR.reversed = function (r) { return new KRange(r.l, r.f, r.t === "Long" ? -r.s : -r.s, r.t); };
    TR.count = function (r, f) { return f ? TI.count(r, f) : r.els().length; };
    TR.first = function (r) { if (r.vazio()) throw novaExc("NoSuchElementException", "Progression " + str(r) + " is empty."); return r.t === "Char" ? ch(r.f) : r.f; };
    TR.last = function (r) { if (r.vazio()) throw novaExc("NoSuchElementException", "Progression " + str(r) + " is empty."); return r.t === "Char" ? ch(r.l) : r.l; };
    TR.random = function (r, rnd) { if (r.vazio()) throw novaExc("NoSuchElementException", "Cannot get random in empty range: " + str(r)); return R.sortearFaixa(r, rnd); };
    TR.step = function (r, s) { return R.step(r, s); };
    TR.coerce = null;

    /* ---------- Any / Null ---------- */
    TAny.toString = function (o) { return str(o); };
    TAny.equals = function (o, x) { return eq(o, x); };
    TAny.hashCode = function (o) { return hash(o); };
    TAny.let = function (o, f) { return f(o); };
    TAny.also = function (o, f) { f(o); return o; };
    TAny.apply = function (o, f) { f(o); return o; };
    TAny.run = function (o, f) { return f(o); };
    TAny.takeIf = function (o, f) { return f(o) ? o : null; };
    TAny.takeUnless = function (o, f) { return f(o) ? null : o; };
    TAny.to = function (a, b) { return R.par(a, b); };
    TAny.compareTo = function (a, b) { return cmp(a, b); };
    TAny.$javaClass = function (o) { return { $refClasse: { $nome: R.nomeJavaV(o) } }; };
    TAny.use = function (o, f) { try { return f(o); } finally { if (o && typeof o.m_close === "function") o.m_close(); } };
    TNull.toString = function () { return "null"; };
    TNull.isNullOrEmpty = TNull.isNullOrBlank = function () { return true; };
    TNull.orEmpty = function () { return ""; };
    TNull.equals = function (o, x) { return x === null || x === undefined; };
    TNull.hashCode = function () { return 0; };
    TNull.let = TNull.also = TNull.run = TNull.apply = TNull.takeIf = null;
    delete TNull.let; delete TNull.also; delete TNull.run; delete TNull.apply; delete TNull.takeIf;
    TNull.plus = function (o, x) { return "null" + str(x); };

    /* ---------- funções globais de matemática ---------- */
    function dbl(x) { return new D(x); }
    function nd(x) { return num(x); }
    B.PI = new D(Math.PI); B.E = new D(Math.E);
    B.sqrt = function (x) { return x instanceof F ? new F(Math.fround(Math.sqrt(x.v))) : dbl(Math.sqrt(nd(x))); };
    B.pow = function (x, y) { return dbl(Math.pow(nd(x), nd(y))); };
    B.abs = function (x) { if (typeof x === "number") return x === -2147483648 ? x : Math.abs(x); if (typeof x === "bigint") return x < 0n ? BigInt.asIntN(64, -x) : x; if (x instanceof F) return new F(Math.abs(x.v)); return dbl(Math.abs(nd(x))); };
    ["sin", "cos", "tan", "asin", "acos", "atan", "exp", "floor", "ceil", "cbrt", "log10", "log2"].forEach(function (n) { B[n] = function (x) { return dbl(Math[n](nd(x))); }; });
    B.ln = function (x) { return dbl(Math.log(nd(x))); };
    B.log = function (x, b) { return dbl(Math.log(nd(x)) / Math.log(nd(b))); };
    B.atan2 = function (y, x) { return dbl(Math.atan2(nd(y), nd(x))); };
    B.hypot = function (x, y) { return dbl(Math.hypot(nd(x), nd(y))); };
    B.truncate = function (x) { return dbl(Math.trunc(nd(x))); };
    B.round = function (x) { return dbl(rint(nd(x))); };
    B.sign = function (x) { return x instanceof D ? dbl(Math.sign(x.v)) : Math.sign(nd(x)); };
    B.max = function (a, b) { if (typeof a === "number" && typeof b === "number") return Math.max(a, b); if (typeof a === "bigint") return a > b ? a : b; return dbl(Math.max(nd(a), nd(b))); };
    B.min = function (a, b) { if (typeof a === "number" && typeof b === "number") return Math.min(a, b); if (typeof a === "bigint") return a < b ? a : b; return dbl(Math.min(nd(a), nd(b))); };
    function rint(x) { var r = Math.round(x); if (Math.abs(x % 1) === 0.5) r = 2 * Math.round(x / 2); return r; }
    R.rint = rint;

    /* ---------- números (métodos) ---------- */
    function paraInt(x) { if (x !== x) return 0; if (x >= 2147483647) return 2147483647; if (x <= -2147483648) return -2147483648; return Math.trunc(x) | 0; }
    function paraLong(x) { if (x !== x) return 0n; if (x >= 9223372036854775807) return 9223372036854775807n; if (x <= -9223372036854775808) return -9223372036854775808n; return BigInt(Math.trunc(x)); }
    R.paraInt = paraInt;
    TN.toInt = function (x) { if (typeof x === "number") return x; if (typeof x === "bigint") return Number(BigInt.asIntN(32, x)); return paraInt(nd(x)); };
    TN.toLong = function (x) { if (typeof x === "bigint") return x; if (typeof x === "number") return BigInt(x); return paraLong(nd(x)); };
    TN.toDouble = function (x) { return dbl(nd(x)); };
    TN.toFloat = function (x) { return new F(Math.fround(nd(x))); };
    TN.toShort = function (x) { var v = TN.toInt(x); return (v << 16) >> 16; };
    TN.toByte = function (x) { var v = TN.toInt(x); return (v << 24) >> 24; };
    TN.toChar = function (x) { return ch(TN.toInt(x) & 0xffff); };
    TN.toUInt = function (x) { return TN.toInt(x) >>> 0; };
    TN.toString = function (x, radix) { if (radix && (typeof x === "number" || typeof x === "bigint")) return x.toString(radix); return str(x); };
    TN.coerceAtLeast = function (x, m) { return cmp(x, m) < 0 ? m : x; };
    TN.coerceAtMost = function (x, m) { return cmp(x, m) > 0 ? m : x; };
    TN.coerceIn = function (x, a, b) { if (a instanceof KRange) { b = a.t === "Char" ? ch(a.l) : a.l; a = a.t === "Char" ? ch(a.f) : a.f; } if (cmp(a, b) > 0) throw novaExc("IllegalArgumentException", "Cannot coerce value to an empty range: maximum " + str(b) + " is less than minimum " + str(a) + "."); return cmp(x, a) < 0 ? a : cmp(x, b) > 0 ? b : x; };
    TN.compareTo = function (a, b) { return cmp(a, b); };
    TN.equals = function (a, b) { return eq(a, b); };
    TN.plus = R.plus; TN.minus = R.minus; TN.times = R.times; TN.div = R.div; TN.rem = R.rem;
    TN.mod = function (a, b) { if (typeof a === "number") { if (b === 0) throw novaExc("ArithmeticException", "/ by zero"); var r = a % b; return r !== 0 && (r ^ b) < 0 ? r + b : r; } if (typeof a === "bigint") { var r2 = a % big(b); return r2 !== 0n && (r2 < 0n) !== (big(b) < 0n) ? r2 + big(b) : r2; } var x = nd(a), y = nd(b), r3 = x % y; return dbl(r3 !== 0 && (r3 < 0) !== (y < 0) ? r3 + y : r3); };
    TN.floorDiv = function (a, b) { if (b === 0) throw novaExc("ArithmeticException", "/ by zero"); return Math.floor(a / b) | 0; };
    TN.inc = R.inc; TN.dec = R.dec; TN.unaryMinus = R.neg;
    TN.rangeTo = function (a, b) { return R.faixa(a, b, false); };
    TN.rangeUntil = function (a, b) { return R.faixa(a, b, true); };
    TN.until = function (a, b) { return R.faixa(a, b, true); };
    TN.downTo = function (a, b) { return R.downTo(a, b); };
    TN.$absoluteValue = function (x) { return B.abs(x); };
    TN.$sign = function (x) { return B.sign(x); };
    TN.pow = function (x, n) { if (x instanceof F) return new F(Math.fround(Math.pow(x.v, nd(n)))); return dbl(Math.pow(nd(x), nd(n))); };
    TN.roundToInt = function (x) { var v = nd(x); if (v !== v) throw novaExc("IllegalArgumentException", "Cannot round NaN value."); return paraInt(Math.floor(v + 0.5)); };
    TN.roundToLong = function (x) { var v = nd(x); if (v !== v) throw novaExc("IllegalArgumentException", "Cannot round NaN value."); return paraLong(Math.floor(v + 0.5)); };
    TN.isNaN = function (x) { return nd(x) !== nd(x); };
    TN.isInfinite = function (x) { var v = nd(x); return v === Infinity || v === -Infinity; };
    TN.isFinite = function (x) { return isFinite(nd(x)); };
    TN.hashCode = function (x) { return hash(x); };
    TN.and = function (a, b) { return R.bit("and", a, b); }; TN.or = function (a, b) { return R.bit("or", a, b); }; TN.xor = function (a, b) { return R.bit("xor", a, b); };
    TN.shl = function (a, b) { return R.bit("shl", a, b); }; TN.shr = function (a, b) { return R.bit("shr", a, b); }; TN.ushr = function (a, b) { return R.bit("ushr", a, b); };
    TN.inv = function (a) { return typeof a === "bigint" ? ~a : ~a; };
    TN.countOneBits = function (a) { var n = 0, v = a >>> 0; while (v) { n += v & 1; v >>>= 1; } return n; };
    TN.toBigDecimal = function (x) { return x; };
    TN.format = function () { throw new Error("format"); };
    TDouble.toString = function (x) { return str(x); };

    /* ---------- Boolean ---------- */
    TBool.not = function (b) { return !b; };
    TBool.and = function (a, b) { return a && b; }; TBool.or = function (a, b) { return a || b; }; TBool.xor = function (a, b) { return a !== b; };
    TBool.compareTo = function (a, b) { return cmp(a, b); };

    /* ---------- Char ---------- */
    function cs(c) { return String.fromCharCode(c.c); }
    TC.$code = function (c) { return c.c; };
    TC.toInt = function (c) { return c.c; };
    TC.toChar = function (c) { return c; };
    TC.toString = function (c) { return cs(c); };
    TC.isDigit = function (c) { return /\p{Nd}/u.test(cs(c)); };
    TC.isLetter = function (c) { return /\p{L}/u.test(cs(c)); };
    TC.isLetterOrDigit = function (c) { return /[\p{L}\p{Nd}]/u.test(cs(c)); };
    TC.isUpperCase = function (c) { return /\p{Lu}/u.test(cs(c)); };
    TC.isLowerCase = function (c) { return /\p{Ll}/u.test(cs(c)); };
    TC.isWhitespace = function (c) { return /[\s\u001c-\u001f]/.test(cs(c)) && c.c !== 0xa0 && c.c !== 0x2007 && c.c !== 0x202f || c.c === 0xa0; };
    TC.uppercaseChar = TC.toUpperCase = function (c) { var u = cs(c).toUpperCase(); return u.length === 1 ? ch(u.charCodeAt(0)) : c; };
    TC.lowercaseChar = TC.toLowerCase = function (c) { var u = cs(c).toLowerCase(); return u.length === 1 ? ch(u.charCodeAt(0)) : c; };
    TC.uppercase = function (c) { return cs(c).toUpperCase(); };
    TC.lowercase = function (c) { return cs(c).toLowerCase(); };
    TC.titlecase = TC.uppercase;
    TC.digitToInt = function (c) { var v = parseInt(cs(c), 36); if (!/[0-9]/.test(cs(c))) throw novaExc("IllegalArgumentException", "Char " + cs(c) + " is not a decimal digit"); return v; };
    TC.digitToIntOrNull = function (c) { return /[0-9]/.test(cs(c)) ? parseInt(cs(c), 10) : null; };
    TC.plus = function (c, x) { return typeof x === "string" ? cs(c) + x : R.plus(c, x); };
    TC.minus = R.minus;
    TC.compareTo = function (a, b) { return a.c - b.c; };
    TC.equals = function (a, b, ic) { if (ic && b instanceof Ch) return cs(a).toLowerCase() === cs(b).toLowerCase(); return a === b; };
    TC.rangeTo = function (a, b) { return R.faixa(a, b, false); };
    TC.isVowel = null;
    TC.repeat = null;

    /* ---------- String ---------- */
    function nfe(s) { return R.nativos(novaExc("NumberFormatException", "For input string: \"" + s + "\""), ["java.base/java.lang.NumberFormatException.forInputString(NumberFormatException.java:67)", "java.base/java.lang.Integer.parseInt(Integer.java:565)", "java.base/java.lang.Integer.parseInt(Integer.java:662)"]); }
    function parseIntK(s, radix) {
      radix = radix || 10;
      var re = radix === 10 ? /^[+-]?\d+$/ : radix === 16 ? /^[+-]?[0-9a-fA-F]+$/ : radix === 2 ? /^[+-]?[01]+$/ : /^[+-]?[0-9a-zA-Z]+$/;
      if (!re.test(s)) return null;
      var v = parseInt(s, radix);
      if (v > 2147483647 || v < -2147483648 || v !== v) return null;
      return v;
    }
    function parseLongK(s) { if (!/^[+-]?\d+$/.test(s)) return null; var v = BigInt(s); if (v > 9223372036854775807n || v < -9223372036854775808n) return null; return v; }
    function parseDoubleK(s) {
      var t = s.trim();
      if (/^[+-]?(NaN|Infinity)$/.test(t)) return t.indexOf("NaN") >= 0 ? NaN : (t.charAt(0) === "-" ? -Infinity : Infinity);
      if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?[fFdD]?$/.test(t)) return null;
      return parseFloat(t.replace(/[fFdD]$/, ""));
    }
    R.parseIntK = parseIntK;
    TSt.$length = function (s) { return s.length; };
    TSt.$indices = function (s) { return new KRange(0, s.length - 1, 1, "Int"); };
    TSt.$lastIndex = function (s) { return s.length - 1; };
    TSt.length = function (s) { return s.length; };
    TSt.get = function (s, i) { return R.idx1(s, i); };
    TSt.toInt = function (s, radix) { var v = parseIntK(s, radix); if (v === null) throw nfe(s); return v; };
    TSt.toIntOrNull = function (s, radix) { return parseIntK(s, radix); };
    TSt.toLong = function (s) { var v = parseLongK(s); if (v === null) throw R.nativos(novaExc("NumberFormatException", "For input string: \"" + s + "\""), ["java.base/java.lang.NumberFormatException.forInputString(NumberFormatException.java:67)", "java.base/java.lang.Long.parseLong(Long.java:711)", "java.base/java.lang.Long.parseLong(Long.java:836)"]); return v; };
    TSt.toLongOrNull = function (s) { return parseLongK(s); };
    TSt.toDouble = function (s) { var v = parseDoubleK(s); if (v === null) throw R.nativos(novaExc("NumberFormatException", s.trim() === "" ? "empty String" : "For input string: \"" + s + "\""), ["java.base/jdk.internal.math.FloatingDecimal.readJavaFormatString(FloatingDecimal.java:2054)", "java.base/jdk.internal.math.FloatingDecimal.parseDouble(FloatingDecimal.java:110)", "java.base/java.lang.Double.parseDouble(Double.java:792)"]); return dbl(v); };
    TSt.toDoubleOrNull = function (s) { var v = parseDoubleK(s); return v === null ? null : dbl(v); };
    TSt.toFloat = function (s) { var v = parseDoubleK(s); if (v === null) throw novaExc("NumberFormatException", "For input string: \"" + s + "\""); return new F(Math.fround(v)); };
    TSt.toFloatOrNull = function (s) { var v = parseDoubleK(s); return v === null ? null : new F(Math.fround(v)); };
    TSt.toBoolean = function (s) { return s.toLowerCase() === "true"; };
    TSt.toBooleanStrict = function (s) { if (s === "true") return true; if (s === "false") return false; throw novaExc("IllegalArgumentException", "The string doesn't represent a boolean value: " + s); };
    TSt.toBooleanStrictOrNull = function (s) { return s === "true" ? true : s === "false" ? false : null; };
    TSt.uppercase = TSt.toUpperCase = function (s) { return s.toUpperCase(); };
    TSt.lowercase = TSt.toLowerCase = function (s) { return s.toLowerCase(); };
    TSt.capitalize = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    TSt.decapitalize = function (s) { return s.charAt(0).toLowerCase() + s.slice(1); };
    TSt.replaceFirstChar = function (s, f) { if (!s) return s; var r = f(ch(s.charCodeAt(0))); return str(r) + s.slice(1); };
    var ESP = /^[\s\u001c-\u001f]+|[\s\u001c-\u001f]+$/g;
    TSt.trim = function (s, f) { if (f) { var a = 0, b = s.length; while (a < b && f(ch(s.charCodeAt(a)))) a++; while (b > a && f(ch(s.charCodeAt(b - 1)))) b--; return s.slice(a, b); } return s.replace(ESP, ""); };
    TSt.trimStart = function (s) { return s.replace(/^[\s\u001c-\u001f]+/, ""); };
    TSt.trimEnd = function (s) { return s.replace(/[\s\u001c-\u001f]+$/, ""); };
    TSt.isEmpty = function (s) { return s.length === 0; };
    TSt.isNotEmpty = function (s) { return s.length > 0; };
    TSt.isBlank = function (s) { return /^[\s\u001c-\u001f]*$/.test(s); };
    TSt.isNotBlank = function (s) { return !TSt.isBlank(s); };
    TSt.isNullOrEmpty = TSt.isEmpty; TSt.isNullOrBlank = TSt.isBlank;
    TSt.orEmpty = function (s) { return s; };
    TSt.ifEmpty = function (s, f) { return s.length ? s : f(); };
    TSt.ifBlank = function (s, f) { return TSt.isBlank(s) ? f() : s; };
    function ic(s, x, ignorar) { return ignorar ? [s.toLowerCase(), String(x).toLowerCase()] : [s, x]; }
    function txt(x) { return x instanceof Ch ? String.fromCharCode(x.c) : x; }
    TSt.startsWith = function (s, p, ign) { if (typeof ign === "number") return s.startsWith(txt(p), ign); var a = ic(s, txt(p), ign); return a[0].startsWith(a[1]); };
    TSt.startsWith.$p = ["prefix", "ignoreCase"];
    TSt.endsWith = function (s, p, ign) { var a = ic(s, txt(p), ign); return a[0].endsWith(a[1]); };
    TSt.endsWith.$p = ["suffix", "ignoreCase"];
    TSt.contains = function (s, p, ign) { if (p && p.$kind === "Regex") return p.re().test(s); var a = ic(s, txt(p), ign); return a[0].indexOf(a[1]) >= 0; };
    TSt.contains.$p = ["other", "ignoreCase"];
    TSt.indexOf = function (s, p, ini, ign) { var a = ic(s, txt(p), ign); return a[0].indexOf(a[1], ini || 0); };
    TSt.lastIndexOf = function (s, p) { return s.lastIndexOf(txt(p)); };
    TSt.indexOfFirst = function (s, f) { for (var i = 0; i < s.length; i++) if (f(ch(s.charCodeAt(i)))) return i; return -1; };
    TSt.indexOfLast = function (s, f) { for (var i = s.length - 1; i >= 0; i--) if (f(ch(s.charCodeAt(i)))) return i; return -1; };
    TSt.substring = function (s, a, b) {
      if (a instanceof KRange) { b = a.l + 1; a = a.f; }
      if (b === undefined) b = s.length;
      if (a < 0 || b > s.length || a > b) throw novaExc("StringIndexOutOfBoundsException", "Range [" + a + ", " + b + ") out of bounds for length " + s.length);
      return s.slice(a, b);
    };
    TSt.substringBefore = function (s, d, f) { var i = s.indexOf(txt(d)); return i < 0 ? (f === undefined ? s : f) : s.slice(0, i); };
    TSt.substringAfter = function (s, d, f) { var i = s.indexOf(txt(d)); return i < 0 ? (f === undefined ? s : f) : s.slice(i + txt(d).length); };
    TSt.substringBeforeLast = function (s, d, f) { var i = s.lastIndexOf(txt(d)); return i < 0 ? (f === undefined ? s : f) : s.slice(0, i); };
    TSt.substringAfterLast = function (s, d, f) { var i = s.lastIndexOf(txt(d)); return i < 0 ? (f === undefined ? s : f) : s.slice(i + txt(d).length); };
    TSt.replace = function (s, a, b, ign) {
      if (a && a.$kind === "Regex") return s.replace(a.re("g"), typeof b === "function" ? function () { return str(b(R.matchDe(arguments))); } : String(b).replace(/\$(\d)/g, "$$$1"));
      a = txt(a); b = txt(b);
      if (ign) return s.replace(new RegExp(escRe(a), "gi"), function () { return b; });
      return s.split(a).join(b);
    };
    TSt.replace.$p = ["oldValue", "newValue", "ignoreCase"];
    TSt.replaceFirst = function (s, a, b) { if (a && a.$kind === "Regex") return s.replace(a.re(), b); var i = s.indexOf(txt(a)); return i < 0 ? s : s.slice(0, i) + txt(b) + s.slice(i + txt(a).length); };
    TSt.split = function (s) {
      var seps = Array.prototype.slice.call(arguments, 1).filter(function (x) { return x !== undefined; });
      var limite = 0;
      if (seps.length && typeof seps[seps.length - 1] === "number") limite = seps.pop();
      if (seps.length && typeof seps[seps.length - 1] === "boolean") seps.pop();
      if (seps.length === 1 && seps[0] && seps[0].$kind === "Regex") { var r0 = s.split(seps[0].re("g")); return r0; }
      if (seps.length === 1 && seps[0] instanceof KArr) seps = seps[0].a;
      seps = seps.map(txt);
      if (seps.length === 1) { var r = s.split(seps[0]); if (limite > 0 && r.length > limite) r = r.slice(0, limite - 1).concat([r.slice(limite - 1).join(seps[0])]); return r; }
      var re = new RegExp(seps.map(escRe).join("|"), "g");
      return s.split(re);
    };
    TSt.split.$p = ["delimiters", "ignoreCase", "limit"];
    // nomes dos parâmetros (para os argumentos nomeados: "7".padStart(length = 3, padChar = '0'))
    R.$nomesTSt = [["padStart", ["length", "padChar"]], ["padEnd", ["length", "padChar"]], ["replace", ["oldValue", "newValue", "ignoreCase"]], ["replaceFirst", ["oldValue", "newValue", "ignoreCase"]],
      ["indexOf", ["string", "startIndex", "ignoreCase"]], ["lastIndexOf", ["string", "startIndex", "ignoreCase"]], ["substring", ["startIndex", "endIndex"]], ["equals", ["other", "ignoreCase"]],
      ["compareTo", ["other", "ignoreCase"]], ["repeat", ["n"]], ["toInt", ["radix"]], ["toLong", ["radix"]], ["toIntOrNull", ["radix"]], ["trimMargin", ["marginPrefix"]], ["take", ["n"]], ["drop", ["n"]],
      ["takeLast", ["n"]], ["dropLast", ["n"]], ["substringBefore", ["delimiter", "missingDelimiterValue"]], ["substringAfter", ["delimiter", "missingDelimiterValue"]], ["removePrefix", ["prefix"]], ["removeSuffix", ["suffix"]]];
    TSt.lines = function (s) { return s.split(/\r\n|\n|\r/); };
    TSt.repeat = function (s, n) { if (n < 0) throw novaExc("IllegalArgumentException", "Count 'n' must be non-negative, but was " + n + "."); return s.repeat(n); };
    TSt.reversed = function (s) { return Array.from(s).reverse().join(""); };
    TSt.padStart = function (s, n, c) { return s.padStart(n, c === undefined ? " " : txt(c)); };
    TSt.padEnd = function (s, n, c) { return s.padEnd(n, c === undefined ? " " : txt(c)); };
    TSt.removePrefix = function (s, p) { return s.startsWith(p) ? s.slice(p.length) : s; };
    TSt.removeSuffix = function (s, p) { return s.endsWith(p) ? s.slice(0, s.length - p.length) : s; };
    TSt.removeSurrounding = function (s, a, b) { b = b === undefined ? a : b; return s.length >= a.length + b.length && s.startsWith(a) && s.endsWith(b) ? s.slice(a.length, s.length - b.length) : s; };
    TSt.trimIndent = function (s) {
      var ls = s.split("\n");
      if (ls.length && /^\s*$/.test(ls[0])) ls.shift();
      if (ls.length && /^\s*$/.test(ls[ls.length - 1])) ls.pop();
      var min = Infinity;
      ls.forEach(function (l) { if (/\S/.test(l)) min = Math.min(min, /^[ \t]*/.exec(l)[0].length); });
      if (min === Infinity) min = 0;
      return ls.map(function (l) { return /\S/.test(l) ? l.slice(min) : ""; }).join("\n");
    };
    TSt.trimMargin = function (s, m) {
      m = m === undefined ? "|" : m;
      var ls = s.split("\n");
      if (ls.length && /^\s*$/.test(ls[0])) ls.shift();
      if (ls.length && /^\s*$/.test(ls[ls.length - 1])) ls.pop();
      return ls.map(function (l) { var t = l.replace(/^[ \t]*/, ""); return t.startsWith(m) ? t.slice(m.length) : l; }).join("\n");
    };
    TSt.prependIndent = function (s, ind) { ind = ind === undefined ? "    " : ind; return s.split("\n").map(function (l) { return ind + l; }).join("\n"); };
    TSt.format = function (s) { return R.formatar(s, Array.prototype.slice.call(arguments, 1)); };
    TSt.equals = function (s, o, ign) { if (ign) return typeof o === "string" && s.toLowerCase() === o.toLowerCase(); return s === o; };
    TSt.equals.$p = ["other", "ignoreCase"];
    TSt.compareTo = function (s, o, ign) { return ign ? R.cmpStr(s.toLowerCase(), o.toLowerCase()) : R.cmpStr(s, o); };
    TSt.plus = function (s, x) { return s + str(x); };
    TSt.hashCode = function (s) { return X.hashStr(s); };
    TSt.toCharArray = function (s) { return new KArr(els(s), "C"); };
    TSt.toList = function (s) { return els(s); };
    TSt.toSet = function (s) { return setDe(els(s), false); };
    TSt.toMutableList = TSt.toList;
    TSt.chars = TSt.toList;
    TSt.first = function (s, f) { if (!f) { if (!s.length) throw novaExc("NoSuchElementException", "Char sequence is empty."); return ch(s.charCodeAt(0)); } for (var i = 0; i < s.length; i++) { var c = ch(s.charCodeAt(i)); if (f(c)) return c; } throw novaExc("NoSuchElementException", "Char sequence contains no character matching the predicate."); };
    TSt.last = function (s, f) { if (!f) { if (!s.length) throw novaExc("NoSuchElementException", "Char sequence is empty."); return ch(s.charCodeAt(s.length - 1)); } for (var i = s.length - 1; i >= 0; i--) { var c = ch(s.charCodeAt(i)); if (f(c)) return c; } throw novaExc("NoSuchElementException", "Char sequence contains no character matching the predicate."); };
    TSt.firstOrNull = function (s, f) { return TI.firstOrNull(els(s), f); };
    TSt.lastOrNull = function (s, f) { return TI.lastOrNull(els(s), f); };
    TSt.filter = function (s, f) { return els(s).filter(function (c) { return f(c); }).map(function (c) { return String.fromCharCode(c.c); }).join(""); };
    TSt.filterNot = function (s, f) { return els(s).filter(function (c) { return !f(c); }).map(function (c) { return String.fromCharCode(c.c); }).join(""); };
    TSt.take = function (s, n) { return s.slice(0, Math.max(0, n)); };
    TSt.drop = function (s, n) { return s.slice(n); };
    TSt.takeLast = function (s, n) { return n <= 0 ? "" : s.slice(-n); };
    TSt.dropLast = function (s, n) { return s.slice(0, Math.max(0, s.length - n)); };
    TSt.takeWhile = function (s, f) { var i = 0; while (i < s.length && f(ch(s.charCodeAt(i)))) i++; return s.slice(0, i); };
    TSt.dropWhile = function (s, f) { var i = 0; while (i < s.length && f(ch(s.charCodeAt(i)))) i++; return s.slice(i); };
    TSt.chunked = function (s, n, f) { var r = []; for (var i = 0; i < s.length; i += n) r.push(f ? f(s.slice(i, i + n)) : s.slice(i, i + n)); return r; };
    TSt.windowed = function (s, n, p, parc) { p = p || 1; var r = []; for (var i = 0; i < s.length; i += p) { if (i + n > s.length && !parc) break; r.push(s.slice(i, i + n)); } return r; };
    TSt.count = function (s, f) { if (!f) return s.length; return els(s).filter(function (c) { return f(c); }).length; };
    TSt.matches = function (s, r) { var re = r && r.$kind === "Regex" ? r.src : r; return new RegExp("^(?:" + re + ")$").test(s); };
    TSt.toRegex = function (s) { return B.Regex(s); };
    TSt.single = function (s) { if (s.length !== 1) throw novaExc(s.length ? "IllegalArgumentException" : "NoSuchElementException", s.length ? "Char sequence has more than one element." : "Char sequence is empty."); return ch(s.charCodeAt(0)); };
    TSt.elementAt = function (s, i) { return R.idx1(s, i); };
    TSt.getOrNull = function (s, i) { return i >= 0 && i < s.length ? ch(s.charCodeAt(i)) : null; };
    TSt.getOrElse = function (s, i, f) { return i >= 0 && i < s.length ? ch(s.charCodeAt(i)) : f(i); };
    TA.decodeToString = function (a) { return new TextDecoder().decode(new Uint8Array(a.a.map(function (b) { return b & 255; }))); };
    // kotlin.io.encoding.Base64 (estável no 2.2)
    (function () {
      var o = new KObj(); o.$nome = "Base64"; o.$nomeJava = "kotlin.io.encoding.Base64$Default";
      var bytes = function (a) { return a && a.a ? a.a.map(function (b) { return b & 255; }) : Array.from(new TextEncoder().encode(String(a))); };
      o.m_encode = function (a) { var b = bytes(a), t = ""; for (var i = 0; i < b.length; i++) t += String.fromCharCode(b[i]); return btoa(t); };
      o.m_decode = function (s) {
        var t; try { t = atob(String(s)); } catch (x) { throw novaExc("IllegalArgumentException", "Invalid symbol"); }
        var r = []; for (var i = 0; i < t.length; i++) r.push((t.charCodeAt(i) << 24) >> 24); return new KArr(r, "B");
      };
      o.m_encodeToByteArray = function (a) { return TSt.encodeToByteArray(o.m_encode(a)); };
      KC.Base64 = o;
    })();
    TSt.encodeToByteArray = function (s) { return new KArr(Array.from(new TextEncoder().encode(s)).map(function (b) { return (b << 24) >> 24; }), "B"); };
    TSt.iterator = function (s) { return iterador(els(s)); };
    TSt.subSequence = TSt.substring;
    TSt.commonPrefixWith = function (s, o) { var i = 0; while (i < s.length && i < o.length && s[i] === o[i]) i++; return s.slice(0, i); };
    TSt.asSequence = function (s) { return R.seqDe(els(s)); };
    TSt.uppercaseFirst = null;
    // as funções de coleção que valem para os caracteres
    ["map", "mapIndexed", "mapNotNull", "forEach", "forEachIndexed", "any", "all", "none", "sumOf", "groupBy", "associate", "associateWith", "associateBy", "zip", "withIndex", "toSortedSet", "distinct", "sorted", "sortedBy", "sortedDescending", "flatMap", "fold", "reduce", "partition", "maxOrNull", "minOrNull", "max", "min", "maxBy", "minBy", "maxByOrNull", "minByOrNull", "find", "findLast", "indexOf", "random", "shuffled", "toHashSet", "joinToString", "onEach", "groupingBy", "zipWithNext", "filterIndexed", "maxOf", "minOf"].forEach(function (n) {
      if (!TSt[n]) TSt[n] = function (s) { var a = Array.prototype.slice.call(arguments, 1); if (n === "indexOf") return s.indexOf(txt(a[0])); return TI[n].apply(null, [els(s)].concat(a)); };
    });
    TSt.joinToString = null; delete TSt.joinToString;
    TSt.sorted = function (s) { return els(s).sort(cmp); };

    /* ---------- objetos estáticos do Java ---------- */
    function objEst(nome, membros) { var o = new KObj(); o.$nome = nome; for (var k in membros) o[k] = membros[k]; KC[nome] = o; return o; }
    objEst("String", { m_format: function (f) { var a = Array.prototype.slice.call(arguments, 1); if (f && f.$locale) { f = a.shift(); } return R.formatar(f, a); }, m_valueOf: function (x) { return str(x); }, m_join: function (sep, xs) { return els(xs).map(str).join(sep); } });
    objEst("Integer", { m_parseInt: function (s, r) { var v = parseIntK(s, r); if (v === null) throw nfe(s); return v; }, m_valueOf: function (s) { return typeof s === "string" ? KC.Integer.m_parseInt(s) : s; }, p_MAX_VALUE: 2147483647, p_MIN_VALUE: -2147483648, m_toBinaryString: function (n) { return (n >>> 0).toString(2); }, m_toHexString: function (n) { return (n >>> 0).toString(16); }, m_toOctalString: function (n) { return (n >>> 0).toString(8); }, m_max: Math.max, m_min: Math.min, m_sum: function (a, b) { return (a + b) | 0; }, m_toString: function (n, r) { return n === undefined ? "class java.lang.Integer" : n.toString(r || 10); }, m_compare: function (a, b) { return a < b ? -1 : a > b ? 1 : 0; } });
    objEst("Math", { m_sqrt: B.sqrt, m_pow: B.pow, m_abs: B.abs, m_max: B.max, m_min: B.min, m_random: function () { return dbl(R.aleatorio()); }, p_PI: new D(Math.PI), p_E: new D(Math.E), m_floor: B.floor, m_ceil: B.ceil, m_round: function (x) { return x instanceof F ? Math.floor(x.v + 0.5) : BigInt(Math.floor(nd(x) + 0.5)); }, m_sin: B.sin, m_cos: B.cos, m_log: B.ln, m_log10: B.log10, m_exp: B.exp, m_hypot: B.hypot, m_cbrt: B.cbrt, m_floorDiv: TN.floorDiv, m_floorMod: TN.mod, m_toRadians: function (x) { return dbl(nd(x) * Math.PI / 180); }, m_toDegrees: function (x) { return dbl(nd(x) * 180 / Math.PI); }, m_signum: function (x) { return dbl(Math.sign(nd(x))); }, m_addExact: function (a, b) { var r = a + b; if (r > 2147483647 || r < -2147483648) throw novaExc("ArithmeticException", "integer overflow"); return r; }, m_multiplyExact: function (a, b) { var r = a * b; if (typeof a === "bigint") { var rb = a * b; if (rb > 9223372036854775807n || rb < -9223372036854775808n) throw novaExc("ArithmeticException", "long overflow"); return rb; } if (r > 2147483647 || r < -2147483648) throw novaExc("ArithmeticException", "integer overflow"); return r; } });
    /* ---------- java.time.LocalDate (o básico) ---------- */
    var MESES = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    var DIAS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
    function bissexto(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
    function diasMes(y, m) { return [31, bissexto(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }
    function enumJava(nomes, i, tipo) { var o = new KObj(); o.$nome = tipo; o.$nomeJava = "java.time." + tipo; o.p_name = nomes[i]; o.p_ordinal = i; o.p_value = i + 1; o.m_toString = function () { return nomes[i]; }; o.m_equals = function (x) { return x && x.$nome === tipo && x.p_ordinal === i; }; o.m_hashCode = function () { return i; }; o.m_compareTo = function (x) { return i - x.p_ordinal; }; o.m_getValue = function () { return i + 1; }; return o; }
    function LD() {}
    LD.prototype = Object.create(KObj.prototype);
    LD.prototype.$nome = "LocalDate"; LD.prototype.$nomeJava = "java.time.LocalDate"; LD.prototype.$tipos = { LocalDate: 1, Comparable: 1 };
    function ld(y, m, d) {
      if (m < 1 || m > 12) throw novaExc("DateTimeException", "Invalid value for MonthOfYear (valid values 1 - 12): " + m);
      if (d < 1 || d > 31) throw novaExc("DateTimeException", "Invalid value for DayOfMonth (valid values 1 - 28/31): " + d);
      if (d > diasMes(y, m)) throw novaExc("DateTimeException", d === 29 ? "Invalid date 'February 29' as '" + y + "' is not a leap year" : "Invalid date '" + MESES[m - 1] + " " + d + "'");
      var o = new LD(); o.y = y; o.m = m; o.d = d; return o;
    }
    function epoch(o) { return Math.round(Date.UTC(o.y, o.m - 1, o.d) / 86400000); }
    function deEpoch(n) { var dt = new Date(n * 86400000); return ld(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()); }
    function mais(o, meses) { var t = o.y * 12 + (o.m - 1) + meses; var y = Math.floor(t / 12), m = t - y * 12 + 1; return ld(y, m, Math.min(o.d, diasMes(y, m))); }
    var nInt = function (x) { return typeof x === "bigint" ? Number(x) : x; };
    Object.defineProperties(LD.prototype, {
      p_year: { get: function () { return this.y; } }, p_monthValue: { get: function () { return this.m; } }, p_dayOfMonth: { get: function () { return this.d; } },
      p_month: { get: function () { return enumJava(MESES, this.m - 1, "Month"); } },
      p_dayOfWeek: { get: function () { return enumJava(DIAS, ((epoch(this) % 7) + 7 + 3) % 7, "DayOfWeek"); } },
      p_dayOfYear: { get: function () { return epoch(this) - epoch(ld(this.y, 1, 1)) + 1; } },
      p_leapYear: { get: function () { return bissexto(this.y); } }
    });
    LD.prototype.m_isLeapYear = function () { return bissexto(this.y); };
    LD.prototype.m_lengthOfMonth = function () { return diasMes(this.y, this.m); };
    LD.prototype.m_lengthOfYear = function () { return bissexto(this.y) ? 366 : 365; };
    LD.prototype.m_plusDays = function (n) { return deEpoch(epoch(this) + nInt(n)); };
    LD.prototype.m_minusDays = function (n) { return deEpoch(epoch(this) - nInt(n)); };
    LD.prototype.m_plusWeeks = function (n) { return deEpoch(epoch(this) + 7 * nInt(n)); };
    LD.prototype.m_minusWeeks = function (n) { return deEpoch(epoch(this) - 7 * nInt(n)); };
    LD.prototype.m_plusMonths = function (n) { return mais(this, nInt(n)); };
    LD.prototype.m_minusMonths = function (n) { return mais(this, -nInt(n)); };
    LD.prototype.m_plusYears = function (n) { return mais(this, 12 * nInt(n)); };
    LD.prototype.m_minusYears = function (n) { return mais(this, -12 * nInt(n)); };
    LD.prototype.m_withDayOfMonth = function (n) { return ld(this.y, this.m, n); };
    LD.prototype.m_withMonth = function (n) { return ld(this.y, n, Math.min(this.d, diasMes(this.y, n))); };
    LD.prototype.m_withYear = function (n) { return ld(n, this.m, Math.min(this.d, diasMes(n, this.m))); };
    LD.prototype.m_compareTo = function (o) { return epoch(this) - epoch(o); };
    LD.prototype.m_isBefore = function (o) { return epoch(this) < epoch(o); };
    LD.prototype.m_isAfter = function (o) { return epoch(this) > epoch(o); };
    LD.prototype.m_isEqual = function (o) { return epoch(this) === epoch(o); };
    LD.prototype.m_equals = function (o) { return o instanceof LD && epoch(this) === epoch(o); };
    LD.prototype.m_hashCode = function () { return (this.y << 11) + (this.m << 6) + this.d; };
    LD.prototype.m_toString = function () { var p2 = function (x) { return (x < 10 ? "0" : "") + x; }; return (this.y < 1000 ? ("000" + this.y).slice(-4) : String(this.y)) + "-" + p2(this.m) + "-" + p2(this.d); };
    LD.prototype.m_toEpochDay = function () { return BigInt(epoch(this)); };
    objEst("LocalDate", {
      m_of: function (y, m, d) { return ld(y, typeof m === "object" && m ? m.p_value : m, d); },
      m_now: function () { var dt = new Date(); return ld(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()); },
      m_parse: function (s) { var mm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!mm) throw novaExc("DateTimeParseException", "Text '" + s + "' could not be parsed at index 0"); return ld(+mm[1], +mm[2], +mm[3]); },
      m_ofEpochDay: function (n) { return deEpoch(nInt(n)); }
    });
    /* ---------- kotlin.KotlinVersion ---------- */
    function KV(a, b, c) {
      if (c === undefined) c = 0;
      if (a < 0 || a > 255 || b < 0 || b > 255 || c < 0 || c > 255) throw novaExc("IllegalArgumentException", "Version components are out of range: " + a + "." + b + "." + c);
      var o = new KObj(); o.$nome = "KotlinVersion"; o.$nomeJava = "kotlin.KotlinVersion"; o.$tipos = { KotlinVersion: 1, Comparable: 1, Any: 1 };
      o.p_major = a; o.p_minor = b; o.p_patch = c; var v = (a << 16) + (b << 8) + c;
      o.m_toString = function () { return a + "." + b + "." + c; };
      o.m_compareTo = function (x) { return v - ((x.p_major << 16) + (x.p_minor << 8) + x.p_patch); };
      o.m_equals = function (x) { return !!x && x.$nome === "KotlinVersion" && o.m_compareTo(x) === 0; };
      o.m_hashCode = function () { return v; };
      o.m_isAtLeast = function (ma, mi, pa) { return v >= (ma << 16) + (mi << 8) + (pa || 0); };
      return o;
    }
    B.KotlinVersion = function (a, b, c) { return KV(a, b, c); };
    objEst("KotlinVersion", { p_CURRENT: KV(2, 5, 0), p_MAX_COMPONENT_VALUE: 255 });
    objEst("ChronoUnit", {});
    ["DAYS", "WEEKS", "MONTHS", "YEARS"].forEach(function (u) {
      var o = new KObj(); o.$nome = "ChronoUnit"; o.m_toString = function () { return u.charAt(0) + u.slice(1).toLowerCase(); };
      o.m_between = function (a, b) {
        if (u === "DAYS") return BigInt(epoch(b) - epoch(a));
        if (u === "WEEKS") return BigInt(Math.trunc((epoch(b) - epoch(a)) / 7));
        var meses = (b.y * 12 + b.m) - (a.y * 12 + a.m); if (meses > 0 && b.d < a.d) meses--; else if (meses < 0 && b.d > a.d) meses++;
        return BigInt(u === "MONTHS" ? meses : Math.trunc(meses / 12));
      };
      KC.ChronoUnit["p_" + u] = o;
    });
    objEst("System", { m_currentTimeMillis: function () { return BigInt(Math.floor(R.agoraMs())); }, m_nanoTime: function () { return BigInt(Math.floor(R.agoraMs() * 1e6)); }, m_exit: function (n) { throw new X.Sinal("exit", n | 0); }, m_lineSeparator: function () { return "\n"; }, m_getProperty: function (k) { return { "user.name": "ana", "user.home": "/home/ana", "os.name": "Linux", "java.version": "25.0.5", "line.separator": "\n", "user.dir": "/home/ana" }[k] || null; }, m_getenv: function (k) { return { HOME: "/home/ana", USER: "ana", LANG: "pt_BR.UTF-8" }[k] || null; } });
    KC.System.p_in = (function () { var o = new KObj(); o.$nome = "InputStream"; return o; })();
    Object.defineProperty(KC.System, "p_out", { get: function () { var o = new KObj(); o.m_println = function (x) { return arguments.length ? B.println(x) : B.println(); }; o.m_print = B.print; o.m_printf = function (f) { R.escrever(R.formatar(f, Array.prototype.slice.call(arguments, 1))); return o; }; o.m_flush = function () { return R.Unit; }; return o; } });
    Object.defineProperty(KC.System, "p_err", { get: function () { var o = new KObj(); o.m_println = function (x) { ctx.escrever("err", (arguments.length ? str(x) : "") + "\n"); return R.Unit; }; o.m_print = function (x) { ctx.escrever("err", str(x)); return R.Unit; }; return o; } });
    objEst("Thread", { m_sleep: function (ms) { if (R.coDormir) R.coDormir(ms); else R.relogioVirtual += Number(ms); return R.Unit; }, m_currentThread: function () { var t = new KObj(); var n = R.coThread ? R.coThread() : "main"; t.p_name = n; t.m_getName = function () { return n; }; t.m_toString = function () { return "Thread[#" + (n === "main" ? 1 : 30) + "," + n + ",5," + (n === "main" ? "main" : "main") + "]"; }; return t; } });
    objEst("Character", { m_isDigit: TC.isDigit, m_isLetter: TC.isLetter, m_isUpperCase: TC.isUpperCase, m_isLowerCase: TC.isLowerCase, m_isWhitespace: TC.isWhitespace, m_toUpperCase: TC.uppercaseChar, m_toLowerCase: TC.lowercaseChar, m_getNumericValue: function (c) { return parseInt(cs(c), 36); }, m_isLetterOrDigit: TC.isLetterOrDigit });
    objEst("Objects", { m_equals: function (a, b) { return eq(a, b); }, m_hash: function () { return hash(Array.prototype.slice.call(arguments)); }, m_requireNonNull: function (x, m) { if (x === null) throw novaExc("NullPointerException", m === undefined ? null : m); return x; }, m_isNull: function (x) { return x === null; } });
    objEst("Arrays", { m_toString: function (a) { return a === null ? "null" : R.strIter(a.a, null); }, m_sort: function (a) { a.a.sort(cmp); return R.Unit; }, m_asList: function () { var a = Array.prototype.slice.call(arguments); if (a.length === 1 && a[0] instanceof KArr) a = a[0].a; return imut(a.slice()); }, m_fill: function (a, v) { a.a.fill(v); return R.Unit; } });
    objEst("Collections", { m_sort: function (a) { a.sort(cmp); return R.Unit; }, m_reverse: function (a) { a.reverse(); return R.Unit; }, m_max: function (a) { return TI.max(a); }, m_min: function (a) { return TI.min(a); }, m_shuffle: function (a) { R.embaralhar(a); return R.Unit; }, m_emptyList: function () { return imut([]); }, m_unmodifiableList: function (a) { return imut(a.slice()); } });
    objEst("Locale", { p_US: { $locale: "US" }, p_ROOT: { $locale: "ROOT" }, p_ENGLISH: { $locale: "US" }, m_getDefault: function () { return { $locale: "pt_BR", m_toString: function () { return "pt_BR"; } }; } });

    /* ---------- StringBuilder ---------- */
    function SB() {}
    R.classe(SB, null, "StringBuilder", ["StringBuilder", "CharSequence", "Appendable"], [], {});
    SB.prototype.$nomeJava = "java.lang.StringBuilder";
    SB.prototype.$i = SB.prototype.$ini = function (x) { this.s = x === undefined || typeof x === "number" ? "" : str(x); };
    SB.prototype.m_append = function (x) { this.s += x instanceof Ch ? String.fromCharCode(x.c) : str(x); return this; };
    SB.prototype.m_appendLine = function (x) { this.s += (x === undefined ? "" : str(x)) + "\n"; return this; };
    SB.prototype.m_insert = function (i, x) { this.s = this.s.slice(0, i) + str(x) + this.s.slice(i); return this; };
    SB.prototype.m_toString = function () { return this.s; };
    SB.prototype.m_reverse = function () { this.s = Array.from(this.s).reverse().join(""); return this; };
    SB.prototype.m_clear = function () { this.s = ""; return this; };
    SB.prototype.m_setLength = function (n) { this.s = this.s.slice(0, n); return R.Unit; };
    SB.prototype.m_deleteCharAt = function (i) { if (i < 0 || i >= this.s.length) throw novaExc("StringIndexOutOfBoundsException", "index " + i + ",length " + this.s.length); this.s = this.s.slice(0, i) + this.s.slice(i + 1); return this; };
    SB.prototype.m_delete = function (a, b) { this.s = this.s.slice(0, a) + this.s.slice(b); return this; };
    SB.prototype.m_setCharAt = function (i, c) { this.s = this.s.slice(0, i) + String.fromCharCode(c.c) + this.s.slice(i + 1); return R.Unit; };
    SB.prototype.m_get = function (i) { return R.idx1(this.s, i); };
    SB.prototype.m_set = SB.prototype.m_setCharAt;
    SB.prototype.m_indexOf = function (x) { return this.s.indexOf(str(x)); };
    SB.prototype.m_isEmpty = function () { return this.s.length === 0; };
    SB.prototype.m_isNotEmpty = function () { return this.s.length > 0; };
    SB.prototype.m_replace = function (a, b, x) { this.s = this.s.slice(0, a) + str(x) + this.s.slice(b); return this; };
    SB.prototype.m_substring = function (a, b) { return this.s.slice(a, b === undefined ? this.s.length : b); };
    SB.prototype.m_repeat = function (x, n) { this.s += str(x).repeat(n); return this; };
    SB.prototype.m_lines = function () { return TSt.lines(this.s); };
    SB.prototype.m_trim = function () { return this.s.trim(); };
    Object.defineProperty(SB.prototype, "p_length", { get: function () { return this.s.length; } });
    B.StringBuilder = function (x) { var o = new SB(); o.$i(x); return o; };
    B.buildString = function (f) { var o = B.StringBuilder(); f(o); return o.s; };
    KC.StringBuilder = SB;

    /* ---------- Regex ---------- */
    function Rx() {}
    R.classe(Rx, null, "Regex", ["Regex"], [], {});
    Rx.prototype.$kind = undefined;
    Rx.prototype.$nomeJava = "kotlin.text.Regex";
    Rx.prototype.re = function (fl) { return new RegExp(this.src, (fl || "") + (this.ic ? "i" : "")); };
    Rx.prototype.m_toString = function () { return this.src; };
    Rx.prototype.m_matches = function (s) { return new RegExp("^(?:" + this.src + ")$", this.ic ? "i" : "").test(s); };
    Rx.prototype.m_containsMatchIn = function (s) { return this.re().test(s); };
    Rx.prototype.m_find = function (s) { var m = this.re().exec(s); return m ? R.matchDe(m) : null; };
    Rx.prototype.m_findAll = function (s) { var r = [], re = this.re("g"), m; while ((m = re.exec(s))) { r.push(R.matchDe(m)); if (!m[0].length) re.lastIndex++; } return R.seqDe(r); };
    Rx.prototype.m_replace = function (s, b) { return TSt.replace(s, this, b); };
    Rx.prototype.m_split = function (s) { return s.split(this.re("g")); };
    Rx.prototype.m_matchEntire = function (s) { var m = new RegExp("^(?:" + this.src + ")$").exec(s); return m ? R.matchDe(m) : null; };
    R.$nomesTSt.forEach(function (x) { if (TSt[x[0]] && !TSt[x[0]].$p) TSt[x[0]].$p = x[1]; });
    B.Regex = function (s, op) { var o = new Rx(); o.src = s; o.$kind = "Regex"; o.ic = !!(op && op.$ic); return o; };
    R.matchDe = function (m) {
      var arr = Array.isArray(m) ? m : Array.prototype.slice.call(m, 0, m.length - 2);
      var o = new KObj(); o.$nome = "MatchResult";
      o.p_value = arr[0]; o.p_groupValues = Array.from(arr).map(function (x) { return x === undefined ? "" : x; });
      o.p_range = new KRange(m.index || 0, (m.index || 0) + arr[0].length - 1, 1, "Int");
      o.p_destructured = { m_component1: function () { return arr[1]; }, m_component2: function () { return arr[2]; }, m_component3: function () { return arr[3]; } };
      o.m_toString = function () { return "MatchResult(value=" + arr[0] + ")"; };
      return o;
    };
  });

  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));
