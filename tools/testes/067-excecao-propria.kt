class SaldoInsuficienteException(val falta: Double) : Exception("faltam R$ $falta")

fun sacar(saldo: Double, valor: Double): Double {
    if (valor > saldo) throw SaldoInsuficienteException(valor - saldo)
    return saldo - valor
}

fun main() {
    try {
        sacar(10.0, 25.0)
    } catch (e: SaldoInsuficienteException) {
        println("Erro: ${e.message} (${e.falta})")
    }
    sacar(5.0, 8.0)
}
