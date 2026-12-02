class Conta(val titular: String, var saldo: Double) {
    fun depositar(v: Double) {
        saldo += v
    }

    override fun toString() = "Conta de $titular: ${formatar(saldo)}"
}
