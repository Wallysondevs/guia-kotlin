fun tamanho(s: String?): Int = s?.length ?: 0

fun main() {
    var nome: String? = "Ana"
    println(nome?.length)
    nome = null
    println(nome?.length)
    println(nome ?: "sem nome")
    println(tamanho("Kotlin"))
    println(tamanho(null))
    val texto: String? = "oi"
    if (texto != null) println(texto.uppercase())
    texto?.let { println("let: $it") }
    val x: Any = "abc"
    if (x is String) println(x.length)
    val n: Int? = "12".toIntOrNull()
    println(n?.plus(1))
    val lista = listOf(1, null, 3)
    println(lista.filterNotNull())
    println(null.toString())
    println((x as? Int) ?: -1)
}
