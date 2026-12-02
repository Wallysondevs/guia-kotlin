fun main() {
    var contador = 1
    while (contador <= 3) {
        println("contador = $contador")
        contador++
    }
    var saldo = 0
    var meses = 0
    while (saldo < 1000) {
        saldo += 150
        meses++
    }
    println("$meses meses, saldo $saldo")
    var n = 0
    do {
        println("rodou com n = $n")
        n++
    } while (n < 0)
    var i = 10
    while (i > 0) i -= 3
    println(i)
}
