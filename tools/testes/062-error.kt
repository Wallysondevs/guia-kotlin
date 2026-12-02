fun buscar(id: Int): String {
    if (id < 0) error("id negativo: $id")
    return "item $id"
}

fun main() {
    println(buscar(1))
    println(buscar(-2))
}
