fun sacar(saldo: Double, valor: Double): Double {
    require(valor > 0) { "valor inválido: $valor" }
    return saldo - valor
}

fun main() {
    println(sacar(100.0, 30.0))
    println(sacar(100.0, -5.0))
}
