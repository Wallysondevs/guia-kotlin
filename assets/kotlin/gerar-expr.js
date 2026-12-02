/* =====================================================================
   gerar-expr.js — expressões: literais, operadores, nomes, membros,
   chamadas (com argumentos nomeados, padrão e vararg), lambdas,
   if/when/try como valor, referências (::f), object { }.
   expr(e, esc) → {j: código JS, t: tipo estático ou null (não sei)}
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});
  var G = K.Gerador.prototype, T = K.T, q = K.q, jsId = K.jsId, Escopo = K.Escopo;
  var INT_MIN = -2147483648, INT_MAX = 2147483647;

  function R(j, t) { return { j: j, t: t || null }; }
  function ehT(t, n) { return !!t && t.n === n && !t.nul; }

  G.constante = function (chave, js) {
    this.consts = this.consts || Object.create(null);
    if (!this.consts[chave]) { var n = "$k" + (++this.seq); this.consts[chave] = n; this.saida.splice(2, 0, "const " + n + " = " + js + ";"); }
    return this.consts[chave];
  };

  // expressão com o tipo esperado (literais inteiros viram Long/Byte/…)
  G.exprTipada = function (e, esc, esperado) {
    if (esperado && e.k === "num" && e.tipo === "Int" && !esperado.nul !== undefined) {
      var n = esperado.n;
      if (n === "Long") return R(String(e.v) + "n", T("Long"));
      if (n === "Byte" || n === "Short") { var lim0 = n === "Byte" ? 128 : 32768; return R("(" + String(e.v) + ")", e.v >= -lim0 && e.v < lim0 ? T(n) : T("Int")); }
      if (n === "Double" || n === "Float") return this.expr(e, esc); // o kotlinc reclama (conferirTipo)
    }
    if (esperado && e.k === "lambda") return this.lambda(e, esc, { tipoFn: esperado.fn ? esperado : null });
    if (esperado && e.k === "chamada" && e.cal.k === "id" && /^(emptyList|emptyMap|emptySet|mutableListOf|mutableMapOf|mutableSetOf|listOf|arrayListOf|hashMapOf|setOf|mapOf)$/.test(e.cal.nome) && !e.args.length) {
      var r = this.expr(e, esc); r.t = esperado; return r;
    }
    if (esperado && e.k === "null") return R("null", esperado.nul || !(K.PRIMITIVOS[esperado.n] || this.classes[esperado.n]) ? esperado : T("Null", [], true));
    if (esperado && esperado.n === "Long" && (e.k === "if" || e.k === "when" || e.k === "elvis" || e.k === "try")) {
      // if/when com literais Int num lugar Long: os literais viram Long
      var rl = this.expr(e, esc);
      if (rl.t && rl.t.n === "Long") return rl;
      return R("$R.aLong(" + rl.j + ")", T("Long", [], !!(rl.t && rl.t.nul)));
    }
    return this.expr(e, esc);
  };
  // confere se o tipo cabe (só quando os dois são conhecidos e simples)
  G.conferirTipo = function (de, para, e, oque) {
    if (!de || !para) return;
    if (e && e.k === "num" && e.tipo === "Int" && para.n === "Long") return;
    if (e && e.k === "num" && e.tipo === "Int" && (para.n === "Byte" || para.n === "Short")) {
      var lim = para.n === "Byte" ? 128 : 32768;
      if (e.v >= -lim && e.v < lim) return;
      de = T("Int");
    }
    if (de.n === "Null" && !para.nul) {
      if (K.PRIMITIVOS[para.n] || this.classes[para.n]) this.erro("null cannot be a value of a non-null type '" + K.nomeT(para) + "'.", e.p, e.f);
      return;
    }
    if (!K.atribuivel(de, para, this.classes)) {
      var msg = oque === "initializer" ? "initializer type mismatch: expected '" + K.nomeT(para) + "', actual '" + K.nomeT(de) + "'."
        : oque === "assignment" ? "assignment type mismatch: actual type is '" + K.nomeT(de) + "', but '" + K.nomeT(para) + "' was expected."
        : oque === "return" ? "return type mismatch: expected '" + K.nomeT(para) + "', actual '" + K.nomeT(de) + "'."
        : "argument type mismatch: actual type is '" + K.nomeT(de) + "', but '" + K.nomeT(para) + "' was expected.";
      var pp = e.p, pf = e.f;
      if ((oque === "initializer" || oque === "assignment") && /^(num|str|bool|char)$/.test(e.k)) {
        // o kotlin 2.5 aponta o "=" quando o valor é um literal
        var src = this.arqAtual.src, k = e.p - 1;
        while (k > 0 && /\s/.test(src[k])) k--;
        if (src[k] === "=") { pp = k; pf = k + 1; }
      } else if (e.k === "chamada" && e.cal.k === "id") { pp = e.cal.p; pf = e.cal.f; }
      this.erro(msg, pp, pf);
      return;
    }
    // genéricos: MutableList<Int> não é MutableList<Number>; List<Int> não é List<String>
    var soLiterais = e && e.k === "chamada" && e.cal.k === "id" && !e.lambda && e.args.length && /^(listOf|setOf|mutableListOf|mutableSetOf|arrayListOf)$/.test(e.cal.nome) && e.args.every(function (a) { return a.e.k === e.args[0].e.k && /^(num|str|bool|char)$/.test(a.e.k) && (a.e.k !== "num" || a.e.tipo === e.args[0].e.tipo); });
    if (e && (e.k === "id" || soLiterais || (e.k === "chamada" && e.cal.k === "id" && e.targs)) && this.genericoConflita(de, para)) {
      var msg2 = oque === "initializer" ? "initializer type mismatch: expected '" + K.nomeT(para) + "', actual '" + K.nomeT(de) + "'."
        : oque === "assignment" ? "assignment type mismatch: actual type is '" + K.nomeT(de) + "', but '" + K.nomeT(para) + "' was expected."
        : oque === "return" ? "return type mismatch: expected '" + K.nomeT(para) + "', actual '" + K.nomeT(de) + "'."
        : "argument type mismatch: actual type is '" + K.nomeT(de) + "', but '" + K.nomeT(para) + "' was expected.";
      this.erro(msg2, e.k === "chamada" ? e.cal.p : e.p, e.k === "chamada" ? e.cal.f : e.f);
    }
  };
  var COVARIANTES = { List: 1, Set: 1, Collection: 1, Iterable: 1, Sequence: 1 };
  var INVARIANTES = { MutableList: 1, ArrayList: 1, MutableSet: 1, HashSet: 1, LinkedHashSet: 1, Array: 1, MutableCollection: 1 };
  var FAMILIA = { List: 1, MutableList: 1, ArrayList: 1, Collection: 1, MutableCollection: 1, Iterable: 1, Set: 1, MutableSet: 1, HashSet: 1, LinkedHashSet: 1 };
  G.genericoConflita = function (de, para) {
    var self = this;
    if (!de || !para || !de.args || !para.args || !de.args.length || de.args.length !== para.args.length) return false;
    var vari;
    if (de.n === para.n && this.classes[de.n]) {
      var tps = this.classes[de.n].decl.tparams || [];
      if (tps.length !== para.args.length) return false;
      vari = tps.map(function (tp) { return tp.vari || "inv"; });
    } else if (FAMILIA[de.n] && FAMILIA[para.n] && de.args.length === 1) {
      if (INVARIANTES[para.n]) vari = ["inv"]; else if (COVARIANTES[para.n]) vari = ["out"]; else return false;
    } else return false;
    var simples = function (t) { return t && !t.fn && t.n && t.n.length > 1 && t.n !== "*" && (K.PRIMITIVOS[t.n] || self.classes[t.n] || /^(Any|Number|Nothing)$/.test(t.n)) && !(t.args && t.args.length); };
    for (var i = 0; i < para.args.length; i++) {
      var a = de.args[i], b = para.args[i];
      if (!simples(a) || !simples(b) || b.vari || a.vari) continue;
      if (vari[i] === "inv" && K.nomeT(a) !== K.nomeT(b)) return true;
      if (vari[i] === "out" && !K.atribuivel(a, b, this.classes)) return true;
      if (vari[i] === "in" && !K.atribuivel(b, a, this.classes)) return true;
    }
    return false;
  };
  // tipo de uma expressão sem gerar código duas vezes (gera e descarta)
  G.tipoExpr = function (e, esc, esperado) {
    if (e && e.k === "null") return T("Null", [], true);
    var salvaE = this.erros.length, salvaS = this.seq;
    var t = null;
    try {
      var fake = new Escopo(esc);
      if (e.k === "if" && e.b) { var a = this.tipoBloco(e.a, fake), b = this.tipoBloco(e.b, fake); t = this.unir(a, b); }
      else if (e.k === "when") { var self = this; var ts = e.ramos.map(function (r) { return self.tipoBloco(r.corpo, fake); }); t = ts.reduce(function (x, y) { return self.unir(x, y); }); }
      else if (e.k === "try") t = this.tipoBloco(e.corpo, fake);
      else if (e.k === "elvis") { var ta = this.expr(e.a, fake).t; var tb = this.ehSalto(e.b) ? null : this.expr(e.b, fake).t; t = tb ? this.unir(K.semNul(ta), tb) : K.semNul(ta); }
      else t = this.exprTipada(e, fake, esperado).t;
    } catch (x) { t = null; }
    this.erros.length = salvaE;
    return t;
  };
  G.tipoBloco = function (b, esc) {
    if (!b.stmts.length) return T("Unit");
    var u = b.stmts[b.stmts.length - 1];
    if (u.k !== "expr") return T("Unit");
    if (this.ehSalto(u.e)) return T("Nothing");
    // declarações antes: não sei os tipos das variáveis locais aqui
    if (b.stmts.length > 1) {
      var e2 = new Escopo(esc); var lixo = [];
      for (var i = 0; i < b.stmts.length - 1; i++) { try { this.comando(b.stmts[i], e2, lixo); } catch (x) {} }
      return this.tipoExpr(u.e, e2);
    }
    return this.tipoExpr(u.e, esc);
  };
  G.unir = function (a, b) {
    if (!a || !b) return null;
    if (a.n === "Nothing") return b;
    if (b.n === "Nothing") return a;
    if (a.n === "Null") return K.comNul(b);
    if (b.n === "Null") return K.comNul(a);
    if (a.n === b.n) return a.nul || b.nul ? K.comNul(a) : a;
    return null;
  };

  /* ---------------- expressões ---------------- */
  G.expr = function (e, esc) {
    var f = this["e_" + e.k];
    if (!f) throw new Error("expressão desconhecida: " + e.k);
    return f.call(this, e, esc);
  };
  G.e_num = function (e) {
    var v = e.v;
    if (e.tipo === "Int") {
      var big = typeof v === "bigint" ? v : BigInt(v);
      if (big > 2147483647n || big < -2147483648n) {
        if (big > 9223372036854775807n || big < -9223372036854775808n) { this.erro("the value is out of range.", e.p, e.f); return R("0n", T("Long")); }
        return R(String(big) + "n", T("Long"));
      }
      return R(big < 0n ? "(" + String(big) + ")" : String(big), T("Int"));
    }
    if (e.tipo === "Long") return R("(" + String(v) + "n)", T("Long"));
    if (e.tipo === "Double") return R(this.constante("d" + v, "$D(" + (Object.is(v, -0) ? "-0" : String(v)) + ")"), T("Double"));
    if (e.tipo === "Float") return R(this.constante("f" + v, "$R.F(" + String(v) + ")"), T("Float"));
    if (e.tipo === "UInt") return R("$R.U(" + String(v) + ")", T("UInt"));
    if (e.tipo === "ULong") return R("$R.UL(" + String(v) + "n)", T("ULong"));
    return R(String(v), T("Int"));
  };
  G.e_char = function (e) { return R(this.constante("c" + e.v.charCodeAt(0), "$C(" + e.v.charCodeAt(0) + ")"), T("Char")); };
  G.e_bool = function (e) { return R(String(e.v), T("Boolean")); };
  G.e_null = function () { return R("null", T("Null", [], true)); };
  G.e_str = function (e, esc) {
    var self = this;
    var partes = e.partes.map(function (p) {
      if (typeof p === "string") return q(p);
      var r = self.expr(p, esc);
      if (r.t && r.t.n === "String" && !r.t.nul) return "(" + r.j + ")";
      return "$R.str(" + r.j + ")";
    });
    if (!partes.length) return R('""', T("String"));
    var j = partes.join(" + ");
    if (partes.length === 1 && !/^"/.test(partes[0])) j = '"" + ' + j;
    return R(j, T("String"));
  };
  G.e_this = function (e, esc) {
    for (var x = esc; x; x = x.pai) {
      if (x.rec && (!e.label || (x.rec.label === e.label) || (x.rec.classe && x.rec.classe.nome === e.label))) return R(x.rec.js, x.rec.tipo || null);
    }
    this.erro("'this' is not defined in this context.", e.p, e.f);
    return R("null");
  };
  G.e_super = function (e, esc) { return this.e_this({ k: "this", p: e.p, f: e.f }, esc); };

  /* ---------- nomes ---------- */
  // resolve um nome solto: variável, membro do receptor, topo, classe, objeto, global
  G.resolverNome = function (nome, esc, no) {
    var recs = [];
    for (var x = esc; x; x = x.pai) {
      if (nome in x.vars) return x.vars[nome];
      if (x.rec) {
        if (x.rec.classe) {
          var m = this.membro(x.rec.classe, nome);
          if (m) {
            if (m.k === "prop") return { k: "prop", alvoJs: x.rec.js + ".p_" + jsId(nome), t: this.tipoDecl(m.d.tipo) || m.d.tipoInf || null, d: m.d, dono: m.dono, recJs: x.rec.js };
            return { k: "metodo", recJs: x.rec.js, d: m.d, dono: m.dono };
          }
          // membros que vêm do runtime (Exception.message, enum name…)
          if (this.temBaseRt(x.rec.classe) && /^(message|cause|stackTrace|printStackTrace|localizedMessage|addSuppressed)$/.test(nome)) return { k: "dinamico", recs: x.rec.js, um: true };
          if (x.rec.classe.enum && /^(name|ordinal)$/.test(nome)) return { k: "dinamico", recs: x.rec.js, um: true };
          // entries dentro do enum ou do companion dele
          var en0 = x.rec.classe.enum ? x.rec.classe : (x.rec.classe.dono && x.rec.classe.dono.enum && x.rec.classe.dono.companion === x.rec.classe ? x.rec.classe.dono : null);
          if (en0 && nome === "entries" && !this.membro(x.rec.classe, nome)) return { k: "js", js: "$R.lista(e_" + en0.js + "())", t: T("List", [T(en0.nome)]) };
          if (/^(toString|hashCode|equals)$/.test(nome)) return { k: "dinamico", recs: x.rec.js, um: true };
          // companion
          var comp = x.rec.classe.companion || (x.rec.classe.dono && x.rec.classe.dono.companion);
          if (comp) {
            var mc = this.membro(comp, nome);
            if (mc) {
              var cj = "o_" + comp.js + "()";
              if (mc.k === "prop") return { k: "prop", alvoJs: cj + ".p_" + jsId(nome), t: this.tipoDecl(mc.d.tipo) || mc.d.tipoInf || null, d: mc.d, dono: comp, recJs: cj };
              return { k: "metodo", recJs: cj, d: mc.d, dono: comp };
            }
          }
          for (var c = x.rec.classe.dono; c; c = c.dono) { if (c.aninhadas[nome]) return { k: "classe", info: c.aninhadas[nome] }; }
          if (x.rec.classe.aninhadas[nome]) return { k: "classe", info: x.rec.classe.aninhadas[nome] };
        } else if (x.rec.tipo && K.MEMBROS_ESCOPO && K.MEMBROS_ESCOPO[x.rec.tipo.n]) {
          // receptor de corrotina (CoroutineScope, FlowCollector…): só os membros dele
          if (K.MEMBROS_ESCOPO[x.rec.tipo.n][nome]) return { k: "dinamico", recs: x.rec.js, um: true };
        } else recs.push(x.rec.js);
      }
    }
    if (this.props[nome]) return { k: "topo", d: this.props[nome] };
    if (this.classes[nome]) return { k: "classe", info: this.classes[nome] };
    if (recs.length) return { k: "dinamico", recs: "[" + recs.join(", ") + "]" };
    return null;
  };
  G.temBaseRt = function (info) { for (var i = info; i; i = i.base) if (i.baseRt) return true; return false; };

  G.e_id = function (e, esc) {
    var nome = e.nome;
    var al = !esc.busca(nome) && !this.props[nome] && !this.classes[nome] ? this.aliasDe(nome) : null;
    if (al) { e = Object.assign({}, e, { nome: al, qual: true }); nome = al; }
    var v = this.resolverNome(nome, esc, e);
    if (v) {
      if (v.k === "var") {
        if (v.ini && !v.ini.v) this.erro("variable '" + nome + "' must be initialized.", e.p, e.f);
        if (v.deleg) return R("$R.delegGet(" + v.js + ", null, " + q(v.nomeK) + ")", v.t);
        if (v.decl && !v.iniciada && v.decl.k === "prop" && !v.mut && false) {}
        return R(v.js, v.t);
      }
      if (v.k === "fun") return R(v.js, null);
      if (v.k === "js") return R(v.js, v.t);
      if (v.k === "prop") {
        for (var xp = esc; xp; xp = xp.pai) if (xp.pendentes) { if (xp.fn === esc.fn && xp.pendentes[nome] && v.d.decl === xp.pendentes[nome]) this.erro("variable '" + nome + "' must be initialized.", e.p, e.f); break; }
        return R(v.alvoJs, v.t);
      }
      if (v.k === "topo") {
        if (v.d.get) return R(v.d.js + "$get()", this.tipoDecl(v.d.tipo));
        if (v.d.delegado) return R("$R.delegGet(" + v.d.js + ", null, " + q(v.d.nome) + ")", this.tipoDecl(v.d.tipo));
        return R(v.d.js, this.tipoDecl(v.d.tipo) || v.d.tipoInf);
      }
      if (v.k === "classe") {
        var info = v.info;
        if (info.objeto) return R("o_" + info.js + "()", T(info.nome));
        if (info.companion) return R("o_" + info.companion.js + "()", T(info.companion.nome));
        return R("$R.refClasse(" + info.js + ")", T("$classe:" + info.nomeQ));
      }
      if (v.k === "metodo") return R("$R.ligar(" + v.recJs + ", " + q(nome) + ")", null);
      if (v.k === "dinamico") return R(v.um ? "$R.gp(" + v.recs + ", " + q(nome) + ")" : "$R.gpDin(" + v.recs + ", " + q(nome) + ")", null);
    }
    // globais do runtime (PI, E, Int, …)
    if (K.CONST_GLOBAIS && Object.prototype.hasOwnProperty.call(K.CONST_GLOBAIS, nome)) {
      if (!(e.qual || this.importado(nome))) { this.erro("unresolved reference '" + nome + "'.", e.p, e.f); return R("null"); }
      return R("$B." + nome, K.CONST_GLOBAIS[nome] ? T(K.CONST_GLOBAIS[nome]) : null);
    }
    if (K.OBJ_GLOBAIS && Object.prototype.hasOwnProperty.call(K.OBJ_GLOBAIS, nome)) {
      if (!(e.qual || this.importado(nome))) { this.erro("unresolved reference '" + nome + "'.", e.p, e.f); return R("null"); }
      return R("$K[" + q(nome) + "]", T("$classe:" + nome));
    }
    if (this.funcs[nome]) return R(this.funcs[nome].length > 1 ? "f_" + jsId(nome) : this.funcs[nome][0].js, null);
    if (K.IMPORTS[nome] && /^[A-Z]/.test(nome) && this.importado(nome)) return R("$R.naoTem(" + q(nome) + ")", null);
    this.erro("unresolved reference '" + nome + "'.", e.p, e.f);
    return R("null");
  };
  G.importado = function (nome) { return K.importado(nome, this.arqAtual.ast.imports); };
  // import kotlin.math.sqrt as raiz: o nome de verdade de um apelido
  G.aliasDe = function (nome) {
    var ims = this.arqAtual && this.arqAtual.ast.imports || [];
    for (var i = 0; i < ims.length; i++) if (ims[i].alias === nome) return ims[i].partes[ims[i].partes.length - 1];
    return null;
  };

  /* ---------- operadores ---------- */
  var NOMES_OP = { "+": "plus", "-": "minus", "*": "times", "/": "div", "%": "rem" };
  G.e_bin = function (e, esc) {
    var op = e.op;
    if (op === "&&" || op === "||") {
      var a = this.cond(e.a, esc);
      var escB = op === "&&" ? this.escopoSmart(esc, e.a, true) : this.escopoSmart(esc, e.a, false);
      var b = this.cond(e.b, escB);
      return R("(" + a.j + " " + op + " " + b.j + ")", T("Boolean"));
    }
    var ra = this.expr(e.a, esc);
    var rb = op === "==" || op === "!=" ? this.exprTipada(e.b, esc, ra.t) : this.expr(e.b, esc);
    if ((op === ".." || op === "..<") && ra.t && this.classes[ra.t.n]) {
      // operator fun rangeTo / rangeUntil da classe
      var nr = op === ".." ? "rangeTo" : "rangeUntil", mr = this.membro(this.classes[ra.t.n], nr);
      if (mr && mr.k === "metodo") return R("$R.inv(" + ra.j + ", " + q(nr) + ", [" + rb.j + "])", mr.d[0].ret ? this.tipoDecl(mr.d[0].ret) : null);
    }
    if (op === ".." || op === "..<") {
      var tipoR = ehT(ra.t, "Char") ? "CharRange" : ehT(ra.t, "Long") || ehT(rb.t, "Long") ? "LongRange" : "IntRange";
      return R("$R.faixa(" + ra.j + ", " + rb.j + ", " + (op === "..<") + ")", T(tipoR));
    }
    if (op === "==" || op === "!=") {
      var neg = op === "!=" ? "!" : "";
      if (ra.t && rb.t && /^(Array|IntArray|DoubleArray|LongArray|CharArray|BooleanArray|FloatArray|ByteArray|ShortArray)$/.test(ra.t.n) && /Array$/.test(rb.t.n)) this.aviso("'" + op + "' on arrays compares only references. Replace '" + op + "' with 'contentEquals' to compare the arrays' contents or use '" + op + "=' to remove the warning.", e.po, e.po + op.length);
      if (ra.t && rb.t && K.PRIMITIVOS[ra.t.n] && K.PRIMITIVOS[rb.t.n] && ra.t.n !== rb.t.n && ra.t.n !== "Null" && rb.t.n !== "Null" && !(K.NUMERICOS[ra.t.n] && K.NUMERICOS[rb.t.n] && false)) {
        this.erro("operator '" + op + "' cannot be applied to '" + K.nomeT(ra.t) + "' and '" + K.nomeT(rb.t) + "'.", e.p, e.f);
      } else if (ra.t && rb.t && !ra.t.nul && !rb.t.nul) {
        // classe do programa × String/número (nenhum é subtipo do outro)
        var ca = this.classes[ra.t.n], cb = this.classes[rb.t.n];
        var inc = (ca && ca.kind !== "interface" && K.PRIMITIVOS[rb.t.n] && rb.t.n !== "Unit") || (cb && cb.kind !== "interface" && K.PRIMITIVOS[ra.t.n] && ra.t.n !== "Unit");
        if (inc) this.erro("operator '" + op + "' cannot be applied to '" + K.nomeT(ra.t) + "' and '" + K.nomeT(rb.t) + "'.", e.p, e.f);
      }
      if (rb.j === "null") return R("(" + ra.j + " " + (neg ? "!=" : "==") + " null)", T("Boolean"));
      if (ra.j === "null") return R("(" + rb.j + " " + (neg ? "!=" : "==") + " null)", T("Boolean"));
      if ((ehT(ra.t, "Int") && ehT(rb.t, "Int")) || (ehT(ra.t, "String") && ehT(rb.t, "String")) || (ehT(ra.t, "Boolean") && ehT(rb.t, "Boolean"))) return R("(" + ra.j + " " + (neg ? "!==" : "===") + " " + rb.j + ")", T("Boolean"));
      return R(neg + "$R.eq(" + ra.j + ", " + rb.j + ")", T("Boolean"));
    }
    if (op === "===" || op === "!==") return R((op === "!==" ? "!" : "") + "$R.ident(" + ra.j + ", " + rb.j + ")", T("Boolean"));
    if (op === "<" || op === ">" || op === "<=" || op === ">=") {
      if (ehT(ra.t, "Int") && ehT(rb.t, "Int")) return R("(" + ra.j + " " + op + " " + rb.j + ")", T("Boolean"));
      if (ra.t && rb.t && ra.t.nul && !ra.t.n.match(/^Null$/)) this.erroNulavel(e.a, ra.t, "compareTo", e);
      if (ra.t && rb.t && K.PRIMITIVOS[ra.t.n] && K.PRIMITIVOS[rb.t.n] && !(K.NUMERICOS[ra.t.n] && K.NUMERICOS[rb.t.n]) && ra.t.n !== rb.t.n) {
        this.erro("argument type mismatch: actual type is '" + K.nomeT(rb.t) + "', but '" + K.nomeT(ra.t) + "' was expected.", e.b.p, e.b.f);
      }
      return R("($R.cmp(" + ra.j + ", " + rb.j + ") " + op + " 0)", T("Boolean"));
    }
    return this.opBin(op, ra, rb, e);
  };
  G.erroNulavel = function (alvo, t, nome, e) {
    this.erro("unsafe operator call on receiver of nullable type '" + K.nomeT(t) + "'. Consider using a safe call '?.' or non-null asserted call '!!.'.", e && e.po !== undefined ? e.po : alvo.p, e && e.po !== undefined ? e.po + 1 : alvo.f);
  };
  G.opBin = function (op, ra, rb, e) {
    var ta = ra.t, tb = rb.t;
    if ((op === "/" || op === "%") && e && e.k === "bin" && e.b && e.b.k === "num" && Number(e.b.v) === 0 && /^(Int|Long|Short|Byte)$/.test(e.b.tipo || "Int") && ta && /^(Int|Long|Short|Byte)$/.test(ta.n)) this.aviso("division by zero.", e.p, e.f);
    if (ta && ta.nul && ta.n !== "String" && K.PRIMITIVOS[ta.n] && e && e.k === "bin") {
      this.erro("unsafe operator call on receiver of nullable type '" + K.nomeT(ta) + "'. Consider using a safe call '?.' or non-null asserted call '!!.'.", e.po, e.po + 1);
    }
    if (ehT(ta, "Int") && ehT(tb, "Int")) {
      if (op === "+") return R("((" + ra.j + " + " + rb.j + ") | 0)", T("Int"));
      if (op === "-") return R("((" + ra.j + " - " + rb.j + ") | 0)", T("Int"));
      if (op === "*") return R("Math.imul(" + ra.j + ", " + rb.j + ")", T("Int"));
      if (op === "/") return R("$R.idiv(" + ra.j + ", " + rb.j + ")", T("Int"));
      if (op === "%") return R("$R.irem(" + ra.j + ", " + rb.j + ")", T("Int"));
    }
    var tr = null;
    if (ta && /^U(Int|Long|Byte|Short)$/.test(ta.n)) tr = /^U(Byte|Short)$/.test(ta.n) ? T("UInt") : ta;
    else if (ehT(ta, "String") && op === "+") tr = T("String");
    else if (ta && tb && K.NUMERICOS[ta.n] && K.NUMERICOS[tb.n]) {
      var ordem = ["Byte", "Short", "Int", "Long", "Float", "Double"];
      var ia = ordem.indexOf(ta.n), ib = ordem.indexOf(tb.n);
      tr = T(ordem[Math.max(ia, ib, 2)]);
    } else if (ehT(ta, "Char") && op === "+" && ehT(tb, "Int")) tr = T("Char");
    else if (ehT(ta, "Char") && op === "-" && ehT(tb, "Char")) tr = T("Int");
    else if (ehT(ta, "Char") && op === "-" && ehT(tb, "Int")) tr = T("Char");
    else if (ta && /^(List|MutableList|Set|MutableSet|Map|MutableMap)$/.test(ta.n) && (op === "+" || op === "-")) tr = T(ta.n.replace("Mutable", ""), ta.args);
    else if (ta && this.classes[ta.n]) {
      var m = this.membro(this.classes[ta.n], NOMES_OP[op]);
      if (m && m.k === "metodo" && m.d[0].ret) tr = this.tipoDecl(m.d[0].ret);
      if (m && m.k === "metodo" && e && e.k === "bin" && m.d.every(function (d) { return !d.mods.operator && !d.mods.override; }))
        this.erro("'operator' modifier is required on '" + this.assinatura(m.d[0], null) + "' defined in '" + m.dono.nome + "'.", e.po, e.po + op.length);
    }
    if (ta && tb && K.PRIMITIVOS[ta.n] && K.PRIMITIVOS[tb.n] && !tr && ta.n !== "String" && e) {
      var nomeOp = NOMES_OP[op];
      if (!(ta.n === "Char" || tb.n === "Char")) {}
      if (ta.n === "Int" && !ta.nul && tb.n === "String" && /^[-+*\/%]$/.test(op)) {
        var nomeO = NOMES_OP[op], cs = [["Int", "Int"], ["Byte", "Int"], ["Short", "Int"], ["Long", "Long"], ["Float", "Float"], ["Double", "Double"]];
        this.erro("none of the following candidates is applicable:\n" + cs.map(function (c) { return "\nfun " + nomeO + "(other: " + c[0] + "): " + c[1] + ":\n  Argument type mismatch: actual type is 'String', but '" + c[0] + "' was expected."; }).join("\n"), e.po, e.po + 1);
      } else if (ta.n === "Boolean" || tb.n === "Boolean" || (ta.n === "Char" && tb.n !== "Int") || (K.NUMERICOS[ta.n] && tb.n === "String")) {
        this.erro("unresolved reference. None of the following candidates is applicable because of a receiver type mismatch:", e.po, e.po + 1);
      }
    }
    if (e && e.k === "bin" && ta && !ta.nul && NOMES_OP[op] && ((ta.n === "String" && op !== "+") || ta.n === "Unit" || (/^(Deferred|Job)$/.test(ta.n) && (ta.n === "Job" || (ta.args && ta.args[0]))))) {
      this.erro("unresolved reference '" + NOMES_OP[op] + "' for operator '" + op + "' on receiver of type '" + K.nomeT(ta) + "'.", e.po, e.po + 1);
    }
    return R("$R." + NOMES_OP[op] + "(" + ra.j + ", " + rb.j + ")", tr);
  };
  G.trecho = function (n) { return this.arqAtual.src.slice(n.p, n.f); };
  G.e_un = function (e, esc) {
    var r = this.expr(e.e, esc);
    if (e.op === "!") return R("!" + r.j, T("Boolean"));
    if (e.op === "-") {
      if (ehT(r.t, "Int")) return R("(-" + r.j + " | 0)", r.t);
      return R("$R.neg(" + r.j + ")", r.t);
    }
    return r;
  };
  G.e_preinc = function (e, esc) { return this.incremento(e, esc, true); };
  G.e_posinc = function (e, esc) { return this.incremento(e, esc, false); };
  G.incremento = function (e, esc, pre) {
    var f = e.op === "++" ? "inc" : "dec";
    var alvo = e.e;
    var self = this;
    if (alvo.k === "id") {
      var v = this.resolverNome(alvo.nome, esc, alvo);
      var js = null, t = null;
      if (v && v.k === "var") { js = v.js; t = v.t; if (!v.mut) this.erro("'val' cannot be reassigned.", alvo.p, alvo.f); }
      else if (v && v.k === "prop") { js = v.alvoJs; t = v.t; if (v.d && !v.d.mut) this.erro("'val' cannot be reassigned.", alvo.p, alvo.f); }
      else if (v && v.k === "topo") { js = v.d.js; t = this.tipoDecl(v.d.tipo) || v.d.tipoInf; if (!v.d.mut) this.erro("'val' cannot be reassigned.", alvo.p, alvo.f); }
      if (js) {
        var novo = ehT(t, "Int") ? "((" + js + (f === "inc" ? " + 1" : " - 1") + ") | 0)" : "$R." + f + "(" + js + ")";
        if (pre) return R("(" + js + " = " + novo + ")", t);
        var tmp = this.temp(esc);
        return R("(" + tmp + " = " + js + ", " + js + " = " + novo.split(js).join(tmp) + ", " + tmp + ")", t);
      }
      if (v && v.k === "dinamico") return R("$R.incDin(" + v.recs + ", " + q(alvo.nome) + ", " + q(f) + ", " + pre + ")", null);
      this.erro("unresolved reference '" + alvo.nome + "'.", alvo.p, alvo.f);
      return R("null");
    }
    if (alvo.k === "membro") {
      var r = this.expr(alvo.e, esc);
      var t1 = this.temp(esc), t2 = this.temp(esc);
      return R("(" + t1 + " = " + r.j + ", " + t2 + " = $R.gp(" + t1 + ", " + q(alvo.nome) + "), $R.sp(" + t1 + ", " + q(alvo.nome) + ", $R." + f + "(" + t2 + ")), " + (pre ? "$R.gp(" + t1 + ", " + q(alvo.nome) + ")" : t2) + ")", null);
    }
    if (alvo.k === "indice") {
      var c = this.expr(alvo.e, esc);
      var idx = alvo.idx.map(function (x) { return self.expr(x, esc).j; });
      var a1 = this.temp(esc), a2 = this.temp(esc), a3 = this.temp(esc);
      return R("(" + a1 + " = " + c.j + ", " + a2 + " = [" + idx.join(", ") + "], " + a3 + " = $R.idx(" + a1 + ", " + a2 + "), $R.sidx(" + a1 + ", " + a2 + ", $R." + f + "(" + a3 + ")), " + (pre ? "$R.idx(" + a1 + ", " + a2 + ")" : a3) + ")", null);
    }
    this.erro("variable expected.", alvo.p, alvo.f);
    return R("null");
  };
  G.e_naonulo = function (e, esc) {
    var r = this.expr(e.e, esc);
    if (r.t && !r.t.nul && r.t.n !== "Null" && (e.e.k === "id" || e.e.k === "str") && (K.PRIMITIVOS[r.t.n] || this.classes[r.t.n]))
      this.aviso("unnecessary non-null assertion (!!) on a non-null receiver of type '" + K.nomeT(r.t) + "'.", e.e.f, e.e.f + 2);
    return R("$R.nn(" + r.j + ")", r.t ? K.semNul(r.t) : null);
  };
  G.e_elvis = function (e, esc) {
    var a = this.expr(e.a, esc);
    if (e.a.k === "null" || (e.a.k === "lit" && e.a.v === null)) this.aviso("elvis operator (?:) is redundant if the left operand is always null.", e.a.p, e.po + 2);
    else if (e.a.k === "id") {
      var va = esc.busca(e.a.nome);
      var tdecl = va && va.k === "var" && va.decl && va.decl.tipo ? va.decl.tipo : null;
      if (tdecl && !tdecl.nul && !this.aliases[tdecl.n] && a.t && !a.t.nul) this.aviso("elvis operator (?:) always returns the left operand of non-nullable type '" + K.nomeT(a.t) + "'.", e.po, e.b.f);
    }
    var t = this.temp(esc);
    if (this.ehSalto(e.b)) {
      // x ?: return / throw dentro de uma expressão
      var lin = [];
      if (e.b.k === "throw") return R("((" + t + " = " + a.j + ") != null ? " + t + " : $R.lancar(" + this.expr(e.b.e, esc).j + "))", a.t ? K.semNul(a.t) : null);
      return this.iife(esc, function (esc2, out) {
        out.push("if ((" + t + " = " + a.j + ") != null) return " + t + ";");
        this.salto(e.b, esc2, out);
      }, a.t ? K.semNul(a.t) : null);
    }
    var b = this.expr(e.b, esc);
    return R("((" + t + " = " + a.j + ") != null ? " + t + " : " + b.j + ")", this.unir(a.t ? K.semNul(a.t) : null, b.t));
  };
  G.e_throw = function (e, esc) {
    var r = this.expr(e.e, esc);
    if (this.naoLancavel(r.t)) this.erro("type mismatch: inferred type is '" + K.nomeT(r.t) + "', but 'Throwable' was expected.", e.e.p, e.e.f);
    return R("$R.lancar(" + r.j + ")", T("Nothing"));
  };
  G.e_return = G.e_break = G.e_continue = function (e, esc) {
    return this.iife(esc, function (esc2, out) { this.salto(e, esc2, out); }, T("Nothing"));
  };
  G.e_is = function (e, esc) {
    var r = this.expr(e.e, esc);
    var tAlvo = this.tipoDecl(e.tipo);
    if (r.t && !r.t.nul && tAlvo && !e.neg && r.t.n !== "Any" && r.t.n !== "Null" && r.t.n !== "Nothing" && (K.PRIMITIVOS[r.t.n] || this.classes[r.t.n]) && !(tAlvo.args && tAlvo.args.length) && (tAlvo.n === r.t.n || (this.classes[tAlvo.n] && this.classes[r.t.n] && K.atribuivel(r.t, tAlvo, this.classes))))
      this.aviso("check for instance is always 'true'.", e.p, e.f);
    return R((e.neg ? "!" : "") + this.testeTipo(r.j, e.tipo), T("Boolean"));
  };
  G.e_as = function (e, esc) {
    var r = this.expr(e.e, esc);
    var t = this.tipoDecl(e.tipo);
    if (this.reif && this.reif[e.tipo.n]) return R("$R.as(" + r.j + ", " + this.reif[e.tipo.n] + ", " + (e.seguro || t.nul ? "true" : "false") + ", " + (e.seguro ? "true" : "false") + ")", e.seguro ? K.comNul(t) : t);
    if (this.classes[e.tipo.n] && e.tipo.n.length === 1) return R("$R.asClasse(" + r.j + ", " + q(e.tipo.n) + ", " + (e.seguro || t.nul ? "true" : "false") + ", " + (e.seguro ? "true" : "false") + ")", e.seguro ? K.comNul(t) : t);
    return R("$R.as(" + r.j + ", " + q(K.nomeT(K.semNul(t)).replace(/<.*>/, "")) + ", " + (e.seguro || t.nul ? "true" : "false") + ", " + (e.seguro ? "true" : "false") + ")", e.seguro ? K.comNul(t) : t);
  };
  G.e_in = function (e, esc) {
    var c = this.expr(e.col, esc), v = this.expr(e.e, esc);
    // x in 1..10 (Int): sem criar o intervalo
    if (e.col.k === "bin" && (e.col.op === ".." || e.col.op === "..<") && ehT(v.t, "Int")) {
      var a = this.expr(e.col.a, esc), b = this.expr(e.col.b, esc);
      if (ehT(a.t, "Int") && ehT(b.t, "Int")) {
        var t = this.temp(esc);
        return R((e.neg ? "!" : "") + "((" + t + " = " + v.j + ") >= " + a.j + " && " + t + " " + (e.col.op === ".." ? "<=" : "<") + " " + b.j + ")", T("Boolean"));
      }
    }
    return R((e.neg ? "!" : "") + "$R.contem(" + c.j + ", " + v.j + ")", T("Boolean"));
  };
  G.e_infixo = function (e, esc) {
    var a = this.expr(e.a, esc), b = this.expr(e.b, esc);
    var n = e.nome;
    if (n === "to") return R("$R.par(" + a.j + ", " + b.j + ")", T("Pair", [a.t || T("Any"), b.t || T("Any")]));
    if (n === "until" || n === "downTo") {
      var tr = ehT(a.t, "Char") ? "CharProgression" : ehT(a.t, "Long") ? "LongProgression" : "IntProgression";
      return R("$R." + n + "(" + a.j + ", " + b.j + ")", T(n === "until" ? tr.replace("Progression", "Range") : tr));
    }
    if (n === "step") return R("$R.step(" + a.j + ", " + b.j + ")", a.t && /Range|Progression/.test(a.t.n) ? T(a.t.n.replace("Range", "Progression")) : null);
    if (/^(and|or|xor|shl|shr|ushr)$/.test(n) && a.t && (a.t.n === "Int" || a.t.n === "Long" || a.t.n === "Boolean")) return R("$R.bit(" + q(n) + ", " + a.j + ", " + b.j + ")", a.t);
    // a b(c) na mesma linha: o kotlinc 2.5 lê como chamada infixa e não acha o membro
    if (a.t && /^(Unit|Int|Double|Boolean|Long|Char)$/.test(a.t.n) && !a.t.nul && !this.exts[n] && !/^(to|until|downTo|step|and|or|xor|shl|shr|ushr|compareTo|rangeTo|rangeUntil|plus|minus|times|div|rem|equals|coerceAtLeast|coerceAtMost)$/.test(n)) {
      this.erro("unresolved reference '" + n + "' on receiver of type '" + K.nomeT(a.t) + "'.", e.pn, e.pn + n.length);
      return R("null");
    }
    // infixo do usuário (membro ou extensão) sem o modificador infix
    var dsI = null;
    if (a.t && this.classes[a.t.n]) { var mI = this.membro(this.classes[a.t.n], n); if (mI && mI.k === "metodo") dsI = mI.d; }
    if (!dsI && this.exts[n]) { var self0 = this; dsI = this.exts[n].filter(function (d) { return !a.t || K.atribuivel(a.t, self0.tipoDecl(d.recv), self0.classes); }); if (!dsI.length) dsI = null; }
    if (dsI && dsI.every(function (d) { return !d.mods.infix && !d.mods.override; })) this.erro("'infix' modifier is required on '" + this.assinatura(dsI[0], null) + "'.", e.pn, e.pn + n.length);
    // infixo do usuário (membro ou extensão) ou do runtime
    return this.chamarMembro({ k: "chamada", cal: { k: "membro", e: e.a, nome: n, p: e.p, f: e.fn, pn: e.pn }, args: [{ e: e.b, nome: null }], p: e.p, f: e.f }, esc, a);
  };

  /* ---------- membros ---------- */
  G.e_membro = function (e, esc) {
    var self = this;
    var sp = this.semPacote(e, esc);
    if (sp) return this.expr(sp, esc);
    var spe = this.semPacote(e.e, esc);
    if (spe) e = Object.assign({}, e, { e: spe });
    // Classe.membro (companion, enum, objeto, aninhada)
    var est = this.membroEstatico(e, esc);
    if (est) return est;
    if (e.nome === "isInitialized" && e.e.k === "ref" && e.e.recv && e.e.recv.k !== "this") {
      var tr0 = this.tipoExpr(e.e.recv, esc), ir0 = tr0 && this.classes[tr0.n], mr0 = ir0 ? this.membro(ir0, e.e.nome) : null;
      if (mr0 && mr0.k === "prop" && !this.dentroDaClasse(esc, mr0.dono)) { var tq = this.tipoDecl(mr0.d.tipo); this.erro("backing field of '" + (mr0.d.mut ? "var " : "val ") + e.e.nome + (tq ? ": " + K.nomeT(tq) : "") + "' is not accessible at this point.", e.pn, e.f); }
    }
    var r = this.expr(e.e, esc);
    var t = r.t;
    if (t && t.n === "$erro") { this.erro("unresolved reference '" + e.nome + "'.", e.pn, e.f); return R("null", T("$erro")); }
    if (t && t.nul && !e.seguro && t.n !== "Null") {
      if (!this.temSmartCast(e.e, esc) && !this.smartMembroNulo(e.e, t, esc)) { var pd = e.pn - 1; while (pd > 0 && this.arqAtual.src[pd] !== ".") pd--; this.erro("unsafe call on receiver of nullable type '" + K.nomeT(t) + "'. Consider using a safe call '?.' or non-null asserted call '!!.'.", pd, pd + 1); }
    }
    var info = t && this.classes[t.n];
    var nome = e.nome;
    var acesso;
    if (!e.seguro) this.membroEmAny(e.e, t, nome, e.pn, e.pn + nome.length, esc, false);
    var tr = null;
    if (info) {
      var m = this.membro(info, nome);
      if (m && m.k === "prop") {
        if (m.d.protegido && !this.dentroDaHeranca(esc, m.dono)) { var tq0 = this.tipoDecl(m.d.tipo) || m.d.tipoInf || (m.d.decl && m.d.decl.init ? this.tipoExpr(m.d.decl.init, this.escopoTopo()) : null); this.erro("cannot access '" + (m.d.mut ? "var " : "val ") + nome + (tq0 ? ": " + K.nomeT(tq0) : "") + "': it is protected in '" + m.dono.nome + "'.", e.pn, e.f); }
        if (m.d.privado && !this.dentroDaClasse(esc, m.dono)) { var tp0 = this.tipoDecl(m.d.tipo) || m.d.tipoInf || (m.d.init ? this.tipoExpr(m.d.init, this.escopoTopo()) : null); this.erro("cannot access '" + (m.d.mut ? "var " : "val ") + nome + (tp0 ? ": " + K.nomeT(tp0) : "") + "': it is private in '" + m.dono.nome + "'.", e.pn, e.f); }
        tr = this.tipoDecl(m.d.tipo) || m.d.tipoInf || null;
        acesso = function (x) { return x + ".p_" + jsId(nome); };
      } else if (m && m.k === "metodo") {
        this.erro("function invocation '" + nome + "()' expected.", e.pn, e.f);
        acesso = function (x) { return "$R.ligar(" + x + ", " + q(nome) + ")"; };
      } else if (!m && this.extProps[nome]) {
        acesso = function (x) { return self.chamarExtProp(nome, x, t); };
      } else if (!m && !this.temBaseRt(info) && !info.enum && !/^(hashCode|toString|equals|javaClass)$/.test(nome) && !this.exts[nome] && !(info.data && /^component\d+$/.test(nome))) {
        if (m === null && info.kind !== "interface" && !(info.ifaces.length)) this.erro("unresolved reference '" + nome + "' on receiver of type '" + K.nomeT(t) + "'.", e.pn, e.f);
        acesso = function (x) { return "$R.gp(" + x + ", " + q(nome) + ")"; };
      } else acesso = function (x) { return "$R.gp(" + x + ", " + q(nome) + ")"; };
      if (info.enum && !m && !/^(name|ordinal|entries|declaringJavaClass|hashCode|toString|equals|javaClass)$/.test(nome) && !this.extProps[nome] && !this.exts[nome]) this.erro("unresolved reference '" + nome + "' on receiver of type '" + K.nomeT(t) + "'.", e.pn, e.f);
      if (nome === "name" && info.enum) tr = T("String");
      if (nome === "ordinal" && info.enum) tr = T("Int");
    } else if (this.extProps[nome] && !this.propRt(t, nome)) {
      acesso = function (x) { return self.chamarExtProp(nome, x, t); };
    } else {
      tr = this.tipoPropRt(t, nome);
      if (t && K.PRIMITIVOS[t.n] && !tr && !this.propRtConhecida(nome)) this.erro("unresolved reference '" + nome + "' on receiver of type '" + K.nomeT(t) + "'.", e.pn, e.f);
      if (K.IMPORTS[nome] && !this.importado(nome) && t && /^(Int|Double|Long|Float)$/.test(t.n)) this.erro("unresolved reference '" + nome + "'.", e.pn, e.f);
      acesso = function (x) { return "$R.gp(" + x + ", " + q(nome) + ")"; };
    }
    if (e.seguro) {
      var tmp = this.temp(esc);
      return R("((" + tmp + " = " + r.j + ") == null ? null : " + acesso(tmp) + ")", tr ? K.comNul(tr) : null);
    }
    return R(acesso(r.j), tr);
  };
  G.temSmartCast = function (alvo, esc) {
    // x?.… / if (x != null) …: o escopo já tirou o "?"; aqui só confere nomes com checagem no texto da função
    if (alvo.k !== "id") return alvo.k !== "chamada" ? false : false;
    var v = esc.busca(alvo.nome);
    if (v && v.smart) return true;
    var src = this.arqAtual.src;
    var n = alvo.nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    var re = new RegExp("\\b" + n + "\\s*(!=|==)\\s*null|null\\s*(!=|==)\\s*" + n + "\\b|\\b" + n + "\\s+(!?is)\\b|\\b" + n + "\\s*\\?:|requireNotNull\\(\\s*" + n + "|checkNotNull\\(\\s*" + n + "|\\b" + n + "\\s*!!|\\b" + n + "\\s*=\\s*[^=]");
    var fn = esc.fn && esc.fn.decl;
    var trecho = fn ? src.slice(fn.p, fn.f) : src;
    return re.test(trecho);
  };
  G.propRt = function (t, nome) { return !!this.tipoPropRt(t, nome); };
  G.propRtConhecida = function (nome) { return /^(length|size|indices|lastIndex|first|last|keys|values|entries|key|value|code|name|ordinal|message|cause|absoluteValue|sign|isEmpty|isNotEmpty|count|MAX_VALUE|MIN_VALUE|uppercaseChar|digitToInt)$/.test(nome); };
  G.tipoPropRt = function (t, nome) {
    if (!t) return null;
    var n = t.n;
    if (n === "String" && nome === "length") return T("Int");
    if (n === "String" && nome === "indices") return T("IntRange");
    if (n === "String" && nome === "lastIndex") return T("Int");
    if (/^(List|MutableList|ArrayList|Set|MutableSet|Map|MutableMap|HashMap|Collection|Array|IntArray|DoubleArray|LongArray|CharArray|BooleanArray)$/.test(n) && nome === "size") return T("Int");
    if (/^(List|MutableList|ArrayList|Array|IntArray)$/.test(n) && nome === "lastIndex") return T("Int");
    if (/^(List|MutableList|ArrayList|Array|IntArray)$/.test(n) && nome === "indices") return T("IntRange");
    if (n === "Pair" && nome === "first") return t.args[0] || null;
    if (n === "Pair" && nome === "second") return t.args[1] || null;
    if (n === "Map.Entry" && nome === "key") return t.args[0] || null;
    if (n === "Map.Entry" && nome === "value") return t.args[1] || null;
    if (/^(Map|MutableMap|HashMap)$/.test(n) && nome === "keys") return T("Set", [t.args[0]]);
    if (/^(Map|MutableMap|HashMap)$/.test(n) && nome === "values") return T("Collection", [t.args[1]]);
    if (/^(Map|MutableMap|HashMap)$/.test(n) && nome === "entries") return T("Set", [T("Map.Entry", t.args)]);
    if (n === "Char" && nome === "code") return T("Int");
    if ((n === "Int" || n === "Double" || n === "Long") && nome === "absoluteValue") return T(n);
    if (n === "Int" && nome === "sign") return T("Int");
    if (n === "Double" && nome === "sign") return T("Double");
    return null;
  };
  G.chamarExtProp = function (nome, x, t) {
    var ds = this.extProps[nome];
    if (ds.length === 1) return ds[0].js + "(" + x + ")";
    return "$R.extProp([" + ds.map(function (d) { return "[" + d.js + ", " + q(K.nomeT(d.recv).replace(/<.*>/, "")) + "]"; }).join(", ") + "], " + x + ")";
  };
  // Cor.AZUL, Pessoa.criar(), Config.nome, Int.MAX_VALUE …
  G.membroEstatico = function (e, esc) {
    if (e.e.k !== "id") return null;
    var v = esc.busca(e.e.nome);
    if (v) return null;
    var rn = this.resolverNome(e.e.nome, esc, e.e);
    var info = rn && rn.k === "classe" ? rn.info : null;
    if (!info) {
      // tipos do runtime: Int.MAX_VALUE, Double.MAX_VALUE, Char.MIN_VALUE …
      if (/^(Int|Long|Double|Float|Short|Byte|Char|String|Boolean|UInt|ULong|UByte|UShort)$/.test(e.e.nome) && !(rn && rn.k !== "classe")) {
        var tt = /^(MAX_VALUE|MIN_VALUE)$/.test(e.nome) ? T(e.e.nome) : /^(POSITIVE_INFINITY|NEGATIVE_INFINITY|NaN|MIN_VALUE)$/.test(e.nome) ? T(e.e.nome) : null;
        return R("$R.estatico(" + q(e.e.nome) + ", " + q(e.nome) + ")", tt);
      }
      return null;
    }
    var nome = e.nome;
    if (info.enum) {
      var ent = (info.decl.entradas || []).findIndex(function (x) { return x.nome === nome; });
      if (ent >= 0) return R("e_" + info.js + "()[" + ent + "]", T(info.nome));
      if (nome === "entries") return R("$R.lista(e_" + info.js + "())", T("List", [T(info.nome)]));
    }
    if (info.objeto) {
      var m = this.membro(info, nome);
      if (m && m.k === "prop") return R("o_" + info.js + "().p_" + jsId(nome), this.tipoDecl(m.d.tipo) || m.d.tipoInf);
      if (!m) { this.erro("unresolved reference '" + nome + "'.", e.pn, e.f); return R("null"); }
      return R("$R.ligar(o_" + info.js + "(), " + q(nome) + ")");
    }
    if (info.aninhadas[nome]) {
      var an = info.aninhadas[nome];
      if (an.objeto) return R("o_" + an.js + "()", T(an.nome));
      return R("$R.refClasse(" + an.js + ")", T("$classe:" + an.nomeQ));
    }
    if (info.companion) {
      var mc = this.membro(info.companion, nome);
      if (mc && mc.k === "prop") return R("o_" + info.companion.js + "().p_" + jsId(nome), this.tipoDecl(mc.d.tipo) || mc.d.tipoInf);
      if (nome === "Companion") return R("o_" + info.companion.js + "()", T(info.companion.nome));
    }
    if (!info.enum || !/^(values|valueOf|entries)$/.test(nome)) {
      if (!(info.companion && this.membro(info.companion, nome))) { this.erro("unresolved reference '" + nome + "'.", e.pn, e.f); return R("null"); }
    }
    return null;
  };

  G.e_indice = function (e, esc) {
    var self = this;
    var c = this.expr(e.e, esc);
    if (c.t && c.t.nul && !this.temSmartCast(e.e, esc)) this.erro("unsafe call of 'get' on receiver of nullable type '" + K.nomeT(c.t) + "'. Consider using a safe call '?.' or non-null asserted call '!!.'.", e.e.f, e.e.f + 1);
    var idx = e.idx.map(function (x) { return self.expr(x, esc); });
    var t = null;
    if (c.t) {
      if (/^(List|MutableList|ArrayList|Array)$/.test(c.t.n)) t = c.t.args[0] || null;
      else if (/^(Map|MutableMap|HashMap|LinkedHashMap)$/.test(c.t.n)) t = c.t.args[1] ? K.comNul(c.t.args[1]) : null;
      else if (c.t.n === "String") t = T("Char");
      else if (c.t.n === "IntArray") t = T("Int");
      else if (c.t.n === "DoubleArray") t = T("Double");
      else if (c.t.n === "CharArray") t = T("Char");
      else if (c.t.n === "BooleanArray") t = T("Boolean");
      else if (c.t.n === "LongArray") t = T("Long");
    }
    if (idx.length === 1) return R("$R.idx1(" + c.j + ", " + idx[0].j + ")", t);
    return R("$R.idx(" + c.j + ", [" + idx.map(function (x) { return x.j; }).join(", ") + "])", t);
  };

  /* ---------- if / when / try como valor ---------- */
  G.e_if = function (e, esc) {
    if (!e.b) this.erro("'if' must have both main and 'else' branches when used as an expression.", e.p, e.p + 2);
    var self = this;
    if (!e.b) {
      // if sem else como expressão: Unit
      return this.iife(esc, function (esc2, out) { this.destino(e, esc2, { k: "nada" }, out); out.push("return $U;"); }, T("Unit"));
    }
    var simples = function (b) { return b.stmts.length === 1 && b.stmts[0].k === "expr" && !/^(if|when|try|return|throw|break|continue)$/.test(b.stmts[0].e.k) && !(b.stmts[0].e.k === "elvis" && self.ehSalto(b.stmts[0].e.b)); };
    var c = this.cond(e.cond, esc);
    if (simples(e.a) && (simples(e.b) || (e.b.stmts.length === 1 && e.b.stmts[0].k === "expr" && e.b.stmts[0].e.k === "if"))) {
      var a = this.expr(e.a.stmts[0].e, this.escopoSmart(esc, e.cond, true));
      var b = this.expr(e.b.stmts[0].e, this.escopoSmart(esc, e.cond, false));
      return R("(" + c.j + " ? " + a.j + " : " + b.j + ")", this.unir(a.t, b.t));
    }
    var t = this.tipoExpr(e, esc);
    return this.iife(esc, function (esc2, out) { this.destino(e, esc2, { k: "return" }, out); }, t);
  };
  G.e_when = function (e, esc) {
    var t = this.tipoExpr(e, esc);
    return this.iife(esc, function (esc2, out) { this.whenCmd(e, esc2, out, { k: "return" }); }, t);
  };
  G.e_try = function (e, esc) {
    var t = this.tipoExpr(e, esc);
    return this.iife(esc, function (esc2, out) { this.tryCmd(e, esc2, out, { k: "return" }); }, t);
  };
  // função auxiliar no lugar (return/break/continue de dentro dela viram sinais)
  G.iife = function (esc, gerar, t) {
    var f = esc.fn;
    f.iife++;
    var out = [];
    var esc2 = new Escopo(esc);
    try { gerar.call(this, esc2, out); } finally { f.iife--; }
    if (f.susp) return R("(yield* (function* () {\n" + out.join("\n") + "\n})())", t);
    return R("(() => {\n" + out.join("\n") + "\n})()", t);
  };

  /* ---------- lambdas ---------- */
  // dica: {params: [tipos], rec: tipo do receptor | "din", susp, tipoFn, label}
  G.lambda = function (e, esc, dica) {
    var self = this;
    dica = dica || {};
    if (dica.tipoFn && dica.tipoFn.fn) {
      var fnT = dica.tipoFn.fn;
      dica = Object.assign({}, dica, { params: fnT.params, rec: fnT.recv || dica.rec, susp: fnT.susp || dica.susp, ret: fnT.ret });
    }
    var susp = !!dica.susp, inl = false;
    // lambda de função inline (repeat, forEach, let…) dentro de corrotina que chama função suspend: vira gerador também
    if (!susp && esc.fn && esc.fn.susp) {
      if (e.$susp === undefined) e.$susp = this.suspende(e.corpo);
      if (e.$susp) { susp = true; inl = true; }
    }
    var fctx = this.novoFctx(esc.fn ? esc.fn.nome : "lambda", susp, { lambda: true, label: e.label || dica.label || null, ret: dica.ret || null });
    // nome da classe da lambda na JVM (MainKt$main$1$1): só as lambdas suspend viram classe; as inline herdam o nome de fora
    var paiJvm = esc.fn ? (esc.fn.nomeJvm || esc.fn.nome.replace(/\.([^.]*)$/, "$$$1")) : "MainKt";
    fctx.nomeJvm = paiJvm;
    if (dica.quadro) {
      var pref = paiJvm + (dica.nomeVar ? "$" + dica.nomeVar : "");
      this.contLambda = this.contLambda || {};
      var nl = (this.contLambda[pref] || 0) + 1; this.contLambda[pref] = nl;
      fctx.nomeJvm = pref + "$" + nl;
      fctx.quadro = fctx.nomeJvm + ".invokeSuspend";
    }
    fctx.temps = [];
    var esc2 = new Escopo(esc);
    esc2.fn = fctx; esc2.fnAqui = fctx;
    var params = [];
    if (dica.rec) {
      var rj = "$r" + (++this.seq);
      params.push(rj);
      var ci = dica.rec !== "din" && dica.rec.n ? this.classes[dica.rec.n] : null;
      esc2.rec = { js: rj, classe: ci || null, tipo: dica.rec !== "din" ? dica.rec : null, label: e.label || dica.label || null };
    }
    var pre = [];
    if (e.params === null) {
      var tIt = dica.params && dica.params[0] ? dica.params[0] : null;
      if (!dica.semIt && (!dica.params || dica.params.length === 1 || dica.params.length === undefined)) {
        params.push("v_it");
        esc2.def("it", { k: "var", js: "v_it", t: tIt, mut: false, param: true });
      }
    } else {
      e.params.forEach(function (p, i) {
        var tp = self.tipoDecl(p.tipo) || (dica.params && dica.params[i]) || null;
        if (p.destr) {
          var pj = "$p" + (++self.seq);
          params.push(pj);
          p.destr.forEach(function (d, k) {
            if (d.nome === "_") return;
            var dj = "v_" + jsId(d.nome) + "$" + (++self.seq);
            pre.push("const " + dj + " = $R.comp(" + pj + ", " + (k + 1) + ");");
            esc2.def(d.nome, { k: "var", js: dj, t: self.tipoDecl(d.tipo) || self.tipoComp(tp, k), mut: false });
          });
        } else if (p.nome === "_") params.push("$_" + (++self.seq));
        else {
          var nj = "v_" + jsId(p.nome) + "$" + (++self.seq);
          params.push(nj);
          esc2.def(p.nome, { k: "var", js: nj, t: tp, mut: false, param: true });
        }
      });
    }
    var corpo = pre.slice();
    this.comandos(e.corpo, esc2, corpo, { k: "return" });
    var txt = this.envolverFn(fctx, corpo.join("\n"), params);
    var tRet = this.tipoUltimo(e.corpo, esc2);
    var tf = T("Function", []); tf.fn = { params: (e.params || (params.length ? [null] : [])).map(function () { return null; }), ret: tRet, recv: dica.rec || null, susp: susp };
    if (susp) { var rg = R("(function* (" + params.join(", ") + ") {\n" + txt + "\n})", tf); rg.inl = inl; return rg; }
    return R("((" + params.join(", ") + ") => {\n" + txt + "\n})", tf);
  };
  G.tipoUltimo = function (stmts, esc) {
    if (!stmts.length) return T("Unit");
    var u = stmts[stmts.length - 1];
    if (u.k !== "expr") return T("Unit");
    if (u.e.k === "posinc" || u.e.k === "preinc") { try { return this.tipoExpr(u.e, esc); } catch (x) { return null; } }
    if (u.e.k === "chamada" && u.e.cal.k === "id" && /^(println|print)$/.test(u.e.cal.nome)) return T("Unit");
    return null;
  };
  G.e_lambda = function (e, esc) { return this.lambda(e, esc, {}); };
  G.e_funanon = function (e, esc) {
    var d = { k: "fun", nome: "", params: e.params, ret: e.ret, corpo: e.corpo, expr: e.expr, mods: {}, tparams: [], p: e.p, f: e.f, pn: e.p, fn: e.p + 3 };
    var txt = this.funcao(d, null, esc, "");
    return R("(" + txt.replace(/\n\.\$p = .*$/, "") + ")", null);
  };

  /* ---------- referências ---------- */
  G.e_ref = function (e, esc) {
    var nome = e.nome;
    if (!e.recv) {
      var v = esc.busca(nome);
      if (v && v.k === "fun") return R(v.js);
      if (!v) { var rp = this.resolverNome(nome, esc, e); if (rp && rp.k === "prop" && rp.recJs) return R("$R.refPropDe(" + rp.recJs + ", " + q(jsId(nome)) + ", " + q(nome) + ")", T("KProperty0", [rp.t || T("Any")])); }
      if (this.funcs[nome]) return R(this.funcs[nome].length > 1 ? "f_" + jsId(nome) : this.funcs[nome][0].js);
      if (this.classes[nome] && !this.classes[nome].objeto) return R("n_" + this.classes[nome].js);
      if (this.props[nome]) return R("$R.refProp(() => " + this.props[nome].js + ", " + q(nome) + ")");
      if (K.GLOBAIS && K.GLOBAIS.indexOf(nome) >= 0) return R("$B." + nome);
      this.erro("unresolved reference '" + nome + "'.", e.pn, e.f);
      return R("null");
    }
    // Tipo::membro  ou  objeto::membro
    if (e.recv.k === "id" && !esc.busca(e.recv.nome) && (this.classes[e.recv.nome] || /^[A-Z]/.test(e.recv.nome)) && !(this.classes[e.recv.nome] && this.classes[e.recv.nome].objeto)) {
      var info = this.classes[e.recv.nome];
      if (info) {
        var m = this.membro(info, nome);
        if (m && m.k === "prop") return R("((o) => o.p_" + jsId(nome) + ")");
      }
      return R("$R.refMembro(" + q(nome) + ")");
    }
    var r = this.expr(e.recv, esc);
    var infoR = r.t && this.classes[r.t.n];
    var mR = infoR ? this.membro(infoR, nome) : null;
    if (mR && mR.k === "prop") return R("$R.refPropDe(" + r.j + ", " + q(jsId(nome)) + ", " + q(nome) + ")", T("KProperty0", [this.tipoDecl(mR.d.tipo) || T("Any")]));
    return R("$R.ligar(" + r.j + ", " + q(nome) + ")");
  };
  G.e_classref = function (e, esc) {
    if (e.e.k === "id" && this.reif && this.reif[e.e.nome] && !esc.busca(e.e.nome)) return R("$R.kclassReif(" + this.reif[e.e.nome] + ")");
    if (e.e.k === "id" && this.classes[e.e.nome]) return R("$R.kclass(" + this.classes[e.e.nome].js + ")");
    if (e.e.k === "id" && /^[A-Z]/.test(e.e.nome) && !esc.busca(e.e.nome)) return R("$R.kclassNome(" + q(e.e.nome) + ")");
    return R("$R.kclassDe(" + this.expr(e.e, esc).j + ")");
  };

  /* ---------- object : Tipo { … } ---------- */
  G.e_objexpr = function (e, esc) {
    var self = this;
    var d = { k: "classe", kind: "class", nome: "", pn: e.p, fn: e.p + 6, mods: {}, tparams: [], prim: null, supers: e.supers, corpo: e.corpo, entradas: [], p: e.p, f: e.f, anon: true };
    var nomeA = "<anonymous>";
    d.nome = nomeA;
    var arq = this.arqAtual;
    var info = this.registrarClasseAnon(d, arq);
    var out = [];
    this.emitirClasse(info, esc, out);
    return R("(() => {\n" + out.join("\n") + "\nreturn n_" + info.js + "();\n})()", info.base ? T(info.base.nome) : (info.ifaces[0] ? T(info.ifaces[0].nome) : null));
  };
  G.registrarClasseAnon = function (d, arq) {
    var seq = ++this.seq;
    var info = this.registrarClasse(d, arq, null);
    delete this.classes[d.nome];
    info.js = "C_anon" + seq;
    info.nomeQ = this.nomeClasseArq(arq.nome) + "$main$" + seq;
    info.anon = true;
    var self = this;
    d.supers.forEach(function (s) {
      var c = self.classes[s.tipo.n];
      if (c && c.sealed && c.kind === "interface") self.erro("anonymous object cannot extend a sealed interface.", s.tipo.p, s.tipo.f);
      if (c) { if (c.kind === "interface") info.ifaces.push(c); else { info.base = c; info.superArgs = s.args; } }
      else { info.baseRt = s.tipo.n; info.superArgs = s.args; }
    });
    info.resolvida = true;
    return info;
  };

  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));
