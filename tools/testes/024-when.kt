fun descrever(x: Any): String = when (x) {
    1 -> "um"
    2, 3 -> "dois ou três"
    in 4..10 -> "entre 4 e 10"
    is String -> "texto de ${x.length} letras"
    else -> "outra coisa"
}

fun main() {
    println(descrever(1))
    println(descrever(3))
    println(descrever(7))
    println(descrever("Ana"))
    println(descrever(42))
    println(descrever(2.5))
    val temp = 28
    when {
        temp < 15 -> println("frio")
        temp < 25 -> println("agradável")
        else -> println("calor")
    }
    val dia = 6
    val nome = when (dia) {
        1 -> "domingo"
        7 -> "sábado"
        else -> "dia útil"
    }
    println(nome)
}
