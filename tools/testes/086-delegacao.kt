import kotlin.properties.Delegates

interface Som { fun tocar(): String }
class Piano : Som { override fun tocar() = "plim" }
class Banda(s: Som) : Som by s

class Termometro {
    var temp: Int by Delegates.observable(20) { _, antigo, novo ->
        println("mudou de $antigo para $novo")
    }
    var positivo: Int by Delegates.vetoable(0) { _, _, novo -> novo >= 0 }
}

fun main() {
    println(Banda(Piano()).tocar())
    val t = Termometro()
    t.temp = 25
    t.temp = 18
    t.positivo = 5
    t.positivo = -3
    println(t.positivo)
    val mapa = mapOf("nome" to "Ana", "idade" to 30)
    val nome: String by mapa
    println(nome)
}
