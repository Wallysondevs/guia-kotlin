# Diferenças: editor do guia (motor do guia) × Kotlin do lab

Mantido pelo `tools/testar-missoes.js --nativo`. O editor roda o **Kotlin do guia**: um tradutor de
Kotlin para JavaScript (`assets/kotlin/`) que imita o `kotlinc main.kt -include-runtime -d main.jar`
`&& java -jar main.jar` do **Kotlin 2.5.0 + Temurin 25** do laboratório. O testador roda o código
inicial e a solução de cada caixa nos dois, com o mesmo stdin e os mesmos argumentos, e compara a
saída do programa (stdout + stderr do `java`), o código de saída e, quando não compila, os
cabeçalhos das mensagens do `kotlinc` (`main.kt:L:C: error: …`).

## Diferenças conhecidas (esperadas)
Estão na §4 do `CONTRIBUINDO.md`: `Random` sem semente, data e hora, `hashCode` padrão
(`Pessoa@1b6d3586`), ordem do `HashMap`, tempo medido, profundidade da pilha, as linhas internas
do stack trace e as partes do Kotlin que o editor não tem.
Uma diferença que **não** está lá é um achado: avise o agente do motor.

## Diferenças encontradas
<!-- AUTO: cada página tem a sua seção, reescrita a cada --nativo. Página sem diferença não aparece. -->
