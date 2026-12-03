# Diferenças: editor do guia (motor do guia) × Kotlin do lab

Mantido pelo `tools/testar-missoes.js --nativo`. O editor roda o **Kotlin do guia**: um tradutor de
Kotlin para JavaScript (`assets/kotlin/`) que imita o `kotlinc main.kt -include-runtime -d main.jar`
`&& java -jar main.jar` do **Kotlin 2.5.0 + Temurin 25** do laboratório. O testador roda o código
inicial e a solução de cada caixa nos dois, com o mesmo stdin e os mesmos argumentos, e compara a
saída do programa (stdout + stderr do `java`), o código de saída e, quando não compila, os
cabeçalhos das mensagens do `kotlinc` (`main.kt:L:C: error: …`).

## Diferenças conhecidas (esperadas)
Estão na §4 do `CONTRIBUINDO.md`: `Random` sem semente, data e hora, `hashCode` padrão
(`Pessoa@1b6d3586`), ordem do `HashMap`, tempo medido, profundidade da pilha, as linhas internas
do stack trace e as partes do Kotlin que o editor não tem.
Uma diferença que **não** está lá é um achado: avise o agente do motor.

## Diferenças encontradas
<!-- AUTO: cada página tem a sua seção, reescrita a cada --nativo. Página sem diferença não aparece. -->

<!-- pagina:arrays.html -->
### arrays.html (2026-12-03 00:12 UTC)

**caixa 1, código inicial (linha 84)** — saída diferente: + [Ljava.lang.String;@18b4aac2 | - [Ljava.lang.String;@3b8e0ad5 (esperado: hashCode padrão (Classe@1b6d3586))

```kotlin
fun main() {
    val dias = arrayOf("seg", "ter", "qua", "qui", "sex")
    println(dias)
}
```

- editor (código de saída 0):

```
[Ljava.lang.String;@3b8e0ad5
```
- lab, kotlinc + java (código de saída 0):

```
[Ljava.lang.String;@18b4aac2
```
<!-- /pagina:arrays.html -->

<!-- pagina:colecoes-consultas.html -->
### colecoes-consultas.html (2026-12-03 00:13 UTC)

**caixa 2, código inicial (linha 268)** — saída diferente: + 	at MainKt.main(main.kt:8) | - 	at MainKt.main(main.kt:3)

```kotlin
fun main() {
    val fila = listOf("Bia", "Caio", "Duda")
    val comZ = fila.first { it.startsWith("Z") }
    println("Primeira com Z: $comZ")
}
```

- editor (código de saída 1):

```
Exception in thread "main" java.util.NoSuchElementException: Collection contains no element matching the predicate.
	at MainKt.main(main.kt:3)
	at MainKt.main(main.kt)
```
- lab, kotlinc + java (código de saída 1):

```
Exception in thread "main" java.util.NoSuchElementException: Collection contains no element matching the predicate.
	at MainKt.main(main.kt:8)
	at MainKt.main(main.kt)
```
<!-- /pagina:colecoes-consultas.html -->

<!-- pagina:fold-reduce.html -->
### fold-reduce.html (2026-12-03 00:13 UTC)

**caixa 2, código inicial (linha 208)** — saída diferente: + 	at MainKt.main(main.kt:8) | - 	at MainKt.main(main.kt:3)

```kotlin
fun main() {
    val vendasDeHoje = listOf<Int>()
    val total = vendasDeHoje.reduce { soma, venda -> soma + venda }
    println("Total: $total")
}
```

- editor (código de saída 1):

```
Exception in thread "main" java.lang.UnsupportedOperationException: Empty collection can't be reduced.
	at MainKt.main(main.kt:3)
	at MainKt.main(main.kt)
```
- lab, kotlinc + java (código de saída 1):

```
Exception in thread "main" java.lang.UnsupportedOperationException: Empty collection can't be reduced.
	at MainKt.main(main.kt:8)
	at MainKt.main(main.kt)
```
<!-- /pagina:fold-reduce.html -->

<!-- pagina:data-class.html -->
### data-class.html (2026-12-03 00:14 UTC)

**caixa 1, código inicial (linha 75)** — saída diferente: + Produto@5c647e05 | - Produto@3b8e0ad5 (esperado: hashCode padrão (Classe@1b6d3586))

```kotlin
class Produto(val nome: String, val preco: Double)

fun main() {
    val sonho = Produto("Sonho", 6.0)
    println(sonho)
}
```

- editor (código de saída 0):

```
Produto@3b8e0ad5
```
- lab, kotlinc + java (código de saída 0):

```
Produto@5c647e05
```
<!-- /pagina:data-class.html -->

<!-- pagina:tostring-equals.html -->
### tostring-equals.html (2026-12-03 00:15 UTC)

**caixa 1, código inicial (linha 102)** — saída diferente: + Produto@5c647e05 | - Produto@3b8e0ad5 (esperado: hashCode padrão (Classe@1b6d3586))

```kotlin
class Produto(val nome: String, val preco: Double) {
}

fun main() {
    val sonho = Produto("Sonho", 6.0)
    println(sonho)
}
```

- editor (código de saída 0):

```
Produto@3b8e0ad5
```
- lab, kotlinc + java (código de saída 0):

```
Produto@5c647e05
```
<!-- /pagina:tostring-equals.html -->

<!-- pagina:runcatching.html -->
### runcatching.html (2026-12-03 00:16 UTC)

**caixa 2, código inicial (linha 420)** — saída diferente: + 	at java.base/jdk.internal.math.FloatingDecimal.check(FloatingDecimal.java:2324) | + 	at java.base/jdk.internal.math.FloatingDecimal.readJavaFormatString(FloatingDecimal.java:1928) | - 	at java.base (esperado: linhas internas da biblioteca no stack trace)

```kotlin
fun main() {
    val precos = listOf("4.50", "quatro", "3.00")
    var total = 0.0
    for (t in precos) {
        total += t.toDouble()
    }
    println("Total: R$ $total")
}
```

- editor (código de saída 1):

```
Exception in thread "main" java.lang.NumberFormatException: For input string: "quatro"
	at java.base/jdk.internal.math.FloatingDecimal.readJavaFormatString(FloatingDecimal.java:2054)
	at java.base/jdk.internal.math.FloatingDecimal.parseDouble(FloatingDecimal.java:110)
	at java.base/java.lang.Double.parseDouble(Double.java:792)
	at MainKt.main(main.kt:5)
	at MainKt.main(main.kt)
```
- lab, kotlinc + java (código de saída 1):

```
Exception in thread "main" java.lang.NumberFormatException: For input string: "quatro"
	at java.base/jdk.internal.math.FloatingDecimal.check(FloatingDecimal.java:2324)
	at java.base/jdk.internal.math.FloatingDecimal.readJavaFormatString(FloatingDecimal.java:1928)
	at java.base/jdk.internal.math.FloatingDecimal.parseDouble(FloatingDecimal.java:110)
	at java.base/java.lang.Double.parseDouble(Double.java:971)
	at MainKt.main(main.kt:5)
	at MainKt.main(main.kt)
```
<!-- /pagina:runcatching.html -->

<!-- pagina:genericos-classes.html -->
### genericos-classes.html (2026-12-03 00:16 UTC)

**caixa 2, código inicial (linha 500)** — erros de compilação diferentes: + main.kt:2:18: error: candidate 'fun String.compareTo(other: String, ignoreCase: Boolean = ...): Int' is inapplicable because of a receiver type mismatch. Actual receiver type is 'T (of fun <T> maior; código de saída 0 no editor, 1 no lab; o lab termina com erro e o editor não

```kotlin
fun <T> maior(a: T, b: T): T {
    return if (a > b) a else b
}

fun main() {
    println(maior("Ana", "Bia"))
    println(maior(3, 7))
}
```

- editor (código de saída 0):

```
Bia
7
```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:genericos-classes.html -->

<!-- pagina:inline-reified.html -->
### inline-reified.html (2026-12-03 00:16 UTC)

**caixa 1, código inicial (linha 175)** — erros de compilação diferentes: + main.kt:10:13: error: 'return' is prohibited here.; código de saída 0 no editor, 1 no lab; o lab termina com erro e o editor não

```kotlin
fun repetir(vezes: Int, acao: (Int) -> Unit) {
    for (i in 1..vezes) {
        acao(i)
    }
}

fun procurarMesa(pessoas: List<Int>): String {
    repetir(pessoas.size) { i ->
        if (pessoas[i - 1] == 0) {
            return "Mesa $i está livre"
        }
    }
    return "Nenhuma mesa livre"
}

fun main() {
    println(procurarMesa(listOf(4, 0, 2, 0)))
}
```

- editor (código de saída 0):

```
Mesa 2 está livre
```
- lab, kotlinc + java (código de saída 1):

```

```

**caixa 3, código inicial (linha 717)** — erros de compilação diferentes: + main.kt:2:32: error: cannot check for instance of erased type 'T (of fun <T> contar)'.; código de saída 0 no editor, 1 no lab; o lab termina com erro e o editor não

```kotlin
fun <T> contar(itens: List<Any>): Int {
    return itens.count { it is T }
}

fun main() {
    val caixa: List<Any> = listOf("caderno", 12, "lápis", 3.5, 7)
    println("Textos: ${contar<String>(caixa)}")
    println("Inteiros: ${contar<Int>(caixa)}")
    println("Decimais: ${contar<Double>(caixa)}")
}
```

- editor (código de saída 0):

```
Textos: 5
Inteiros: 5
Decimais: 5
```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:inline-reified.html -->

<!-- pagina:operadores-sobrecarga.html -->
### operadores-sobrecarga.html (2026-12-03 00:17 UTC)

**caixa 2, código inicial (linha 509)** — erros de compilação diferentes: + main.kt:15:31: error: none of the following candidates is applicable: | + main.kt:16:33: error: none of the following candidates is applicable:

```kotlin
class Estoque {
    private val itens = mutableMapOf<String, Int>()

    operator fun get(produto: String): Int = itens[produto] ?: 0

    operator fun set(produto: String, quantidade: Int) {
        itens[produto] = quantidade
    }
}

fun main() {
    val estoque = Estoque()
    estoque["pão"] = 30
    println("Pães: ${estoque["pão"]}")
    println("Tem pão? ${"pão" in estoque}")
    println("Tem café? ${"café" in estoque}")
}
```

- editor (código de saída 1):

```
Pães: 30
Erro interno do editor do guia (não é do seu programa): o editor ainda não conhece 'contains' em Estoque
```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:operadores-sobrecarga.html -->

<!-- pagina:scripts.html -->
### scripts.html (2026-12-03 00:20 UTC)

**caixa 1, código inicial (linha 110)** — erros de compilação diferentes: + main.kt:2:5: error: syntax error: Expecting a top level declaration. | + main.kt:2:6: error: syntax error: Expecting a top level declaration. | + main.kt:2:14: error: syntax error: Expecting a top l

```kotlin
val compras = listOf("pão", "leite", "café")
for (item in compras) {
    println("- $item")
}
println("Total: ${compras.size} itens")
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:scripts.html -->

<!-- pagina:projeto-banco.html -->
### projeto-banco.html (2026-12-03 00:22 UTC)

**caixa 4, código inicial (linha 481)** — saída diferente: + Conta@3d4eac69 | - Conta@3b8e0ad5 (esperado: hashCode padrão (Classe@1b6d3586))

```kotlin
data class Movimento(val descricao: String, val valor: Double)

class Conta(val titular: String) {
    var saldo = 0.0
        private set
    private val movimentos = mutableListOf<Movimento>()

    fun depositar(valor: Double, descricao: String = "Depósito") {
        require(valor > 0) { "O depósito precisa ser positivo: $valor" }
        saldo += valor
        movimentos.add(Movimento(descricao, valor))
    }

    fun sacar(valor: Double, descricao: String = "Saque") {
        require(valor > 0) { "O saque precisa ser positivo: $valor" }
        require(valor <= saldo) { "Saldo insuficiente" }
        saldo -= valor
        movimentos.add(Movimento(descricao, -valor))
    }

    fun extrato(): String = buildString {
        appendLine("Extrato de $titular")
        for (m in movimentos) {
            appendLine("%-12s %10.2f".format(m.descricao, m.valor))
        }
        append("%-12s %10.2f".format("Saldo", saldo))
    }
}

fun main() {
    val conta = Conta("Ana")
    conta.depositar(1500.0, "Salário")
    conta.sacar(89.9, "Mercado")
    conta.sacar(35.0, "Farmácia")
    conta.depositar(250.0, "Encomenda")
    conta.sacar(20.0)
    println(conta)
    println()
    println(conta.extrato())
}
```

- editor (código de saída 0):

```
Conta@3b8e0ad5

Extrato de Ana
Salário         1500,00
Mercado          -89,90
Farmácia         -35,00
Encomenda        250,00
Saque            -20,00
Saldo           1605,10
```
- lab, kotlinc + java (código de saída 0):

```
Conta@3d4eac69

Extrato de Ana
Salário         1500,00
Mercado          -89,90
Farmácia         -35,00
Encomenda        250,00
Saque            -20,00
Saldo           1605,10
```
<!-- /pagina:projeto-banco.html -->

<!-- pagina:ref-palavras-reservadas.html -->
### ref-palavras-reservadas.html (2026-12-03 00:22 UTC)

**caixa 2, código inicial (linha 379)** — erros de compilação diferentes: + main.kt:2:5: error: this variable must either have an explicit type or be initialized. | + main.kt:2:8: error: syntax error: Expecting property name or receiver type. | + main.kt:2:15: error: syntax

```kotlin
fun main() {
    val class = "3º ano A"
    println("Turma: $class")
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:ref-palavras-reservadas.html -->

<!-- pagina:nomes-variaveis.html -->
### nomes-variaveis.html (2026-12-03 00:25 UTC)

**caixa 1, código inicial (linha 212)** — erros de compilação diferentes: + main.kt:2:9: error: this variable must either have an explicit type or be initialized. | + main.kt:3:13: error: variable 'nome' must be initialized. | + main.kt:3:18: error: unresolved reference 'co

```kotlin
fun main() {
    val nome completo = "Ana Souza"
    println(nome completo)
}
```

- editor (código de saída 1):

```
main.kt:2:14: error: syntax error: Unexpected tokens (use ';' to separate expressions on the same line).
    val nome completo = "Ana Souza"
             ^^^^^^^^
```
- lab, kotlinc + java (código de saída 1):

```
main.kt:2:9: error: this variable must either have an explicit type or be initialized.
    val nome completo = "Ana Souza"
        ^^^^
main.kt:2:14: error: syntax error: Unexpected tokens (use ';' to separate expressions on the same line).
    val nome completo = "Ana Souza"
             ^^^^^^^^^^^^^^^^^^^^^^
main.kt:3:13: error: variable 'nome' must be initialized.
    println(nome completo)
            ^^^^
main.kt:3:18: error: unresolved reference 'completo'.
    println(nome completo)
                 ^^^^^^^^
main.kt:3:26: error: syntax error: Expecting an element.
    println(nome completo)
                         ^
```

**caixa 2, código inicial (linha 464)** — erros de compilação diferentes: + main.kt:2:5: error: this variable must either have an explicit type or be initialized. | + main.kt:2:9: error: syntax error: Expecting property name or receiver type. | + main.kt:2:10: error: syntax

```kotlin
fun main() {
    val 1nota = 7
    val nota-final = 9
    val class = "3º ano"
    println(class)
    println(1nota)
    println(nota-final)
}
```

- editor (código de saída 1):

```
main.kt:2:10: error: syntax error: Unexpected symbol.
    val 1nota = 7
         ^
```
- lab, kotlinc + java (código de saída 1):

```
main.kt:2:5: error: this variable must either have an explicit type or be initialized.
    val 1nota = 7
    ^^^^^
main.kt:2:9: error: syntax error: Expecting property name or receiver type.
    val 1nota = 7
        ^
main.kt:2:10: error: syntax error: Unexpected tokens (use ';' to separate expressions on the same line).
    val 1nota = 7
         ^^^^^^^^
main.kt:3:9: error: this variable must either have an explicit type or be initialized.
    val nota-final = 9
        ^^^^
main.kt:3:13: error: syntax error: Unexpected tokens (use ';' to separate expressions on the same line).
    val nota-final = 9
            ^^^^^^^^^^
main.kt:4:5: error: this variable must either have an explicit type or be initialized.
    val class = "3º ano"
    ^^^
main.kt:4:8: error: syntax error: Expecting property name or receiver type.
    val class = "3º ano"
       ^
main.kt:4:15: error: syntax error: Name expected.
    val class = "3º ano"
              ^
main.kt:4:17: error: syntax error: Unexpected tokens (use ';' to separate expressions on the same line).
    val class = "3º ano"
                ^^^^^^^^
main.kt:5:13: error: syntax error: Expecting an argument.
    println(class)
            ^
main.kt:5:13: error: syntax error: Expecting ')'.
    println(class)
            ^^^^^
main.kt:5:18: error: syntax error: Unexpected tokens (use ';' to separate expressions on the same line).
    println(class)
                 ^
main.kt:6:14: error: at least one leading whitespace is required.
    println(1nota)
             ^^^^
main.kt:6:14: error: unresolved reference 'nota' on receiver of type 'Int'.
    println(1nota)
             ^^^^
main.kt:6:18: error: syntax error: Expecting an element.
    println(1nota)
                 ^
main.kt:7:13: error: variable 'nota' must be initialized.
    println(nota-final)
            ^^^^
main.kt:7:18: error: unresolved reference 'final'.
    println(nota-final)
                 ^^^^^
```
<!-- /pagina:nomes-variaveis.html -->
