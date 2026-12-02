/* =====================================================================
   gerar-chamada.js — chamadas: f(…), obj.m(…), Classe(…), super.m(…),
   argumentos nomeados / padrão / vararg / lambda no fim, e as dicas de
   tipo para as lambdas da biblioteca (it de forEach, this de apply…).
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});
  var G = K.Gerador.prototype, T = K.T, q = K.q, jsId = K.jsId, Escopo = K.Escopo;
  function R(j, t) { return { j: j, t: t || null }; }
  function ehT(t, n) { return !!t && t.n === n && !t.nul; }

  // lambdas cujo receptor é o objeto (this): apply, run, with, buildString…
  var COM_RECEPTOR = { apply: 1, run: 1, with: 1, buildString: 1, buildList: 1, buildMap: 1, buildSet: 1, sequence: 1, iterator: 1, flow: 1, runBlocking: 1, launch: 1, async: 1, coroutineScope: 1, supervisorScope: 1, withContext: 1, withTimeout: 1, withTimeoutOrNull: 1, channelFlow: 1, use: 0 };
  COM_RECEPTOR = Object.assign(Object.create(null), COM_RECEPTOR);
  var SUSPENSAS = { sequence: 1, iterator: 1, flow: 1, runBlocking: 1, launch: 1, async: 1, coroutineScope: 1, supervisorScope: 1, withContext: 1, withTimeout: 1, withTimeoutOrNull: 1, collect: 1, channelFlow: 1, transform: 1, onEach: 0, collectLatest: 1, onCompletion: 1, onStart: 1, catch: 1 };
  SUSPENSAS = Object.assign(Object.create(null), SUSPENSAS);
  K.SUSPENSAS = SUSPENSAS;
  // receptor (this) das lambdas dos construtores de corrotina; só estes membros vêm dele
  var REC_TIPO = { runBlocking: "CoroutineScope", launch: "CoroutineScope", async: "CoroutineScope", coroutineScope: "CoroutineScope", supervisorScope: "CoroutineScope", withContext: "CoroutineScope", withTimeout: "CoroutineScope", withTimeoutOrNull: "CoroutineScope", flow: "FlowCollector", channelFlow: "ProducerScope", produce: "ProducerScope", sequence: "SequenceScope", iterator: "SequenceScope", transform: "FlowCollector", onStart: "FlowCollector", onCompletion: "FlowCollector", "catch": "FlowCollector" };
  REC_TIPO = Object.assign(Object.create(null), REC_TIPO);
  var MEMBROS_CO = "launch async produce isActive coroutineContext cancel ensureActive";
  K.MEMBROS_ESCOPO = {
    CoroutineScope: MEMBROS_CO, FlowCollector: "emit emitAll", ProducerScope: MEMBROS_CO + " send channel close trySend", SequenceScope: "yield yieldAll"
  };
  Object.keys(K.MEMBROS_ESCOPO).forEach(function (k) { var o = Object.create(null); K.MEMBROS_ESCOPO[k].split(" ").forEach(function (n) { o[n] = 1; }); K.MEMBROS_ESCOPO[k] = o; });
  // dica para a lambda de um construtor de corrotina (launch, flow, sequence…)
  var COM_QUADRO = { runBlocking: 1, launch: 1, async: 1, coroutineScope: 1, supervisorScope: 1, withContext: 1, withTimeout: 1, withTimeoutOrNull: 1, flow: 1, produce: 1, channelFlow: 1 };
  COM_QUADRO = Object.assign(Object.create(null), COM_QUADRO);
  G.dicaConstrutor = function (nome, dica, e) {
    if (SUSPENSAS[nome]) dica.susp = true;
    if (REC_TIPO[nome]) { dica.rec = T(REC_TIPO[nome]); dica.semIt = true; }
    if (COM_QUADRO[nome]) { dica.quadro = true; if (e && this.$varInit && this.$varInit.e === e) dica.nomeVar = this.$varInit.nome; }
    if (nome === "transform" || nome === "onCompletion" || nome === "catch") { dica.params = [null]; dica.semIt = false; }
    dica.label = dica.label || nome;
    return dica;
  };
  // funções suspend (chamá-las suspende a corrotina)
  var SUSP_NOMES = { delay: 1, "yield": 1, coroutineScope: 1, supervisorScope: 1, withContext: 1, withTimeout: 1, withTimeoutOrNull: 1, awaitAll: 1, joinAll: 1, join: 1, await: 1, emit: 1, emitAll: 1, collect: 1, collectLatest: 1, collectIndexed: 1, send: 1, receive: 1, receiveCatching: 1, cancelAndJoin: 1, consumeEach: 1, withLock: 1, lock: 1, currentCoroutineContext: 1, yieldAll: 0 };
  SUSP_NOMES = Object.assign(Object.create(null), SUSP_NOMES);
  K.SUSP_NOMES = SUSP_NOMES;
  // lambdas que não são inline (não "herdam" a corrotina de fora)
  var NAO_INLINE = { runBlocking: 1, launch: 1, async: 1, flow: 1, channelFlow: 1, produce: 1, sequence: 1, iterator: 1, thread: 1, lazy: 1, Thread: 1, Runnable: 1, Comparator: 1, compareBy: 1, sortedWith: 1, observable: 1, vetoable: 1, generateSequence: 1, invokeOnCompletion: 1, CoroutineExceptionHandler: 1 };
  NAO_INLINE = Object.assign(Object.create(null), NAO_INLINE);
  // o corpo (lista de comandos) chama uma função suspend? (sem contar lambdas que não são inline)
  G.suspende = function (nos) {
    var self = this;
    function ver(n) {
      if (!n || typeof n !== "object") return false;
      if (Array.isArray(n)) { for (var i = 0; i < n.length; i++) if (ver(n[i])) return true; return false; }
      var k = n.k;
      if (k === "fun" || k === "classe" || k === "objexpr" || k === "funanon" || k === "lambda" || k === "import" || k === "typealias") return false;
      if (k === "chamada") {
        var c = n.cal, nome = c && (c.k === "id" || c.k === "membro") ? c.nome : null;
        if (nome && (SUSP_NOMES[nome] || self.funSusp(nome))) return true;
        if (c && c.k === "membro" && ver(c.e)) return true;
        if (c && c.k !== "id" && c.k !== "membro" && ver(c)) return true;
        var inl = !(nome && (NAO_INLINE[nome] || SUSPENSAS[nome]));
        var as = n.args || [];
        for (var j = 0; j < as.length; j++) {
          var a = as[j].e;
          if (a && a.k === "lambda") { if (inl && ver(a.corpo)) return true; }
          else if (ver(a)) return true;
        }
        if (n.lambda && inl && ver(n.lambda.corpo)) return true;
        return false;
      }
      for (var p in n) {
        if (p === "p" || p === "f" || p === "tipo" || p === "ret" || p === "$susp" || p.charAt(0) === "$") continue;
        var v = n[p];
        if (v && typeof v === "object" && ver(v)) return true;
      }
      return false;
    }
    return ver(nos);
  };
  G.funSusp = function (nome) {
    var ds = this.funcs[nome];
    if (ds && ds.some(function (d) { return d.mods && d.mods.suspend; })) return true;
    return this.membroSusp(nome) || !!(this.exts[nome] && this.exts[nome].some(function (d) { return d.mods && d.mods.suspend; }));
  };
  // funções de coleção cuja lambda recebe o elemento
  var DO_ELEMENTO = "forEach map filter filterNot any all none count find findLast first last firstOrNull lastOrNull single singleOrNull sumOf sortedBy sortedByDescending groupBy associateBy associateWith associate partition flatMap mapNotNull takeWhile dropWhile takeLastWhile dropLastWhile indexOfFirst indexOfLast maxByOrNull minByOrNull maxBy minBy maxOf minOf distinctBy onEach filterTo mapTo sumBy chunked windowed removeIf removeAll retainAll let also takeIf takeUnless forEachIndexed mapIndexed filterIndexed fold reduce foldRight reduceRight runningFold scan zipWithNext groupingBy compareBy thenBy".split(" ");

  // kotlin.properties.Delegates, java.io.File…: nome com o pacote vira só o nome
  G.semPacote = function (e, esc) {
    if (!e || e.k !== "membro" || !/^[A-Z]/.test(e.nome)) return null;
    var r = e.e;
    while (r.k === "membro" && /^[a-z]/.test(r.nome)) r = r.e;
    if (r.k !== "id" || !/^(kotlin|kotlinx|java|javax)$/.test(r.nome) || esc.busca(r.nome)) return null;
    return { k: "id", nome: e.nome, p: e.pn, f: e.f, qual: true };
  };
  G.e_chamada = function (e, esc) {
    var f = e.cal;
    if (f.k === "membro") {
      var ehPac = function (x) { return (x.k === "id" && /^(kotlin|kotlinx|java|javax)$/.test(x.nome) && !esc.busca(x.nome)) || (x.k === "membro" && /^[a-z]/.test(x.nome) && ehPac(x.e)); };
      if (/^[a-z]/.test(f.nome) && ehPac(f.e)) { f = { k: "id", nome: f.nome, p: f.pn, f: f.f, qual: true }; e = Object.assign({}, e, { cal: f }); }
    }
    if (f.k === "membro") {
      var sp = this.semPacote(f, esc);
      if (sp) { e = Object.assign({}, e, { cal: sp }); f = sp; }
      else { var spe = this.semPacote(f.e, esc); if (spe) { f = Object.assign({}, f, { e: spe }); e = Object.assign({}, e, { cal: f }); } }
    }
    if (f.k === "id") return this.chamarNome(e, esc);
    if (f.k === "membro") return this.chamarMembro(e, esc, null);
    if (f.k === "super") { this.erro("expecting '.' after 'super'.", f.p, f.f); return R("null"); }
    // (expressão)(args): valor função
    var r = this.expr(f, esc);
    return this.chamarValor(r, e, esc);
  };
  G.chamarValor = function (r, e, esc) {
    var args = this.argsSimples(e, esc, r.t && r.t.fn ? r.t.fn.params : null);
    var susp = r.t && r.t.fn && r.t.fn.susp;
    var j = (r.t && r.t.fn ? "(" + r.j + ")(" + args.join(", ") + ")" : "$R.call(" + r.j + (args.length ? ", " + args.join(", ") : "") + ")");
    if (susp && esc.fn && esc.fn.susp) j = "(yield* $R.esperarSusp(" + j + "))";
    return R(j, r.t && r.t.fn ? r.t.fn.ret : null);
  };
  // argumentos sem declaração conhecida (posicionais; lambda no fim)
  G.argsSimples = function (e, esc, tiposParams, dicaL) {
    var self = this;
    var inl = false;
    var r = e.args.map(function (a, i) {
      var t = tiposParams ? tiposParams[i] : null;
      if (a.e.k === "lambda") { var rl = self.lambda(a.e, esc, t && t.fn ? { tipoFn: t } : Object.assign({}, dicaL || {})); if (rl.inl) inl = true; return rl.j; }
      return (a.spread ? "..." : "") + self.exprTipada(a.e, esc, t).j;
    });
    if (e.lambda) { var tl = tiposParams ? tiposParams[e.args.length] : null; var rl2 = this.lambda(e.lambda, esc, tl && tl.fn ? { tipoFn: tl } : Object.assign({}, dicaL || {})); if (rl2.inl) inl = true; r.push(rl2.j); }
    r.inl = inl;
    return r;
  };

  /* f(…) */
  G.chamarNome = function (e, esc) {
    var self = this;
    var nome = e.cal.nome;
    var al = !esc.busca(nome) && !this.funcs[nome] && !this.classes[nome] ? this.aliasDe(nome) : null;
    if (al) { e = Object.assign({}, e, { cal: Object.assign({}, e.cal, { nome: al, qual: true }) }); nome = al; }
    var v = this.resolverNome(nome, esc, e.f);
    if (v && v.k === "var") {
      var tf = v.t && v.t.fn ? v.t : null;
      if (v.t && !tf && K.PRIMITIVOS[v.t.n]) { this.erro("expression '" + nome + "' of type '" + K.nomeT(v.t) + "' cannot be invoked as a function. Function 'invoke()' is not found.", e.cal.p, e.cal.f); return R("null"); }
      return this.chamarValor(R(v.deleg ? "$R.delegGet(" + v.js + ", null, " + q(v.nomeK) + ")" : v.js, v.t), e, esc);
    }
    if (v && v.k === "fun") return this.chamarDecl([v.decl], function () { return v.js; }, e, esc, null);
    if (v && v.k === "metodo") {
      var ds = v.d;
      if (ds[0].dono && ds[0].dono !== v.dono) {}
      return this.chamarDecl(ds, function (d) { return v.recJs + ".m_" + jsId(nome); }, e, esc, null, true);
    }
    if (v && v.k === "prop") {
      return this.chamarValor(R(v.alvoJs, v.t), e, esc);
    }
    if (v && v.k === "topo") {
      return this.chamarValor(R(v.d.js, this.tipoDecl(v.d.tipo) || v.d.tipoInf), e, esc);
    }
    if (v && v.k === "classe" && !v.info.dono && !this.visivelTopo(v.info.decl)) { this.erro("unresolved reference '" + nome + "'.", e.cal.p, e.cal.f); return R("null"); }
    if (v && v.k === "classe") return this.construir(v.info, e, esc);
    if (v && v.k === "dinamico") {
      // receptor sem tipo conhecido (apply/with/buildString…): tenta nele, depois as funções de fora
      var args = this.argsSimples(e, esc, null, this.dicaConstrutor(nome, {}, e));
      var fora = this.funcs[nome] ? (this.funcs[nome].length > 1 ? "f_" + jsId(nome) : this.funcs[nome][0].js) : (K.GLOBAIS.indexOf(nome) >= 0 ? "$B." + (nome === "yield" ? "yield_" : nome) : "null");
      var ehSusp = esc.fn && esc.fn.susp;
      if (ehSusp && args.inl) return R("(yield* $R.coInlDin(" + v.recs + ", " + q(nome) + ", [" + args.join(", ") + "], " + fora + "))", null);
      var j = "$R.chamarDin(" + v.recs + ", " + q(nome) + ", [" + args.join(", ") + "], " + fora + (ehSusp ? ", true" : "") + ")";
      if (ehSusp) j = "(yield* $R.esperarSusp(" + j + "))";
      if (nome === "launch") return R(j, T("Job"));
      if (nome === "async") { var tl = this.tipoUltimoLiteral(e.lambda || (e.args.length && e.args[e.args.length - 1].e.k === "lambda" ? e.args[e.args.length - 1].e : null)); return R(j, T("Deferred", tl ? [tl] : [])); }
      return R(j, null);
    }
    if (this.funcs[nome]) {
      var ds2 = this.funcs[nome];
      // private no topo de outro arquivo
      var arqA = this.arqAtual;
      if (ds2.every(function (d) { return d.mods && d.mods.private && d.arq && d.arq !== arqA; })) { this.erro("cannot access '" + this.assinatura(ds2[0], null) + "': it is private in file.", e.cal.p, e.cal.f); return R("null"); }
      ds2 = ds2.filter(function (d) { return !(d.mods && d.mods.private && d.arq && d.arq !== arqA); });
      // função de outro pacote sem import
      if (!ds2.some(function (d) { return self.visivelTopo(d); })) { this.erro("unresolved reference '" + nome + "'.", e.cal.p, e.cal.f); return R("null"); }
      return this.chamarDecl(ds2, function (d) { return ds2.length > 1 && !d ? "f_" + jsId(nome) : (d ? d.js : ds2[0].js); }, e, esc, null);
    }
    // funções da biblioteca
    if (K.GLOBAIS.indexOf(nome) >= 0 || K.IMPORTS[nome]) {
      if (!(e.cal.qual || this.importado(nome))) { this.erro("unresolved reference '" + nome + "'.", e.cal.p, e.cal.f); return R("null"); }
      if (K.GLOBAIS.indexOf(nome) < 0) {
        // importado certo, mas o editor não tem: roda e avisa (não é erro do programa)
        if (K.IMPORTS[nome]) return R("$R.naoTem(" + q(nome) + ")", null);
        this.erro("unresolved reference '" + nome + "'.", e.cal.p, e.cal.f); return R("null");
      }
      return this.chamarGlobal(nome, e, esc);
    }
    if (K.OBJ_GLOBAIS && K.OBJ_GLOBAIS[nome] !== undefined) {
      if (!(e.cal.qual || this.importado(nome))) { this.erro("unresolved reference '" + nome + "'.", e.cal.p, e.cal.f); return R("null"); }
      return this.chamarGlobal(nome, e, esc);
    }
    this.erro("unresolved reference '" + nome + "'.", e.cal.p, e.cal.f);
    return R("null");
  };

  // tipos de retorno conhecidos de algumas funções globais
  var RET_GLOBAIS = { readln: T("String"), readLine: T("String", [], true), readlnOrNull: T("String", [], true), println: T("Unit"), print: T("Unit"), maxOf: null, minOf: null, sqrt: T("Double"), abs: null, repeat: T("Unit"), require: T("Unit"), check: T("Unit"), error: T("Nothing"), TODO: T("Nothing"), exitProcess: T("Nothing"), buildString: T("String") };
  G.chamarGlobal = function (nome, e, esc) {
    var self = this;
    var dica = {};
    if (nome === "readLine") this.aviso("'fun readLine(): String?' is deprecated. Use `readln()` instead of `readLine()!!`, and `readlnOrNull()` instead of `readLine()`.", e.cal.p, e.cal.f);
    if ((nome === "launch" || nome === "async") && !this.temEscopoCo(esc)) {
      this.erro(nome === "launch" ? "'fun launch(context: CoroutineContext = ..., start: CoroutineStart = ..., block: suspend CoroutineScope.() -> Unit): Job' is deprecated. 'launch' can not be called without the corresponding coroutine scope. Consider wrapping 'launch' in 'coroutineScope { }', using 'runBlocking { }', or using some other 'CoroutineScope'."
        : "'fun <T> async(context: CoroutineContext = ..., start: CoroutineStart = ..., block: suspend CoroutineScope.() -> T): Deferred<T>' is deprecated. 'async' can not be called without the corresponding coroutine scope. Consider wrapping 'async' in 'coroutineScope { }', using 'runBlocking { }', or using some other 'CoroutineScope'.", e.cal.p, e.cal.f);
    }
    if ((nome === "enumValueOf" || nome === "enumValues" || nome === "enumEntries") && e.targs && e.targs[0] && this.classes[e.targs[0].n] && this.classes[e.targs[0].n].enum) {
      var ie = this.classes[e.targs[0].n];
      if (nome === "enumValueOf") return R("$R.enumValueOf(e_" + ie.js + "(), " + this.expr(e.args[0].e, esc).j + ", " + q(ie.nome) + ")", T(ie.nome));
      return R("$R.arrEnum(e_" + ie.js + "())", T(nome === "enumValues" ? "Array" : "List", [T(ie.nome)]));
    }
    // listOf<Double>(1, 2): cada valor tem de caber na etiqueta
    if (e.targs && e.targs.length === 1 && /^(listOf|mutableListOf|arrayListOf|setOf|mutableSetOf|hashSetOf|arrayOf|sequenceOf)$/.test(nome)) {
      var tEt = this.tipoDecl(e.targs[0]);
      if (tEt && tEt.n && tEt.n.length > 1 && !tEt.fn) e.args.forEach(function (a) { if (!a.spread && !a.nome) { var ta = self.tipoExpr(a.e, esc, tEt); if (ta) self.conferirTipo(ta, tEt, a.e, "argument"); } });
    }
    var susp = !!SUSPENSAS[nome];
    if (COM_RECEPTOR[nome]) dica.rec = "din";
    this.dicaConstrutor(nome, dica, e);
    if (nome === "with" && e.args.length) {
      var w = this.expr(e.args[0].e, esc);
      var lam = e.lambda || (e.args[1] && e.args[1].e.k === "lambda" ? e.args[1].e : null);
      var lj = lam ? this.lambda(lam, esc, { rec: w.t && this.classes[w.t.n] ? w.t : "din", label: "with" }) : null;
      if (lj && lj.inl) return R("(yield* $R.coInl(\"with\", null, [" + w.j + ", " + lj.j + "]))", null);
      return R("$B.with_(" + w.j + ", " + (lj ? lj.j : this.expr(e.args[1].e, esc).j) + ")", null);
    }
    if (nome === "repeat") dica.params = [T("Int")];
    if (nome === "launch" || nome === "async") {
      // launch dentro de runBlocking/coroutineScope: no escopo do receptor dinâmico
    }
    dica.susp = susp;
    dica.label = nome;
    var temNomeados = e.args.some(function (a) { return a.nome; });
    var inl = false;
    var args = e.args.map(function (a) {
      if (a.e.k === "lambda") { var rl = self.lambda(a.e, esc, dica); if (rl.inl) inl = true; return rl.j; }
      return (a.spread ? "..." : "") + self.expr(a.e, esc).j;
    });
    var tipos = e.args.map(function (a) { return null; });
    if (e.lambda) { var rl2 = this.lambda(e.lambda, esc, dica); if (rl2.inl) inl = true; args.push(rl2.j); }
    var j;
    if (inl && !temNomeados) return R("(yield* $R.coInl(" + q(nome) + ", null, [" + args.join(", ") + "]))", RET_GLOBAIS[nome] || this.tipoGlobal(nome, e, esc));
    var nomeB = nome === "yield" ? "yield_" : nome;
    if (temNomeados) {
      var pos = [], nom = [];
      e.args.forEach(function (a, i) { if (a.nome) nom.push(q(a.nome) + ": " + args[i]); else pos.push(args[i]); });
      if (e.lambda) pos.push(args[args.length - 1]);
      j = "$R.nomeados($B." + nomeB + ", [" + pos.join(", ") + "], {" + nom.join(", ") + "})";
    } else j = "$B." + nomeB + "(" + args.join(", ") + ")";
    if (this.ehSuspGlobal(nome) && esc.fn && esc.fn.susp) j = "(yield* $R.esperarSusp(" + j + "))";
    else if (this.ehSuspGlobal(nome) && !(esc.fn && esc.fn.susp) && /^(delay|yield|awaitAll|joinAll|coroutineScope|withContext|withTimeout|withTimeoutOrNull|supervisorScope)$/.test(nome)) {
      if (esc.fn && esc.fn.lambda && esc.fn.label && NAO_INLINE[esc.fn.label]) this.erro("suspension functions can only be called within coroutine body.", e.cal.p, e.cal.f);
      else this.erro("suspend function '" + (ASSIN_SUSP[nome] || "suspend fun " + nome + "()") + "' can only be called from a coroutine or another suspend function.", e.cal.p, e.cal.f);
    }
    var t = RET_GLOBAIS[nome] || null;
    if (!t) t = this.tipoGlobal(nome, e, esc);
    return R(j, t);
  };
  var ASSIN_SUSP = {
    delay: "suspend fun delay(timeMillis: Long): Unit", "yield": "suspend fun yield(): Unit",
    coroutineScope: "suspend fun <R> coroutineScope(block: suspend CoroutineScope.() -> R): R", supervisorScope: "suspend fun <R> supervisorScope(block: suspend CoroutineScope.() -> R): R",
    withContext: "suspend fun <T> withContext(context: CoroutineContext, block: suspend CoroutineScope.() -> T): T",
    withTimeout: "suspend fun <T> withTimeout(timeMillis: Long, block: suspend CoroutineScope.() -> T): T", withTimeoutOrNull: "suspend fun <T> withTimeoutOrNull(timeMillis: Long, block: suspend CoroutineScope.() -> T): T?",
    awaitAll: "suspend fun <T> awaitAll(vararg deferreds: Deferred<T>): List<T>", joinAll: "suspend fun joinAll(vararg jobs: Job): Unit"
  };
  ASSIN_SUSP = Object.assign(Object.create(null), ASSIN_SUSP);
  // há um CoroutineScope por perto (receptor de runBlocking/launch/coroutineScope…)?
  G.temEscopoCo = function (esc) {
    for (var x = esc; x; x = x.pai) if (x.rec && (x.rec.tipo && /^(CoroutineScope|ProducerScope)$/.test(x.rec.tipo.n) || !x.rec.tipo)) return true;
    return false;
  };
  G.ehSuspGlobal = function (nome) { return /^(delay|yield|coroutineScope|withContext|withTimeout|withTimeoutOrNull|supervisorScope|awaitAll|joinAll|yieldAll|currentCoroutineContext)$/.test(nome); };
  // tipo da última expressão de uma lambda, só quando é um literal (async { …; 0.75 } → Double)
  G.tipoUltimoLiteral = function (lam) {
    var st = lam && lam.corpo, u = st && st[st.length - 1];
    if (!u || u.k !== "expr") return null;
    var x = u.e;
    if (x.k === "num") return T(x.tipo || "Int");
    if (x.k === "str") return T("String");
    if (x.k === "bool") return T("Boolean");
    if (x.k === "char") return T("Char");
    return null;
  };
  G.tipoGlobal = function (nome, e, esc) {
    var self = this;
    function el(i) { var a = e.args[i]; if (!a) return null; try { return self.tipoExpr(a.e, esc); } catch (x) { return null; } }
    if (/^(listOf|mutableListOf|arrayListOf|setOf|mutableSetOf|hashSetOf|linkedSetOf|arrayOf|emptyList|emptySet|listOfNotNull|sortedSetOf)$/.test(nome)) {
      var te = e.targs && e.targs[0] ? this.tipoDecl(e.targs[0]) : el(0);
      if (te && e.args.length > 1) { for (var i = 1; i < e.args.length; i++) { var ti = el(i); if (!ti || ti.n !== te.n) { te = ti && te && ti.n === "Null" ? K.comNul(te) : (ti && te && te.n === "Null" ? K.comNul(ti) : null); if (!te) break; } } }
      var nn = { listOf: "List", mutableListOf: "MutableList", arrayListOf: "ArrayList", setOf: "Set", mutableSetOf: "MutableSet", hashSetOf: "HashSet", linkedSetOf: "LinkedHashSet", arrayOf: "Array", emptyList: "List", emptySet: "Set", listOfNotNull: "List", sortedSetOf: "Set" }[nome];
      return T(nn, te ? [te] : []);
    }
    if (/^(mapOf|mutableMapOf|hashMapOf|linkedMapOf|emptyMap|sortedMapOf)$/.test(nome)) {
      var tp = e.targs && e.targs.length === 2 ? e.targs.map(function (x) { return self.tipoDecl(x); }) : null;
      if (!tp && e.args[0]) { var t0 = el(0); if (t0 && t0.n === "Pair") tp = t0.args; }
      return T({ mapOf: "Map", mutableMapOf: "MutableMap", hashMapOf: "HashMap", linkedMapOf: "LinkedHashMap", emptyMap: "Map", sortedMapOf: "Map" }[nome], tp || []);
    }
    if (nome === "intArrayOf" || nome === "IntArray") return T("IntArray");
    if (nome === "doubleArrayOf" || nome === "DoubleArray") return T("DoubleArray");
    if (nome === "charArrayOf" || nome === "CharArray") return T("CharArray");
    if (nome === "booleanArrayOf" || nome === "BooleanArray") return T("BooleanArray");
    if (nome === "longArrayOf" || nome === "LongArray") return T("LongArray");
    if (nome === "Pair") return T("Pair", [el(0) || T("Any"), el(1) || T("Any")]);
    if (nome === "StringBuilder") return T("StringBuilder");
    if (nome === "Random") return T("Random");
    if (nome === "File") return T("File");
    if (nome === "Regex") return T("Regex");
    if (nome === "maxOf" || nome === "minOf") { var a = el(0), b = el(1); return a && b && a.n === b.n ? a : null; }
    if (nome === "abs") { var c = el(0); return c && /^(Int|Double|Long|Float)$/.test(c.n) ? c : null; }
    if (/^(sqrt|pow|sin|cos|tan|ln|log10|log2|exp|floor|ceil|round|hypot|cbrt|atan2|atan|asin|acos)$/.test(nome)) return T("Double");
    if (/Exception$|Error$/.test(nome)) return T(nome);
    if (nome === "lazy") return null;
    if (nome === "Array") return T("Array", []);
    return null;
  };

  /* Classe(…) */
  G.construir = function (info, e, esc) {
    if (info.kind === "interface" && info.decl.mods && info.decl.mods.fun && (e.lambda || (e.args.length === 1 && e.args[0].e.k === "lambda"))) {
      // fun interface: Conversor { … } vira um objeto com o único método abstrato
      var mAbs = Object.keys(info.metodos).filter(function (n) { return info.metodos[n].some(function (m) { return !m.corpo && !m.expr; }); })[0];
      var mm0 = mAbs ? info.metodos[mAbs][0] : null;
      var g0 = this, tipos0 = mm0 ? mm0.params.map(function (p) { return g0.tipoDecl(p.tipo); }) : [];
      var lj0 = this.lambda(e.lambda || e.args[0].e, esc, { params: tipos0, label: info.nome });
      return R("$R.sam(" + info.js + ", " + q("m_" + jsId(mAbs || "invoke")) + ", " + lj0.j + ")", T(info.nome));
    }
    if (info.kind === "interface") { this.erro("interface 'interface " + info.nome + " : " + (info.ifaces.length ? info.ifaces.map(function (i) { return i.nome; }).join(", ") : "Any") + "' does not have constructors.", e.cal.p, e.cal.f); return R("null", T("$erro")); }
    if (info.sealed && info.kind !== "interface" && !this.dentroDaClasse(esc, info)) { this.erro("cannot access 'constructor(" + (info.decl.prim || []).map(function (p) { return p.nome + ": " + K.nomeT(p.tipo); }).join(", ") + "): " + info.nome + "': it is protected in '" + info.nome + "'.", e.cal.p, e.cal.f); return R("null"); }
    if (info.abstrata) { this.erro("cannot create an instance of an abstract class.", e.p, e.f); return R("null"); }
    if (info.objeto) { this.erro("unresolved reference '" + info.nome + "'.", e.cal.p, e.cal.f); return R("null", T("$erro")); }
    if (info.enum) {
      this.erro("cannot access 'constructor(" + (info.decl.prim || []).map(function (p) { return p.nome + ": " + K.nomeT(p.tipo); }).join(", ") + "): " + info.nome + "': it is private in '" + info.nome + "'.", e.cal.p, e.cal.f);
      this.erro("enum types cannot be instantiated.", e.p, e.f); return R("null");
    }
    var d = info.decl;
    var ctors = [];
    if (d.prim || !d.corpo.some(function (m) { return m.k === "ctor"; })) ctors.push({ params: d.prim || [], nome: info.nome, ctor: true, mods: d.primMods || {} });
    d.corpo.forEach(function (m) { if (m.k === "ctor") ctors.push({ params: m.params, nome: info.nome, ctor: true, mods: m.mods }); });
    var self = this;
    if (ctors.length === 1 && ctors[0].mods && ctors[0].mods.private && !this.dentroDaClasse(esc, info)) {
      this.erro("cannot access 'constructor(" + ctors[0].params.map(function (p) { return p.nome + ": " + K.nomeT(p.tipo); }).join(", ") + "): " + info.nome + "': it is private in '" + info.nome + "'.", e.cal.p, e.cal.f);
    }
    var foraJs = null;
    if (info.inner) {
      foraJs = e.$fora || null;
      if (!foraJs) for (var x = esc; x; x = x.pai) if (x.rec && x.rec.classe && K.subtipo(x.rec.classe, info.dono.nome)) { foraJs = x.rec.js; break; }
      if (!foraJs) { this.erro("constructor of the inner class 'inner class " + info.nome + " : " + (info.base ? info.base.nome : "Any") + "' can only be called with a receiver of the containing class.", e.cal.p, e.cal.f); return R("null"); }
    }
    var r = this.chamarDecl(ctors, function () { return foraJs ? "nf_" + info.js + "(" + foraJs + ")" : "n_" + info.js; }, e, esc, info);
    r.t = T(info.nome, e.targs ? e.targs.map(function (x) { return self.tipoDecl(x); }) : []);
    return r;
  };

  /* chamada a uma função/método declarado no programa (posições, nomes, padrões, vararg) */
  G.chamarDecl = function (ds, jsDe, e, esc, infoCtor, metodo, recvExtra) {
    var self = this;
    var escolhida = null;
    if (ds.length === 1) escolhida = ds[0];
    else {
      // overload: pelo número de argumentos (e nomes)
      var nArgs = e.args.length + (e.lambda ? 1 : 0);
      var cand = ds.filter(function (d) {
        var obrig = d.params.filter(function (p) { return !p.def && !p.vararg; }).length;
        var max = d.params.some(function (p) { return p.vararg; }) ? 999 : d.params.length;
        return nArgs >= obrig && nArgs <= max && e.args.every(function (a) { return !a.nome || d.params.some(function (p) { return p.nome === a.nome; }); });
      });
      if (cand.length === 1) escolhida = cand[0];
      else if (cand.length > 1) {
        // pelos tipos estáticos dos argumentos
        var tipos = e.args.map(function (a) { return self.tipoExpr(a.e, esc); });
        var c2 = cand.filter(function (d) { return tipos.every(function (t, i) { var p = d.params[i]; return !p || !p.tipo || !t || K.atribuivel(t, self.tipoDecl(p.tipo), self.classes); }); });
        var exato = c2.filter(function (d) { return d.params.length === nArgs && !d.params.some(function (p) { return p.vararg; }); });
        if (c2.length === 1) escolhida = c2[0];
        else if (c2.length > 1 && exato.length === 1) escolhida = exato[0]; // o kotlinc prefere a que não usa valor padrão
        else if (c2.length > 1) {
          // o mais específico: tipos iguais
          var c3 = c2.filter(function (d) { return tipos.every(function (t, i) { var p = d.params[i]; return !p || !t || !p.tipo || K.nomeT(self.tipoDecl(p.tipo)) === K.nomeT(t); }); });
          escolhida = c3.length ? c3[0] : null;
        }
      }
      if (!escolhida && !cand.length) {
        this.erro("none of the following candidates is applicable:", e.cal.k === "membro" ? e.cal.pn : e.cal.p, e.cal.f);
      }
    }
    if (!escolhida) {
      // decide em tempo de execução
      var args0 = this.argsSimples(e, esc, null);
      var alvo = jsDe(null);
      var j0 = alvo + "(" + args0.join(", ") + ")";
      return R(j0, null);
    }
    var d = escolhida;
    var params = d.params;
    var pos = new Array(params.length);
    var preenchido = new Array(params.length);
    var vaIdx = params.findIndex(function (p) { return p.vararg; });
    var vaItens = [];
    var nomeFn = this.assinatura(d, infoCtor);
    var erroFeito = false;
    var i = 0, posicional = 0;
    var argsTodos = e.args.slice();
    var temLambda = !!e.lambda;
    argsTodos.forEach(function (a) {
      if (a.nome) {
        var k = params.findIndex(function (p) { return p.nome === a.nome; });
        if (k < 0) { self.erro("no parameter with name '" + a.nome + "' found.", a.p, a.p + a.nome.length); erroFeito = true; return; }
        if (preenchido[k]) { self.erro("argument already passed for this parameter.", a.p, a.p + a.nome.length); erroFeito = true; return; }
        if (k === vaIdx) { vaItens.push(a); preenchido[k] = true; return; }
        pos[k] = a; preenchido[k] = true;
        return;
      }
      // posicional
      while (posicional < params.length && preenchido[posicional] && posicional !== vaIdx) posicional++;
      if (posicional === vaIdx) { vaItens.push(a); preenchido[vaIdx] = true; return; }
      if (posicional >= params.length) {
        if (!erroFeito) self.erro("too many arguments for '" + nomeFn + "'.", a.e.p, a.e.f);
        erroFeito = true; return;
      }
      pos[posicional] = a; preenchido[posicional] = true; posicional++;
    });
    if (temLambda) {
      var ult = params.length - 1;
      if (ult < 0 || (preenchido[ult] && ult !== vaIdx)) { if (!erroFeito) self.erro("too many arguments for '" + nomeFn + "'.", e.lambda.p, e.lambda.f); erroFeito = true; }
      else { pos[ult] = { e: e.lambda, lambda: true }; preenchido[ult] = true; }
    }
    var algumNome = argsTodos.some(function (a) { return a.nome && !params.some(function (p) { return p.nome === a.nome; }); });
    if (!erroFeito || algumNome) {
      var faltou = false;
      params.forEach(function (p, k) {
        if (!preenchido[k] && !p.def && !p.vararg && !faltou) {
          var c0 = e.cal, p0 = c0.k === "membro" ? c0.pn : c0.p, f0 = c0.k === "membro" ? c0.pn + c0.nome.length : c0.f;
          self.erro("no value passed for parameter '" + p.nome + "'.", p0, f0);
          faltou = true;
        }
      });
    }
    var js = [];
    var ultimoDef = -1, tiposArg = [];
    params.forEach(function (p, k) {
      var tp = self.tipoDecl(p.tipo);
      if (k === vaIdx) {
        var itens = vaItens.map(function (a) {
          if (a.spread) {
            var rs = self.expr(a.e, esc), esp = K.tipoVararg(tp);
            if (rs.t && tp && rs.t.n !== esp.n && /^(Array|List|MutableList|Set|IntArray|DoubleArray|LongArray|CharArray|BooleanArray)$/.test(rs.t.n)) self.erro("argument type mismatch: actual type is '" + K.nomeT(rs.t) + "', but '" + K.nomeT(esp) + "' was expected.", a.e.p, a.e.f);
            return "...$R.els(" + rs.j + ")";
          }
          var r = self.exprTipada(a.e, esc, tp);
          self.conferirTipo(r.t, tp, a.e, "argument");
          return r.j;
        });
        js.push("$R.arr([" + itens.join(", ") + "]" + (tp ? ", " + q(K.nomeT(tp)) : "") + ")");
        ultimoDef = k;
        return;
      }
      var a = pos[k];
      if (!a) { js.push("undefined"); return; }
      ultimoDef = k;
      if (a.e.k === "lambda") {
        var dica = tp && tp.fn ? { tipoFn: tp } : {};
        if (tp && tp.fn && tp.fn.recv) dica.rec = tp.fn.recv;
        if (tp && tp.fn && tp.fn.susp) dica.susp = true;
        js.push(self.lambda(a.e, esc, dica).j);
        return;
      }
      var r = self.exprTipada(a.e, esc, tp);
      self.conferirTipo(r.t, tp, a.e, "argument");
      tiposArg[k] = r.t;
      js.push(r.j);
    });
    while (js.length && js[js.length - 1] === "undefined") js.pop();
    if (recvExtra !== undefined) js.unshift(recvExtra);
    var reifD = (d.tparams || []).filter(function (tp) { return tp.reified; });
    if (reifD.length) {
      var nomesR = reifD.map(function (tp) {
        var k = (d.tparams || []).indexOf(tp);
        if (e.targs && e.targs[k]) return self.nomeReif(e.targs[k]);
        // inferido de um argumento declarado como T
        for (var ip = 0; ip < params.length; ip++) {
          if (params[ip].tipo && params[ip].tipo.n === tp.nome && tiposArg[ip]) return q(K.nomeT(K.semNul(tiposArg[ip])).replace(/<.*>/, ""));
        }
        return q("T");
      });
      js = nomesR.concat(js);
    }
    var alvo2 = jsDe(d);
    var ret = infoCtor ? T(infoCtor.nome) : (this.tipoDecl(d.ret) || d.retInf || (d.expr ? null : T("Unit")));
    var jcall = alvo2 + "(" + js.join(", ") + ")";
    if (d.mods && d.mods.suspend) {
      if (esc.fn && esc.fn.susp) jcall = "(yield* " + jcall + ")";
      else this.erro("suspend function 'suspend " + this.assinatura(d, null) + "' can only be called from a coroutine or another suspend function.", e.cal.k === "membro" ? e.cal.pn : e.cal.p, e.cal.f);
    }
    return R(jcall, ret);
  };
  // nome do tipo para um parâmetro reified (ou o $rt_ de fora, se for outro T reified)
  G.nomeReif = function (t) {
    if (this.reif && this.reif[t.n]) return this.reif[t.n];
    return q(K.nomeT(K.semNul(this.tipoDecl(t))).replace(/<.*>/, ""));
  };
  G.assinatura = function (d, info) {
    var ps = d.params.map(function (p) { return (p.vararg ? "vararg " : "") + p.nome + ": " + K.nomeT(p.tipo); }).join(", ");
    if (info) return "constructor(" + ps + "): " + info.nome;
    return "fun " + (d.recv ? K.nomeT(d.recv) + "." : "") + d.nome + "(" + ps + "): " + (d.ret ? K.nomeT(d.ret) : (d.retInf ? K.nomeT(d.retInf) : "Unit"));
  };
  // args posicionais para construtores de enum / delegação this(…)
  G.argsPosicionais = function (args, esc, params) {
    var self = this;
    if (!params) return args.map(function (a) { return self.expr(a.e, esc).j; }).join(", ");
    var pos = new Array(params.length);
    var p = 0;
    args.forEach(function (a) {
      if (a.nome) { var k = params.findIndex(function (x) { return x.nome === a.nome; }); if (k >= 0) pos[k] = a; return; }
      pos[p++] = a;
    });
    var r = [];
    for (var i = 0; i < params.length; i++) r.push(pos[i] ? self.exprTipada(pos[i].e, esc, self.tipoDecl(params[i].tipo)).j : "undefined");
    while (r.length && r[r.length - 1] === "undefined") r.pop();
    return r.join(", ");
  };

  /* obj.m(…) */
  G.chamarMembro = function (e, esc, prontoRecv) {
    var self = this;
    var f = e.cal, nome = f.nome;
    // super.m(…)
    if (f.e.k === "super") {
      var cl = null;
      for (var x = esc; x; x = x.pai) if (x.rec && x.rec.classe) { cl = x.rec.classe; break; }
      var thisJs = cl ? this.e_this({ k: "this" }, esc).j : "this";
      var base = cl && cl.base;
      if (f.e.tipo && cl) { var ii = this.classes[f.e.tipo.n]; if (ii) base = ii; }
      if (base) {
        var m = this.membro(base, nome);
        if (m && m.k === "metodo" && m.d.every(function (d) { return !d.corpo && !d.expr; }) && !(cl.ifaces || []).some(function (i) { var mi = self.membro(i, nome); return mi && mi.k === "metodo" && mi.d.some(function (d) { return d.corpo || d.expr; }); })) { this.erro("abstract member cannot be accessed directly.", f.pn, f.f); return R("null"); }
        if (m && m.k === "metodo") return this.chamarDecl(m.d, function () { return base.js + ".prototype.m_" + jsId(nome) + ".call"; }, e, esc, null, true, thisJs);
        if (m && m.k === "prop") return R(this.chamarDin0(thisJs, nome, e, esc), null);
      }
      var baseRt = cl && (cl.baseRt ? "$R.classeRt(" + q(cl.baseRt) + ")" : cl.enum ? "$R.KEnum" : "$R.KObj");
      if (cl && !f.e.tipo && cl.ifaces.filter(function (i) { return self.membro(i, nome); }).length > 1) {
        this.erro("multiple supertypes available. Specify the intended supertype in angle brackets, e.g. 'super<Foo>'.", f.e.p, f.e.f);
        return R("null");
      }
      if (cl && cl.ifaces.length) {
        var iface = cl.ifaces.filter(function (i) { return self.membro(i, nome); })[0];
        if (iface) return R(iface.js + ".prototype.m_" + jsId(nome) + ".call(" + [thisJs].concat(this.argsSimples(e, esc, null)).join(", ") + ")", null);
      }
      return R("$R.superChamar(" + baseRt + ", " + thisJs + ", " + q(nome) + ", [" + this.argsSimples(e, esc, null).join(", ") + "])", null);
    }
    if (f.e.k === "id" && f.e.nome === "String" && !esc.busca("String") && !this.classes.String && nome === "format" && e.args.length) {
      var af = e.args.map(function (a) { return self.expr(a.e, esc).j; });
      return R("$R.inv(" + af[0] + ", \"format\", [" + af.slice(1).join(", ") + "])", T("String"));
    }
    // Classe.metodo(…): companion, objeto, enum
    if (f.e.k === "id" && !esc.busca(f.e.nome)) {
      var rn = this.resolverNome(f.e.nome, esc, f.e);
      var info = rn && rn.k === "classe" ? rn.info : null;
      if (info) {
        if (info.objeto) {
          var mo = this.membro(info, nome);
          if (mo && mo.k === "metodo") return this.chamarDecl(mo.d, function () { return "o_" + info.js + "().m_" + jsId(nome); }, e, esc, null);
          if (!mo && !/^(toString|hashCode|equals)$/.test(nome)) { this.erro("unresolved reference '" + nome + "'.", f.pn, f.f); return R("null"); }
        }
        if (info.enum && (nome === "valueOf" || nome === "values" || nome === "entries")) {
          var a0 = e.args[0] ? this.expr(e.args[0].e, esc).j : "";
          return R(nome === "valueOf" ? "$R.enumValueOf(e_" + info.js + "(), " + a0 + ", " + q(info.nome) + ")" : "$R.arrEnum(e_" + info.js + "())", nome === "valueOf" ? T(info.nome) : T("Array", [T(info.nome)]));
        }
        if (info.companion) {
          var mc = this.membro(info.companion, nome);
          if (mc && mc.k === "metodo") return this.chamarDecl(mc.d, function () { return "o_" + info.companion.js + "().m_" + jsId(nome); }, e, esc, null);
        }
        if (info.aninhadas[nome]) return this.construir(info.aninhadas[nome], Object.assign({}, e, { cal: { k: "id", nome: nome, p: f.pn, f: f.f } }), esc);
        if (!info.objeto) { this.erro("unresolved reference '" + nome + "'.", f.pn, f.f); return R("null"); }
      }
      // Int.MAX_VALUE.toString() etc. caem no caso geral
    }
    var r = prontoRecv || this.expr(f.e, esc);
    var t = r.t;
    // receptor que já deu erro (Interface(), Objeto()): o kotlinc não acha nenhum membro
    if (t && t.n === "$erro") { this.erro("unresolved reference '" + nome + "'.", f.pn, f.f); return R("null", T("$erro")); }
    if (t && t.nul && !f.seguro && t.n !== "Null" && !this.extAceitaNulo(nome) && !this.temSmartCast(f.e, esc) && !this.smartMembroNulo(f.e, t, esc)) {
      var pDot = f.pn - 1;
      while (pDot > 0 && this.arqAtual.src[pDot] !== ".") pDot--;
      this.erro("unsafe call on receiver of nullable type '" + K.nomeT(t) + "'. Consider using a safe call '?.' or non-null asserted call '!!.'.", pDot, pDot + 1);
    }
    this.membroEmAny(f.e, t, nome, f.pn, f.pn + nome.length, esc, true);
    var DEPREC = { toUpperCase: ["String", "uppercase()"], toLowerCase: ["String", "lowercase()"] };
    if (/^(capitalize|decapitalize)$/.test(nome) && !e.args.length && t && t.n === "String" && !this.exts[nome]) this.aviso("'fun String." + nome + "(): String' is deprecated. Use replaceFirstChar instead.", f.pn, f.pn + nome.length);
    if (DEPREC[nome] && !e.args.length && t && t.n === "String" && !this.exts[nome]) this.erro("'fun String." + nome + "(): String' is deprecated. Use " + DEPREC[nome][1] + " instead.", f.pn, f.pn + nome.length);
    // List/Set/Map imutáveis não têm add/remove/put…
    if (t && /^(List|Set|Map)$/.test(t.n) && !t.nul && /^(add|addAll|remove|removeAt|removeAll|removeIf|clear|put|putAll|set|sort|shuffle|retainAll|addFirst|addLast|removeFirst|removeLast)$/.test(nome) && !this.exts[nome])
      this.erro("unresolved reference '" + nome + "' on receiver of type '" + K.nomeT(t) + "'.", f.pn, f.pn + nome.length);
    var recvJ = r.j, tmp = null;
    if (f.seguro) { tmp = this.temp(esc); recvJ = tmp; }
    var out;
    var info2 = t && t.n && this.classes[t.n];
    var mm = info2 ? this.membro(info2, nome) : null;
    if (info2 && info2.data && nome === "copy" && !mm) {
      var nomesP = (info2.decl.prim || []).map(function (p) { return p.nome; });
      e.args.forEach(function (a) { if (a.nome && nomesP.indexOf(a.nome) < 0) self.erro("no parameter with name '" + a.nome + "' found.", a.p, a.p + a.nome.length); });
    }
    // app.bloco() com  bloco: Application.() -> Unit  (função com receptor guardada numa variável)
    var vf = !mm ? esc.busca(nome) : null;
    if (vf && vf.k === "var" && vf.t && vf.t.fn && vf.t.fn.recv) {
      var argsF = this.argsSimples(e, esc, vf.t.fn.params);
      var jf = "(" + vf.js + ")(" + [recvJ].concat(argsF).join(", ") + ")";
      if (vf.t.fn.susp && esc.fn && esc.fn.susp) jf = "(yield* $R.esperarSusp(" + jf + "))";
      if (f.seguro) return R("((" + tmp + " = " + r.j + ") == null ? null : " + jf + ")", null);
      return R(jf, vf.t.fn.ret || null);
    }
    if (!mm && info2 && info2.aninhadas[nome] && info2.aninhadas[nome].inner && !f.seguro) {
      return this.construir(info2.aninhadas[nome], Object.assign({}, e, { cal: { k: "id", nome: nome, p: f.pn, f: f.f }, $fora: recvJ }), esc);
    }
    if (mm && mm.k === "metodo") {
      var privado = mm.d.every(function (d) { return d.mods.private; });
      if (privado && !this.dentroDaClasse(esc, mm.dono)) this.erro("cannot access '" + this.assinatura(mm.d[0], null) + "': it is private in '" + mm.dono.nome + "'.", f.pn, f.f);
      else if (mm.d.every(function (d) { return d.mods.protected; }) && !this.dentroDaHeranca(esc, mm.dono)) this.erro("cannot access '" + this.assinatura(mm.d[0], null) + "': it is protected in '" + mm.dono.nome + "'.", f.pn, f.f);
      out = this.chamarDecl(mm.d, function () { return recvJ + ".m_" + jsId(nome); }, e, esc, null, true);
    } else if (mm && mm.k === "prop") {
      out = this.chamarValor(R(recvJ + ".p_" + jsId(nome), this.tipoDecl(mm.d.tipo)), e, esc);
    } else if (this.exts[nome] && !(info2 && false)) {
      var ds = this.exts[nome];
      var cand = ds;
      if (ds.length > 1 && t) {
        var c1 = ds.filter(function (d) { return K.atribuivel(t, self.tipoDecl(d.recv), self.classes) && (!K.PRIMITIVOS[d.recv.n] || d.recv.n === t.n || d.recv.n.length === 1); });
        if (c1.length) cand = c1;
      }
      if (cand.length === 1 || !info2) {
        var d0 = cand[0];
        if (cand.length === 1) {
          if (t && d0.recv && !K.atribuivel(f.seguro ? K.semNul(t) : t, this.tipoDecl(d0.recv), this.classes) && d0.recv.n.length > 1 && !(this.classes[d0.recv.n] && this.classes[d0.recv.n].kind === "interface")) {
            this.erro("unresolved reference. None of the following candidates is applicable because of a receiver type mismatch:", f.pn, f.f);
          }
          out = this.chamarDecl([d0], function () { return d0.js; }, e, esc, null, false, recvJ);
        } else {
          var argsX = this.argsSimples(e, esc, null);
          out = R("$R.chamarExt([" + cand.map(function (d) { return "[" + d.js + ", " + q(K.nomeT(d.recv).replace(/<.*>/, "")) + "]"; }).join(", ") + "], " + recvJ + ", [" + argsX.join(", ") + "], " + q(nome) + ")", null);
        }
      } else out = R(this.chamarDin0(recvJ, nome, e, esc, t), null);
    } else {
      if (info2 && !mm && !this.temBaseRt(info2) && !/^(toString|hashCode|equals|let|also|apply|run|takeIf|takeUnless|copy|compareTo|javaClass|to|ifEmpty|component\d+|invoke|plus|minus|use)$/.test(nome) && !(info2.enum && /^(name|ordinal|compareTo)$/.test(nome)) && !info2.delegacoes && !info2.ifaces.length && !K.METODOS_ANY[nome]) {
        this.erro("unresolved reference '" + nome + "' on receiver of type '" + K.nomeT(t) + "'.", f.pn, f.f);
      }
      if (K.IMPORTS[nome] && !(f.e.k === "id" && /^(Math|StrictMath)$/.test(f.e.nome)) && !this.importado(nome) && K.IMPORTS[nome] === "kotlin.math" && /^(pow|roundToInt|roundToLong|withSign|absoluteValue|sign|ulp|nextUp|nextDown|IEEErem)$/.test(nome)) this.erro("unresolved reference '" + nome + "'.", f.pn, f.f);
      // lista com etiqueta: add de um valor do tipo errado
      if (t && t.args && t.args.length === 1 && /^(MutableList|ArrayList|MutableSet|HashSet|LinkedHashSet|MutableCollection)$/.test(t.n) && nome === "add" && e.args.length === 1 && !e.args[0].nome && !e.lambda) {
        var tEl0 = t.args[0], rA = this.tipoExpr(e.args[0].e, esc, tEl0);
        if (rA && tEl0 && tEl0.n && tEl0.n.length > 1 && !tEl0.fn) this.conferirTipo(rA, tEl0, e.args[0].e, "argument");
      }
      out = R(this.chamarDin0(recvJ, nome, e, esc, t), this.tipoMetodoRt(t, nome, e, esc));
    }
    if (f.seguro) {
      return R("((" + tmp + " = " + r.j + ") == null ? null : " + out.j + ")", out.t ? K.comNul(out.t) : null);
    }
    return out;
  };
  // membro que Any não tem: erro do kotlinc (ou smart cast impossível numa propriedade var)
  var MEMBROS_ANY = { toString: 1, hashCode: 1, equals: 1, let: 1, also: 1, apply: 1, run: 1, takeIf: 1, takeUnless: 1, to: 1, javaClass: 1, runCatching: 1 };
  // a.prop depois de "if (a.prop != null)": se prop é var, o kotlinc não faz o smart cast
  G.smartMembroNulo = function (recv, t, esc) {
    if (!recv || recv.k !== "membro") return false;
    var txt = this.trecho(recv);
    for (var x = esc; x; x = x.pai) {
      var sm = (x.smartMembros || []).filter(function (s) { return s.texto === txt && s.naoNulo; })[0];
      if (sm) {
        var tr = null; try { tr = this.tipoExpr(recv.e, esc); } catch (z) {}
        var ci = tr && this.classes[tr.n], mp = ci ? this.membro(ci, recv.nome) : null;
        if (mp && mp.k === "prop" && mp.d.mut) this.erro("smart cast to '" + K.nomeT(K.semNul(t)) + "' is impossible, because '" + recv.nome + "' is a mutable property that could be mutated concurrently.", recv.p, recv.f);
        return true;
      }
    }
    return false;
  };
  G.membroEmAny = function (recv, t, nome, p, f, esc, chamada) {
    if (!t || t.n !== "Any" || Object.prototype.hasOwnProperty.call(MEMBROS_ANY, nome)) return;
    if (this.exts[nome] || (this.extsProp && this.extsProp[nome])) return;
    if (recv.k === "membro") {
      var txt = this.trecho(recv);
      for (var x = esc; x; x = x.pai) {
        var sm = (x.smartMembros || []).filter(function (s) { return s.texto === txt; })[0];
        if (sm) {
          var tr = null; try { tr = this.tipoExpr(recv.e, esc); } catch (z) {}
          var ci = tr && this.classes[tr.n], mp = ci ? this.membro(ci, recv.nome) : null;
          if (mp && mp.k === "prop" && mp.d.mut) this.erro("smart cast to '" + K.nomeT(sm.tipo) + "' is impossible, because '" + recv.nome + "' is a mutable property that could be mutated concurrently.", recv.p, recv.f);
          return;
        }
      }
    }
    if (recv.k === "id") { var v = esc.busca(recv.nome); if (!v || v.k !== "var" || v.smart) return; }
    this.erro("unresolved reference '" + nome + "' on receiver of type 'Any'.", p, f);
  };
  G.extAceitaNulo = function (nome) {
    if (this.exts[nome] && this.exts[nome].some(function (d) { return d.recv && d.recv.nul; })) return true;
    return /^(toString|isNullOrEmpty|isNullOrBlank|orEmpty|let|also|run|apply|takeIf|equals|hashCode|ifEmpty|toIntOrNull|plus)$/.test(nome) && /^(toString|isNullOrEmpty|isNullOrBlank|orEmpty|equals|hashCode)$/.test(nome);
  };
  G.e_$js = function (e) { return R(e.j, e.t || null); };
  // chamada dinâmica ao runtime: $R.inv(obj, "nome", [args], {nomeados})
  G.chamarDin0 = function (recvJ, nome, e, esc, t) {
    var self = this;
    var dica = { label: nome };
    var tEl = this.tipoElem ? this.tipoElem(t) : null;
    if (t && t.n === "String" && DO_ELEMENTO.indexOf(nome) >= 0) tEl = T("Char");
    if (DO_ELEMENTO.indexOf(nome) >= 0) {
      if (/^(let|also|takeIf|takeUnless)$/.test(nome)) dica.params = [t ? K.semNul(t) : null];
      else if (/^(forEachIndexed|mapIndexed|filterIndexed)$/.test(nome)) { dica.params = [T("Int"), tEl]; dica.semIt = true; }
      else if (/^(fold|foldRight|runningFold|scan)$/.test(nome)) { dica.params = (t && t.n === "Result") || (e.args.length === 2 && e.args[0].e.k === "lambda" && e.args[1].e.k === "lambda") ? [null] : [null, tEl]; }
      else if (/^(reduce|reduceRight)$/.test(nome)) dica.params = [tEl, tEl];
      else if (t && /^(Map|MutableMap|HashMap|LinkedHashMap)$/.test(t.n)) dica.params = [T("Map.Entry", t.args)];
      else dica.params = [tEl];
    }
    if (/^(apply|run)$/.test(nome)) dica.rec = t && this.classes[t.n] ? K.semNul(t) : "din";
    if (/^(use)$/.test(nome)) dica.params = [t];
    if (nome === "forEach" && t && /Map/.test(t.n) && ((e.lambda && e.lambda.params && e.lambda.params.length === 2))) dica.params = t.args;
    if (SUSPENSAS[nome]) this.dicaConstrutor(nome, dica, e);
    if (/^(map|filter|onEach|transform|take|collect|catch|onCompletion|onStart|collectLatest)$/.test(nome) && t && /^(Flow|StateFlow|MutableStateFlow|SharedFlow)$/.test(t.n)) dica.susp = true;
    var temNomeados = e.args.some(function (a) { return a.nome; });
    var inl = false;
    var args = e.args.map(function (a) {
      if (a.e.k === "lambda") { var rl = self.lambda(a.e, esc, dica); if (rl.inl) inl = true; return rl.j; }
      return (a.spread ? "..." : "") + self.expr(a.e, esc).j;
    });
    var lamTransform = false;
    if (e.lambda) { var rl2 = this.lambda(e.lambda, esc, dica); if (rl2.inl) inl = true; args.push(rl2.j); lamTransform = /^(joinToString|windowed)$/.test(nome) && e.args.length < (nome === "windowed" ? 3 : 5); }
    if (lamTransform && !e.args.some(function (a) { return a.nome; })) {
      // joinToString(" ") { … }: a lambda é o transform, não o 2º parâmetro
      var lj = args.pop();
      return "$R.inv(" + recvJ + ", " + q(nome) + ", [" + args.join(", ") + "], {transform: " + lj + "})";
    }
    if (/^(filterIsInstance|filterIsInstanceTo|firstIsInstance|firstIsInstanceOrNull|lastIsInstance|isInstance)$/.test(nome) && e.targs && e.targs[0]) args.unshift(this.nomeReif(e.targs[0]));
    if (inl && !temNomeados && esc.fn && esc.fn.susp) return "(yield* $R.coInl(" + q(nome) + ", " + recvJ + ", [" + args.join(", ") + "]))";
    var j;
    if (temNomeados) {
      var pos = [], nom = [];
      e.args.forEach(function (a, i) { if (a.nome) nom.push(q(a.nome) + ": " + args[i]); else pos.push(args[i]); });
      if (e.lambda) pos.push(args[args.length - 1]);
      j = "$R.inv(" + recvJ + ", " + q(nome) + ", [" + pos.join(", ") + "], {" + nom.join(", ") + "})";
    } else j = "$R.inv(" + recvJ + ", " + q(nome) + ", [" + args.join(", ") + "])";
    // métodos suspensos (join, await, emit, send, collect…) dentro de corrotina
    if (esc.fn && esc.fn.susp && (nome in K.METODOS_SUSP || this.membroSusp(nome) || SUSP_NOMES[nome])) j = "(yield* $R.esperarSusp(" + j + "))";
    return j;
  };
  G.membroSusp = function (nome) {
    var ds = this.membrosPorNome[nome];
    return !!(ds && ds.some(function (d) { return d.mods && d.mods.suspend; }));
  };
  K.METODOS_SUSP = Object.create(null); Object.assign(K.METODOS_SUSP, { join: 1, await: 1, emit: 1, collect: 1, send: 1, receive: 1, cancelAndJoin: 1, yield: 1, emitAll: 1, toList: 0, toSet: 0, first: 0, firstOrNull: 0, last: 0, collectLatest: 1, collectIndexed: 1, yieldAll: 1, delay: 1, single: 0, count: 0, reduce: 0, fold: 0, lock: 1, withLock: 1, awaitAll: 1, joinAll: 1, receiveCatching: 1, consumeEach: 1, currentCoroutineContext: 1 });
  K.METODOS_ANY = { toString: 1, hashCode: 1, equals: 1, let: 1, also: 1, apply: 1, run: 1, takeIf: 1, takeUnless: 1 };
  // tipo de retorno de alguns métodos do runtime (para os for numéricos e as checagens)
  G.tipoMetodoRt = function (t, nome, e, esc) {
    if (!t) {
      if (/^(toInt|roundToInt|digitToInt|indexOf|lastIndexOf|compareTo|nextInt|toIntOrNull)$/.test(nome)) return nome === "toIntOrNull" ? T("Int", [], true) : T("Int");
      if (/^(toString|uppercase|lowercase|trim|joinToString|substring|replace|repeat|padStart|padEnd|format|reversed)$/.test(nome) && nome !== "reversed") return T("String");
      if (/^(toDouble|nextDouble)$/.test(nome)) return T("Double");
      if (nome === "toLong") return T("Long");
      return null;
    }
    var n = t.n;
    if (/^(toInt|roundToInt|digitToInt|compareTo|nextInt|code)$/.test(nome)) return T("Int");
    if (nome === "toIntOrNull") return T("Int", [], true);
    if (nome === "toDoubleOrNull") return T("Double", [], true);
    if (/^(toDouble|nextDouble|pow|sqrt)$/.test(nome)) return T("Double");
    if (nome === "toLong") return T("Long");
    if (nome === "toFloat") return T("Float");
    if (nome === "toChar") return T("Char");
    if (nome === "toString" || nome === "joinToString" || nome === "format") return T("String");
    if (n === "String") {
      if (/^(uppercase|lowercase|trim|trimStart|trimEnd|substring|replace|repeat|padStart|padEnd|reversed|capitalize|replaceFirstChar|removePrefix|removeSuffix|take|drop|takeLast|dropLast|trimIndent|trimMargin|substringBefore|substringAfter|filter|lowercase|prependIndent)$/.test(nome)) return T("String");
      if (/^(length|indexOf|lastIndexOf|count)$/.test(nome)) return T("Int");
      if (/^(startsWith|endsWith|contains|isEmpty|isNotEmpty|isBlank|isNotBlank|equals|matches|all|any|none)$/.test(nome)) return T("Boolean");
      if (/^(split|lines|toList|chunked|windowed)$/.test(nome)) return T("List", [T("String")]);
      if (/^(first|last|get|elementAt|random)$/.test(nome)) return T("Char");
      if (nome === "toCharArray") return T("CharArray");
    }
    if (n === "Char") {
      if (/^(uppercaseChar|lowercaseChar|plus|minus)$/.test(nome)) return T("Char");
      if (/^(isDigit|isLetter|isUpperCase|isLowerCase|isWhitespace|isLetterOrDigit)$/.test(nome)) return T("Boolean");
      if (/^(uppercase|lowercase)$/.test(nome)) return T("String");
    }
    if (/^(List|MutableList|ArrayList|Set|MutableSet|Collection|Iterable|IntRange|Array)$/.test(n)) {
      var el = this.tipoElem(t);
      if (/^(size|count|indexOf|lastIndexOf|indexOfFirst|indexOfLast)$/.test(nome)) return T("Int");
      if (/^(isEmpty|isNotEmpty|contains|any|all|none|containsAll|add|remove)$/.test(nome)) return T("Boolean");
      if (/^(first|last|get|elementAt|random|single|removeAt|removeFirst|removeLast)$/.test(nome)) return el;
      if (/^(firstOrNull|lastOrNull|find|getOrNull|maxOrNull|minOrNull|maxByOrNull|minByOrNull|singleOrNull|randomOrNull)$/.test(nome)) return el ? K.comNul(el) : null;
      if (/^(filter|filterNot|sorted|sortedDescending|sortedBy|sortedByDescending|reversed|distinct|take|drop|takeLast|dropLast|shuffled|toList|toMutableList|plus|minus|takeWhile|dropWhile|filterNotNull|sortedWith|subList|slice)$/.test(nome)) return T(/^(toMutableList)$/.test(nome) ? "MutableList" : "List", el ? [el] : []);
      if (/^(toSet|toMutableSet)$/.test(nome)) return T("Set", el ? [el] : []);
      if (/^(sum)$/.test(nome)) return el && /^(Int|Long|Double)$/.test(el.n) ? el : null;
      if (/^(average)$/.test(nome)) return T("Double");
      if (/^(max|min|maxOf|minOf|reduce)$/.test(nome)) return el;
      if (nome === "withIndex") return T("Iterable", [T("IndexedValue", [el])]);
    }
    if (/^(Map|MutableMap|HashMap|LinkedHashMap)$/.test(n)) {
      if (nome === "get") return t.args[1] ? K.comNul(t.args[1]) : null;
      if (/^(getValue|getOrDefault|getOrElse|getOrPut)$/.test(nome)) return t.args[1] || null;
      if (/^(containsKey|containsValue|isEmpty|isNotEmpty)$/.test(nome)) return T("Boolean");
      if (nome === "size" || nome === "count") return T("Int");
      if (/^(toList)$/.test(nome)) return T("List", [T("Pair", t.args)]);
    }
    if (n === "Int" || n === "Long" || n === "Double") {
      if (/^(coerceAtLeast|coerceAtMost|coerceIn|plus|minus|times|rem|mod|absoluteValue)$/.test(nome)) return T(n);
    }
    if (n === "Random" && nome === "nextBoolean") return T("Boolean");
    if (n === "StringBuilder" && nome === "toString") return T("String");
    return null;
  };

  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));
