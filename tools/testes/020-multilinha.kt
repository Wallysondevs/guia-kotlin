fun main() {
    val texto = """
        Lista de compras:
          - pão
          - leite
    """.trimIndent()
    println(texto)
    val outro = """
        |Primeira
        |Segunda
    """.trimMargin()
    println(outro)
    val preco = 10
    println("""O preço é $preco e o símbolo \n fica cru""")
    println("""custa ${'$'}5""")
}
