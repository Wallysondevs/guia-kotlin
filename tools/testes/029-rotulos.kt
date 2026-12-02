fun main() {
    fora@ for (i in 1..3) {
        for (j in 1..3) {
            if (j == 2) continue@fora
            if (i == 3) break@fora
            println("i=$i j=$j")
        }
    }
    listOf(1, 2, 3, 4).forEach {
        if (it == 3) return@forEach
        println("item $it")
    }
    run loop@{
        listOf(1, 2, 3).forEach {
            if (it == 2) return@loop
            println("antes do 2: $it")
        }
    }
    println("fim")
}
