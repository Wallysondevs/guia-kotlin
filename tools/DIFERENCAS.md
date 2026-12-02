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

<!-- pagina:argumentos-nomeados.html -->
### argumentos-nomeados.html (2026-12-02 22:19 UTC)

**caixa 3, código inicial (linha 524)** — saída diferente: + Bolo de fubá: 1 un | + Pão francês: 10 un | + Farinha: 2 kg | - Exception in thread "main" java.lang.StackOverflowError; código de saída 1 no editor, 0 no lab; o editor termina com erro e o lab não

```kotlin
fun etiqueta(produto: String) {
    etiqueta(produto, 1, "un")
}

fun etiqueta(produto: String, quantidade: Int) {
    etiqueta(produto, quantidade, "un")
}

fun etiqueta(produto: String, quantidade: Int, unidade: String) {
    println("$produto: $quantidade $unidade")
}

fun main() {
    etiqueta("Bolo de fubá")
    etiqueta("Pão francês", 10)
    etiqueta("Farinha", 2, "kg")
}
```

- editor (código de saída 1):

```
Exception in thread "main" java.lang.StackOverflowError
```
- lab, kotlinc + java (código de saída 0):

```
Bolo de fubá: 1 un
Pão francês: 10 un
Farinha: 2 kg
```
<!-- /pagina:argumentos-nomeados.html -->

<!-- pagina:nomes-variaveis.html -->
### nomes-variaveis.html (2026-12-02 22:19 UTC)

**caixa 1, código inicial (linha 212)** — erros de compilação diferentes: + main.kt:2:9: error: this variable must either have an explicit type or be initialized. | + main.kt:3:13: error: variable 'nome' must be initialized. | + main.kt:3:18: error: unresolved reference 'co

```kotlin
fun main() {
    val nome completo = "Ana Souza"
    println(nome completo)
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 1):

```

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

```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:nomes-variaveis.html -->

<!-- pagina:strings.html -->
### strings.html (2026-12-02 22:20 UTC)

**caixa 2, código inicial (linha 440)** — erros de compilação diferentes: + main.kt:2:13: error: too many characters in a character literal. | - main.kt:2:13: error: syntax error: Too many characters in a character literal.

```kotlin
fun main() {
    println('Bom dia, Ana!')
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:strings.html -->

<!-- pagina:readln.html -->
### readln.html (2026-12-02 22:20 UTC)

**caixa 2, código inicial (linha 429)** — erros de compilação diferentes: + main.kt:7:73: error: unresolved reference 'times' for operator '*' on receiver of type 'String'.; código de saída 0 no editor, 1 no lab; o lab termina com erro e o editor não

```kotlin
fun main() {
    val preco = 0.5
    print("Seu nome: ")
    val nome = readln()
    print("Quantos pães? ")
    val quantidade = readln()
    println("$nome, seu pedido: $quantidade pães, total R$ ${quantidade * preco}")
}
```

- editor (código de saída 0):

```
Seu nome: Quantos pães? Ana, seu pedido: 6 pães, total R$ NaN
```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:readln.html -->

<!-- pagina:projeto-adivinhacao.html -->
### projeto-adivinhacao.html (2026-12-02 22:21 UTC)

**caixa 4, código inicial (linha 355)** — o editor termina com erro e o lab não

```kotlin
fun main() {
    val segredo = 42
    var palpite = 0
    var tentativas = 0
    while (palpite != segredo) {
        print("Seu palpite: ")
        palpite = readln().toInt()
        tentativas++
        when {
            palpite < segredo -> println("É maior!")
            palpite > segredo -> println("É menor!")
            else -> println("Acertou em $tentativas tentativas!")
        }
    }
}
```

- editor (código de saída 1):

```
Seu palpite: É menor!
Seu palpite: É menor!
Seu palpite: É menor!
Seu palpite: É menor!
Seu palpite: Exception in thread "main" kotlin.io.ReadAfterEOFException: EOF has already been reached
	at kotlin.io.ConsoleKt.readln(Console.kt:152)
	at MainKt.main(main.kt:7)
	at MainKt.main(main.kt)
```
- lab, kotlinc + java (código de saída 1):

```
Seu palpite: É menor!
Seu palpite: É menor!
Seu palpite: É menor!
Seu palpite: É menor!
Seu palpite: Exception in thread "main" kotlin.io.ReadAfterEOFException: EOF has already been reached
	at kotlin.io.ConsoleKt.readln(Console.kt:152)
	at MainKt.main(main.kt:7)
	at MainKt.main(main.kt)
```

**caixa 5, código inicial (linha 596)** — o editor termina com erro e o lab não

```kotlin
import kotlin.random.Random

fun main() {
    val segredo = Random(2026).nextInt(1, 101)
    var palpite = 0
    var tentativas = 0
    while (palpite != segredo) {
        print("Seu palpite: ")
        palpite = readln().toInt()
        tentativas++
        when {
            palpite < segredo -> println("É maior!")
            palpite > segredo -> println("É menor!")
            else -> println("Acertou em $tentativas tentativas!")
        }
    }
}
```

- editor (código de saída 1):

```
Seu palpite: Exception in thread "main" java.lang.NumberFormatException: For input string: "abc"
	at java.base/java.lang.NumberFormatException.forInputString(NumberFormatException.java:67)
	at java.base/java.lang.Integer.parseInt(Integer.java:565)
	at java.base/java.lang.Integer.parseInt(Integer.java:662)
	at MainKt.main(main.kt:9)
	at MainKt.main(main.kt)
```
- lab, kotlinc + java (código de saída 1):

```
Seu palpite: Exception in thread "main" java.lang.NumberFormatException: For input string: "abc"
	at java.base/java.lang.NumberFormatException.forInputString(NumberFormatException.java:67)
	at java.base/java.lang.Integer.parseInt(Integer.java:565)
	at java.base/java.lang.Integer.parseInt(Integer.java:662)
	at MainKt.main(main.kt:9)
	at MainKt.main(main.kt)
```
<!-- /pagina:projeto-adivinhacao.html -->

<!-- pagina:projeto-calculadora.html -->
### projeto-calculadora.html (2026-12-02 22:22 UTC)

**caixa 5, código inicial (linha 599)** — o editor termina com erro e o lab não

```kotlin
fun main() {
    println("Calculadora da Ana (digite sair para terminar)")
    while (true) {
        print("Conta: ")
        val linha = readln().trim()
        val partes = linha.split(" ")
        if (partes.size != 3) {
            println("Escreva assim: 8 * 2")
            continue
        }
        val a = partes[0].replace(',', '.').toDoubleOrNull()
        val operacao = partes[1]
        val b = partes[2].replace(',', '.').toDoubleOrNull()
        if (a == null || b == null) {
            println("Isso não é um número.")
            continue
        }
        val resultado = when (operacao) {
            "+" -> a + b
            "-" -> a - b
            "*" -> a * b
            "/" -> {
                if (b == 0.0) {
                    println("Não dá para dividir por zero.")
                    continue
                }
                a / b
            }
            else -> {
                println("Operação desconhecida: $operacao")
                continue
            }
        }
        println("= %.2f".format(resultado))
    }
}
```

- editor (código de saída 1):

```
Calculadora da Ana (digite sair para terminar)
Conta: = 16,00
Conta: = 3,33
Conta: Escreva assim: 8 * 2
Conta: Exception in thread "main" kotlin.io.ReadAfterEOFException: EOF has already been reached
	at kotlin.io.ConsoleKt.readln(Console.kt:152)
	at MainKt.main(main.kt:5)
	at MainKt.main(main.kt)
```
- lab, kotlinc + java (código de saída 1):

```
Calculadora da Ana (digite sair para terminar)
Conta: = 16,00
Conta: = 3,33
Conta: Escreva assim: 8 * 2
Conta: Exception in thread "main" kotlin.io.ReadAfterEOFException: EOF has already been reached
	at kotlin.io.ConsoleKt.readln(Console.kt:152)
	at MainKt.main(main.kt:5)
	at MainKt.main(main.kt)
```
<!-- /pagina:projeto-calculadora.html -->

<!-- pagina:extensoes.html -->
### extensoes.html (2026-12-02 22:26 UTC)

**caixa 2, código inicial (linha 221)** — saída diferente: + Olá, Bia! | + null | + Olá, Caio!; código de saída 1 no editor, 0 no lab; o editor termina com erro e o lab não

```kotlin
fun String.saudacao(): String = "Olá, $this!"

fun main() {
    val nomes: List<String?> = listOf("Bia", null, "Caio")
    for (n in nomes) {
        println(n?.saudacao())
    }
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 0):

```
Olá, Bia!
null
Olá, Caio!
```

**caixa 2, solução (linha 221)** — saída diferente: + Olá, Bia! | + Olá, cliente! | + Olá, Caio!; código de saída 1 no editor, 0 no lab; o editor termina com erro e o lab não

```kotlin
fun String?.saudacao(): String = "Olá, ${this ?: "cliente"}!"

fun main() {
    val nomes: List<String?> = listOf("Bia", null, "Caio")
    for (n in nomes) {
        println(n.saudacao())
    }
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 0):

```
Olá, Bia!
Olá, cliente!
Olá, Caio!
```
<!-- /pagina:extensoes.html -->

<!-- pagina:arrays.html -->
### arrays.html (2026-12-02 22:28 UTC)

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

<!-- pagina:vararg.html -->
### vararg.html (2026-12-02 22:29 UTC)

**caixa 2, código inicial (linha 276)** — erros de compilação diferentes: + main.kt:7:19: error: argument type mismatch: actual type is 'Array<String>', but 'String' was expected.; código de saída 0 no editor, 1 no lab; o lab termina com erro e o editor não

```kotlin
fun pedido(cliente: String, vararg itens: String) {
    println("Pedido de $cliente: ${itens.joinToString()}")
}

fun main() {
    val doDia = arrayOf("pão francês", "café")
    pedido("Bia", doDia)
}
```

- editor (código de saída 0):

```
Pedido de Bia: [Ljava.lang.String;@3b8e0ad5
```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:vararg.html -->
