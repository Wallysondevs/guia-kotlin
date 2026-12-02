class Config {
    val dados: String by lazy {
        println("carregando...")
        "dados prontos"
    }
}

fun main() {
    val c = Config()
    println("antes")
    println(c.dados)
    println(c.dados)
    val x by lazy { 21 * 2 }
    println(x)
    lateinit var nome: String
    nome = "Ana"
    println(nome)
}
