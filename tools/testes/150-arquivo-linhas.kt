import java.io.File

fun main() {
    val arq = File("compras.txt")
    arq.bufferedWriter().use { w ->
        w.write("pão;2\n")
        w.write("leite;1\n")
        w.write("ovos;12\n")
    }
    val itens = arq.readLines().map { it.split(";") }.associate { it[0] to it[1].toInt() }
    println(itens)
    arq.useLines { linhas -> println(linhas.count()) }
    println(arq.readText().length)
    File("pasta").mkdir()
    File("pasta/a.txt").writeText("A")
    println(File("pasta/a.txt").readText())
    println(File("pasta").isDirectory)
    println(File("frutas.txt").exists())
    arq.printWriter().use { it.println("novo") }
    println(arq.readText())
}
