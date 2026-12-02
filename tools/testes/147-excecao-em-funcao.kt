class Conta(var saldo: Double) {
    fun sacar(valor: Double) {
        if (valor > saldo) throw IllegalArgumentException("saldo insuficiente")
        saldo -= valor
    }
}

fun processar(c: Conta) {
    c.sacar(50.0)
    c.sacar(80.0)
}

fun main() {
    val c = Conta(100.0)
    processar(c)
}
