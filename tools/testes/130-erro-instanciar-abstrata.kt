abstract class Forma {
    abstract fun area(): Double
}

fun main() {
    val f = Forma()
    println(f.area())
}
