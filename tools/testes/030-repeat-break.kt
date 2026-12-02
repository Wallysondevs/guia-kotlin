fun main() {
    repeat(3) { println("Olá $it") }
    for (i in 1..10) {
        if (i % 2 == 0) continue
        if (i > 7) break
        print("$i ")
    }
    println()
    var soma = 0
    for (n in 1..100) {
        soma += n
        if (soma > 50) {
            println("passou de 50 no $n: $soma")
            break
        }
    }
}
