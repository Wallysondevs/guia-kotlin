enum class Cor { VERMELHO, VERDE, AZUL }

enum class Planeta(val massa: Double, val raio: Double) {
    MERCURIO(3.303e+23, 2.4397e6),
    TERRA(5.976e+24, 6.37814e6);

    fun gravidade() = 6.67300E-11 * massa / (raio * raio)
}

fun main() {
    println(Cor.VERDE)
    println(Cor.VERDE.name)
    println(Cor.VERDE.ordinal)
    println(Cor.entries)
    println(Cor.values().size)
    println(Cor.valueOf("AZUL"))
    for (c in Cor.entries) print("${c.name.lowercase()} ")
    println()
    val c = Cor.AZUL
    val msg = when (c) {
        Cor.VERMELHO -> "quente"
        Cor.VERDE -> "natureza"
        Cor.AZUL -> "céu"
    }
    println(msg)
    println(Planeta.TERRA.gravidade())
    println("%.2f".format(Planeta.TERRA.gravidade()))
    println(Cor.VERMELHO < Cor.AZUL)
    println(enumValueOf<Cor>("VERDE"))
}
