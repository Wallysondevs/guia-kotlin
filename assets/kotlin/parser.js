/* =====================================================================
   parser.js — a sintaxe do Kotlin do editor: tokens (lexer.js) → árvore.
   Nós: {k, p, f, …}. Erros de sintaxe com o texto do kotlinc
   ("syntax error: Expecting ')'." etc.).
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});
  var ErroK = K.ErroK;

  var MODIFICADORES = { "public": 1, "private": 1, "protected": 1, "internal": 1, "open": 1, "final": 1, "abstract": 1, "override": 1, "data": 1, "sealed": 1, "enum": 1, "inner": 1, "companion": 1, "lateinit": 1, "const": 1, "inline": 1, "infix": 1, "operator": 1, "suspend": 1, "tailrec": 1, "vararg": 1, "crossinline": 1, "noinline": 1, "external": 1, "annotation": 1, "value": 1, "expect": 1, "actual": 1, "reified": 1, "fun": 0 };

  function Parser(toks, src) { this.t = toks; this.i = 0; this.src = src; }
  var P = Parser.prototype;
  P.ver = function (k) { return this.t[Math.min(this.i + (k || 0), this.t.length - 1)]; };
  P.prox = function () { var t = this.t[this.i]; if (this.i < this.t.length - 1) this.i++; return t; };
  P.eh = function (v, k) { var t = this.ver(k); return (t.t === "op" || t.t === "kw") && t.v === v; };
  P.ehId = function (v, k) { var t = this.ver(k); return t.t === "id" && (v === undefined || t.v === v); };
  P.aceita = function (v) { if (this.eh(v)) return this.prox(); return null; };
  P.anterior = function () { return this.t[this.i - 1] || this.t[0]; };
  P.erro = function (msg, t) {
    t = t || this.ver();
    // como o kotlinc: o erro aponta para onde o token esperado deveria estar
    throw new ErroK(msg, t.p, t.t === "fim" ? t.p : t.f);
  };
  P.erroEm = function (msg, p, f) { throw new ErroK(msg, p, f); };
  P.espera = function (v) {
    if (this.eh(v)) return this.prox();
    var t = this.ver();
    if (v === ")" || v === "]" || v === "}" || v === ">") {
      // o kotlinc aponta logo depois do último token
      var a = this.anterior();
      if (t.nl || t.t === "fim") throw new ErroK("syntax error: Expecting '" + v + "'.", a.f, a.f + 1, { fimLinha: true });
    }
    this.erro("syntax error: Expecting '" + v + "'.");
  };
  P.nome = function (oque) {
    var t = this.ver();
    if (t.t === "id") return this.prox();
    // palavras "soft" já são id; aceitamos algumas palavras-chave como nome de membro
    this.erro("syntax error: Expecting " + (oque || "a name") + ".");
  };
  P.fimStmt = function () {
    var t = this.ver();
    if (t.v === ";" && t.t === "op") return;
    if (t.nl || t.t === "fim" || (t.t === "op" && t.v === "}")) return;
    this.erro("syntax error: Unexpected tokens (use ';' to separate expressions on the same line).");
  };
  function no(k, p, f, o) { o = o || {}; o.k = k; o.p = p; o.f = f; return o; }

  /* ---------------- arquivo ---------------- */
  P.arquivo = function () {
    var decls = [], imports = [], pacote = null;
    this.pularPv();
    if (this.eh("package")) { var a = this.prox(); var n = this.qualificado(); pacote = n; this.fimStmt(); }
    this.pularPv();
    while (this.ehId("import")) {
      var ti = this.prox();
      var partes = [this.nome().v], tudo = false, alias = null;
      while (this.eh(".")) {
        this.prox();
        if (this.eh("*")) { this.prox(); tudo = true; break; }
        partes.push(this.nome().v);
      }
      if (this.ehId("as")) { this.prox(); alias = this.nome().v; }
      if (this.eh("as")) { this.prox(); alias = this.nome().v; }
      imports.push(no("import", ti.p, this.anterior().f, { partes: partes, tudo: tudo, alias: alias }));
      this.fimStmt(); this.pularPv();
    }
    while (this.ver().t !== "fim") {
      decls.push(this.declaracao(true));
      this.pularPv();
    }
    return { pacote: pacote, imports: imports, decls: decls };
  };
  P.qualificado = function () { var s = this.nome().v; while (this.eh(".")) { this.prox(); s += "." + this.nome().v; } return s; };
  P.pularPv = function () { while (this.eh(";")) this.prox(); };

  P.anotacoes = function () {
    var r = [];
    while (this.eh("@") && this.ver(1).t === "id") {
      var a = this.prox(); var n = this.prox();
      while (this.eh(".") && this.ver(1).t === "id") { this.prox(); this.prox(); }
      if (this.eh(":") ) { this.prox(); this.nome(); }
      if (this.eh("(") && !this.ver().nl) this.argumentos();
      r.push(n.v);
    }
    return r;
  };
  P.modificadores = function () {
    var m = {}, anot = this.anotacoes();
    while (true) {
      var t = this.ver();
      if (t.t === "id" && MODIFICADORES[t.v]) {
        // "value class", "data class", "enum class", "companion object", "inner class", "fun interface"…
        var s = this.ver(1);
        var ehMod = s.t === "id" || (s.t === "kw" && /^(class|fun|val|var|object|interface)$/.test(s.v));
        if (!ehMod) break;
        if (t.v === "value" && !(s.v === "class")) break;
        if ((t.v === "data" || t.v === "enum" || t.v === "sealed" || t.v === "annotation" || t.v === "inner") && !(s.t === "kw" && /^(class|object|interface|fun)$/.test(s.v)) && !(s.t === "id" && MODIFICADORES[s.v])) break;
        if (t.v === "companion" && !(s.v === "object")) break;
        this.prox(); m[t.v] = t;
        anot = anot.concat(this.anotacoes());
        continue;
      }
      break;
    }
    m.$anot = anot;
    return m;
  };

  P.declaracao = function (topo) {
    var ini = this.ver();
    var mods = this.modificadores();
    var t = this.ver();
    if (t.t === "kw" && t.v === "fun") {
      if (this.eh("interface", 1)) { this.prox(); mods.fun = true; return this.classe(mods, ini, "interface"); }
      return this.funcao(mods, ini);
    }
    if (t.t === "kw" && (t.v === "val" || t.v === "var")) return this.propriedade(mods, ini, topo);
    if (t.t === "kw" && t.v === "class") return this.classe(mods, ini, "class");
    if (t.t === "kw" && t.v === "interface") return this.classe(mods, ini, "interface");
    if (t.t === "kw" && t.v === "object") return this.classe(mods, ini, "object");
    if (t.t === "kw" && t.v === "typealias") {
      this.prox(); var n = this.nome(); var tp = this.tparams(); this.espera("="); var ty = this.tipo();
      this.fimStmt();
      return no("typealias", ini.p, this.anterior().f, { nome: n.v, tipo: ty, tparams: tp });
    }
    if (topo) {
      if (t.t === "id" && t.v === "import") this.erro("syntax error: imports are only allowed in the beginning of file.");
      // expressão solta no topo do arquivo
      this.erro("syntax error: Expecting a top level declaration.");
    }
    return null;
  };

  P.tparams = function () {
    var r = [];
    if (!this.eh("<")) return r;
    this.prox();
    do {
      var mods = this.modificadores();
      var vari = null;
      if (this.eh("in")) { this.prox(); vari = "in"; } else if (this.ehId("out")) { this.prox(); vari = "out"; }
      var n = this.nome();
      var lim = null;
      if (this.aceita(":")) lim = this.tipo();
      r.push({ nome: n.v, vari: vari, limite: lim, reified: !!mods.reified, p: n.p, f: n.f });
    } while (this.aceita(","));
    this.espera(">");
    return r;
  };
  P.restricoes = function (tparams) {
    if (!this.ehId("where")) return;
    this.prox();
    do {
      var n = this.nome(); this.espera(":"); var ty = this.tipo();
      tparams.forEach(function (tp) { if (tp.nome === n.v && !tp.limite) tp.limite = ty; });
    } while (this.aceita(","));
  };

  /* ---------------- funções ---------------- */
  P.funcao = function (mods, ini) {
    this.espera("fun");
    var tparams = this.tparams();
    var recv = null, nomeT;
    // fun Tipo.nome(…) / fun <T> List<T>.nome(…)
    var salva = this.i;
    if (this.ver().t === "id" && (this.eh(".", 1) || this.eh("<", 1) || this.eh("?", 1) || this.eh("?.", 1))) {
      try {
        var tr = this.tipoSimples();
        if (this.eh(".")) { this.prox(); recv = tr; }
        else if (this.eh("?.")) { this.prox(); recv = Object.assign({}, tr, { nul: true }); }   // fun String?.ouPadrao()
        else { this.i = salva; }
      } catch (e) { this.i = salva; }
    } else if (this.eh("(") ) {
      // fun (Int).nome — raro; tipo entre parênteses
      try { var tr2 = this.tipo(); if (this.eh(".")) { this.prox(); recv = tr2; } else this.i = salva; } catch (e) { this.i = salva; }
    }
    if (this.ver().t !== "id") {
      if (this.eh("(")) { nomeT = null; }
      else this.erro("syntax error: Expecting function name or receiver type.");
    }
    nomeT = this.ver().t === "id" ? this.prox() : null;
    if (!this.eh("(")) this.erro("syntax error: Expecting '('.");
    var params = this.parametros(false);
    var ret = null;
    if (this.aceita(":")) ret = this.tipo();
    this.restricoes(tparams);
    var corpo = null, expr = null;
    if (this.eh("{")) corpo = this.bloco();
    else if (this.eh("=")) { this.prox(); this.pularNl(); expr = this.expressao(); }
    var d = no("fun", ini.p, this.anterior().f, { nome: nomeT ? nomeT.v : "", pn: nomeT ? nomeT.p : ini.p, fn: nomeT ? nomeT.f : ini.f, mods: mods, tparams: tparams, recv: recv, params: params, ret: ret, corpo: corpo, expr: expr });
    return d;
  };
  P.pularNl = function () {};
  // params de função ou do construtor primário (prim = aceita val/var)
  P.parametros = function (prim) {
    this.espera("(");
    var r = [];
    while (!this.eh(")")) {
      var ini = this.ver();
      var mods = this.modificadores();
      var prop = null;
      var valSec = null;
      if (prim === "sec" && (this.eh("val") || this.eh("var"))) { var tv = this.prox(); valSec = { v: tv.v, p: tv.p, f: tv.f }; }
      else if (prim && (this.eh("val") || this.eh("var"))) prop = this.prox().v;
      var n = this.nome("parameter name");
      var ty = null;
      if (this.aceita(":")) ty = this.tipo();
      else if (!prim || true) { if (!this.eh("=")) this.erro("an explicit type is required on a value parameter.", n); }
      var def = null;
      if (this.aceita("=")) def = this.expressao();
      r.push(no("param", ini.p, this.anterior().f, { nome: n.v, pn: n.p, fn: n.f, tipo: ty, def: def, vararg: !!mods.vararg, prop: prop, mods: mods, valSec: valSec }));
      if (!this.aceita(",")) break;
    }
    this.espera(")");
    return r;
  };

  /* ---------------- propriedades ---------------- */
  P.propriedade = function (mods, ini, topo) {
    var mut = this.prox().v === "var";
    var tparams = this.tparams();
    var recv = null;
    // val Tipo.nome: … (propriedade de extensão)
    var salva = this.i;
    if (this.ver().t === "id" && (this.eh(".", 1) || this.eh("<", 1) || this.eh("?.", 1))) {
      try {
        var tr = this.tipoSimples();
        if (this.eh(".")) { this.prox(); recv = tr; }
        else if (this.eh("?.")) { this.prox(); recv = Object.assign({}, tr, { nul: true }); }
        else if (tr.n.indexOf(".") > 0 && !tr.nul && (this.eh(":") || this.eh("=") || this.ehId("by") || this.ver().nl || this.ehId("get"))) {
          // val String.vogais: Int — o tipoSimples leu "String.vogais" como nome qualificado
          recv = Object.assign({}, tr, { n: tr.n.slice(0, tr.n.lastIndexOf(".")) }); this.i -= 1;
        } else this.i = salva;
      } catch (e) { this.i = salva; }
    }
    // desestruturação: val (a, b) = …  e  val [a, b] = … (pela posição, Kotlin 2.5)
    if (this.eh("[")) {
      this.prox(); var nomesB = [];
      do { var nb = this.nome(); var tb = null; if (this.aceita(":")) tb = this.tipo(); nomesB.push({ nome: nb.v, p: nb.p, f: nb.f, tipo: tb }); } while (this.aceita(","));
      this.espera("]"); this.espera("=");
      var eb = this.expressao();
      return no("destr", ini.p, this.anterior().f, { mut: mut, nomes: nomesB, init: eb, mods: mods });
    }
    if (this.eh("(")) {
      var pd = this.prox(), nomes = [];
      do {
        var nn = this.nome();
        var tt = null; if (this.aceita(":")) tt = this.tipo();
        nomes.push({ nome: nn.v, p: nn.p, f: nn.f, tipo: tt });
      } while (this.aceita(","));
      this.espera(")");
      this.espera("=");
      var e = this.expressao();
      return no("destr", ini.p, this.anterior().f, { mut: mut, nomes: nomes, init: e, mods: mods });
    }
    var n = this.nome("property name");
    var ty = null;
    if (this.aceita(":")) ty = this.tipo();
    var init = null, deleg = null;
    if (this.aceita("=")) init = this.expressao();
    else if (this.ehId("by")) { this.prox(); deleg = this.expressao(); }
    var get = null, set = null;
    // getter/setter (na mesma linha depois de ; ou nas linhas seguintes)
    var self = this;
    function acessor() {
      var s0 = self.i;
      var m2 = self.modificadores();
      if (self.ehId("get") && (self.eh("(", 1) || self.ver(1).nl || self.eh("=", 1) || self.eh("}", 1) || self.ver(1).t === "fim" || self.eh(";", 1) || self.ehId("set", 1) || self.ehId("private", 1))) {
        var g = self.prox();
        var gc = null, ge = null, gt = null;
        if (self.eh("(")) { self.prox(); self.espera(")"); if (self.aceita(":")) gt = self.tipo(); if (self.eh("=")) { self.prox(); ge = self.expressao(); } else if (self.eh("{")) gc = self.bloco(); }
        get = { p: g.p, corpo: gc, expr: ge, mods: m2, decl: !gc && !ge, f: self.anterior().f };
        return true;
      }
      if (self.ehId("set") && (self.eh("(", 1) || self.ver(1).nl || self.eh("}", 1) || self.ver(1).t === "fim" || self.eh(";", 1))) {
        var st = self.prox();
        var pn = "value", sc = null, se = null, ptipo = null, fcab = st.f;
        if (self.eh("(")) {
          self.prox(); pn = self.nome().v; if (self.aceita(":")) ptipo = self.tipo(); self.espera(")");
          fcab = self.ver().f;
          if (self.eh("=")) { self.prox(); se = self.expressao(); } else if (self.eh("{")) sc = self.bloco();
        }
        set = { p: st.p, param: pn, corpo: sc, expr: se, mods: m2, decl: !sc && !se, ptipo: ptipo, fcab: fcab };
        return true;
      }
      self.i = s0;
      return false;
    }
    var s1 = this.i;
    if (this.eh(";") && (this.ehId("get", 1) || this.ehId("set", 1))) this.prox();
    if (!acessor()) this.i = s1;
    else { var s2 = this.i; if (this.eh(";")) this.prox(); if (!acessor()) this.i = s2; }
    if (!get && !set) this.fimStmt();
    return no("prop", ini.p, this.anterior().f, { mut: mut, nome: n.v, pn: n.p, fn: n.f, tipo: ty, init: init, deleg: deleg, get: get, set: set, mods: mods, recv: recv, tparams: tparams });
  };

  /* ---------------- classes ---------------- */
  P.classe = function (mods, ini, tipoKw) {
    var kw = this.prox(); // class / interface / object
    var ehCompanion = !!mods.companion;
    var n = null;
    if (this.ver().t === "id" && !(tipoKw === "object" && this.ehId("by"))) n = this.prox();
    else if (!(tipoKw === "object")) this.erro("syntax error: Name expected.");
    var tparams = this.tparams();
    var prim = null, primMods = null;
    var s0 = this.i;
    var m0 = this.modificadores();
    if (this.ehId("constructor")) { this.prox(); primMods = m0; }
    else this.i = s0;
    var objCtor = null;
    if (this.eh("(") && tipoKw !== "object" && tipoKw !== "interface") prim = this.parametros(true);
    else if (this.eh("(") && tipoKw === "object") { var po0 = this.ver().p; this.parametros(true); objCtor = { p: po0, f: this.anterior().f }; }
    var supers = [];
    if (this.aceita(":")) {
      do {
        var tp0 = this.ver();
        var ty = this.tipo();
        var args = null, by = null;
        if (this.eh("(") && !this.ver().nl) args = this.argumentos();
        if (this.ehId("by")) { this.prox(); var sl0 = this.semLambda; this.semLambda = true; try { by = this.expressao(); } finally { this.semLambda = sl0; } }
        supers.push({ tipo: ty, args: args, by: by, p: tp0.p, f: this.anterior().f });
      } while (this.aceita(","));
    }
    this.restricoes(tparams);
    var corpo = [], entradas = [];
    var kind = tipoKw === "interface" ? "interface" : tipoKw === "object" ? "object" : mods.enum ? "enum" : "class";
    if (this.eh("{")) {
      this.prox(); this.pularPv();
      if (kind === "enum") entradas = this.entradasEnum();
      this.pularPv();
      while (!this.eh("}")) {
        if (this.ver().t === "fim") this.espera("}");
        corpo.push(this.membro());
        this.pularPv();
      }
      this.espera("}");
    } else if (!this.ver().nl && this.ver().t !== "fim" && !this.eh(";") && !this.eh("}")) {
      this.fimStmt();
    }
    return no("classe", ini.p, this.anterior().f, { kind: kind, objCtor: objCtor, pk: kw.p, nome: n ? n.v : (ehCompanion ? "Companion" : ""), pn: n ? n.p : kw.p, fn: n ? n.f : kw.f, mods: mods, tparams: tparams, prim: prim, primMods: primMods, supers: supers, corpo: corpo, entradas: entradas, companion: ehCompanion });
  };
  P.entradasEnum = function () {
    var r = [];
    while (this.ver().t === "id" || this.eh("@")) {
      this.anotacoes();
      var n = this.nome();
      var args = null, corpo = null;
      if (this.eh("(")) args = this.argumentos();
      if (this.eh("{")) {
        this.prox(); corpo = []; this.pularPv();
        while (!this.eh("}")) { if (this.ver().t === "fim") this.espera("}"); corpo.push(this.membro()); this.pularPv(); }
        this.espera("}");
      }
      r.push({ nome: n.v, args: args, corpo: corpo, p: n.p, f: n.f });
      if (!this.aceita(",")) break;
    }
    if (!this.aceita(";") && !this.eh("}") && r.length) {
      var fimE = this.anterior().f;
      this.erroEm("syntax error: Expecting ';' after the last enum entry or '}' to close enum class body.", fimE, fimE + 1);
    }
    return r;
  };
  P.membro = function () {
    var ini = this.ver();
    if (this.ehId("init") && this.eh("{", 1)) { this.prox(); var b = this.bloco(); return no("init", ini.p, this.anterior().f, { corpo: b }); }
    var s0 = this.i;
    var mods = this.modificadores();
    if (this.ehId("constructor")) {
      var c = this.prox();
      var params = this.parametros("sec");
      var fimParams = this.anterior().f;
      var deleg = null;
      if (this.aceita(":")) {
        var q = this.ver();
        if (!(this.eh("this") || this.eh("super"))) this.erro("syntax error: Expecting 'this' or 'super' constructor call.");
        this.prox();
        var args = this.argumentos();
        deleg = { alvo: q.v, args: args, p: q.p };
      }
      var corpo = this.eh("{") ? this.bloco() : null;
      return no("ctor", ini.p, this.anterior().f, { params: params, deleg: deleg, corpo: corpo, mods: mods, pc: c.p, fp: fimParams });
    }
    this.i = s0;
    var d = this.declaracao(false);
    if (!d) this.erro("syntax error: Expecting member declaration.");
    return d;
  };

  /* ---------------- tipos ---------------- */
  P.tipo = function () {
    var ini = this.ver();
    this.anotacoes();
    var susp = false;
    if (this.ehId("suspend") && (this.eh("(", 1) || this.ver(1).t === "id")) { this.prox(); susp = true; }
    var t;
    if (this.eh("(")) {
      // (A, B) -> C  ou  (Tipo)  ou  (Tipo)?
      var s0 = this.i;
      this.prox();
      var ps = [];
      while (!this.eh(")")) {
        // nomes de parâmetro opcionais: (nome: Int) -> …
        if (this.ver().t === "id" && this.eh(":", 1)) { this.prox(); this.prox(); }
        ps.push(this.tipo());
        if (!this.aceita(",")) break;
      }
      this.espera(")");
      if (this.eh("->")) {
        this.prox();
        var ret = this.tipo();
        t = { n: "Function", fn: { params: ps, ret: ret, recv: null, susp: susp }, args: [], nul: false };
      } else {
        if (ps.length !== 1) this.erro("syntax error: Expecting '->'.");
        t = ps[0];
        if (this.eh("?")) { this.prox(); t = Object.assign({}, t, { nul: true }); }
        // ((Int) -> Unit)?
        if (this.eh(".") && t.n !== "Function") {
          // (Tipo).() -> R (receptor entre parênteses)
          this.prox(); var t2 = this.tipo();
          if (t2.fn) { t2.fn.recv = t; t = t2; }
        }
      }
    } else {
      t = this.tipoSimples();
      // T.() -> R  (função com receptor)
      if (this.eh(".") && this.eh("(", 1)) {
        this.prox();
        var t3 = this.tipo();
        if (!t3.fn) this.erro("syntax error: Expecting '->'.");
        t3.fn.recv = t;
        t = t3;
      }
    }
    t.p = ini.p; t.f = this.anterior().f;
    return t;
  };
  P.tipoSimples = function () {
    var ini = this.ver();
    if (this.eh("*")) { this.prox(); return { n: "*", args: [], nul: false, p: ini.p, f: ini.f }; }
    if (this.ver().t !== "id") this.erro("syntax error: Type expected.");
    var n = this.prox().v;
    var args = [];
    while (true) {
      if (this.eh("<")) {
        this.prox();
        args = [];
        do {
          var vari = null;
          if (this.eh("in")) { this.prox(); vari = "in"; }
          else if (this.ehId("out") && (this.ver(1).t === "id" || this.eh("(", 1))) { this.prox(); vari = "out"; }
          var a = this.tipo(); if (vari) a = Object.assign({}, a, { vari: vari });
          args.push(a);
        } while (this.aceita(","));
        this.espera(">");
      }
      if (this.eh(".") && this.ver(1).t === "id" && !this.eh("(", 2)) {
        // nome qualificado: kotlin.collections.List, Map.Entry
        var s = this.i;
        this.prox(); var m = this.prox().v;
        n = n + "." + m; continue;
      }
      break;
    }
    var nul = false;
    while (this.eh("?") && !this.ver().nl) { this.prox(); nul = true; }
    return { n: n, args: args, nul: nul, p: ini.p, f: this.anterior().f };
  };

  /* ---------------- blocos e comandos ---------------- */
  P.bloco = function () {
    var a = this.espera("{");
    var stmts = this.comandos();
    var f = this.espera("}");
    return no("bloco", a.p, f.f, { stmts: stmts });
  };
  P.comandos = function () {
    var r = [];
    this.pularPv();
    while (!this.eh("}") && this.ver().t !== "fim") {
      r.push(this.comando());
      this.fimStmt();
      this.pularPv();
    }
    if (this.ver().t === "fim") {
      var a = this.anterior();
      throw new ErroK("syntax error: Expecting '}'.", a.f, a.f + 1, { fimArquivo: true });
    }
    return r;
  };
  P.comando = function () {
    var t = this.ver();
    // (val preco, val nome) = item: desestruturação pelo nome (Kotlin 2.5)
    if (t.t === "op" && t.v === "(" && this.ver(1).t === "kw" && (this.ver(1).v === "val" || this.ver(1).v === "var")) {
      this.prox(); var itens = [];
      do {
        var kv = this.prox(); var nn = this.nome(); var tt = null, pr = null;
        if (this.aceita(":")) tt = this.tipo();
        if (this.aceita("=")) pr = this.nome().v;
        itens.push({ mut: kv.v === "var", nome: nn.v, p: nn.p, f: nn.f, tipo: tt, prop: pr || nn.v });
      } while (this.aceita(","));
      this.espera(")"); this.espera("=");
      var ei = this.expressao();
      return no("destrNome", t.p, this.anterior().f, { itens: itens, init: ei });
    }
    // rótulo: nome@ for/while/{…}
    if (t.t === "id" && this.eh("@", 1) && this.ver(1).p === t.f) {
      var s0 = this.i;
      this.prox(); this.prox();
      var c = this.comando();
      if (c.k === "for" || c.k === "while" || c.k === "dowhile") { c.label = t.v; return c; }
      if (c.k === "expr" && c.e.k === "lambda") { c.e.label = t.v; return c; }
      c.label = t.v; return c;
    }
    if (t.t === "kw" && (t.v === "val" || t.v === "var")) return this.propriedade({}, t, false);
    if (t.t === "kw" && (t.v === "fun") && this.ver(1).t === "id") return this.funcao({}, t);
    if (t.t === "kw" && (t.v === "class" || t.v === "interface")) return this.declaracao(false);
    if (t.t === "kw" && t.v === "object" && this.ver(1).t === "id") return this.declaracao(false);
    if (t.t === "id" && MODIFICADORES[t.v] && (this.ver(1).t === "kw" && /^(class|fun|val|var|interface|object)$/.test(this.ver(1).v) || (this.ver(1).t === "id" && MODIFICADORES[this.ver(1).v] && this.ver(2).t === "kw"))) return this.declaracao(false);
    if (t.t === "op" && t.v === "@") { this.anotacoes(); return this.comando(); }
    if (t.t === "kw" && t.v === "for") return this.cmdFor();
    if (t.t === "kw" && t.v === "while") {
      this.prox(); this.espera("("); var c2 = this.expressao(); this.espera(")");
      var corpo = this.corpoLaco();
      return no("while", t.p, this.anterior().f, { cond: c2, corpo: corpo });
    }
    if (t.t === "kw" && t.v === "do") {
      this.prox();
      var corpo2 = this.eh("{") ? this.bloco() : no("bloco", this.ver().p, this.ver().f, { stmts: [this.comando()] });
      if (!this.eh("while")) this.erro("syntax error: Expecting 'while'.");
      this.prox(); this.espera("("); var c3 = this.expressao(); this.espera(")");
      return no("dowhile", t.p, this.anterior().f, { cond: c3, corpo: corpo2 });
    }
    // atribuição
    var e = this.expressao();
    var op = this.ver();
    if (op.t === "op" && /^(=|\+=|-=|\*=|\/=|%=)$/.test(op.v)) {
      if (!(e.k === "id" || e.k === "membro" || e.k === "indice" || e.k === "this")) this.erro("syntax error: Expecting an element.", op);
      this.prox();
      var v = this.expressao();
      return no("atrib", e.p, v.f, { op: op.v, alvo: e, e: v, po: op.p });
    }
    return no("expr", e.p, e.f, { e: e });
  };
  P.corpoLaco = function () {
    if (this.eh("{")) return this.bloco();
    if (this.eh(";")) { var t = this.prox(); return no("bloco", t.p, t.f, { stmts: [] }); }
    var c = this.comando();
    return no("bloco", c.p, c.f, { stmts: [c] });
  };
  P.cmdFor = function () {
    var t = this.prox();
    this.espera("(");
    var vars = null, nome = null, tipo = null, pn = 0, fn = 0;
    this.anotacoes();
    if (this.eh("val") || this.eh("var")) this.erro("syntax error: Expecting a variable name.");
    if (this.eh("(")) {
      this.prox(); vars = [];
      do { var nn = this.nome(); var tt = null; if (this.aceita(":")) tt = this.tipo(); vars.push({ nome: nn.v, p: nn.p, f: nn.f, tipo: tt }); } while (this.aceita(","));
      this.espera(")");
    } else {
      var n = this.nome("a variable name"); nome = n.v; pn = n.p; fn = n.f;
      if (this.aceita(":")) tipo = this.tipo();
    }
    if (!this.eh("in")) this.erro("syntax error: Expecting 'in'.");
    this.prox();
    var it = this.expressao();
    this.espera(")");
    var corpo = this.corpoLaco();
    return no("for", t.p, this.anterior().f, { nome: nome, pn: pn, fn: fn, tipo: tipo, vars: vars, iter: it, corpo: corpo });
  };

  /* ---------------- expressões ---------------- */
  P.expressao = function () { return this.disjuncao(); };
  P.disjuncao = function () {
    var a = this.conjuncao();
    while (this.eh("||")) { var o = this.prox(); var b = this.conjuncao(); a = no("bin", a.p, b.f, { op: "||", a: a, b: b, po: o.p }); }
    return a;
  };
  P.conjuncao = function () {
    var a = this.igualdade();
    while (this.eh("&&")) { var o = this.prox(); var b = this.igualdade(); a = no("bin", a.p, b.f, { op: "&&", a: a, b: b, po: o.p }); }
    return a;
  };
  P.igualdade = function () {
    var a = this.comparacao();
    while (!this.ver().nl && (this.eh("==") || this.eh("!=") || this.eh("===") || this.eh("!=="))) { var o = this.prox(); var b = this.comparacao(); a = no("bin", a.p, b.f, { op: o.v, a: a, b: b, po: o.p }); }
    return a;
  };
  P.comparacao = function () {
    var a = this.checagem();
    while (!this.ver().nl && (this.eh("<") || this.eh(">") || this.eh("<=") || this.eh(">="))) { var o = this.prox(); var b = this.checagem(); a = no("bin", a.p, b.f, { op: o.v, a: a, b: b, po: o.p }); }
    return a;
  };
  P.checagem = function () {
    var a = this.elvis();
    while (!this.ver().nl) {
      if (this.eh("in") || this.eh("!in")) { var o = this.prox(); var b = this.elvis(); a = no("in", a.p, b.f, { neg: o.v === "!in", e: a, col: b, po: o.p }); continue; }
      if (this.eh("is") || this.eh("!is")) { var o2 = this.prox(); var ty = this.tipo(); a = no("is", a.p, ty.f, { neg: o2.v === "!is", e: a, tipo: ty }); continue; }
      break;
    }
    return a;
  };
  P.elvis = function () {
    var a = this.infixa();
    while (this.eh("?:")) { var o = this.prox(); var b = this.infixa(); a = no("elvis", a.p, b.f, { a: a, b: b, po: o.p }); }
    return a;
  };
  P.infixa = function () {
    var a = this.intervalo();
    while (this.ver().t === "id" && !this.ver().nl && !this.ehRotuloAqui()) {
      var n = this.prox();
      var b = this.intervalo();
      a = no("infixo", a.p, b.f, { nome: n.v, a: a, b: b, pn: n.p, fn: n.f });
    }
    return a;
  };
  P.ehRotuloAqui = function () { var t = this.ver(); return this.eh("@", 1) && this.ver(1).p === t.f; };
  P.intervalo = function () {
    var a = this.aditiva();
    while (!this.ver().nl && (this.eh("..") || this.eh("..<"))) { var o = this.prox(); var b = this.aditiva(); a = no("bin", a.p, b.f, { op: o.v, a: a, b: b, po: o.p }); }
    return a;
  };
  P.aditiva = function () {
    var a = this.multiplicativa();
    while (!this.ver().nl && (this.eh("+") || this.eh("-"))) { var o = this.prox(); var b = this.multiplicativa(); a = no("bin", a.p, b.f, { op: o.v, a: a, b: b, po: o.p }); }
    return a;
  };
  P.multiplicativa = function () {
    var a = this.tipoRhs();
    while (!this.ver().nl && (this.eh("*") || this.eh("/") || this.eh("%"))) { var o = this.prox(); var b = this.tipoRhs(); a = no("bin", a.p, b.f, { op: o.v, a: a, b: b, po: o.p }); }
    return a;
  };
  P.tipoRhs = function () {
    var a = this.prefixa();
    while (this.eh("as") || this.eh("as?")) { var o = this.prox(); var ty = this.tipo(); a = no("as", a.p, ty.f, { seguro: o.v === "as?", e: a, tipo: ty, po: o.p }); }
    return a;
  };
  P.prefixa = function () {
    var t = this.ver();
    if (t.t === "op" && (t.v === "-" || t.v === "+" || t.v === "!" || t.v === "++" || t.v === "--")) {
      this.prox();
      var e = this.prefixa();
      if (t.v === "-" && e.k === "num" && !e.neg && !e.paren) { e.neg = true; e.p = t.p; e.v = typeof e.v === "bigint" ? -e.v : -e.v; return e; }
      return no(t.v === "++" || t.v === "--" ? "preinc" : "un", t.p, e.f, { op: t.v, e: e });
    }
    if (t.t === "id" && this.eh("@", 1) && this.ver(1).p === t.f && this.eh("{", 2)) {
      this.prox(); this.prox();
      var l = this.posfixa(); if (l.k === "lambda") l.label = t.v; return l;
    }
    if (t.t === "op" && t.v === "@") { this.anotacoes(); return this.prefixa(); }
    return this.posfixa();
  };
  P.posfixa = function () {
    var e = this.primaria();
    while (true) {
      var t = this.ver();
      if (t.t === "op" && (t.v === "." || t.v === "?.") ) {
        this.prox();
        if (this.eh("(") || this.ver().t === "fim") this.erro("syntax error: Name expected.");
        if (this.eh("class") ) { var cl = this.prox(); e = no("classref", e.p, cl.f, { e: e }); continue; }
        var nt = this.ver();
        if (nt.t !== "id" && !(nt.t === "kw" && /^(this|super)$/.test(nt.v) === false && false)) {
          if (nt.t === "kw") { this.prox(); e = no("membro", e.p, nt.f, { e: e, nome: nt.v, seguro: t.v === "?.", pn: nt.p }); continue; }
          this.erro("syntax error: Name expected.");
        }
        var n = this.prox();
        e = no("membro", e.p, n.f, { e: e, nome: n.v, seguro: t.v === "?.", pn: n.p, fn: n.f });
        continue;
      }
      if (t.t === "op" && t.v === "::") {
        this.prox();
        if (this.eh("class")) { var cl2 = this.prox(); e = no("classref", e.p, cl2.f, { e: e }); continue; }
        var n2 = this.nome();
        e = no("ref", e.p, n2.f, { recv: e, nome: n2.v, pn: n2.p });
        continue;
      }
      if (t.t === "op" && t.v === "(" && !t.nl) {
        var args = this.argumentos();
        var lam = null;
        if (this.eh("{") && !this.ver().nl && !this.semLambda) lam = this.lambda();
        else if (this.ehLambdaRotulada()) lam = this.prefixa();
        e = no("chamada", e.p, this.anterior().f, { cal: e, args: args, lambda: lam, pa: t.p });
        continue;
      }
      if (t.t === "op" && t.v === "<" && !t.nl && (e.k === "id" || e.k === "membro")) {
        var s0 = this.i;
        var targs = this.tentarTargs();
        if (targs && (this.eh("(") || this.eh("::") || (this.eh("{") && !this.ver().nl) || this.eh(".") )) {
          if (this.eh("(") ) {
            var args2 = this.argumentos();
            var lam2 = null; if (this.eh("{") && !this.ver().nl) lam2 = this.lambda();
            e = no("chamada", e.p, this.anterior().f, { cal: e, args: args2, lambda: lam2, targs: targs, pa: t.p });
            continue;
          }
          if (this.eh("{")) { var lam3 = this.lambda(); e = no("chamada", e.p, this.anterior().f, { cal: e, args: [], lambda: lam3, targs: targs, pa: t.p }); continue; }
          e = Object.assign({}, e, { targs: targs, f: this.anterior().f });
          continue;
        }
        this.i = s0;
        break;
      }
      if (t.t === "id" && this.ehLambdaRotulada() && this.podeLambdaFinal(e) && (e.k === "id" || e.k === "membro")) {
        var lam5 = this.prefixa();
        e = no("chamada", e.p, lam5.f, { cal: e, args: [], lambda: lam5, pa: t.p });
        continue;
      }
      if (t.t === "op" && t.v === "{" && !t.nl && this.podeLambdaFinal(e) && !this.semLambda) {
        var lam4 = this.lambda();
        e = no("chamada", e.p, lam4.f, { cal: e, args: [], lambda: lam4, pa: t.p });
        continue;
      }
      if (t.t === "op" && t.v === "[" && !t.nl) {
        this.prox();
        var idx = [];
        do { idx.push(this.expressao()); } while (this.aceita(","));
        this.espera("]");
        e = no("indice", e.p, this.anterior().f, { e: e, idx: idx });
        continue;
      }
      if (t.t === "op" && (t.v === "++" || t.v === "--") && !t.nl) { this.prox(); e = no("posinc", e.p, t.f, { op: t.v, e: e }); continue; }
      if (t.t === "op" && t.v === "!!" && !t.nl) { this.prox(); e = no("naonulo", e.p, t.f, { e: e, po: t.p }); continue; }
      break;
    }
    return e;
  };
  P.ehLambdaRotulada = function () { var t = this.ver(); return t.t === "id" && !t.nl && this.eh("@", 1) && this.ver(1).p === t.f && this.eh("{", 2); };
  P.podeLambdaFinal = function (e) {
    return e.k === "id" || e.k === "membro" || e.k === "chamada" && !e.lambda || e.k === "super" || (e.k === "chamada" && false);
  };
  P.tentarTargs = function () {
    var s0 = this.i;
    try {
      this.prox();
      var r = [];
      do {
        if (this.eh("*")) { this.prox(); r.push({ n: "*", args: [], nul: false }); continue; }
        var vari = null;
        if (this.eh("in")) { this.prox(); vari = "in"; } else if (this.ehId("out") && this.ver(1).t === "id") { this.prox(); vari = "out"; }
        r.push(this.tipo());
      } while (this.aceita(","));
      if (!this.eh(">")) { this.i = s0; return null; }
      this.prox();
      return r;
    } catch (e) { this.i = s0; return null; }
  };
  P.argumentos = function () {
    var sl = this.semLambda; this.semLambda = false;
    try { return this.argumentos0(); } finally { this.semLambda = sl; }
  };
  P.argumentos0 = function () {
    this.espera("(");
    var r = [];
    while (!this.eh(")")) {
      var t = this.ver();
      var nome = null, spread = false;
      if (t.t === "id" && this.eh("=", 1) && !this.eh("==", 1)) { nome = t.v; this.prox(); this.prox(); }
      if (this.eh("*")) { this.prox(); spread = true; }
      if (this.eh(")") || this.eh(",")) this.erro("syntax error: Expecting an argument.");
      var e = this.expressao();
      r.push({ nome: nome, e: e, spread: spread, p: t.p, f: e.f });
      if (!this.aceita(",")) {
        if (!this.eh(")")) {
          var a = this.anterior(), v = this.ver();
          if (v.nl || v.t === "fim") throw new ErroK("syntax error: Expecting ')'.", a.f, a.f + 1);
          throw new ErroK("syntax error: Expecting ')'.", v.p, v.f);
        }
        break;
      }
    }
    this.espera(")");
    return r;
  };
  P.lambda = function () {
    var a = this.espera("{");
    // parâmetros: { a, b -> … }  { (k, v) -> … }  { x: Int -> … }  { _ -> … }
    var s0 = this.i, params = null;
    try {
      var ps = [];
      if (this.eh("->")) { this.prox(); params = []; }
      else {
        while (true) {
          if (this.eh("(")) {
            this.prox(); var ds = [];
            do { var nn = this.nome(); var tt = null; if (this.aceita(":")) tt = this.tipo(); ds.push({ nome: nn.v, p: nn.p, f: nn.f, tipo: tt }); } while (this.aceita(","));
            this.espera(")");
            var td = null; if (this.aceita(":")) td = this.tipo();
            ps.push({ destr: ds, nome: null, tipo: td });
          } else {
            if (this.ver().t !== "id") throw 1;
            var n = this.prox();
            var ty = null;
            if (this.aceita(":")) ty = this.tipo();
            ps.push({ nome: n.v, p: n.p, f: n.f, tipo: ty });
          }
          if (this.aceita(",")) continue;
          if (this.eh("->")) { this.prox(); params = ps; break; }
          throw 1;
        }
      }
    } catch (e) {
      if (e instanceof ErroK) { /* não eram parâmetros */ }
      this.i = s0; params = null;
    }
    var stmts = this.comandos();
    var f = this.espera("}");
    return no("lambda", a.p, f.f, { params: params, corpo: stmts });
  };

  P.primaria = function () {
    var t = this.ver();
    switch (t.t) {
      case "num": this.prox(); return no("num", t.p, t.f, { v: t.v, tipo: t.tipo });
      case "char": this.prox(); return no("char", t.p, t.f, { v: t.v });
      case "str": this.prox(); return this.strNo(t);
      case "id": this.prox(); return no("id", t.p, t.f, { nome: t.v });
      case "fim": this.erro("syntax error: Expecting an element.");
    }
    if (t.t === "op") {
      if (t.v === "(") {
        this.prox();
        var e = this.expressao();
        this.espera(")");
        e = Object.assign({}, e, { paren: true });
        return e;
      }
      if (t.v === "{") return this.lambda();
      if (t.v === "::") {
        this.prox();
        var n = this.nome();
        return no("ref", t.p, n.f, { recv: null, nome: n.v, pn: n.p });
      }
      if (t.v === "[") this.erro("syntax error: Expecting an element.");
    }
    if (t.t === "kw") {
      switch (t.v) {
        case "true": case "false": this.prox(); return no("bool", t.p, t.f, { v: t.v === "true" });
        case "null": this.prox(); return no("null", t.p, t.f);
        case "this": {
          this.prox(); var lab = null;
          if (this.eh("@") && this.ver().p === t.f) { this.prox(); lab = this.nome().v; }
          return no("this", t.p, this.anterior().f, { label: lab });
        }
        case "super": {
          this.prox(); var st = null;
          if (this.eh("<")) { this.prox(); st = this.tipo(); this.espera(">"); }
          if (this.eh("@") && this.ver().p === t.f) { this.prox(); this.nome(); }
          return no("super", t.p, this.anterior().f, { tipo: st });
        }
        case "if": return this.exprIf();
        case "when": return this.exprWhen();
        case "try": return this.exprTry();
        case "throw": { this.prox(); var e2 = this.expressao(); return no("throw", t.p, e2.f, { e: e2 }); }
        case "return": {
          this.prox(); var lab2 = null;
          if (this.eh("@") && this.ver().p === t.f) { this.prox(); lab2 = this.nome().v; }
          var v = null;
          var nx = this.ver();
          if (!nx.nl && nx.t !== "fim" && !(nx.t === "op" && /^[;})\],]$/.test(nx.v)) && !(nx.t === "kw" && nx.v === "else")) v = this.expressao();
          return no("return", t.p, v ? v.f : this.anterior().f, { label: lab2, e: v });
        }
        case "break": case "continue": {
          this.prox(); var lab3 = null;
          if (this.eh("@") && this.ver().p === t.f) { this.prox(); lab3 = this.nome().v; }
          return no(t.v, t.p, this.anterior().f, { label: lab3 });
        }
        case "object": {
          this.prox();
          var supers = [];
          if (this.aceita(":")) {
            do { var tp0 = this.ver(); var ty = this.tipo(); var args = null; if (this.eh("(")) args = this.argumentos(); supers.push({ tipo: ty, args: args, p: tp0.p, f: this.anterior().f }); } while (this.aceita(","));
          }
          var corpo = [];
          this.espera("{"); this.pularPv();
          while (!this.eh("}")) { if (this.ver().t === "fim") this.espera("}"); corpo.push(this.membro()); this.pularPv(); }
          this.espera("}");
          return no("objexpr", t.p, this.anterior().f, { supers: supers, corpo: corpo });
        }
        case "fun": {
          // função anônima: fun(x: Int): Int { … }
          this.prox();
          var params = this.parametros(false);
          var ret = null; if (this.aceita(":")) ret = this.tipo();
          var corpo2 = null, ex = null;
          if (this.eh("{")) corpo2 = this.bloco(); else { this.espera("="); ex = this.expressao(); }
          return no("funanon", t.p, this.anterior().f, { params: params, ret: ret, corpo: corpo2, expr: ex });
        }
      }
    }
    if (t.t === "op" && t.v === ")") this.erro("syntax error: Expecting an element.");
    if (t.t === "op" && t.v === "}") this.erro("syntax error: Expecting an expression.");
    this.erro("syntax error: Expecting an element.");
  };
  P.strNo = function (t) {
    var self = this;
    var partes = t.partes.map(function (x) {
      if (typeof x === "string") return x;
      var sub = new Parser(x.toks, self.src);
      if (x.toks.length === 1) throw new ErroK("syntax error: Expecting an element.", x.p, x.f);
      var e = sub.expressao();
      if (sub.ver().t !== "fim") sub.erro("syntax error: Expecting '}'.");
      return e;
    });
    return no("str", t.p, t.f, { partes: partes, bruta: t.bruta });
  };
  P.exprIf = function () {
    var t = this.prox();
    if (!this.eh("(")) this.erro("syntax error: Expecting '('.");
    this.prox();
    var c = this.expressao();
    this.espera(")");
    var a = null, b = null;
    if (this.eh("else")) a = no("bloco", this.ver().p, this.ver().p, { stmts: [] });
    else a = this.corpoControle();
    // else (pode estar na linha seguinte; um ; antes também vale)
    var s0 = this.i;
    if (this.eh(";") && this.eh("else", 1)) this.prox();
    if (this.eh("else")) { this.prox(); b = this.corpoControle(); }
    else this.i = s0;
    return no("if", t.p, this.anterior().f, { cond: c, a: a, b: b });
  };
  P.corpoControle = function () {
    if (this.eh("{")) {
      // { … } é bloco (não lambda)
      return this.bloco();
    }
    if (this.eh(";")) { var t = this.ver(); return no("bloco", t.p, t.p, { stmts: [] }); }
    var c = this.comando();
    return no("bloco", c.p, c.f, { stmts: [c], simples: true });
  };
  P.exprWhen = function () {
    var t = this.prox();
    var sujeito = null, sujVar = null;
    if (this.eh("(")) {
      this.prox();
      if (this.eh("val")) {
        this.prox(); var n = this.nome(); var ty = null; if (this.aceita(":")) ty = this.tipo(); this.espera("=");
        sujVar = { nome: n.v, p: n.p, f: n.f, tipo: ty };
      }
      sujeito = this.expressao();
      this.espera(")");
    }
    this.espera("{");
    var ramos = [];
    this.pularPv();
    while (!this.eh("}")) {
      if (this.ver().t === "fim") this.espera("}");
      var ini = this.ver();
      var conds = [], senao = false;
      if (this.eh("else")) { this.prox(); senao = true; }
      else {
        do {
          if (this.eh("->")) break;
          var ct = this.ver();
          if (sujeito || sujVar) {
            if (this.eh("in") || this.eh("!in")) { var o = this.prox(); var e = this.expressao(); conds.push({ k: "in", neg: o.v === "!in", e: e, p: ct.p, f: e.f }); continue; }
            if (this.eh("is") || this.eh("!is")) { var o2 = this.prox(); var ty2 = this.tipo(); conds.push({ k: "is", neg: o2.v === "!is", tipo: ty2, p: ct.p, f: ty2.f }); continue; }
          }
          var e2 = this.expressao();
          conds.push({ k: "expr", e: e2, p: ct.p, f: e2.f });
        } while (this.aceita(","));
      }
      // guarda (Kotlin 2.2+): is String if x.isBlank() ->
      var guarda = null, guardaP = null;
      if (this.eh("if") && !senao) {
        var tg = this.prox(); guardaP = tg.p;
        guarda = this.expressao();
        if (!sujeito && !sujVar) this.erroEm("guard statements are only allowed in 'when' with subject.", tg.p, tg.f);
        else if (conds.length > 1) this.erroEm("use of comma in 'when' condition with guard statement is not allowed.", tg.p, tg.f);
      }
      if (!this.eh("->")) this.erro("syntax error: Expecting '->'.");
      this.prox();
      var corpo = this.corpoControle();
      ramos.push({ conds: conds, senao: senao, corpo: corpo, p: ini.p, guarda: guarda });
      this.fimStmtWhen();
    }
    var f = this.espera("}");
    return no("when", t.p, f.f, { sujeito: sujeito, sujVar: sujVar, ramos: ramos });
  };
  P.fimStmtWhen = function () { while (this.eh(";")) this.prox(); };
  P.exprTry = function () {
    var t = this.prox();
    var corpo = this.bloco();
    var catches = [], fin = null;
    while (this.ehId("catch")) {
      var c = this.prox();
      this.espera("(");
      var n = this.nome();
      this.espera(":");
      var ty = this.tipo();
      this.aceita(",");
      this.espera(")");
      var b = this.bloco();
      catches.push({ nome: n.v, tipo: ty, corpo: b, p: c.p, pn: n.p });
    }
    if (this.ehId("finally")) { this.prox(); fin = this.bloco(); }
    if (!catches.length && !fin) this.erro("syntax error: Expecting 'catch' or 'finally'.");
    return no("try", t.p, this.anterior().f, { corpo: corpo, catches: catches, fin: fin });
  };

  function analisar(src, nomeArq) {
    var toks = K.lexer(src);
    var p = new Parser(toks, src);
    return p.arquivo();
  }
  K.analisar = analisar;
  K.Parser = Parser;

  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));
