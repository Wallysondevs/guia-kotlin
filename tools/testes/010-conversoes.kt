import kotlin.math.roundToInt

fun main() {
    println("42".toInt() + 1)
    println("3.5".toDouble() * 2)
    println(3.99.toInt())
    println((-3.99).toInt())
    println(3.5.roundToInt())
    println(2.5.roundToInt())
    println((-2.5).roundToInt())
    println(300.toByte())
    println(70000.toShort())
    println(3_000_000_000L.toInt())
    println("abc".toIntOrNull())
    println("12".toIntOrNull())
    println(42.toString() + 1)
    println(65.toChar())
    println(7.toDouble())
    println("1e3".toDouble())
    println(" 5".trim().toInt())
}
