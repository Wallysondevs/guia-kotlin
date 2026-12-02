fun main() {
    val ok = runCatching { "42".toInt() }
    val falha = runCatching { "x".toInt() }
    println(ok)
    println(falha)
    println(ok.getOrNull())
    println(falha.getOrNull())
    println(falha.getOrElse { -1 })
    println(falha.isFailure)
    println(falha.exceptionOrNull()?.message)
    ok.onSuccess { println("deu certo: $it") }
    falha.onFailure { println("falhou: ${it::class.simpleName}") }
    println(ok.map { it * 2 })
    println(falha.recover { 0 })
    println(Result.success(1))
}
