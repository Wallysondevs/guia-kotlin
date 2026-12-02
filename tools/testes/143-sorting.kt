data class Aluno(val nome: String, val turma: Char, val nota: Double)

fun main() {
    val alunos = listOf(
        Aluno("Caio", 'B', 7.5), Aluno("Ana", 'A', 9.0),
        Aluno("Bia", 'A', 7.5), Aluno("Davi", 'B', 9.0),
    )
    println(alunos.sortedWith(compareBy({ it.turma }, { it.nome })).map { it.nome })
    println(alunos.sortedWith(compareByDescending<Aluno> { it.nota }.thenBy { it.nome }).map { it.nome })
    println(alunos.sortedBy { it.nota }.map { it.nome })
    println(alunos.groupBy { it.turma }.mapValues { (_, l) -> l.map { it.nota }.average() })
    println(alunos.minBy { it.nota })
    println(listOf(3, 1, 2).sortedDescending().first())
    val m = mutableListOf(5, 2, 8)
    m.sort()
    println(m)
    m.sortDescending()
    println(m)
    println(listOf("banana", "Abacaxi", "uva").sorted())
    println(listOf("banana", "Abacaxi", "uva").sortedBy { it.lowercase() })
}
