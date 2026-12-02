interface Forma {
    fun area(): Double
}

class Quadrado(val lado: Double) : Forma

fun main() {
    println(Quadrado(2.0).lado)
}
