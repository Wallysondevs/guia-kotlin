class Caixa(var conteudo: String?)

fun main() {
    val c = Caixa("oi")
    if (c.conteudo != null) {
        println(c.conteudo.length)
    }
}
