enum class Cor { VERMELHO, VERDE, AZUL }

fun main() {
    val c = Cor.AZUL
    val nome = when (c) {
        Cor.VERMELHO -> "vermelho"
        Cor.VERDE -> "verde"
    }
    println(nome)
}
