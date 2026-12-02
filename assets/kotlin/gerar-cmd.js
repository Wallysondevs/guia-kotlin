/* =====================================================================
   gerar-cmd.js — comandos: blocos, val/var, atribuição, if/when/try
   como comando ou com destino (o valor vai para um return ou variável),
   for/while/do, break/continue/return.
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});
  var G = K.Gerador.prototype, T = K.T, q = K.q, jsId = K.jsId, Escopo = K.Escopo;

  G.linhaDe = function (n, out) { out.push("$f.l = " + this.linha(n.p) + ";"); };

  // comandos de um bloco; dest = destino do valor da última expressão (null = descarta)
  G.comandos = function (stmts, esc, out, dest) {
    for (var i = 0; i < stmts.length; i++) {
      var s = stmts[i];
      var ultimo = i === stmts.length - 1;
      if (ultimo && dest && s.k === "expr") { this.linhaDe(s, out); this.destino(s.e, esc, dest, out); continue; }
      this.comando(s, esc, out);
      if (ultimo && dest && dest.k !== "nada") {
        // bloco cujo valor é Unit (a última linha não é expressão)
        if (dest.k === "return") out.push("return $U;");
        else if (dest.k === "var") out.push(dest.js + " = $U;");
      }
    }
    if (!stmts.length && dest && dest.k === "return") out.push("return $U;");
    else if (!stmts.length && dest && dest.k === "var") out.push(dest.js + " = $U;");
  };

  // o valor de e vai para o destino: {k:"return"} | {k:"var", js} | {k:"nada"}
  G.destino = function (e, esc, dest, out, pronto) {
    var self = this;
    if (dest.k === "return" && this.chamadaCauda(e, esc)) { this.emitirCauda(e, esc, out); return; }
    function poe(j) {
      if (dest.k === "return") out.push("return " + j + ";");
      else if (dest.k === "var") out.push(dest.js + " = " + j + ";");
      else out.push(j + ";");
    }
    if (!pronto && e.k === "if") {
      var c = this.cond(e.cond, esc);
      out.push("if (" + c.j + ") {");
      var ea = this.escopoSmart(esc, e.cond, true);
      this.blocoDest(e.a, ea, e.b ? dest : (dest.k === "nada" ? dest : { k: "nada" }), out);
      if (e.b) {
        out.push("} else {");
        this.blocoDest(e.b, this.escopoSmart(esc, e.cond, false), dest, out);
        out.push("}");
      } else {
        out.push("}");
        if (dest.k !== "nada") poe("$U");
        // if (x == null) return  →  depois dele x não é nulo
        if (this.terminaSempre(e.a.stmts, true)) this.smartDepois(esc, e.cond);
      }
      return;
    }
    if (!pronto && e.k === "when") { this.whenCmd(e, esc, out, dest); return; }
    if (!pronto && e.k === "try") { this.tryCmd(e, esc, out, dest); return; }
    if (!pronto && (e.k === "return" || e.k === "throw" || e.k === "break" || e.k === "continue")) { this.salto(e, esc, out); return; }
    if (!pronto && e.k === "elvis" && this.ehSalto(e.b)) {
      var a = this.expr(e.a, esc);
      var t = this.temp(esc);
      out.push("if ((" + t + " = " + a.j + ") == null) {");
      this.salto(e.b, esc, out);
      out.push("}");
      poe(t);
      return;
    }
    var r = pronto || this.expr(e, esc);
    if (dest.k === "nada") { if (!pronto) this.avisoNaoUsado(e, r, esc); if (r.j && r.j !== "$U") out.push(r.j + ";"); return; }
    poe(r.j);
  };
  // depois de "if (x == null) return", x vale como não nulo no resto do bloco
  G.smartDepois = function (esc, c) {
    var e2 = this.escopoSmart(esc, c, false);
    for (var k in e2.vars) esc.vars[k] = e2.vars[k];
  };
  G.ehSalto = function (e) { return e && (e.k === "return" || e.k === "throw" || e.k === "break" || e.k === "continue"); };
  G.blocoDest = function (b, esc, dest, out) {
    var e2 = new Escopo(esc);
    this.comandos(b.stmts, e2, out, dest);
  };

  G.comando = function (s, esc, out) {
    var self = this;
    switch (s.k) {
      case "prop": return this.declLocal(s, esc, out);
      case "destr": return this.destrLocal(s, esc, out);
      case "destrNome": return this.destrNome(s, esc, out);
      case "fun": {
        var nj = "lf_" + jsId(s.nome) + "$" + (++this.seq);
        s.js = nj;
        esc.def(s.nome, { k: "fun", js: nj, decl: s });
        out.push(this.funcao(s, null, esc, nj));
        return;
      }
      case "classe": {
        this.registrarClasse(s, this.arqAtual, null);
        this.resolverSupers();
        this.emitirClasse(s.info, esc, out);
        esc.def(s.nome, { k: "classe", info: s.info });
        return;
      }
      case "atrib": this.linhaDe(s, out); return this.atribuicao(s, esc, out);
      case "expr": {
        this.linhaDe(s, out);
        var e = s.e;
        if (e.k === "if" || e.k === "when" || e.k === "try") { this.destino(e, esc, { k: "nada" }, out); return; }
        if (e.k === "if") return;
        if (this.ehSalto(e)) return this.salto(e, esc, out);
        if (e.k === "elvis" && this.ehSalto(e.b)) { this.destino(e, esc, { k: "nada" }, out); return; }
        if (e.k === "lambda" && s.label === undefined) {
          // lambda solta: o kotlinc avisa; não roda
          this.expr(e, esc); return;
        }
        var r = this.expr(e, esc);
        this.avisoNaoUsado(e, r, esc);
        if (r.j && r.j !== "$U" && r.j !== "null") out.push(r.j + ";");
        return;
      }
      case "for": this.linhaDe(s, out); return this.cmdFor(s, esc, out);
      case "while": case "dowhile": this.linhaDe(s, out); return this.cmdWhile(s, esc, out);
      case "typealias": this.aliases[s.nome] = s.tipo; return;
    }
    throw new Error("comando desconhecido: " + s.k);
  };

  // Kotlin 2.5: "unused return value of 'filter'." (funções da biblioteca cujo resultado foi jogado fora)
  var USAR_RESULTADO = Object.create(null);
  ("filter filterNot filterIndexed filterIsInstance filterNotNull map mapIndexed mapNotNull flatMap sorted sortedBy sortedDescending sortedByDescending sortedWith reversed distinct distinctBy take takeLast drop dropLast " +
   "plus minus uppercase lowercase trim trimStart trimEnd trimIndent trimMargin replace replaceFirst substring substringBefore substringAfter split lines toInt toIntOrNull toDouble toDoubleOrNull toLong toFloat toChar toString " +
   "toList toMutableList toSet toMutableSet toMap toTypedArray toIntArray joinToString count sum sumOf average first firstOrNull last lastOrNull isEmpty isNotEmpty isBlank isNotBlank isNullOrEmpty isNullOrBlank contains containsKey containsValue " +
   "startsWith endsWith padStart padEnd indexOf lastIndexOf zip chunked windowed groupBy associate associateBy associateWith partition any all none find findLast maxOrNull minOrNull max min maxOf minOf maxBy minBy maxByOrNull minByOrNull " +
   "getOrNull getOrElse getOrDefault elementAt single singleOrNull slice subList asSequence asReversed shuffled capitalize decapitalize format compareTo equals hashCode coerceIn coerceAtLeast coerceAtMost reversedArray copyOf " +
   "listOf mutableListOf arrayOf intArrayOf setOf mutableSetOf mapOf mutableMapOf emptyList sqrt abs pow readText readLines getValue random getOrThrow reduce fold repeat digitToInt elementAtOrElse sumOf average").split(" ").forEach(function (n) { USAR_RESULTADO[n] = 1; });
  G.avisoNaoUsado = function (e, r, esc) {
    if (e.k === "id" && !esc.busca(e.nome) && this.funcs[e.nome] && !this.props[e.nome]) { this.erro("function invocation '" + e.nome + "()' expected.", e.p, e.f); return; }
    if (r && r.t && (r.t.n === "Unit" || r.t.n === "Nothing")) return;
    if (e.k === "bin" && /^[-+*\/%]$/.test(e.op) && r && r.t && K.NUMERICOS[r.t.n]) {
      this.aviso("unused return value of '" + { "+": "plus", "-": "minus", "*": "times", "/": "div", "%": "rem" }[e.op] + "'.", e.po, e.po + 1);
      return;
    }
    if (e.k === "indice") {
      var tc = null; try { tc = this.tipoExpr(e.e, esc); } catch (x) {}
      if (tc && /^(List|MutableList|ArrayList|Array|IntArray|DoubleArray|LongArray|CharArray|BooleanArray|Map|MutableMap|HashMap|LinkedHashMap|String)$/.test(tc.n)) this.aviso("unused return value of 'get'.", e.p, e.f);
      return;
    }
    if (e.k !== "chamada") return;
    var c = e.cal;
    if (c.k === "membro") {
      if (!USAR_RESULTADO[c.nome] || c.e.k === "super") return;
      if (this.exts[c.nome] || this.membrosPorNome[c.nome]) return;
      var t = null; try { t = this.tipoExpr(c.e, esc); } catch (x) {}
      if (t && this.classes[t.n]) return;
      if (!t && !(c.e.k === "chamada" && c.e.cal.k === "membro" && USAR_RESULTADO[c.e.cal.nome] && !this.exts[c.e.cal.nome] && !this.membrosPorNome[c.e.cal.nome])) return;
      this.aviso("unused return value of '" + c.nome + "'.", c.pn, c.pn + c.nome.length);
      return;
    }
    if (c.k === "id") {
      var v = this.resolverNome(c.nome, esc, c);
      if (v && v.k === "var") {
        var ft = v.t && v.t.fn ? v.t.fn : null;
        if (ft && ft.ret && ft.ret.n !== "Unit" && ft.ret.n !== "Nothing" && !ft.susp) this.aviso("unused return value of 'invoke'.", c.p, c.f);
        return;
      }
      if (v || this.funcs[c.nome]) return;
      if (/^(listOf|mutableListOf|arrayOf|intArrayOf|setOf|mutableSetOf|mapOf|mutableMapOf|emptyList|maxOf|minOf)$/.test(c.nome)) this.aviso("unused return value of '" + c.nome + "'.", c.p, c.f);
    }
  };

  // tailrec fun f(…) = … f(x, y): os parâmetros recebem os novos valores e o laço volta ao começo
  G.chamadaCauda = function (e, esc) {
    var f = esc.fn;
    if (!f || !f.tailrec || f.lambda || !f.decl || e.k !== "chamada" || e.cal.k !== "id" || e.cal.nome !== f.decl.nome || e.lambda) return false;
    if (e.args.some(function (a) { return a.nome || a.spread; }) || e.args.length > f.decl.params.length) return false;
    return !esc.busca(e.cal.nome) || esc.busca(e.cal.nome).k === "fun";
  };
  G.emitirCauda = function (e, esc, out) {
    var self = this, d = esc.fn.decl;
    var tmps = e.args.map(function (a, i) { var t = "$tr" + (++self.seq); out.push("const " + t + " = " + self.exprTipada(a.e, esc, self.tipoDecl(d.params[i].tipo)).j + ";"); return t; });
    d.params.forEach(function (p, i) {
      if (i < tmps.length) out.push("v_" + jsId(p.nome) + " = " + tmps[i] + ";");
      else if (p.def) out.push("v_" + jsId(p.nome) + " = " + self.exprTipada(p.def, esc, self.tipoDecl(p.tipo)).j + ";");
    });
    out.push("continue $cauda;");
  };

  G.declLocal = function (s, esc, out) {
    var self = this;
    this.linhaDe(s, out);
    ["private", "public", "protected", "internal"].forEach(function (md) {
      if (!s.mods || !s.mods[md]) return;
      var km = self.arqAtual.src.indexOf(md, s.p);
      if (km >= 0 && km < s.pn) self.erro("modifier '" + md + "' is not applicable to 'local variable'.", km, km + md.length);
    });
    var nj = "v_" + jsId(s.nome) + (esc.busca(s.nome) ? "$" + (++this.seq) : "");
    var tp = this.tipoDecl(s.tipo);
    if (s.deleg) {
      var de = this.expr(s.deleg, esc);
      out.push("const " + nj + " = $R.delegado(" + de.j + ", null, " + q(s.nome) + ");");
      esc.def(s.nome, { k: "var", js: nj, t: tp, mut: s.mut, deleg: true, nomeK: s.nome });
      return;
    }
    var info = { k: "var", js: nj, t: tp, mut: s.mut, nomeK: s.nome, decl: s, iniciada: !!s.init, ini: { v: !!s.init } };
    if (!s.init) {
      if (!s.tipo) this.erro("this variable must either have an explicit type or be initialized.", s.pn, s.fn);
      out.push("let " + nj + ";");
      esc.def(s.nome, info);
      return;
    }
    // valor de if/when/try vai direto para a variável (sem função auxiliar)
    var e = s.init;
    if ((e.k === "if" && e.b) || e.k === "when" || e.k === "try" || (e.k === "elvis" && this.ehSalto(e.b))) {
      out.push("let " + nj + ";");
      var t0 = this.tipoExpr(e, esc, tp);
      this.destino(e, esc, { k: "var", js: nj }, out);
      info.t = tp || t0;
      if (e.k === "elvis" && !tp && t0) info.t = K.semNul(t0);
      if (tp && t0) this.conferirTipo(t0, tp, e, "initializer");
      esc.def(s.nome, info);
      return;
    }
    // val x = listOf(): sem valores e sem etiqueta, o kotlinc não sabe o T
    if (!tp && e.k === "chamada" && e.cal.k === "id" && !e.targs && !e.args.length && !e.lambda && !esc.busca(e.cal.nome) && !this.funcs[e.cal.nome] && /^(listOf|mutableListOf|arrayListOf|setOf|mutableSetOf|hashSetOf|emptyList|emptySet|arrayOf|emptyArray|sequenceOf|emptySequence)$/.test(e.cal.nome))
      this.erro("cannot infer type for type parameter 'T'. Specify it explicitly.", e.cal.p, e.cal.f);
    var antesVar = this.$varInit; this.$varInit = { nome: s.nome, e: e };
    var r;
    try { r = this.exprTipada(e, esc, tp); } finally { this.$varInit = antesVar; }
    if (tp) this.conferirTipo(r.t, tp, e, "initializer");
    // tipo de plataforma do Java (String!) guardado num tipo não nulo: a JVM confere na hora
    if (tp && !tp.nul && e.k === "chamada" && e.cal.k === "membro" && e.cal.e.k === "id" && e.cal.e.nome === "System" && /^(getProperty|getenv)$/.test(e.cal.nome))
      r = { j: "$R.naoNuloPlat(" + r.j + ", " + q(e.cal.nome + "(...)") + ")", t: r.t };
    info.t = tp || r.t;
    if (r.t && r.t.n === "Null" && !tp) info.t = T("Nothing", [], true);
    var ant = Object.prototype.hasOwnProperty.call(esc.vars, s.nome) ? esc.vars[s.nome] : null;
    if (ant && ant.k === "var" && ant.decl && ant.decl.k === "prop" && !ant.param && ant.decl !== s) {
      var sig = function (v) { return "local " + (v.mut ? "var " : "val ") + s.nome + (v.t ? ": " + K.nomeT(v.t) : ""); };
      var txtC = "conflicting declarations:\n" + sig(ant) + "\n" + sig(info);
      this.erro(txtC, ant.decl.pn, ant.decl.fn);
      this.erro(txtC, s.pn, s.fn);
    }
    out.push((s.mut ? "let " : "const ") + nj + " = " + r.j + ";");
    esc.def(s.nome, info);
  };
  // val (a, b, c) = x: a classe tem de ter component1()…componentN()
  G.conferirComponentes = function (t, n, e) {
    var info = t && !t.nul && this.classes[t.n];
    if (!info || info.kind === "interface") return;
    var nData = info.data ? (info.decl.prim || []).filter(function (p) { return p.prop; }).length : 0;
    for (var i = 1; i <= n; i++) {
      if (i <= nData) continue;
      if (this.membro(info, "component" + i) || (this.exts["component" + i])) continue;
      this.erro("destructuring of type '" + K.nomeT(t) + "' requires operator function 'component" + i + "()'.", e.p, e.f);
    }
  };
  // (val preco, val nome) = item: cada variável pega a propriedade de mesmo nome
  G.destrNome = function (s, esc, out) {
    var self = this;
    this.linhaDe(s, out);
    var r = this.expr(s.init, esc);
    var info = r.t && !r.t.nul && this.classes[r.t.n];
    var t = this.temp(esc);
    out.push(t + " = " + r.j + ";");
    s.itens.forEach(function (it) {
      var m = info ? self.membro(info, it.prop) : null;
      if (info && !(m && m.k === "prop")) self.erro("unresolved reference '" + it.prop + "' for name-based destructuring on receiver of type '" + K.nomeT(r.t) + "'. To use positional destructuring, use the 'val [...] = ...' syntax.", it.p, it.f);
      var nj = "v_" + jsId(it.nome) + "$" + (++self.seq);
      out.push((it.mut ? "let " : "const ") + nj + " = $R.gp(" + t + ", " + q(it.prop) + ");");
      esc.def(it.nome, { k: "var", js: nj, t: self.tipoDecl(it.tipo) || (m && m.k === "prop" ? (self.tipoDecl(m.d.tipo) || m.d.tipoInf) : null), mut: it.mut });
    });
  };
  G.destrLocal = function (s, esc, out) {
    var self = this;
    this.linhaDe(s, out);
    var r = this.expr(s.init, esc);
    this.conferirComponentes(r.t, s.nomes.length, s.init);
    var t = this.temp(esc);
    out.push(t + " = " + r.j + ";");
    s.nomes.forEach(function (n, i) {
      if (n.nome === "_") return;
      var nj = "v_" + jsId(n.nome) + "$" + (++self.seq);
      out.push((s.mut ? "let " : "const ") + nj + " = $R.comp(" + t + ", " + (i + 1) + ");");
      esc.def(n.nome, { k: "var", js: nj, t: self.tipoDecl(n.tipo) || self.tipoComp(r.t, i), mut: s.mut });
    });
  };
  G.tipoComp = function (t, i) {
    if (!t) return null;
    if ((t.n === "Pair" || t.n === "Triple") && t.args[i]) return t.args[i];
    if (t.n === "Map.Entry" && t.args[i]) return t.args[i];
    if ((t.n === "List" || t.n === "MutableList" || t.n === "Array") && t.args[0]) return t.args[0];
    var c = this.classes[t.n];
    if (c && c.data && c.decl.prim && c.decl.prim[i]) return this.tipoDecl(c.decl.prim[i].tipo);
    return null;
  };

  /* ---------- atribuição ---------- */
  G.atribuicao = function (s, esc, out) {
    var self = this;
    var a = s.alvo, op = s.op;
    var OPN = { "+=": "plus", "-=": "minus", "*=": "times", "/=": "div", "%=": "rem" };
    function valor(atual, tAtual) {
      var v = self.exprTipada(s.e, esc, tAtual);
      if (op === "=") { if (tAtual) self.conferirTipo(v.t, tAtual, s.e, "assignment"); return v.j; }
      return self.opBin(op.charAt(0), { j: atual, t: tAtual }, v, s).j;
    }
    if (a.k === "id") {
      var v = esc.busca(a.nome);
      // init { preco = 0.0 } com "var preco" no construtor: a atribuição vai para a propriedade
      if (v && v.k === "var" && v.param && v.propVar) {
        if (op === "=" || K.PRIMITIVOS[v.t && v.t.n]) { out.push(v.propVar + " = " + valor(v.propVar, v.t) + ";"); return; }
        out.push(v.propVar + " = $R.atribOp(" + v.propVar + ", " + q(OPN[op]) + ", " + this.expr(s.e, esc).j + ");");
        return;
      }
      if (v && v.k === "var" && op !== "=" && OPN[op] && v.t && this.classes[v.t.n] && this.membro(this.classes[v.t.n], OPN[op] + "Assign")) {
        // operator fun plusAssign(…) da classe
        out.push("$R.inv(" + v.js + ", " + q(OPN[op] + "Assign") + ", [" + this.expr(s.e, esc).j + "]);");
        return;
      }
      if (v && v.k === "var") {
        var colecao = !v.t || /^(Mutable|ArrayList|HashMap|HashSet|LinkedHash)/.test(v.t.n);
        if ((op === "+=" || op === "-=") && colecao && (!v.mut || (v.t && /^(Mutable|ArrayList|HashMap|HashSet|LinkedHash)/.test(v.t.n)))) {
          out.push("$R.inv(" + v.js + ", " + q(op === "+=" ? "plusAssign" : "minusAssign") + ", [" + this.expr(s.e, esc).j + "]);");
          return;
        }
        if (!v.mut && !v.campo) {
          if (v.param || v.iniciada || !v.decl || this.dentroDeLaco(esc, v)) { this.erro("'val' cannot be reassigned.", a.p, a.f); }
        }
        v.iniciada = true;
        if (v.ini) v.ini.v = true;
        if (v.deleg) { out.push("$R.delegSet(" + v.js + ", null, " + q(v.nomeK) + ", " + valor("$R.delegGet(" + v.js + ", null, " + q(v.nomeK) + ")", v.t) + ");"); return; }
        // var += em lista mutável: plusAssign
        if (op !== "=" && v.t && /^Mutable(List|Set|Map)$|^ArrayList$|^HashMap$/.test(v.t.n) && (op === "+=" || op === "-=")) {
          out.push("$R.inv(" + v.js + ", " + q(op === "+=" ? "plusAssign" : "minusAssign") + ", [" + this.expr(s.e, esc).j + "]);");
          return;
        }
        if (op !== "=" && !v.mut && (op === "+=" || op === "-=")) { out.push("$R.inv(" + v.js + ", " + q(op === "+=" ? "plusAssign" : "minusAssign") + ", [" + this.expr(s.e, esc).j + "]);"); return; }
        if (op !== "=" && (!v.t || !K.PRIMITIVOS[v.t.n]) && (op === "+=" || op === "-=")) {
          out.push(v.js + " = $R.atribOp(" + v.js + ", " + q(OPN[op]) + ", " + this.expr(s.e, esc).j + ");");
          return;
        }
        out.push(v.js + " = " + valor(v.js, v.t) + ";");
        return;
      }
      // membro do receptor implícito ou propriedade do topo
      var m = this.resolverNome(a.nome, esc, a);
      if (m && m.k === "prop") {
        if (m.d && !m.d.mut && !(m.d.decl && m.d.decl.k === "prop" && m.d.decl.set)) {
          var dentroInit = esc.fn && /<init>$/.test(esc.fn.nome);
          if (!(dentroInit && m.d.decl && !m.d.decl.init && !m.d.prim)) this.erro("'val' cannot be reassigned.", a.p, a.f);
        }
        if (m.d && m.d.privado === false && false) {}
        var alvo = m.alvoJs;
        if (op !== "=" && (!m.t || !K.PRIMITIVOS[m.t.n]) && (op === "+=" || op === "-=") && m.t && /^Mutable|^ArrayList/.test(m.t.n)) {
          out.push("$R.inv(" + alvo + ", " + q(op === "+=" ? "plusAssign" : "minusAssign") + ", [" + this.expr(s.e, esc).j + "]);"); return;
        }
        if (op !== "=" && (!m.t || !K.PRIMITIVOS[m.t.n])) { out.push(alvo + " = $R.atribOp(" + alvo + ", " + q(OPN[op]) + ", " + this.expr(s.e, esc).j + ");"); return; }
        out.push(alvo + " = " + valor(alvo, m.t) + ";");
        return;
      }
      if (m && m.k === "topo") {
        if (!m.d.mut) this.erro("'val' cannot be reassigned.", a.p, a.f);
        var tt = this.tipoDecl(m.d.tipo) || m.d.tipoInf;
        if (m.d.delegado) { out.push("$R.delegSet(" + m.d.js + ", null, " + q(m.d.nome) + ", " + valor("$R.delegGet(" + m.d.js + ", null, " + q(m.d.nome) + ")", tt) + ");"); return; }
        if (op !== "=" && (!tt || !K.PRIMITIVOS[tt.n])) { out.push(m.d.js + " = $R.atribOp(" + m.d.js + ", " + q(OPN[op]) + ", " + this.expr(s.e, esc).j + ");"); return; }
        out.push(m.d.js + " = " + valor(m.d.js, tt) + ";");
        return;
      }
      if (m && m.k === "dinamico") {
        out.push("$R.spDin(" + m.recs + ", " + q(a.nome) + ", " + (op === "=" ? this.expr(s.e, esc).j : "$R.op(" + q(OPN[op]) + ", $R.gpDin(" + m.recs + ", " + q(a.nome) + "), " + this.expr(s.e, esc).j + ")") + ");");
        return;
      }
      if (!m) { this.erro("unresolved reference '" + a.nome + "'.", a.p, a.f); return; }
      out.push("/* ? */");
      return;
    }
    if (a.k === "membro") {
      var r = this.expr(a.e, esc);
      var info = r.t && this.classes[r.t.n];
      var mm = info ? this.membro(info, a.nome) : null;
      if (mm && mm.k === "prop" && !mm.d.mut && !(mm.d.decl && mm.d.decl.set)) this.erro("'val' cannot be reassigned.", a.pn, a.f);
      if (mm && mm.k === "prop" && mm.d.privado && !this.dentroDaClasse(esc, mm.dono)) { var tpv = this.tipoDecl(mm.d.tipo) || mm.d.tipoInf || (mm.d.decl && mm.d.decl.init ? this.tipoExpr(mm.d.decl.init, this.escopoTopo()) : null); this.erro("cannot access '" + (mm.d.mut ? "var " : "val ") + a.nome + (tpv ? ": " + K.nomeT(tpv) : "") + "': it is private in '" + mm.dono.nome + "'.", a.pn, a.f); }
      if (mm && mm.d.decl && mm.d.decl.set && mm.d.decl.set.mods && mm.d.decl.set.mods.private && !this.dentroDaClasse(esc, mm.dono)) this.erro("cannot access '" + a.nome + "': it is private in '" + mm.dono.nome + "'.", a.pn, a.f);
      var tProp = mm && mm.k === "prop" ? (this.tipoDecl(mm.d.tipo) || mm.d.tipoInf) : null;
      var t = this.temp(esc);
      if (op === "=") {
        var v2 = this.exprTipada(s.e, esc, tProp);
        if (tProp) this.conferirTipo(v2.t, tProp, s.e, "assignment");
        if (a.seguro) out.push("if ((" + t + " = " + r.j + ") != null) $R.sp(" + t + ", " + q(a.nome) + ", " + v2.j + ");");
        else out.push("$R.sp(" + r.j + ", " + q(a.nome) + ", " + v2.j + ");");
      } else {
        out.push(t + " = " + r.j + ";");
        out.push("$R.sp(" + t + ", " + q(a.nome) + ", $R.atribOp($R.gp(" + t + ", " + q(a.nome) + "), " + q(OPN[op]) + ", " + this.expr(s.e, esc).j + "));");
      }
      return;
    }
    if (a.k === "indice") {
      var c = this.expr(a.e, esc);
      var idx = a.idx.map(function (x) { return self.expr(x, esc).j; });
      if (op === "=") out.push("$R.sidx(" + c.j + ", [" + idx.join(", ") + "], " + this.expr(s.e, esc).j + ");");
      else {
        var tc = this.temp(esc), ti = this.temp(esc);
        out.push(tc + " = " + c.j + "; " + ti + " = [" + idx.join(", ") + "];");
        out.push("$R.sidx(" + tc + ", " + ti + ", $R.op(" + q(OPN[op]) + ", $R.idx(" + tc + ", " + ti + "), " + this.expr(s.e, esc).j + "));");
      }
      return;
    }
    if (a.k === "this") { this.erro("variable expected.", a.p, a.f); }
  };
  G.dentroDeLaco = function (esc, v) { return false; };
  // protected: dentro da classe ou de uma filha
  G.dentroDaHeranca = function (esc, info) {
    if (this.dentroDaClasse(esc, info)) return true;
    for (var y = esc; y; y = y.pai) if (y.rec && y.rec.classe && K.subtipo(y.rec.classe, info.nomeQ)) return true;
    return false;
  };
  G.dentroDaClasse = function (esc, info) {
    for (var y = esc; y; y = y.pai) if (y.rec && y.rec.classe && (y.rec.classe === info || y.rec.classe === info.companion || y.rec.classe.dono === info)) return true;
    for (var e = esc; e; e = e.pai) if (e.classe === info || (e.rec && e.rec.classe === info)) return true;
    return false;
  };

  /* ---------- if / when / try como comando ---------- */
  G.cond = function (e, esc) {
    var r = this.exprTipada(e, esc, T("Boolean"));
    if (r.t && r.t.n !== "Boolean" && r.t.n !== "Nothing" && K.PRIMITIVOS[r.t.n]) this.erro("condition type mismatch: inferred type is '" + K.nomeT(r.t) + "' but 'Boolean' was expected.", e.p, e.f);
    return r;
  };
  // escopo com smart cast: if (x != null) / if (x is T)
  G.escopoSmart = function (esc, c, verdade) {
    var e = new Escopo(esc);
    var self = this;
    function aplica(c, v) {
      if (!c) return;
      if (c.k === "bin" && c.op === "&&" && v) { aplica(c.a, true); aplica(c.b, true); return; }
      if (c.k === "bin" && c.op === "||" && !v) { aplica(c.a, false); aplica(c.b, false); return; }
      if (c.k === "un" && c.op === "!") { aplica(c.e, !v); return; }
      if (c.k === "bin" && (c.op === "!=" || c.op === "==") && c.a.k === "membro" && c.b.k === "null" && ((c.op === "!=") === v)) {
        e.smartMembros = (e.smartMembros || []).concat([{ texto: self.trecho(c.a), tipo: null, naoNulo: true, no: c.a }]);
      }
      if (c.k === "bin" && (c.op === "!=" || c.op === "==") && c.a.k === "id" && c.b.k === "null") {
        var naoNulo = (c.op === "!=") === v;
        var x = esc.busca(c.a.nome);
        if (x && x.k === "var" && naoNulo) e.def(c.a.nome, Object.assign({}, x, { t: K.semNul(x.t), smart: true }));
      }
      if (c.k === "is" && c.e.k === "membro" && (!c.neg) === v) {
        e.smartMembros = (e.smartMembros || []).concat([{ texto: self.trecho(c.e), tipo: self.tipoDecl(c.tipo), no: c.e }]);
      }
      if (c.k === "is" && c.e.k === "id" && (!c.neg) === v) {
        var x2 = esc.busca(c.e.nome);
        if (x2 && x2.k === "var") e.def(c.e.nome, Object.assign({}, x2, { t: self.tipoDecl(c.tipo), smart: true }));
      }
    }
    aplica(c, verdade);
    return e;
  };

  G.whenCmd = function (e, esc, out, dest) {
    var self = this;
    var sj = null, tSuj = null;
    var esc2 = new Escopo(esc);
    if (e.sujeito) {
      var r = this.expr(e.sujeito, esc);
      tSuj = r.t;
      if (e.sujVar) {
        sj = "v_" + jsId(e.sujVar.nome) + "$" + (++this.seq);
        out.push("const " + sj + " = " + r.j + ";");
        esc2.def(e.sujVar.nome, { k: "var", js: sj, t: this.tipoDecl(e.sujVar.tipo) || r.t, mut: false });
      } else {
        sj = this.temp(esc);
        out.push(sj + " = " + r.j + ";");
      }
    }
    var comValor = dest && dest.k !== "nada";
    var temElse = e.ramos.some(function (r) { return r.senao; });
    // Kotlin ≥ 1.7: when-instrução com sujeito enum/sealed/Boolean também tem de cobrir tudo
    var infoSuj = tSuj && !tSuj.nul && this.classes[tSuj.n];
    var exigeTudo = comValor || (tSuj && !tSuj.nul && (tSuj.n === "Boolean" || (infoSuj && (infoSuj.enum || infoSuj.sealed))));
    if (exigeTudo && !temElse && !this.whenExaustivo(e, tSuj)) {
      this.erro("'when' expression must be exhaustive. Add " + this.faltaWhen(e, tSuj) + ".", e.p, e.p + 4);
    }
    var primeiro = true;
    e.ramos.forEach(function (ramo) {
      var escR = new Escopo(esc2);
      var cj;
      if (ramo.senao) cj = null;
      else {
        cj = ramo.conds.map(function (c) {
          if (!e.sujeito) return self.cond(c.e, esc2).j;
          if (c.k === "is") {
            if (e.sujeito.k === "id" && ramo.conds.length === 1 && !c.neg) {
              var x = esc.busca(e.sujeito.nome);
              if (x && x.k === "var") escR.def(e.sujeito.nome, Object.assign({}, x, { t: self.tipoDecl(c.tipo), smart: true }));
            }
            if (e.sujVar && !c.neg && ramo.conds.length === 1) { var y = esc2.busca(e.sujVar.nome); escR.def(e.sujVar.nome, Object.assign({}, y, { t: self.tipoDecl(c.tipo) })); }
            return (c.neg ? "!" : "") + self.testeTipo(sj, c.tipo);
          }
          if (c.k === "in") return (c.neg ? "!" : "") + "$R.contem(" + self.expr(c.e, esc2).j + ", " + sj + ")";
          var v = self.expr(c.e, esc2);
          if (tSuj && v.t && !K.atribuivel(v.t, tSuj, self.classes) && !K.atribuivel(tSuj, v.t, self.classes) && K.PRIMITIVOS[tSuj.n] && K.PRIMITIVOS[v.t.n]) {
            self.erro("incompatible types '" + K.nomeT(v.t) + "' and '" + K.nomeT(tSuj) + "'.", c.e.p, c.e.f);
          }
          return "$R.eq(" + sj + ", " + v.j + ")";
        }).join(" || ");
      }
      if (!e.sujeito && ramo.conds.length === 1 && !ramo.senao) escR = self.escopoSmart(esc2, ramo.conds[0].e, true);
      if (ramo.guarda && cj !== null) cj = "(" + cj + ") && " + self.cond(ramo.guarda, escR).j;
      if (cj === null) out.push(primeiro ? "{" : "else {");
      else out.push((primeiro ? "if (" : "else if (") + cj + ") {");
      self.comandos(ramo.corpo.stmts, escR, out, dest);
      out.push("}");
      primeiro = false;
    });
    if (comValor && !temElse) {
      // exaustivo sem else (enum/sealed/Boolean): nunca chega aqui
      out.push((primeiro ? "" : "else ") + "{ $R.semRamo(); }");
    }
  };
  G.testeTipo = function (js, tipo) {
    var t = this.tipoDecl(tipo);
    if (this.reif && this.reif[tipo.n]) return "$R.is(" + js + ", " + this.reif[tipo.n] + (t && t.nul ? ", true" : "") + ")";
    // classe do programa com nome de uma letra (class R): não é um genérico apagado
    if (this.classes[tipo.n] && tipo.n.length === 1) return "$R.isClasse(" + js + ", " + q(tipo.n) + (t.nul ? ", true" : "") + ")";
    return "$R.is(" + js + ", " + q(K.nomeT(K.semNul(t)).replace(/<.*>/, "")) + (t.nul ? ", true" : "") + ")";
  };
  // when sem else que cobre todos os casos (enum, sealed, Boolean)
  G.whenExaustivo = function (e, tSuj) {
    var self = this;
    if (e.ramos.some(function (r) { return r.senao; })) return true;
    if (!e.sujeito) return false;
    var t = tSuj;
    if (!t && e.sujeito.k === "id") { var v = null; }
    if (!t) return true; // não sei o tipo: não reclama
    var conds = [];
    e.ramos.forEach(function (r) { if (!r.guarda) r.conds.forEach(function (c) { conds.push(c); }); });
    if (t.n === "Boolean") {
      var tem = { "true": false, "false": false };
      conds.forEach(function (c) { if (c.k === "expr" && c.e.k === "bool") tem[c.e.v] = true; });
      return tem["true"] && tem["false"];
    }
    var info = this.classes[t.n];
    if (!info) return K.PRIMITIVOS[t.n] ? false : true;
    if (info.enum) {
      var nomes = (info.decl.entradas || []).map(function (x) { return x.nome; });
      return nomes.every(function (n) { return conds.some(function (c) { return c.k === "expr" && ((c.e.k === "membro" && c.e.nome === n) || (c.e.k === "id" && c.e.nome === n)); }); });
    }
    if (info.sealed) {
      var subs = Object.keys(this.classes).map(function (k) { return self.classes[k]; }).filter(function (c, i, arr) { return arr.indexOf(c) === i && (c.base === info || c.ifaces.indexOf(info) >= 0); });
      return subs.every(function (s) { return conds.some(function (c) { return (c.k === "is" && !c.neg && K.subtipo(s, c.tipo.n)) || (c.k === "expr" && s.objeto && ((c.e.k === "id" && c.e.nome === s.nome) || (c.e.k === "membro" && c.e.nome === s.nome))); }); });
    }
    return false;
  };
  G.faltaWhen = function (e, t) {
    var self = this;
    if (!t) return "an 'else' branch";
    var info = this.classes[t.n];
    var conds = [];
    e.ramos.forEach(function (r) { r.conds.forEach(function (c) { conds.push(c); }); });
    if (t.n === "Boolean") {
      var falta = ["true", "false"].filter(function (b) { return !conds.some(function (c) { return c.k === "expr" && c.e.k === "bool" && String(c.e.v) === b; }); });
      return "the '" + falta.join("', '") + "' branch" + (falta.length > 1 ? "es" : "") + " or an 'else' branch";
    }
    if (info && info.enum) {
      var nomes = (info.decl.entradas || []).map(function (x) { return x.nome; }).filter(function (n) { return !conds.some(function (c) { return c.k === "expr" && ((c.e.k === "membro" && c.e.nome === n) || (c.e.k === "id" && c.e.nome === n)); }); });
      return "the '" + nomes.join("', '") + "' branch" + (nomes.length > 1 ? "es" : "") + " or an 'else' branch";
    }
    if (info && info.sealed) {
      var subs = Object.keys(this.classes).map(function (k) { return self.classes[k]; }).filter(function (c, i, arr) { return arr.indexOf(c) === i && (c.base === info || c.ifaces.indexOf(info) >= 0); });
      var f = subs.filter(function (s) { return !conds.some(function (c) { return (c.k === "is" && !c.neg && K.subtipo(s, c.tipo.n)) || (c.k === "expr" && s.objeto && ((c.e.k === "id" && c.e.nome === s.nome) || (c.e.k === "membro" && c.e.nome === s.nome))); }); });
      return "the '" + f.map(function (s) { return (s.objeto ? "" : "is ") + s.nomeQ; }).join("', '") + "' branch" + (f.length > 1 ? "es" : "") + " or an 'else' branch";
    }
    return "an 'else' branch";
  };

  // tipo que com certeza não é Throwable (classe do programa sem base de exceção, String, Int…)
  G.naoLancavel = function (t) {
    if (!t || t.nul) return false;
    if (K.PRIMITIVOS[t.n]) return true;
    var info = this.classes[t.n];
    if (!info || info.kind === "interface") return false;
    for (var i = info; i; i = i.base) if (i.baseRt) return !/(Exception|Error|Throwable)$/.test(i.baseRt) && false;
    return true;
  };
  G.tryCmd = function (e, esc, out, dest) {
    var self = this;
    out.push("try {");
    this.blocoDest(e.corpo, esc, dest, out);
    out.push("}");
    if (e.catches.length) {
      var ej = "$e" + (++this.seq);
      out.push("catch (" + ej + ") {");
      out.push(ej + " = $R.exc(" + ej + ");");
      e.catches.forEach(function (c, i) {
        var escC = new Escopo(esc);
        var nj = "v_" + jsId(c.nome) + "$" + (++self.seq);
        if (self.naoLancavel(self.tipoDecl(c.tipo))) self.erro("throwable type mismatch: actual type is '" + K.nomeT(self.tipoDecl(c.tipo)) + "'.", c.pn, c.tipo.f);
        escC.def(c.nome, { k: "var", js: nj, t: self.tipoDecl(c.tipo), mut: false });
        out.push((i ? "else " : "") + "if (" + self.testeTipo(ej, c.tipo) + ") {");
        out.push("const " + nj + " = " + ej + ";");
        self.comandos(c.corpo.stmts, escC, out, dest);
        out.push("}");
      });
      out.push("else throw " + ej + ";");
      out.push("}");
    }
    if (e.fin) {
      out.push("finally {");
      this.blocoDest(e.fin, esc, { k: "nada" }, out);
      out.push("}");
    }
  };

  /* ---------- saltos ---------- */
  G.salto = function (e, esc, out) {
    var self = this;
    var f = esc.fn;
    if (e.k === "throw") {
      var r = this.expr(e.e, esc);
      if (this.naoLancavel(r.t)) this.erro("type mismatch: inferred type is '" + K.nomeT(r.t) + "', but 'Throwable' was expected.", e.e.p, e.e.f);
      out.push("throw $R.lancavel(" + r.j + ");");
      return;
    }
    if (e.k === "return") {
      // alvo: função com o rótulo, ou a função (não lambda) mais próxima
      var alvo = null, cruzouLambda = false;
      for (var x = esc; x; x = x.pai) {
        if (x.fnAqui) {
          var fx = x.fnAqui;
          if (e.label ? fx.label === e.label : !fx.lambda) { alvo = fx; break; }
          if (fx.lambda) cruzouLambda = true;
        }
      }
      var fAtual = esc.fn;
      if (!alvo) alvo = fAtual;
      var v = "$U";
      if (e.e && alvo === fAtual && !e.label && this.chamadaCauda(e.e, esc)) { this.emitirCauda(e.e, esc, out); return; }
      if (e.e) {
        var tr = this.exprTipada(e.e, esc, alvo.ret);
        if (alvo.ret && !alvo.lambda) this.conferirTipo(tr.t, alvo.ret, e.e, "return");
        v = tr.j;
      } else if (alvo.ret && alvo.ret.n !== "Unit" && !alvo.lambda && alvo.decl && alvo.decl.ret) {
        this.erro("this function must return a value of type " + K.nomeT(alvo.ret) + ".", e.p, e.f);
      }
      if (alvo === fAtual && !fAtual.iife) {
        if (fAtual.tailrec && e.e && e.e.k === "chamada") { out.push("return " + v + ";"); return; }
        out.push("return " + v + ";");
      } else {
        alvo.precisaRet = true;
        out.push("throw new $R.Ret(" + alvo.id + ", " + v + ");");
      }
      return;
    }
    // break / continue
    // Kotlin 2.2+: break/continue dentro da lambda de uma função inline (forEach, repeat…) valem para o laço de fora
    var laco = null;
    for (var y = esc; y; y = y.pai) {
      if (y.laco && (!e.label || y.laco.label === e.label)) { laco = y.laco; break; }
      if (y.fnAqui && y.fnAqui.lambda && !(y.fnAqui.label && INLINE_SALTO[y.fnAqui.label]) && !(e.label && y.fnAqui.label !== e.label)) break;
      if (y.fnAqui && !y.fnAqui.lambda) break;
    }
    if (!laco) {
      if (e.label) this.erro("label does not denote a reachable loop.", e.p, e.f);
      else this.erro("'break' and 'continue' are only allowed inside loops.", e.p, e.f);
      return;
    }
    var mesmo = laco.fn === esc.fn && laco.iife === esc.fn.iife;
    if (mesmo) out.push((e.k === "break" ? "break " : "continue ") + laco.js + ";");
    else { laco.precisaSinal = true; out.push("throw new $R." + (e.k === "break" ? "Brk" : "Cont") + "(" + laco.id + ");"); }
  };

  var INLINE_SALTO = Object.create(null);
  "forEach forEachIndexed repeat let also run apply with takeIf takeUnless map mapIndexed filter onEach use any all none find first last count sumOf flatMap mapNotNull withIndex".split(" ").forEach(function (n) { INLINE_SALTO[n] = 1; });
  /* ---------- laços ---------- */
  G.novoLaco = function (s, esc) {
    var id = ++this.seq;
    return { id: id, js: "$l" + id, label: s.label || null, fn: esc.fn, iife: esc.fn ? esc.fn.iife : 0 };
  };
  G.corpoLaco = function (s, esc, laco, preCorpo) {
    var escL = new Escopo(esc); escL.laco = laco;
    var corpo = preCorpo ? preCorpo.slice() : [];
    if (preCorpo && preCorpo.defs) preCorpo.defs(escL);
    this.comandos(s.corpo.stmts, escL, corpo, null);
    var txt = corpo.join("\n");
    if (laco.precisaSinal) {
      var ej = "$e" + laco.id;
      txt = "try {\n" + txt + "\n} catch (" + ej + ") { if (" + ej + " instanceof $R.Brk && " + ej + ".id === " + laco.id + ") break " + laco.js + "; if (" + ej + " instanceof $R.Cont && " + ej + ".id === " + laco.id + ") continue " + laco.js + "; throw " + ej + "; }";
    }
    return txt;
  };
  G.cmdWhile = function (s, esc, out) {
    var laco = this.novoLaco(s, esc);
    if (s.k === "while") {
      var c = this.cond(s.cond, esc);
      var corpo = this.corpoLaco(s, esc, laco);
      out.push(laco.js + ": while (" + c.j + ") {\n$R.passo();\n" + corpo + "\n$f.l = " + this.linha(s.p) + ";\n}");
    } else {
      // do { } while (cond): a condição enxerga as variáveis do corpo
      var escL = new Escopo(esc); escL.laco = laco;
      var linhas = [];
      this.comandos(s.corpo.stmts, escL, linhas, null);
      var c2 = this.cond(s.cond, escL);
      var miolo = linhas.join("\n");
      if (laco.precisaSinal) miolo = "try {\n" + miolo + "\n} catch ($e" + laco.id + ") { if ($e" + laco.id + " instanceof $R.Brk && $e" + laco.id + ".id === " + laco.id + ") break " + laco.js + "; if (!($e" + laco.id + " instanceof $R.Cont && $e" + laco.id + ".id === " + laco.id + ")) throw $e" + laco.id + "; }";
      out.push(laco.js + ": while (true) {\n$R.passo();\n" + miolo + "\nif (!(" + c2.j + ")) break;\n}");
    }
  };
  G.cmdFor = function (s, esc, out) {
    var self = this;
    var laco = this.novoLaco(s, esc);
    var it = s.iter;
    // intervalos de Int: for numérico (rápido)
    var faixa = this.faixaInt(it, esc);
    if (faixa && !s.vars) {
      var vj = "v_" + jsId(s.nome) + "$" + (++this.seq);
      var fim = "$fim" + laco.id, passo = "$passo" + laco.id;
      var pre = [];
      pre.defs = function (e) { e.def(s.nome, { k: "var", js: vj, t: T(faixa.tipo), mut: false }); };
      var corpo = this.corpoLaco(s, esc, laco, pre);
      var ini = "$ini" + laco.id;
      out.push("const " + ini + " = " + faixa.a + ", " + fim + " = " + faixa.b + ", " + passo + " = " + faixa.passo + ";");
      if (faixa.passo !== "1") out.push("if (" + passo + " <= 0) $R.passoInvalido(" + passo + ");");
      var cmp = faixa.desce ? ">=" : (faixa.excl ? "<" : "<=");
      // cuidado com o estouro no fim (i <= Int.MAX_VALUE)
      out.push(laco.js + ": for (let " + vj + " = " + ini + "; " + vj + " " + cmp + " " + fim + "; " + vj + (faixa.desce ? " -= " : " += ") + passo + ") {\n$R.passo();\n" + corpo + "\nif (" + vj + " === " + fim + ") break;\n}");
      return;
    }
    var r = this.expr(it, esc);
    var tEl = this.tipoElem(r.t);
    var x = "$x" + laco.id;
    var pre2 = [];
    var vjs = [];
    if (s.vars) this.conferirComponentes(tEl, s.vars.length, it);
    if (s.vars) {
      s.vars.forEach(function (v, i) {
        if (v.nome === "_") return;
        var vj2 = "v_" + jsId(v.nome) + "$" + (++self.seq);
        pre2.push("const " + vj2 + " = $R.comp(" + x + ", " + (i + 1) + ");");
        vjs.push({ nome: v.nome, js: vj2, t: self.tipoDecl(v.tipo) || self.tipoComp(tEl, i) });
      });
    } else {
      var vj3 = "v_" + jsId(s.nome) + "$" + (++this.seq);
      pre2.push("const " + vj3 + " = " + x + ";");
      vjs.push({ nome: s.nome, js: vj3, t: this.tipoDecl(s.tipo) || tEl });
    }
    pre2.defs = function (e) { vjs.forEach(function (v) { e.def(v.nome, { k: "var", js: v.js, t: v.t, mut: false }); }); };
    if (r.t && K.PRIMITIVOS[r.t.n] && r.t.n !== "String") this.erro("for-loop range must have an 'iterator()' method.", it.p, it.f);
    var corpo2 = this.corpoLaco(s, esc, laco, pre2);
    if (esc.fn && esc.fn.susp && (!r.t || /Channel$/.test(r.t.n))) {
      // for (x in canal) dentro de corrotina: cada volta espera o próximo valor
      var cj = "$c" + laco.id, nj = "$n" + laco.id;
      out.push("const " + cj + " = " + r.j + ";\nif (" + cj + " instanceof $R.Canal) { " + laco.js + ": while (true) {\nconst " + nj + " = yield* " + cj + ".receber(); if (" + nj + ".fim) break;\nconst " + x + " = " + nj + ".v;\n" + corpo2 + "\n} } else " +
        laco.js + ": for (const " + x + " of $R.iter(" + cj + ")) {\n$R.passo();\n" + corpo2 + "\n}");
      return;
    }
    out.push(laco.js + ": for (const " + x + " of $R.iter(" + r.j + ")) {\n$R.passo();\n" + corpo2 + "\n}");
  };
  // 1..n, 0 until n, 0..<n, n downTo 0, … step k  (só Int)
  G.faixaInt = function (it, esc) {
    var self = this;
    var passo = "1";
    if (it.k === "infixo" && it.nome === "step") {
      var p = this.expr(it.b, esc);
      if (!p.t || p.t.n !== "Int") return null;
      passo = p.j;
      it = it.a;
      if (it.paren) it = Object.assign({}, it);
    }
    var a, b, excl = false, desce = false;
    if (it.k === "bin" && (it.op === ".." || it.op === "..<")) { a = it.a; b = it.b; excl = it.op === "..<"; }
    else if (it.k === "infixo" && (it.nome === "until" || it.nome === "downTo")) { a = it.a; b = it.b; excl = it.nome === "until"; desce = it.nome === "downTo"; }
    else return null;
    var ra = this.expr(a, esc), rb = this.expr(b, esc);
    if (!ra.t || !rb.t || ra.t.n !== "Int" || rb.t.n !== "Int" || ra.t.nul || rb.t.nul) return null;
    return { a: ra.j, b: rb.j, excl: excl, desce: desce, passo: passo, tipo: "Int" };
  };
  G.tipoElem = function (t) {
    if (!t) return null;
    if (/^(List|MutableList|ArrayList|Set|MutableSet|HashSet|LinkedHashSet|Iterable|Collection|Sequence|Array|Iterator)$/.test(t.n)) return t.args[0] || null;
    if (t.n === "IntArray" || t.n === "IntRange" || t.n === "IntProgression") return T("Int");
    if (t.n === "LongRange") return T("Long");
    if (t.n === "CharRange" || t.n === "String" || t.n === "CharArray") return T("Char");
    if (t.n === "DoubleArray") return T("Double");
    if (t.n === "BooleanArray") return T("Boolean");
    if (t.n === "LongArray") return T("Long");
    if (/^(Map|MutableMap|HashMap|LinkedHashMap)$/.test(t.n)) return T("Map.Entry", t.args);
    return null;
  };

  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));
