sealed interface Forma
class Circulo(val r: Double) : Forma
class Quadrado(val l: Double) : Forma

fun area(f: Forma): Double = when (f) {
    is Circulo -> 3.14 * f.r * f.r
}

fun main() {
    println(area(Quadrado(2.0)))
}
