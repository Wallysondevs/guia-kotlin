@JvmInline
value class Cpf(val numero: String) {
    init { require(numero.length == 11) { "CPF precisa de 11 dígitos" } }
}

typealias Tabela = Map<String, List<Int>>

fun main() {
    val c = Cpf("12345678901")
    println(c)
    println(c.numero)
    val t: Tabela = mapOf("a" to listOf(1, 2))
    println(t)
    val ruim = runCatching { Cpf("123") }
    println(ruim.exceptionOrNull()?.message)
}
