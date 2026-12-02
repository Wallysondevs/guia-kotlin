class Conta(val titular: String, saldoInicial: Double = 0.0) {
    var saldo = saldoInicial
        private set

    init {
        println("Conta de $titular criada")
    }

    fun depositar(valor: Double) {
        saldo += valor
    }

    override fun toString() = "Conta($titular, saldo=$saldo)"
}

fun main() {
    val c = Conta("Ana", 100.0)
    c.depositar(50.5)
    println(c.saldo)
    println(c)
    val d = Conta("Bia")
    println(d.saldo)
    println(c.titular)
}
