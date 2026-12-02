fun String.gritar() = uppercase() + "!"

val String.vogais: Int
    get() = count { it.lowercaseChar() in "aeiou" }

fun Int.ehPar() = this % 2 == 0

fun List<Int>.segundo(): Int? = getOrNull(1)

fun main() {
    println("olá".gritar())
    println("Kotlin".vogais)
    println(4.ehPar())
    println(7.ehPar())
    println(listOf(9, 8, 7).segundo())
    println(listOf(9).segundo())
}
