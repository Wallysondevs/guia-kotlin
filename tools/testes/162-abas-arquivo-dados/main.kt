import java.io.File

fun main() {
    val linhas = File("precos.txt").readLines()
    var total = 0.0
    for (l in linhas) {
        val (nome, preco) = l.split(";")
        println("$nome custa $preco")
        total += preco.toDouble()
    }
    println("Total: $total")
    File("saida.txt").writeText("total=$total\n")
    println(File("saida.txt").readText().trim())
}
