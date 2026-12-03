# Ferramentas do Guia Kotlin (`tools/`)

Tudo roda **na VPS**, dentro do repositório do guia, sempre com `timeout`. Do notebook, use os atalhos
de `~/rascunho/kotlin/bin/` (`testar`, `vps`), que já entram na pasta do guia e põem o Node 24 no PATH.

| Ferramenta | Para quê | Dono |
| --- | --- | --- |
| `tools/testar-missoes.js` | confere uma página antes do commit (estático, editor e, com `--nativo`, o Kotlin real do lab) | ferramentas |
| `tools/lab-nativo.js` | roda programas no Kotlin real do lab (usado pelo `--nativo` e pelo `diferencial.js --sdk`) | ferramentas |
| `tools/diferencial.js` + `tools/testes/` | corpo de testes do motor: programas pequenos com a saída real do lab | ferramentas |
| `tools/testar-navegador.js` | abre as páginas num Chromium headless e roda as caixas no editor de verdade | ferramentas |
| `tools/DIFERENCAS.md` | diferenças editor × lab achadas pelo `--nativo` (gerado; não edite à mão) | ferramentas |
| `tools/motor-node.mjs`, `tools/sim.js` | o motor do editor no Node (rodar um programa como o editor rodaria) | motor |

## 1. `testar-missoes.js` — o testador das páginas

```bash
# do notebook (o jeito normal dos autores)
~/rascunho/kotlin/bin/testar pagina.html                 # estático + editor
~/rascunho/kotlin/bin/testar --nativo pagina.html        # + o Kotlin real do lab (uns 20 a 60 s por página)
~/rascunho/kotlin/bin/testar -q --todas                  # todas as páginas da NIVEIS que já existem; só FALHA e aviso

# na VPS, dentro do guia
timeout 300 node tools/testar-missoes.js pagina.html [outra.html…]
timeout 900 node tools/testar-missoes.js --nativo pagina.html
timeout 1800 node tools/testar-missoes.js --todas [-q] [--nativo] [--sem-editor]
```

Opções: `--nativo` (roda também no lab), `-q` (esconde as linhas `ok`), `--todas` (as páginas da `NIVEIS`
de `assets/site.js` que existem), `--sem-editor` (não roda no motor do editor).

Saída: uma linha por caixa ou achado, com `ok`, `FALHA` ou `aviso` e o número da linha do HTML; no fim de
cada página, `-> N ok, N FALHA, N avisos`. Com várias páginas, o `TOTAL`, as páginas com FALHA e as
FALHAs mais comuns. **Código de saída 1 se houver alguma FALHA** (2 = uso errado ou página que não existe).

### O que ele confere
**Estático (sempre):**
- HTML bem formado no básico: tag aberta e não fechada, `</div>` sobrando (os `<p>`, `<li>`, `<td>`… que
  o HTML deixa sem fechar são aceitos).
- Dentro de `<pre>`: `<`, `>` e `&` escapados (`&lt;` `&gt;` `&amp;`). Nos `pre.term`/`pre.file` são aceitas
  as tags de marcação `<mark> <b> <strong> <em> <i> <span> <kbd> <a> <code>…`; no `pre.script` e no
  `pre.solucao` (código do editor), nenhuma tag.
- Nos atributos (`data-goal`, `data-stdin`, `data-answer`…): `<`, `>` e `&` escapados. No texto, `<` e `&` soltos.
- Links internos: só para páginas da `NIVEIS` (FALHA), e a âncora (`#id`) tem de existir na página de
  destino (se ela já existir). Imagem que não existe no repositório: aviso.
- Cada `.trykotlin`: tem `pre.script` com `data-file`; pelo menos uma aba `.kt`; abas sem nome repetido;
  missão (`data-goal`) com `pre.solucao` e `p.try-task`; metas **só as da §3 do CONTRIBUINDO**, com regex
  válida (`out`, `outre`, `semerro`, `erro`, `exit`, `src`, `arquivo`, separadas por `;;`).
- Avisos da §3: meta que olha a saída num código com `Random` sem semente, data e hora, `HashMap`/`HashSet`
  ou threads; caixa que lê o teclado (`readln`) sem `data-stdin` nem `data-digitar`.
- Placeholders (FALHA): `@@`, `PREENCHER`, `DESCREVER`, `TODO` (menos a função `TODO()` do Kotlin),
  `alt="ALT`, `ERR0`…`ERR9`.
- Privacidade (FALHA): os dados da máquina real, lidos de um arquivo **fora do git** (`~/.guia-proibido`
  na VPS, um padrão por linha). Nenhum desses dados está escrito no código do testador.
- Quantidade de caixas: pelo menos dois `.trykotlin` por aula (FALHA); nas páginas de **Referência**, só
  aviso; `index.html` não precisa.
- Restos do Guia Dart (`trydart`, `dart run`, `main.dart`…): FALHA para a classe, aviso para o texto.

**No editor** (quando `tools/motor-node.mjs` existir; antes disso sai um aviso "motor ainda não entregue"):
o código **inicial não cumpre** a meta e a **solução cumpre**, rodando no mesmo motor do navegador;
caixa livre roda sem travar; `data-sem-fim` tem de ser parado pelo limite; respeita `data-stdin`,
`data-digitar` (o que o testador "digita" quando o programa pede), `data-args` e as abas.

**`--nativo`** (o Kotlin de verdade do lab): o inicial e a solução de **todas as caixas da página** vão
numa **só chamada** do lab, numa pasta pessoal única por execução (apagada no fim), sem internet:
```
kotlinc main.kt Outro.kt -include-runtime -d main.jar     # todas as abas .kt (3 kotlinc em paralelo)
java -jar main.jar ARGS < entrada                          # na pasta da Ana, com as abas e o main.jar
```
A entrada é o `data-stdin` ou, sem ele, as linhas do `data-digitar`; sem os dois, a entrada fica vazia
(o `readln()` lança `ReadAfterEOFException`). Limite de 10 s por programa (3 s com `data-sem-fim`).
As mesmas metas são conferidas contra a saída real. Quando o editor também rodou, as diferenças entre os
dois vão para `tools/DIFERENCAS.md`, e uma FALHA que só acontece no editor (no lab a missão está certa)
sai marcada **`[motor]`**: a culpa é do motor, não da página.

Como as metas veem o resultado (igual no editor e no lab):
| Situação | `out:`/`outre:` veem | `semerro` | `erro:` olha | `exit:` |
| --- | --- | --- | --- | --- |
| compilou e rodou | stdout + stderr do `java`, na ordem (os avisos do `kotlinc` ficam de fora) | sem exceção não tratada | — | o do `java` |
| exceção não tratada | idem (inclui o `Exception in thread "main" …`) | falha | o stack trace | 1 |
| erro de compilação | nada (o programa não rodou) | falha | as mensagens do `kotlinc` | 1 |
| `exitProcess(3)` | o que saiu antes | passa | — | 3 |

## 2. `lab-nativo.js`
Módulo do `--nativo` e do `diferencial.js --sdk`: `rodarLote([{arquivos, args, stdin, conferir, tempo}])`
devolve, para cada programa, `{compilou, kotlinc:{saida, exit}, saida, exit, excecao, traceback, erros,
avisos, arquivos, interrompido, versao}`. Variáveis: `KOTLIN_LAB` (o lab), `KOTLIN_LIBS` (pasta dos jars),
`KOTLIN_PARALELO` (kotlinc em paralelo, padrão 3).

## 3. Corpo de testes do motor: `tools/testes/` e `diferencial.js`
```bash
timeout 600 node tools/diferencial.js              # roda todos no motor e compara com o .esperado
timeout 600 node tools/diferencial.js -v 0 erro-   # só os que têm "0" ou "erro-" no nome, diff inteiro
timeout 1800 node tools/diferencial.js --sdk [nome…]   # refaz os .esperado no lab (30 por chamada, ~1 min cada)
```
- `NNN-assunto.kt`: um programa pequeno, na ordem das aulas. Roda **como `main.kt`** (as mensagens dizem
  `main.kt:3:13`).
- `NNN-assunto.esperado`: o que o terminal mostra depois de `kotlinc main.kt -include-runtime -d main.jar`
  e `java -jar main.jar`: primeiro as mensagens do `kotlinc` (erros ou avisos), depois a saída do `java`
  (stdout + stderr na ordem), e na última linha `[exit N]` (o do `kotlinc` se não compilou; senão, o do `java`).
- Opcionais: `.stdin` (a entrada; sem ele, vazia), `.args` (uma linha, como no bash), `.corte` (guarda só as
  N primeiras linhas e `[...]`; usado no `StackOverflowError`, que tem 1024 linhas).
- No editor, o diferencial compara o mesmo texto: `r.kotlinc` (as mensagens do kotlinc que o motor devolve)
  + `r.saida` + `[exit N]`. Resumo no fim: `N iguais, N diferentes`, por tipo.

Os testes 001–090 são programas que rodam (ou lançam exceção) e os 091–134 são erros e avisos do `kotlinc`.

### Achados do lab que surpreendem (para o motor e para as aulas)
- `readLine()` dá **aviso** no Kotlin 2.5: `warning: 'fun readLine(): String?' is deprecated. Use `readln()` …`.
- `"ana".toUpperCase()` é **erro** (não aviso): `error: 'fun String.toUpperCase(): String' is deprecated. Use uppercase() instead.`
- `val naoUsada = 42` **não** dá aviso no `kotlinc` 2.5 (o K2 da linha de comando não avisa variável sem uso).
- Mensagens do sistema saem em **português** (Locale pt_BR do lab):
  `java.io.FileNotFoundException: nao-existe.txt (Arquivo ou diretório inexistente)` e, sem `fun main`,
  o `java -jar main.jar` diz `nenhum atributo de manifesto principal em main.jar` (código 1).
- `listOf(1,2,3)[5]` → `ArrayIndexOutOfBoundsException` (é um `Arrays$ArrayList`); `mutableListOf(...)[3]` →
  `IndexOutOfBoundsException`; `"abc"[5]` → `StringIndexOutOfBoundsException: Index 5 out of bounds for length 3`.
- `!!` em `null` → `java.lang.NullPointerException` **sem mensagem**.
- `"%.2f".format(1.005)` → `1,01` (HALF_UP do Java sobre o decimal exato); `"%e"` → `1,234568e+04`.

## 4. Coroutines no lab
`kotlinx.coroutines` não vem com o `kotlinc`. O jar **`kotlinx-coroutines-core-jvm-1.11.0.jar`** (a versão
mais nova do Maven Central em 02/12/2026; SHA-1 `3d57dc678bd8d72a60e7adf0eca5c54e3f4f4b79`) fica em
`~/rascunho/kotlin/libs/` na VPS (fora do repositório). Foi baixado com o próprio lab (que tem internet):
```bash
u=https://repo1.maven.org/maven2/org/jetbrains/kotlinx/kotlinx-coroutines-core-jvm
v=$(curl -fsS $u/maven-metadata.xml | sed -n 's:.*<release>\(.*\)</release>.*:\1:p')   # 1.11.0
curl -fsSO $u/$v/kotlinx-coroutines-core-jvm-$v.jar
```
Quando o código usa `kotlinx.coroutines`, o `lab-nativo.js` copia o jar para dentro da caixa e faz:
```bash
kotlinc -cp kotlinx-coroutines-core-jvm-1.11.0.jar main.kt -include-runtime -d main.jar
java -cp main.jar:kotlinx-coroutines-core-jvm-1.11.0.jar MainKt
```
(o `java -jar main.jar` sozinho não acha as classes da biblioteca: `-include-runtime` só põe a biblioteca
padrão do Kotlin dentro do jar). Para colher saídas de coroutines numa aula, faça o mesmo no lab: copie o
jar para a sua home do lab (`/home/ana`) e use esses dois comandos, ou um projeto Gradle (Nível 3).
Cuidado: um `rm -f *.jar` nos comandos (para limpar os `main.jar` velhos) apaga também essa cópia, e o
`kotlinc` responde `warning: classpath entry points to a non-existent location`; apague só os jars que o
`kotlinc` gerou (`rm -f main.jar`).

## 5. `testar-navegador.js` — as páginas num navegador de verdade
```bash
timeout 900 node tools/testar-navegador.js pagina.html [outra.html…]
timeout 3600 node tools/testar-navegador.js --todas -q          # as páginas da NIVEIS que existem
timeout 900 node tools/testar-navegador.js --celular pagina.html  # tela de 375 px
```
Opções: `--celular` (375 × 800, toque; problema se a página rolar para o lado, com os elementos que passam
da tela), `--sem-caixas` (não roda as caixas), `--fotos DIR` (print da página inteira, claro e escuro),
`-q` (só as páginas com problema).

Sobe um servidor estático próprio em `127.0.0.1` numa porta livre (escolhida pelo sistema; morre junto
com o script) e abre cada página num **Chromium headless** (`chrome-headless-shell`, baixado com o
`@puppeteer/browsers` para `~/rascunho/kotlin/navegador/` na VPS, sem instalar nada no sistema; o
`puppeteer-core` é o de `~/rascunho/coord/cdp/node_modules`). Confere: erro de JavaScript, de console ou
HTTP (o 404 do `assets/kotlinsim.js` é ignorado enquanto o editor não existe); menu montado; pager com
Anterior e Próximo certos (pela `NIVEIS`); um `<h1>`; todas as `.trykotlin` montadas pelo editor; e roda
cada caixa no editor de verdade (Web Worker) pela API `KotlinSim.caixas[i].testar("inicial"|"solucao")`,
digitando o `data-digitar` quando o programa pede: missão = o inicial **não** cumpre e a solução cumpre,
com o "Missão cumprida" na tela. Mostra o tempo do 1º Rodar (com a carga do Kotlin) e de cada Rodar.
