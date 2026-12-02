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

<!-- pagina:introducao.html -->
### introducao.html (2026-12-02 18:12 UTC)

**caixa 2, código inicial (linha 316)** — erros de compilação diferentes: + main.kt:2:25: error: initializer type mismatch: expected 'Int', actual 'String'. | - main.kt:2:27: error: initializer type mismatch: expected 'Int', actual 'String'.

```kotlin
fun main() {
    val quantidade: Int = "três"
    println("Quantidade: $quantidade")
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:introducao.html -->

<!-- pagina:kotlin-jvm.html -->
### kotlin-jvm.html (2026-12-02 18:12 UTC)

**caixa 2, solução (linha 464)** — saída diferente: + Notas: 7 e 9 | + Maior nota: 9; código de saída 1 no editor, 0 no lab; o editor termina com erro e o lab não

```kotlin
fun main() {
    val nota1 = 7
    val nota2 = 9
    println("Notas: $nota1 e $nota2")
    println("Maior nota: " + Math.max(nota1, nota2))
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 0):

```
Notas: 7 e 9
Maior nota: 9
```
<!-- /pagina:kotlin-jvm.html -->

<!-- pagina:sintaxe.html -->
### sintaxe.html (2026-12-02 18:13 UTC)

**caixa 1, código inicial (linha 110)** — erros de compilação diferentes: + main.kt:2:28: error: unresolved reference 'println' on receiver of type 'Unit'.

```kotlin
fun main() {
    println("Pão francês") println("Café")
}
```

- editor (código de saída 1):

```
Pão francês
Erro interno do editor do guia (não é do seu programa): o editor ainda não conhece 'println' em kotlin.Unit
```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:sintaxe.html -->

<!-- pagina:comentarios.html -->
### comentarios.html (2026-12-02 18:13 UTC)

**caixa 2, código inicial (linha 410)** — erros de compilação diferentes: + main.kt:2:24: error: syntax error: Expecting '}'. | + main.kt:8:1: error: syntax error: Unclosed comment. | - main.kt:3:5: error: unclosed comment.

```kotlin
fun main() {
    println("Cardápio")
    /* Os doces só saem à tarde:
    println("Sonho")
    println("Bolo de cenoura")
    println("Pão francês")
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:comentarios.html -->

<!-- pagina:tipos.html -->
### tipos.html (2026-12-02 18:13 UTC)

**caixa 1, código inicial (linha 176)** — saída diferente: + Int | - Erro interno do editor do guia (não é do seu programa): $R.kclassDe is not a function; código de saída 1 no editor, 0 no lab; o editor termina com erro e o lab não

```kotlin
fun main() {
    val quantidade = 12
    println(quantidade)
    println(quantidade::class.simpleName)
}
```

- editor (código de saída 1):

```
12
Erro interno do editor do guia (não é do seu programa): $R.kclassDe is not a function
```
- lab, kotlinc + java (código de saída 0):

```
12
Int
```

**caixa 1, solução (linha 176)** — saída diferente: + Long | - Erro interno do editor do guia (não é do seu programa): $R.kclassDe is not a function; código de saída 1 no editor, 0 no lab; o editor termina com erro e o lab não

```kotlin
fun main() {
    val quantidade: Long = 12
    println(quantidade)
    println(quantidade::class.simpleName)
}
```

- editor (código de saída 1):

```
12
Erro interno do editor do guia (não é do seu programa): $R.kclassDe is not a function
```
- lab, kotlinc + java (código de saída 0):

```
12
Long
```

**caixa 2, código inicial (linha 426)** — erros de compilação diferentes: + main.kt:3:20: error: initializer type mismatch: expected 'Int', actual 'Double'. | + main.kt:4:28: error: initializer type mismatch: expected 'String', actual 'Int'. | + main.kt:5:29: error: initial

```kotlin
fun main() {
    val nome: String = "Pão de queijo"
    val preco: Int = 4.5
    val quantidade: String = 12
    val fresquinho: Boolean = "sim"
    println(nome)
    println(preco)
    println(quantidade)
    println(fresquinho)
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:tipos.html -->

<!-- pagina:nomes-variaveis.html -->
### nomes-variaveis.html (2026-12-02 18:13 UTC)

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
### strings.html (2026-12-02 18:14 UTC)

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

<!-- pagina:null-safety.html -->
### null-safety.html (2026-12-02 18:15 UTC)

**caixa 1, código inicial (linha 169)** — erros de compilação diferentes: + main.kt:2:28: error: null cannot be a value of a non-null type 'String'.; código de saída 0 no editor, 1 no lab; o lab termina com erro e o editor não

```kotlin
fun main() {
    val telefone: String = null
    println("Cliente: Bia")
    println("Telefone: $telefone")
}
```

- editor (código de saída 0):

```
Cliente: Bia
Telefone: null
```
- lab, kotlinc + java (código de saída 1):

```

```

**caixa 2, solução (linha 258)** — erros de compilação diferentes: + main.kt:8:12: error: null cannot be a value of a non-null type 'String'.; código de saída 0 no editor, 1 no lab; o lab termina com erro e o editor não

```kotlin
fun saudar(nome: String) {
    println("Olá, $nome!")
}

fun main() {
    saudar("Ana")
    saudar("Bia")
    saudar(null)
}
```

- editor (código de saída 0):

```
Olá, Ana!
Olá, Bia!
Olá, null!
```
- lab, kotlinc + java (código de saída 1):

```

```

**caixa 3, código inicial (linha 442)** — erros de compilação diferentes: + main.kt:4:37: error: unsafe operator call on receiver of nullable type 'Double?'. Consider using a safe call '?.' or non-null asserted call '!!.'. | - main.kt:4:37: error: operator call corresponds 

```kotlin
fun main() {
    val precos = mapOf("pão" to 0.75, "café" to 4.5)
    val preco = precos["bolo"]
    println("Dois bolos: R$ ${preco * 2}")
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:null-safety.html -->

<!-- pagina:tipos-anulaveis.html -->
### tipos-anulaveis.html (2026-12-02 18:15 UTC)

**caixa 1, código inicial (linha 108)** — erros de compilação diferentes: + main.kt:4:16: error: null cannot be a value of a non-null type 'String'.; código de saída 0 no editor, 1 no lab; o lab termina com erro e o editor não

```kotlin
fun main() {
    var telefone = "99999-1234"
    println("Telefone: $telefone")
    telefone = null
    println("Telefone: $telefone")
}
```

- editor (código de saída 0):

```
Telefone: 99999-1234
Telefone: null
```
- lab, kotlinc + java (código de saída 1):

```

```

**caixa 2, código inicial (linha 227)** — erros de compilação diferentes: + main.kt:3:37: error: unsafe call on receiver of nullable type 'String?'. Consider using a safe call '?.' or non-null asserted call '!!.'. | - main.kt:3:37: error: only safe (?.) or non-null asserted

```kotlin
fun main() {
    val apelido: String? = "Bibi"
    println("O apelido tem ${apelido.length} letras.")
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 1):

```

```

**caixa 3, código inicial (linha 541)** — erros de compilação diferentes: + main.kt:3:12: error: null cannot be a value of a non-null type 'String'.

```kotlin
fun telefoneDa(cliente: String): String {
    if (cliente == "Ana") return "99999-1234"
    return null
}

fun main() {
    val telefone = telefoneDa("Bia")
    println("Ligar para ${telefone.uppercase()}")
}
```

- editor (código de saída 1):

```
Erro interno do editor do guia (não é do seu programa): o editor ainda não conhece 'uppercase' em Null
```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:tipos-anulaveis.html -->

<!-- pagina:chamada-segura.html -->
### chamada-segura.html (2026-12-02 18:15 UTC)

**caixa 1, código inicial (linha 97)** — erros de compilação diferentes: + main.kt:3:20: error: unsafe call on receiver of nullable type 'String?'. Consider using a safe call '?.' or non-null asserted call '!!.'. | - main.kt:3:20: error: only safe (?.) or non-null asserted

```kotlin
fun main() {
    val apelido: String? = null
    println(apelido.length)
}
```

- editor (código de saída 1):

```

```
- lab, kotlinc + java (código de saída 1):

```

```
<!-- /pagina:chamada-segura.html -->

<!-- pagina:readln.html -->
### readln.html (2026-12-02 18:15 UTC)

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
