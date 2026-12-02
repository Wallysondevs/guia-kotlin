import java.io.File

fun main() {
    val texto = File("nao-existe.txt").readText()
    println(texto)
}
