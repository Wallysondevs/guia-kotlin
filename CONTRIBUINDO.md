# Como escrever uma página do Guia Kotlin

O guia é uma **escola**, estilo W3Schools, para quem **nunca programou**. **Uma aula = um assunto.** O dono do projeto já reclamou de outro guia que juntava vários assuntos numa página e mostrava código "seco". Nunca faça isso:
- explique cada parte (anatomia);
- mostre a **saída real**, colhida no Kotlin de verdade (laboratório, §5);
- mostre o que acontece quando dá errado, com a mensagem **real** do `kotlinc` (erro de compilação) e do `java` (exceção em tempo de execução);
- deixe o leitor praticar no editor do guia (§4).

Antes de tudo, leia o `RECURSOS.md`: onde trabalhar (VPS) e como.

## 0. O que o guia ensina
- **A linguagem Kotlin 2** (a versão estável do lab: 2.5.0, compilador K2) em programas de terminal na JVM, do zero até classes, coleções, null safety, genéricos e coroutines.
- O jeito de rodar das aulas é o do compilador de linha de comando, como na documentação oficial (kotlinlang.org, "Kotlin command-line compiler"):
  ```
  $ kotlinc main.kt -include-runtime -d main.jar
  $ java -jar main.jar
  ```
  O `kotlinc` compila (leva uns 4 a 6 s) e o `java` roda. Em `compilar-executar.html` isso é explicado em detalhe; nas outras aulas, basta mostrar os dois comandos.
- **Gradle** (9.9.3, com `build.gradle.kts`) aparece no Nível 3 (`gradle.html` em diante) e nas aulas que precisam de biblioteca de fora (coroutines, JSON).
- **IntelliJ IDEA, Android e Kotlin Multiplatform** só como visão geral, em páginas próprias: não há IDE nem Android no lab, então o que for da tela deles é **ilustrativo** (diga isso na página).
- **Coroutines** (`kotlinx.coroutines`) não fazem parte da biblioteca padrão. No lab, use um projeto Gradle ou o jar da biblioteca baixado do Maven Central (o autor de `coroutines.html` explica o caminho escolhido e os outros seguem igual). O editor do guia já traz as coroutines prontas.

## 1. Esqueleto do arquivo
Use como modelo uma aula do Guia Dart (`~/rascunho/kotlin/ref/guia-dart/while.html`, `~/rascunho/kotlin/ref/guia-dart/strings.html`, na VPS; a mesma cópia está em `~/guia-dart/` no notebook, só para leitura): cabeçalho, `<main>`, blocos, rodapé, `.exercise`, `.mc`, `dl.anatomy`, `div.cenario`, `div.note`, `table.ref`. Troque:
- `<title>Kotlin TEMA — descrição | Guia Kotlin</title>`;
- `<h1>Kotlin <span class="hl">TEMA</span></h1>`;
- a caixa `.trydart` por **`.trykotlin`** e `main.dart` por `main.kt`;
- todo `dart run` por `kotlinc … && java -jar …` (§3).

Menu, selo e Anterior/Próximo vêm de `assets/site.js` (`NIVEIS`). **Não mude a `NIVEIS`.** Links internos só para páginas que estão nela (o testador confere).

## 2. Ordem de uma aula
1. Intro.
2. "Você vai aprender".
3. A ideia antes do código, com uma comparação do dia a dia.
4. Do simples ao completo, uma novidade por vez, com `dl.anatomy` ou tabela "parte → o que faz".
5. **A saída real** depois de cada exemplo: `pre.term` com os comandos e o que o lab respondeu.
6. **Pelo menos dois "Experimente"** (`.trykotlin`) por aula: um no meio e uma missão no fim.
7. Formas diferentes de fazer + tabela "qual usar".
8. **Quando dá errado** (`div.cenario`): o código errado e a **mensagem real** (colha no lab), explicada linha por linha em português:
   - erro de compilação: `main.kt:2:13: error: unresolved reference 'idade'.`, a linha do código e o `^^^^^` embaixo; o `kotlinc` termina com código 1 e **não gera o jar** (o `java -jar` nem roda, ou roda um jar velho: cuidado ao colher);
   - aviso (`warning:`): o programa compila e roda; mostre que o aviso aparece;
   - exceção: `Exception in thread "main" java.lang.ArithmeticException: / by zero` e as linhas `at MainKt.main(main.kt:4)`; o `java` termina com código 1.
9. Referência (`table.ref`).
10. Exercícios (3 ou mais: `.exercise`, `.mc`).
11. Resumo.

Páginas de **Projetos**: passo a passo (versão 1, 2, 3…), cada uma com um `.trykotlin`. Páginas de **Referência**: tabelas, com 1 ou 2 `.trykotlin`.

## 3. Componentes

### Código para ler
```html
<pre class="file" data-file="main.kt">fun main() {
    val nome = "Ana"
    println("Olá, $nome!")
}
</pre>
```
Dentro de `<pre>` e de atributos, escape `<`, `>` e `&` (`&lt;`, `&gt;`, `&amp;`): `List&lt;Int&gt;`, `if (x &lt; 10)`, `a &amp;&amp; b`, `{ x -&gt; x * 2 }`. O testador confere.

### Terminal (`pre.term`)
- `$ ` = `ana@notebook:~$` (o prompt aparece sozinho); `«` = anotação.
- Toda saída vem do lab, copiada como saiu (inclusive os avisos do `kotlinc`):
```html
<pre class="term">$ kotlinc main.kt -include-runtime -d main.jar
$ java -jar main.jar
Olá, Ana!
</pre>
```
- Para mostrar o código de saída, acrescente `$ echo $?` (colhido no lab).
- `data-cwd="~/padaria"` muda a pasta do prompt (`ana@notebook:~/padaria$`) desde a 1ª linha, sem precisar mostrar o `cd`; o prompt também acompanha os `cd` da própria sessão.
- Quando o programa lê o teclado, a linha que a Ana digitou aparece na tela (colha com `lab -t`, §5).

### Editor "Experimente" (`.trykotlin`)
```html
<div class="trykotlin" data-goal="out:Olá, Ana!">
<p class="try-task"><strong>Missão:</strong> troque "mundo" por "Ana" e clique em Rodar.</p>
<pre class="script" data-file="main.kt">fun main() {
    println("Olá, mundo!")
}
</pre>
<pre class="solucao" data-file="main.kt">fun main() {
    println("Olá, Ana!")
}
</pre>
</div>
```
- **Rodar** compila e roda o programa no editor do guia (§4), como `kotlinc main.kt -include-runtime -d main.jar && java -jar main.jar`, e mostra a saída, os avisos e erros e o código de saída.
- **Vários arquivos**: vários `<pre class="script" data-file="…">` viram abas. Todas as abas `.kt` são compiladas juntas (`kotlinc main.kt Contas.kt …`); o `fun main` pode estar em qualquer uma (o normal é `main.kt`). Abas que não são `.kt` (`dados.txt`) ficam na pasta da Ana.
- `data-stdin="linha1\nlinha2"`: o que o `readln()` vai ler. Sem `data-stdin`, o programa **pede e o leitor digita**.
- `data-args="a b"`: o que chega em `fun main(args: Array<String>)` (no lab: `java -jar main.jar a b`).
- `data-digitar="Bia\n30"`: o que o testador digita quando o programa pede.
- `data-sem-fim`: laço infinito de propósito (para mostrar o ■ Parar).
- Sem `data-goal`: caixa livre. Com `data-goal`: missão, e o `pre.solucao` é **obrigatório**.
- Cada Rodar parte do zero.

### Metas (`data-goal`) — regras fixas, não invente outras
Várias metas se separam com **`;;`**; **todas** precisam passar.

| Meta | Verdade quando… |
| --- | --- |
| `out:TEXTO` | a saída do programa (stdout e stderr do `java`, na ordem) **contém** o texto, exatamente |
| `outre:REGEX` | a saída inteira do programa casa com a regex |
| `semerro` | compilou sem erro e o programa terminou sem exceção não tratada |
| `erro:TEXTO` ou `erro:/REGEX/` | houve erro de compilação ou exceção não tratada e a mensagem contém o texto (ou casa) |
| `exit:N` | o código de saída foi N (`exitProcess(N)`; erro de compilação = 1, do `kotlinc`; exceção não tratada = 1, do `java`) — confira no lab |
| `src:REGEX` | o código do leitor (todas as abas) casa com a regex (flag `m`) |
| `arquivo:NOME` / `arquivo:NOME~TEXTO` | depois de rodar, o arquivo existe na pasta (e contém o texto) |

**Regras exatas:**
- regex do JavaScript; `outre:` sem flags, sobre a saída inteira (`\n` para as quebras);
- `out:` e `outre:` olham **só o programa** (o `java`), nunca os avisos do `kotlinc`; para conferir um aviso, use `src:` ou uma caixa livre;
- `|` é alternativa e `\|` é a barra literal; o `data-goal` é decodificado (HTML) antes de separar nos `;;`;
- o **código inicial não pode cumprir a meta**, e a **solução tem de cumprir**;
- prefira metas tolerantes (`out:` de um trecho, `semerro`, `src:`);
- a meta **não pode depender** de `Random` sem semente, data e hora (`LocalDate.now()`, `System.currentTimeMillis()`), tempo de execução, `hashCode()` padrão de objetos (`Pessoa@1b6d3586`), ordem de um `HashMap`/`HashSet` (os `mapOf`/`setOf`/`mutableMapOf` do Kotlin mantêm a ordem de inserção — esses podem) nem da ordem de coroutines que correm em paralelo em várias threads.

### Outros blocos
`dl.anatomy`, `div.note/.tip/.warning/.cenario`, `ol.passo`, `div.table-wrap > table.ref`, `.exercise`, `.mc`, `figure`, `<span class="versao">Kotlin 2.x</span>`.

No `.exercise`, `data-answer="a|b"` aceita respostas alternativas (comparação **exata**). Para uma barra vertical dentro da resposta, escreva `\|`.

### Antes de entregar (o testador não pega tudo)
- Nada de placeholder: `grep -nE "@@|PREENCHER|DESCREVER|TODO|alt=\"ALT|ERR[0-9]" pagina.html` tem de dar vazio.
- Nada da máquina real (§5, Privacidade).

## 4. O editor do guia (`assets/kotlinsim.js`)
> **Esta seção é mantida pelo agente do motor.** Antes de escrever uma frase do tipo "no editor…", confira com `tools/sim.js` (4.5). As saídas das aulas vêm sempre do lab (§5).

### 4.1 O que é
O Kotlin Playground compila num servidor da JetBrains; o guia não depende disso. O "Experimente" usa o **Kotlin do guia**: um tradutor de Kotlin para JavaScript feito para o guia, que roda no navegador do leitor, num Web Worker (a página não trava, e o ■ Parar ou o limite de 10 s encerram o programa). Os arquivos ficam em `assets/kotlin/`:
- `lexer.js`, `parser.js`, `verificar.js`: lê o código e confere os tipos simples e os imports;
- `gerar.js`, `gerar-cmd.js`, `gerar-expr.js`, `gerar-chamada.js`: o gerador de JavaScript e os erros de compilação com a mensagem do `kotlinc` 2.5 (K2);
- `runtime-base.js`, `runtime-colecoes.js`, `runtime-extra.js`, `runtime-corrotinas.js`: a biblioteca (`kotlin.*`, coleções, texto, `kotlin.math`, `kotlin.random`, `kotlin.properties`, `java.io.File`, `java.util.Scanner`, `java.time.LocalDate`, `kotlinx.coroutines`), com o comportamento da JVM;
- `motor.js` (o "kotlinc"), `executar.js` (o `java -jar`: main, args, stdin, exceções, código de saída) e `kotlin-worker.js` (o Web Worker).

O 1º Rodar baixa uns 550 KB (uns 140 KB com a compressão do servidor). **Não é o compilador oficial.** O editor imita o `kotlinc main.kt -include-runtime -d main.jar` + `java -jar main.jar` do Kotlin 2.5.0 com o Temurin 25 do lab, e o `testar --nativo` mostra onde ele difere.

### 4.2 Como o editor mostra as coisas
- O terminal mostra `ana@notebook:~$ kotlinc main.kt -include-runtime -d main.jar` (com todos os `.kt` das abas), depois `ana@notebook:~$ java -jar main.jar [args]` e, no fim, `[código de saída: N]`.
- **Erro de compilação**: no formato do `kotlinc` 2.5, em vermelho: `main.kt:2:13: error: unresolved reference 'idade'.`, a linha do código e o `^^^^^` embaixo. Vários erros aparecem na ordem do arquivo. O `java -jar` não roda; código de saída **1**. **Avisos** (`warning:`) aparecem e o programa roda (lista em 4.3).
- **Exceção não tratada**: em stderr, `Exception in thread "main" java.lang.ArithmeticException: / by zero`, depois `\tat MainKt.main(main.kt:4)` e `\tat MainKt.main(main.kt)`; numa função, `\tat MainKt.dividir(main.kt:2)`; num método, `\tat Conta.sacar(main.kt:5)`; num `lateinit`, `\tat Tela.getTitulo(main.kt:2)`. Código de saída **1**. Os nomes e as mensagens são os do Java: `NumberFormatException: For input string: "abc"`, `IndexOutOfBoundsException: Index 5 out of bounds for length 3` (`ArrayIndexOutOfBoundsException` para `listOf`), `StringIndexOutOfBoundsException`, `NullPointerException` sem mensagem no `!!`, `IllegalArgumentException: Failed requirement.`, `IllegalStateException: Check failed.`, `NoSuchElementException: List is empty.`, `UninitializedPropertyAccessException: lateinit property x has not been initialized`, `IllegalArgumentException: No enum constant Cor.ROXO`, `FileNotFoundException: x.txt (Arquivo ou diretório inexistente)`, `StackOverflowError` (as primeiras 1024 linhas). O stack trace pode ter menos linhas **internas** (`at java.base/…`, `at kotlin.…`, `at kotlinx.…`): não use essas linhas em metas.
- **Causa** (`Exception("…", causa)`): depois do stack trace vem `Caused by: java.lang.NumberFormatException: …`, os quadros da causa e `\t... 2 more` (os quadros em comum), como no Java.
- **Pacotes e vários arquivos**: cada aba é um arquivo; `package loja` muda os nomes da JVM (`at loja.MainKt.main(main.kt:3)`, `loja.Produto@…`, `Exception in thread "main" loja.MeuErro: …`). Um nome de outro pacote só é visível com `import` (por nome, `.*` ou `as apelido`), e o que é `private` no topo só vale no próprio arquivo, como no `kotlinc`.
- `exitProcess(n)` encerra com o código n. Sem `fun main`, o `java` diz `nenhum atributo de manifesto principal em main.jar` (código 1), como no lab.
- `println` usa o `toString()` do Kotlin/Java: `[1, 2, 3]`, `{a=1, b=2}`, `(1, 2)`, `Pessoa(nome=Ana, idade=30)` (data class e value class), `Carregando` (data object), `AZUL` (enum), `kotlin.Unit`, `Success(42)` e `Failure(java.lang.NumberFormatException: …)` (`runCatching`), `class Pessoa` (`Pessoa::class`; `simpleName` dá `Pessoa`). Classe comum: `Pessoa@1b6d3586`, e o número muda (nunca em meta).
- **Números**:
  - `Int` de 32 bits que estoura, `Long` de 64 (`fatorial(20)` = `2432902008176640000`; literal em lugar `Long` vira `Long`, também dentro de `if`), `Byte`, `Short`, `UInt`/`ULong`/`UByte`/`UShort` (básico: aritmética, `toUInt()`, `MAX_VALUE`);
  - `Double` com o `toString` do Java (`1.0`, `0.30000000000000004`, `1.0E7`, `1.0E-4`, `4.9E-324`), `Float`, `Char`; `7 / 2` = `3`, `-7 % 3` = `-1`;
  - `"%.2f".format(x)` e `String.format` usam o **Locale pt_BR** do lab (`3,14`, `"%,d"` → `1.234.567`, `"%.2f".format(1.005)` → `1,01`); `toString()` e os templates não usam Locale (`3.14`).
- **Entrada** (`readln()`, `readlnOrNull()`, `readLine()`):
  - com `data-stdin`, lê dali, e o terminal mostra o eco do que foi lido;
  - sem `data-stdin`, o leitor **digita** no terminal (Ctrl+D = fim de entrada);
  - `readln()` sem mais entrada lança `kotlin.io.ReadAfterEOFException: EOF has already been reached`, como o `java -jar main.jar < /dev/null`;
  - por dentro, a cada linha digitada o programa roda de novo desde o começo, e a saída repetida não aparece outra vez;
  - `java.util.Scanner(System.\`in\`)` lê da mesma entrada: `nextLine`, `next`, `nextInt`, `nextDouble`, `nextLong`, `nextBoolean`, `hasNext…`; como no Java, o `nextInt()` deixa o resto da linha, e o `nextLine()` seguinte devolve `""`; texto onde se espera número dá `java.util.InputMismatchException`.
- **Arquivos** (`java.io.File`): as abas são os arquivos da pasta `/home/ana`. `readText`, `writeText`, `appendText`, `readLines`, `forEachLine`, `useLines`, `exists`, `isFile`, `isDirectory`, `delete`, `mkdir`, `bufferedReader`/`bufferedWriter` básicos. O que o programa grava vale até o fim daquele Rodar (a meta `arquivo:` confere).
- **Datas** (`java.time.LocalDate`, o básico): `LocalDate.of(2024, 3, 15)`, `parse("2024-03-15")`, `year`, `monthValue`, `month` (`MARCH`), `dayOfMonth`, `dayOfWeek` (`FRIDAY`), `dayOfYear`, `isLeapYear`, `lengthOfMonth()`, `plusDays`/`minusDays`/`plusWeeks`/`plusMonths`/`plusYears`, `withDayOfMonth`, `isBefore`/`isAfter`, `compareTo`, `ChronoUnit.DAYS.between(a, b)` (também `WEEKS`, `MONTHS`, `YEARS`); data inválida dá `java.time.DateTimeException`. `LocalDate.now()` é a data do computador do leitor (nunca em meta). `LocalDateTime`, `DateTimeFormatter` e `Period` não existem no editor.
- **Números sorteados**: `Random(42)` usa o XorWow do Kotlin, então a mesma semente dá os mesmos números do lab (confira no lab antes de pôr na meta). `Random` sem semente, data e hora, `hashCode` padrão, a ordem do `HashMap`/`HashSet` (o editor imita a do Java para `String` e `Int`, mas confira) e tempo medido: **nunca** em metas.
- **Coroutines** (`kotlinx.coroutines`, sem configurar nada; os imports são exigidos como no `kotlinc`): `runBlocking`, `launch`, `async`/`await`, `delay`, `yield`, `coroutineScope`, `supervisorScope`, `withContext`, `withTimeout`/`withTimeoutOrNull` (`TimeoutCancellationException: Timed out waiting for 100 ms`), `Job` (`join`, `cancel`, `cancelAndJoin`, `isActive`, `isCancelled`, `isCompleted`, `start = CoroutineStart.LAZY` + `start()`), `awaitAll`/`joinAll`, `CoroutineScope(…)`, `GlobalScope`, `SupervisorJob`, `CoroutineExceptionHandler`, `CoroutineName`, `suspend fun main()`; `Flow` (`flow { emit }`, `flowOf`, `asFlow`, `map`, `filter`, `take`, `onEach`, `transform`, `catch`, `onCompletion`, `onStart`, `zip`, `flatMapConcat`, `collect`, `toList`, `first`, `reduce`, `fold`, `count`), `MutableStateFlow`/`MutableSharedFlow` e `Channel`/`produce` básicos, `Mutex`/`withLock`.
  - **Tempo virtual**: o `delay` não espera de verdade; o relógio pula para o próximo `delay`. A ordem das mensagens é a do `runBlocking` de uma thread (o `BlockingEventLoop` do kotlinx: `launch` entra no fim da fila, `delay` iguais saem na ordem em que foram pedidos). O `measureTimeMillis` em volta de `delay(1000)` dá uns `1000` (no lab dá um pouco mais, e varia).
  - Exceção num filho cancela o pai e os irmãos (o `finally` deles roda), o `await` de um `async` que falhou relança a exceção dele, e o `runBlocking` termina com ela, como no lab. O stack trace tem a linha da lambda (`at MainKt$main$1$1.invokeSuspend(main.kt:7)`) e as linhas internas do kotlinx.
  - `Dispatchers.Default`/`IO` e `thread { }` **não** rodam em outra thread: tudo roda numa thread só (o `thread { }` roda o bloco no `join()` ou quando o `main` acaba). Nada de ordem entre threads nem nome de thread em meta.
  - `Thread.sleep(ms)` espera de verdade e prende a thread: as corrotinas do `runBlocking` não andam enquanto isso, como no lab.
- **Limite**: 10 s de execução por Rodar. Um programa que não termina (laço infinito, uma corrotina esperando algo que nunca vem, ou mais de 10 s de tempo virtual) é parado com `(o editor parou o programa: ele rodou mais de 10 segundos sem terminar — laço infinito?)`; mais de 2 milhões de caracteres de saída também param o programa.

### 4.3 O que o editor confere na compilação (com a mensagem do `kotlinc` 2.5)
**Sintaxe**: `syntax error: Expecting ')'.` e os outros `Expecting …`; string sem fechar (`Expecting '"'.` no fim da linha, e `Expecting ')'.` quando a linha tem `(` aberto); `Expecting an expression.` (`else` sem nada); comentário sem fechar (`Unclosed comment.` no fim do arquivo + `Expecting '}'.`); `too many characters in a character literal.`; `an explicit type is required on a value parameter.`; guarda no `when` (`is String if …`, Kotlin 2.2+) com vírgula ou sem sujeito.

**Nomes**:
- `unresolved reference 'x'.`; os nomes que exigem import (`sqrt`, `File`, `Random`, `exitProcess`, `runBlocking`, `delay`, `flow`…) dão o mesmo erro sem o import, como no `kotlinc`;
- membro que o tipo não tem: `unresolved reference 'length' on receiver of type 'Any'.`, `unresolved reference 'add' on receiver of type 'List<Int>'.`, `unresolved reference 'times' for operator '*' on receiver of type 'String'.` (também em `Unit` e `Deferred<Double>`);
- duas expressões na mesma linha (`println("a") println("b")`): `unresolved reference 'println' on receiver of type 'Unit'.`;
- `function invocation 'f()' expected.`, `conflicting declarations:` (o mesmo `val` duas vezes no bloco), `variable 'x' must be initialized.`

**Tipos**:
- `initializer type mismatch: expected 'Int', actual 'String'.` (com valor literal, o `^` fica no `=`, como no `kotlinc`), `assignment type mismatch: …`, `argument type mismatch: …`, `return type mismatch: …`;
- `null cannot be a value of a non-null type 'String'.`; `Byte`/`Short` fora da faixa;
- `Int + String`: `none of the following candidates is applicable:` com a lista dos `plus`; `operator '==' cannot be applied to 'Int' and 'String'.`;
- `'if' must have both main and 'else' branches when used as an expression.`; `const 'val' initializer must be a constant value.`

**Chamadas**: `no value passed for parameter 'x'.`, `too many arguments for 'fun f(…): …'.`, `no parameter with name 'x' found.`, `argument already passed for this parameter.`; sobrecarga escolhida pela quantidade e pelo tipo dos argumentos (e a que não usa valor padrão); `'fun String.toUpperCase(): String' is deprecated. Use uppercase() instead.`; `suspend function 'suspend fun delay(timeMillis: Long): Unit' can only be called from a coroutine or another suspend function.` (também para as suas funções suspend), `suspension functions can only be called within coroutine body.` (dentro de `thread { }`), e `launch`/`async` sem escopo (`'fun launch(…)' is deprecated. 'launch' can not be called without the corresponding coroutine scope. …`).

**Null safety**:
- `unsafe call on receiver of nullable type 'String?'. Consider using a safe call '?.' or non-null asserted call '!!.'.` e `unsafe operator call on receiver of nullable type 'Int?'. …`;
- **com smart cast**: depois de `if (x != null)`, de `if (x == null) return` (ou `continue`/`break`/`throw`), de `x is T`, dentro de `&&`/`||` e nos ramos `is T ->` do `when`; numa propriedade `var` de classe, `smart cast to 'String' is impossible, because 'p' is a mutable property that could be mutated concurrently.`

**Genéricos**: `MutableList<Int>` não é `MutableList<Number>` e `List<Int>` não é `List<String>` (`initializer type mismatch: expected 'MutableList<Number>', actual 'MutableList<Int>'.`, também com `Caixa<Any> = Caixa<String>` de uma classe sua), `notas.add("10")` numa `MutableList<Int>` (`argument type mismatch: …`), `listOf<Double>(1, 2)` (um erro por valor), `val vazia = listOf()` (`cannot infer type for type parameter 'T'. Specify it explicitly.`). O editor só confere quando o tipo dos dois lados é certo (variável com tipo, `Caixa<String>(…)`, `listOf(8, 7, 10)` só com literais); `reified` funciona (`x is T`, `x as T`, `filterIsInstance<T>()`, `T::class`).

**Classes**: `this type is final, so it cannot be extended.`; `class 'Gato' is not abstract and does not implement abstract member:` + o membro; `cannot create an instance of an abstract class.`; `'som' hides member of supertype 'Animal' and needs an 'override' modifier.`; `'som' in 'Animal' is final and cannot be overridden.`; `cannot access 'val senha: String': it is private in 'Cofre'.`; `'val' cannot be reassigned.`; `property must be initialized or be abstract.`; `interface 'interface X : Any' does not have constructors.` (uma `fun interface` aceita `Conversor { … }`). E também:
- herança: `'e' overrides nothing.`, `return type of 'fun e(): Int' is not a subtype of the return type of the overridden member …`, `'var' property … cannot be overridden by 'val' property …`, `only one class can appear in a supertype list.`, `this type does not have a constructor.` (interface com `()`), `class 'Bolo' must override 'descricao' because it inherits multiple interface methods for it.`, `multiple supertypes available. Specify the intended supertype in angle brackets, e.g. 'super<Foo>'.`, `abstract member cannot be accessed directly.` (`super.taxa()` abstrata), `function 'taxa' with a body cannot be abstract.`, `function 'taxa' without a body must be abstract.`, `abstract function 'taxa' in non-abstract class 'Pagamento'.`, `does not implement abstract base class member` (da classe mãe) e `abstract member` (da interface);
- construtores: `primary constructor call expected.` (secundário sem `: this(…)`), `'val' on secondary constructor parameter is prohibited.`, `cannot access 'constructor(): S': it is protected in 'S'.` (sealed), `objects cannot have constructors.`, `Objeto()` e `Interface()` (`unresolved reference`), `enum types cannot be instantiated.`, `constructor of the inner class … can only be called with a receiver of the containing class.`; o secundário que não usa valor padrão ganha do primário que usaria;
- propriedades: `a 'val' property cannot have a setter.`, `initializer is prohibited here because this property has no backing field.`, `setter parameter type must be equal to the type of the property, i.e. 'Int'.`, `property initializers in interfaces are prohibited.`, `variable 'total' must be initialized.` (o `init` lê uma propriedade declarada abaixo dele), os erros do `lateinit` (`Int`, `val`, `String?`, com valor), `var … by lazy` (`has no method 'setValue(…)'`), `backing field of 'var x: String' is not accessible at this point.` (`obj::x.isInitialized` fora da classe);
- visibilidade: `private` (com a declaração na leitura e na atribuição; `private set` sem ela), `protected` (só a classe e as filhas), `modifier 'private' is not applicable to 'local variable'.`, `const 'val' is only allowed on top level, in named objects, …`, `only one companion object is allowed per class.`;
- data class: `data class must have at least one primary constructor parameter.`, `primary constructor of data class must only have property ('val' / 'var') parameters.`, `modifier 'open' is incompatible with 'data'.`, `destructuring of type 'Aluna' requires operator function 'component1()'.`, `copy(valor = …)` com nome que não existe;
- `equals`/`toString`/`hashCode`: `fun equals(other: Produto)` é outra função (sem erro), `override fun equals(other: Produto?)` dá `overrides nothing. Potential signatures for overriding:`, `override fun toString(): Int` dá o erro do tipo de retorno; `operator '==' cannot be applied to 'Produto' and 'String'.`;
- operadores: `'operator' modifier is required on 'fun plus(o: D): D' defined in 'D'.`, `'infix' modifier is required on 'fun Int.de(p: String): String'.`;
- exceções: `type mismatch: inferred type is 'P', but 'Throwable' was expected.` (`throw` de uma classe que não herda de `Throwable`) e `throwable type mismatch: actual type is 'P'.` (no `catch`);
- `anonymous object cannot extend a sealed interface.`; enum sem `;` antes das funções (`Expecting ';' after the last enum entry …`).

**`when` exaustivo**: `'when' expression must be exhaustive. Add the 'AZUL' branch or an 'else' branch.` para `Boolean`, enum e `sealed`, com valor e também como instrução (o Kotlin 2 exige nos dois casos). Diferença: o `kotlinc` 2.5 aceita `val c = Cor.G; when (c) { Cor.R -> …; Cor.G -> … }` sem `else` (ele sabe que `c` é `G`); o editor pede o `else`. Para mostrar o erro, use um parâmetro de função.

**Laços**: `'break' and 'continue' are only allowed inside loops.` e `label does not denote a reachable loop.`; `break`/`continue` dentro de `forEach`/`repeat` valem para o laço de fora (Kotlin 2.2+); `tailrec` vira laço (`somaAte(100000)` não estoura).

**Avisos** (o programa roda):
- `unused return value of 'filter'.` (Kotlin 2.5: resultado de função da biblioteca jogado fora, como `nome.uppercase()` sozinho numa linha, `lista.filter { … }`, `x * 2`, `listOf(1)[3]`, uma lambda chamada sem usar o valor);
- `elvis operator (?:) always returns the left operand of non-nullable type 'String'.` (variável declarada sem `?`) e `elvis operator (?:) is redundant if the left operand is always null.`, `'fun String.capitalize(): String' is deprecated. Use replaceFirstChar instead.`;
- `check for instance is always 'true'.`, `unnecessary non-null assertion (!!) on a non-null receiver of type 'String'.`, `'fun readLine(): String?' is deprecated. …`, `'==' on arrays compares only references. …`, `division by zero.`

**Ainda não confere** (roda, e pode virar exceção ou rodar "certo" onde o lab recusa; avise o agente do motor se a aula precisar):
- os erros de genéricos que dependem de inferência (`Caixa(12)` onde se espera `Caixa<String>`, `T` sem restrição usado com `>`, `cannot infer type` de `maior(Pao(50), Pao(80))`), a variância declarada (`out T` em posição `in`), os erros de *function types*, `overload resolution ambiguity`, `conflicting overloads`, `type checking has run into a recursive problem`, `there's a cycle in the delegation calls chain`, `"x" in obj` sem `contains` (vira erro interno);
- membro que não existe em `String`, `List` etc.: no editor vira `Erro interno do editor do guia (não é do seu programa): o editor ainda não conhece 'tamanho' em java.lang.String`; o `kotlinc` dá `unresolved reference 'tamanho' on receiver of type 'String'.`;
- a "cascata" depois de certos erros de sintaxe (`val nome completo = …`): o editor mostra a primeira mensagem, o lab mostra mais;
- `mixing named and positional arguments…`, `return is redundant when used as expression body.`

### 4.4 O que não roda (ou roda diferente)
- `LocalDateTime`, `DateTimeFormatter`, `Period`, `BigDecimal`/`BigInteger`, `java.text.Collator`: o editor avisa `o editor do guia ainda não tem '…'` (não é erro do programa); use o lab;
- argumentos nomeados em funções da biblioteca: funcionam nas mais usadas de `String` (`padStart(length = 3, padChar = '0')`, `replace(oldValue = …)`, `split(…, limit = 1)`, `joinToString(prefix = …)`), nas outras podem dar erro interno; nas suas funções funcionam sempre;
- `Math.max(a = 3, b = 8)` roda (o `kotlinc` recusa: `named arguments are prohibited for non-Kotlin functions.`);
- bibliotecas de fora do Kotlin (kotlinx.serialization, kotlin.test, Gradle): não; use o lab (Nível 3);
- `StackTraceElement` (`e.stackTrace[0].methodName`): não existe; `e.printStackTrace()` funciona;
- exceção dentro da lambda de uma função `inline` da biblioteca (`first { }`, `reduce { }`): o editor dá a linha da chamada; o `java` dá um número de linha depois do fim do arquivo (código *inline*);
- o que muda a cada execução também muda no editor (hash de objetos, `Random()`, data e hora, tempo medido) e a profundidade exata da pilha no `StackOverflowError`.

### 4.5 Ferramentas (na VPS, dentro do repositório do guia)
| Comando | O que faz |
| --- | --- |
| `timeout 60 node tools/sim.js main.kt [Outro.kt] [--stdin "Ana\n30"] [--digitar "Ana"] [--args "a b"] [--goal "out:…"] [--js]` | roda como o editor rodaria, mostra o terminal e diz se a meta passaria (`--js`: o JavaScript gerado) |
| `~/rascunho/kotlin/bin/testar [--nativo] pagina.html` (no notebook) | o testador: o inicial falha, a solução cumpre, escapes, links, privacidade; o `--nativo` roda também no Kotlin do lab e grava as diferenças em `tools/DIFERENCAS.md` |
| `timeout 600 node tools/diferencial.js -q` | o corpo de testes do motor (`tools/testes/`, saídas reais do lab): quantos o editor acerta |
| `timeout 900 node tools/testar-navegador.js [-q] pagina.html` | abre a página num Chromium headless e roda cada caixa no editor de verdade (Web Worker) |

O editor fala com o worker pelo mesmo protocolo do Guia Dart (`KotlinExecutar.servir`): `carregar`, `executar`, `entrada`, `eof`; eventos `pronto`, `saida` (`t: "kc"` = mensagens do `kotlinc`, `"out"`/`"err"` = o programa), `eco`, `espera`, `compilado`, `limite`, `tempo`, `fim`, `falha`. Quando o motor muda, sobe o `KOTLIN_REV` do `kotlinsim.js` (cache do navegador).

## 5. Fidelidade: o laboratório (`~/guia-kotlin-lab/lab`, na VPS)
É a máquina da Ana (usuária `ana`, computador `notebook`, `/home/ana`, pt_BR, fuso de São Paulo, Ubuntu 26.04) com:
- **JDK**: Temurin 25.0.5.1 LTS em `/usr/lib/jvm/temurin-25-jdk-amd64` (como o pacote `temurin-25-jdk` do repositório da Adoptium): `java`, `javac`, `jshell`… em `/usr/bin`;
- **Kotlin 2.5.0**: o zip oficial do GitHub em `/opt/kotlinc`, com `kotlinc`, `kotlin` e `kotlinr` em `/usr/local/bin`;
- **Gradle 9.9.3** em `/opt/gradle-9.9.3` (`gradle` em `/usr/local/bin`).

Como usar (leia `~/guia-kotlin-lab/COMO-USAR.md`):
```bash
# transcrição: como se a Ana digitasse cada linha (stdout e stderr juntos)
timeout 300 ~/guia-kotlin-lab/lab -n SEU-NOME -i < comandos.txt
# terminal de verdade, para programas que leem o teclado (readln) e para o Ctrl+C
timeout 300 ~/guia-kotlin-lab/lab -n SEU-NOME -t < comandos.txt | ~/guia-kotlin-lab/tela
```
- **Programa que lê o teclado: use `-t`.** No `-i`, o `java` engole as linhas seguintes do arquivo de comandos (o leitor do `System.in` lê um bloco inteiro).
- **As mensagens do `kotlinc` e do `java` saem em inglês**: copie como saíram e explique em português.
- **O Java usa o Locale pt_BR**: `"%.2f".format(3.14159)` dá `3,14`, mas `println(3.14)` dá `3.14` (o `toString` não usa o Locale). Mostre e explique isso onde aparecer.
- O `kotlin` avisa `warning: the 'kotlin' executable is deprecated; use 'kotlinr' instead…` (Kotlin 2.5): o real é assim; explique onde aparecer.
- **Privacidade:** nada da máquina real nem da VPS; só `/home/ana/…`, `ana@notebook`. Nada de caminhos da VPS, nome do servidor, IP ou o nome do dono nas páginas.

## 6. Versão
O guia ensina o **Kotlin 2** (a versão estável do lab, 2.5.0, com o compilador K2). O que é recente fica marcado com `<span class="versao">Kotlin 2.x</span>` e reunido em `novidades.html`. Nunca afirme algo de uma versão sem conferir no lab ou na documentação oficial (kotlinlang.org) — marque como **ilustrativo** o que não deu para rodar.

## 7. Escrita
- Português do Brasil, frases curtas, "você". O leitor nunca programou.
- Termos em inglês ganham tradução na primeira vez: `println` = "print line, imprimir e pular linha", `val` = "value, valor que não muda", `when` = "quando".
- Exemplos com a vida da Ana: a lista de compras, as notas da turma, o estoque da lojinha, a padaria do bairro.
- Boas práticas desde o começo, sempre com o porquê (Kotlin Coding Conventions): `val` por padrão e `var` só quando precisa mudar, tipos claros, nomes em `lowerCamelCase` (`precoTotal`), classes em `UpperCamelCase`, **4 espaços** de recuo, aspas duplas nos textos, sem `;` no fim das linhas.
- Nomes em português e sem acento (`preco`, `quantidade`).
