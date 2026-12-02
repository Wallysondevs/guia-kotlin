fun main() {
    val texto = "Ana tem 30 anos e Bia tem 25"
    val re = Regex("\\d+")
    println(re.findAll(texto).map { it.value }.toList())
    println(re.find(texto)?.value)
    println(texto.replace(re, "#"))
    println("2026-12-02".matches(Regex("\\d{4}-\\d{2}-\\d{2}")))
    println("a1b2c3".split(Regex("\\d")))
    val (dia, mes) = Regex("(\\d+)/(\\d+)").find("hoje é 02/12")!!.destructured
    println("$dia de $mes")
    println("Olá Mundo".contains(Regex("[A-Z]o")))
    println("x".toRegex())
}
