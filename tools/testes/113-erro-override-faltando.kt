open class Animal {
    open fun som() = "..."
}

class Gato : Animal() {
    fun som() = "miau"
}

fun main() {
    println(Gato().som())
}
