fun main(args: Array<String>) {
    println(args.size)
    println(args.toList())
    for (a in args) println("arg: $a")
    if (args.isNotEmpty()) println(args[0].uppercase())
}
