import kotlinx.coroutines.*

fun main() = runBlocking {
    println("1 início")
    val j = launch {
        println("3 dentro do launch")
        yield()
        println("5 depois do yield")
    }
    println("2 depois do launch")
    yield()
    println("4 main de volta")
    j.join()
    val d = async { 6 }
    println("${d.await()} resultado")
    repeat(3) { i -> launch { delay((3 - i) * 10L); println("tarefa $i") } }
}
