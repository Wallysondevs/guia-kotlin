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
> **Esta seção é mantida pelos agentes do simulador.** Até eles a completarem, **não escreva frases do tipo "no editor…"** nas aulas (o C# teve 31 páginas com notas assim que ficaram erradas quando o motor mudou). Escreva sobre o Kotlin de verdade, com as saídas do lab.

### 4.1 O que é (planejado)
O Kotlin Playground oficial compila num servidor da JetBrains; o guia não depende disso. O "Experimente" usa o **Kotlin do guia**: um tradutor de Kotlin para JavaScript feito para o guia, que roda no navegador do leitor, num Web Worker (a página não trava, e o ■ Parar ou o limite de 10 s encerram o programa):
- `assets/kotlin/motor.js`: lexer, parser, verificação (os erros de compilação com a mensagem do `kotlinc`) e gerador de JavaScript;
- `assets/kotlin/runtime.js`: a biblioteca (`kotlin.*`, `kotlin.collections`, `kotlin.text`, `kotlin.math`, `kotlin.random`, `kotlinx.coroutines` básico, `java.io.File` e o pouco de `java.util`/`java.time` que o guia usa), com o comportamento da JVM: `Int` de 32 bits que estoura, `Long` de 64, `Double.toString` do Java, `String.format` com o Locale pt_BR, as exceções do Java com os mesmos nomes;
- `assets/kotlin/executar.js`: o `kotlinc` + `java -jar` (main, args, stdin, exceções, código de saída);
- `assets/kotlin/kotlin-worker.js`: o Web Worker.

**Não é o compilador oficial.** As saídas das aulas (`pre.term`) vêm **sempre** do lab (§5). O testador `--nativo` mostra onde o editor difere.

### 4.2 Ferramentas (na VPS, em `~/guia-kotlin`)
| Comando | O que faz |
| --- | --- |
| `timeout 60 node tools/sim.js main.kt [Outro.kt] [--stdin "Ana\n30"] [--digitar "Ana"] [--args "a b"] [--goal "out:…"]` | roda como o editor rodaria e diz se a meta passaria |
| `~/rascunho/kotlin/bin/testar [--nativo] pagina.html` (no notebook) | o testador: o inicial falha, a solução cumpre, escapes, links, privacidade; o `--nativo` roda também no Kotlin do lab |
| `timeout 900 node tools/testar-navegador.js [-q] pagina.html` | abre a página num Chromium headless e roda cada caixa no editor de verdade (Web Worker) |

(Essas ferramentas vão aparecendo conforme os agentes do simulador entregam. Se ainda não existirem, escreva a página, confira tudo no lab e siga em frente.)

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
