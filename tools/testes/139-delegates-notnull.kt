import kotlin.properties.Delegates

class Config {
    var porta: Int by Delegates.notNull()
}

fun main() {
    val c = Config()
    println("vou ler")
    println(c.porta)
}
