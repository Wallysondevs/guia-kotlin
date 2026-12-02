import java.io.File

fun main() {
    val f = File("notas.txt")
    f.writeText("Ana;9.5\n")
    f.appendText("Bia;7.0\n")
    println(f.exists())
    println(f.readText())
    println(f.readLines())
    f.forEachLine { println("linha: $it") }
    println(f.length())
    println(f.name)
    println(f.extension)
    File("vazio.txt").writeText("")
    println(File("vazio.txt").readLines())
    println(f.delete())
    println(f.exists())
    println(File("outro.txt").exists())
}
