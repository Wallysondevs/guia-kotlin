fun main() {
    val c = Conta("Ana", 100.0)
    c.depositar(50.0)
    println(c)
    println(formatar(c.saldo))
}
