# App DALS — desenho

Data: 2026-12-04 · Status: aguardando aprovação

## Intenção

Um app do DALS (Diretório Acadêmico Luiz Sobral, Medicina FMC) que une duas coisas:

1. **Jornal DALS** — é a primeira tela. Notícias e avisos do diretório, iguais para todos.
2. **Área do aluno** — onde o aluno de Medicina organiza a vida acadêmica: cronograma, aulas futuras e conteúdos, faltas, pontuação e a relação entre as matérias.

**Por quê (palavras do Lucas):** ser o lugar onde o aluno tem "tudo que um acadêmico de medicina precise", e onde ele fica sabendo do que o DALS está fazendo.

## Objetivos

- Abrir direto no jornal; a área do aluno fica a um toque de distância.
- O aluno monta o cronograma uma vez e vê as próximas aulas e seus conteúdos.
- Contar faltas por matéria e avisar quando estiver perto do limite.
- Registrar notas/pontos por matéria e mostrar a situação atual.
- Mostrar a ligação entre matérias (mesmo tema em disciplinas diferentes).
- Funcionar bem no celular.

## Não objetivos (por agora)

- Ligação com o sistema da faculdade (depende de a FMC liberar acesso).
- Leitura automática do PDF do cronograma (ainda não há PDF de exemplo).
- Contas, login e servidor próprio.
- Banco de questões (DALS Estudos) dentro do app: entra numa etapa posterior.

## Anti-objetivos (seria fracasso mesmo "funcionando")

- Mostrar dados inventados como se fossem oficiais. Disciplinas, limites de falta e médias de exemplo precisam aparecer rotulados como exemplo, seguindo o que já foi decidido no protótipo DALS Estudos.
- Dar trabalho demais pro aluno digitar: se cadastrar o cronograma for chato, ninguém usa.

## Restrições

- Os dados do aluno ficam só no aparelho dele (localStorage), sem servidor, como no protótipo atual.
- O cronograma da faculdade chega em PDF; ainda não há exemplo, então o formato é desconhecido.
- O jornal precisa de uma forma de o DALS publicar conteúdo para todos sem servidor próprio.

## Abordagens consideradas

- **A. Núcleo manual agora, PDF depois (escolhida).** O aluno cadastra tudo no app, com repetição semanal para poupar digitação. Importação de PDF entra quando houver exemplo. Rápido de validar.
- **B. Importação de PDF desde já.** Descartada: sem o arquivo real seria chute e provável retrabalho.
- **C. DALS publica o calendário oficial.** Descartada por ora: exige servidor e alguém mantendo o calendário.

*Escolha da A: minha, por falta de resposta explícita do Lucas; ele pode trocar.*

## Desenho

**Plataforma (minha escolha):** app web instalável no celular (PWA), sem loja de aplicativos. Aproveita o que já existe no protótipo DALS Estudos.

**Estrutura de telas**

```
[ Jornal ]  [ Área do aluno ]        <- navegação inferior

Jornal (início)
  - destaque do dia
  - lista de notícias/avisos, mais recentes primeiro
  - toque abre a matéria completa

Área do aluno
  - Hoje / Próximas aulas
  - Cronograma (semana; a visão de mês fica para uma próxima etapa, decisão tomada na execução)
  - Matérias (faltas, notas, conteúdos de cada uma)
  - Conexões entre matérias
```

**Jornal.** O conteúdo vem de um arquivo de notícias que o DALS atualiza e que o app lê ao abrir. Cada notícia tem título, data, resumo, texto e imagem opcional. *Como o DALS edita esse arquivo (painel simples ou direto no repositório) fica para decidir na hora de planejar.*

**Cronograma.** O aluno cadastra matérias (nome, limite de faltas) e aulas (data, horário, matéria, conteúdo). Aulas semanais se repetem por período. Mostra aulas passadas e futuras.

**Faltas.** Em cada aula passada o aluno marca presente ou falta. O app soma por matéria e mostra quanto resta do limite, com aviso de cor quando estiver perto.

**Pontuação.** O aluno lança avaliações com nota e peso; o app calcula a situação por matéria.

**Conexões entre matérias.** O aluno (ou o DALS, depois) marca temas em comum entre aulas; o app agrupa por tema e mostra onde ele aparece em outras matérias. *Primeira versão simples, por tags nos conteúdos.*

## Escolhas minhas (para você conferir)

- PWA em vez de app de loja.
- Dados só no aparelho, sem login.
- Jornal por arquivo de conteúdo, sem servidor.
- Conexões entre matérias por tags, na versão mais simples.
- Limites de falta e disciplinas começam vazios ou rotulados como exemplo; nada inventado como oficial.

## Em aberto, para o planejamento

- Quem publica o jornal e como (painel x arquivo).
- Estética: o projeto usa a skill Impeccable para design.
- Formato do PDF do cronograma, quando o Lucas tiver um exemplo.
- Aproveitar ou não o código do protótipo DALS Estudos como base.

## Deixado para quem for construir

Escolha de biblioteca, organização das pastas, estrutura exata dos dados e detalhes visuais.
