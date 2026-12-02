fun main() {
    print("Nome: ")
    val nome = readln()
    print("Idade: ")
    val idade = readln().toInt()
    println("$nome tem $idade anos")
    val resto = readlnOrNull()
    println("resto = $resto")
}
