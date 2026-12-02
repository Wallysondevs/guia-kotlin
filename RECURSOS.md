# Regras de recursos para os agentes (leia antes de começar)

**Todo o trabalho pesado roda na VPS, nunca no notebook.** O notebook do dono do projeto tem só 16 GB e já caiu por falta de memória com 20 agentes compilando nele. Ele pediu: "o guia deve ser feito lá dentro, não aqui".

| Onde | O que fica lá |
|---|---|
| **VPS** (Ubuntu 26.04, 8 núcleos, 31 GB; roda também outros serviços do dono) | O guia **de verdade**: `~/guia-kotlin` (git), o laboratório `~/guia-kotlin-lab/lab` (Temurin 25 + Kotlin 2.5.0 + Gradle 9.9.3) e o Node 24. |
| **Notebook** | Só o seu rascunho (`~/rascunho/kotlin/SCRATCH/SEU-NOME/`) e modelos para **ler**: `~/guia-dart/` (o guia irmão, mesma estrutura). |

## Os comandos (rodam no notebook, o trabalho acontece na VPS)
| Comando | O que faz |
|---|---|
| `~/rascunho/kotlin/bin/vps 'comando'` | Roda um comando na VPS, dentro de `~/guia-kotlin`. Ex.: `~/rascunho/kotlin/bin/vps 'git log --oneline \| head'` |
| `~/rascunho/kotlin/bin/lab -n SEU-NOME -i < cmds.txt` | Laboratório da Ana, transcrição (o stdin passa pelo ssh). |
| `~/rascunho/kotlin/bin/lab -n SEU-NOME -t < cmds.txt` | Laboratório com terminal de verdade (programas que leem o teclado); já mostra a tela final. |
| `~/rascunho/kotlin/bin/lab -n SEU-NOME -- kotlinc -version` | Um comando só. |
| `~/rascunho/kotlin/bin/enviar ~/rascunho/kotlin/SCRATCH/SEU-NOME/pagina.html` | Copia a página para `~/guia-kotlin/` na VPS. |
| `~/rascunho/kotlin/bin/testar [--nativo] pagina.html` | Testador de missões na VPS (`timeout` incluso). Só existe depois que o agente de ferramentas entregar. |

O lab já limita a memória (3 GB por chamada) e a CPU de todos os autores juntos, mas cada `kotlinc` leva de 4 a 6 s e uns 500 MB: **junte vários exemplos num só arquivo de comandos** em vez de chamar o lab a cada exemplo.

## Fluxo de uma página
1. Escreva e edite a página **no rascunho**: `~/rascunho/kotlin/SCRATCH/SEU-NOME/pagina.html`, com as ferramentas de escrever arquivo.
2. Colha as saídas reais no lab da VPS e copie para a página.
3. Mande a página com `enviar` e teste com `testar` (quando existir).
4. Faça o commit **na VPS**, só dos seus arquivos:
   ```bash
   ~/rascunho/kotlin/bin/vps 'git add pagina.html && git commit -q -m "pagina: aula nova" -- pagina.html'
   ```
   - Faça um commit **a cada página pronta**. O dono desliga a máquina à noite e já faltou energia: o que não está commitado se perde.
   - Nunca use `git add -A`, `commit -a`, `stash`, `reset`, `checkout -- .`, `rebase` ou `push`.
   - Se der `index.lock`, espere 2 s e tente de novo.

## Regras
1. **No notebook, nada pesado:** nada de `node`, `java`, `kotlinc`, `gradle` nem Chromium. Lá, só ler, escrever no rascunho, usar `ssh`/`scp`, `grep` e `sed`.
2. **Na VPS:** um processo pesado por vez, por agente, e sempre com `timeout`. Nada de varrer o disco (`find /`, `du /`).
3. **Sem subagentes.**
4. **Nunca use `pkill` ou `killall`**, nem na VPS (lá rodam outros serviços do dono). Use `kill %1` ou `kill $!`.
5. **Lab com o seu nome:** `-n SEU-NOME`.
6. **Não edite arquivos dos outros:** `assets/`, `tools/`, `CONTRIBUINDO.md`, `RECURSOS.md` e as páginas de outros autores. Achou um problema? Anote no fim do seu relatório.
7. **Nunca mexa fora de `~/guia-kotlin`, `~/guia-kotlin-lab/homes/SEU-NOME` e `~/rascunho/kotlin/`** na VPS. Não instale nada no sistema da VPS.
8. **Nada da máquina real nas páginas:**
   - nenhum caminho de pasta, nome de máquina ou IP do notebook do dono ou da VPS (como o nome do servidor e os IPs);
   - nenhum nome real, fuso real, MAC ou IP real;
   - só a Ana: `/home/ana` e `notebook`.
