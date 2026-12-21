# Gestor de Recursos

## Visão Geral {: #overview }

O **Gestor de Recursos** permite carregar, organizar e gerir todos os ficheiros multimédia das suas corridas, incluindo ficheiros de áudio, imagens personalizadas, conjuntos de imagens e esquemas de rotação no Race Coordinator AI.

Os recursos são ficheiros personalizáveis que tornam as corridas únicas:

- **Ficheiros de som:** Avisos de áudio personalizados, sinais de partida, buzinas de meta e comentários.
- **Conjuntos de áudio:** Recursos de áudio unificados cujas entradas (clipes ou frases TTS) são parametrizadas por variáveis de acionamento como segundos restantes/decorridos, voltas ou percentagem de combustível (`%`).
- **Imagens:** Gráficos de carros, avatares de pilotos, bandeiras personalizadas, logótipos e fundos. O RC AI inclui bandeiras a ondular e três conjuntos adicionais de luzes de partida (**Neon**, **Panel**, **Dial**). Escolha-os para cada corrida no editor de corridas, na secção de imagens.
- **Conjuntos de imagens:** Recursos visuais multifotograma unificados (como medidores de combustível) parametrizados de `0%` a `100%`.
- **Conjuntos de rotações personalizadas:** Esquemas de rotação parametrizados por número de pilotos e sequências de mangas.

---

## O que é um conjunto de recursos (Asset Set)? {: #asset-sets }

Um **conjunto de recursos (Asset Set)** agrupa elementos relacionados (clipes de áudio, avisos TTS, imagens ou tabelas de rotação) num **recurso único**. Cada item é **parametrizado** por variáveis de execução (segundos, voltas, `%` combustível, modo ou número de pilotos). Atribui esse conjunto único na corrida, piloto ou layout, e o RC AI escolhe automaticamente o item certo durante a corrida:

*   **Temporizador (`Conjunto de áudio`):**
    *   **Contagem (`Default Countdown`):** Parametriza 6 clipes (`5`–`0`s, `Restante`) reproduzidos em sequência até ao sinal verde.
    *   **Segundos restantes (`Default Seconds Left`):** Parametriza marcas (`300`–`5`s) em modo `Restante` ou `Decorrido` acionadas pelo cronómetro.
*   **Combustível (`Conjunto de imagens` e `Conjunto de áudio`):**
    *   **Medidor (`Default Fuel Gauge`):** Parametriza 11 imagens (`100%`–`0%`). Calcula `combustível / capacidade × 100` e mostra `0%` ou o fotograma mais próximo.
    *   **Alertas (`Default Fuel Level`):** Parametriza avisos aos `100%` (Cheio), `10%` (Baixo) e `0%` (Vazio) num único campo do piloto.
*   **Rotações personalizadas:** Parametrizadas por **número de pilotos** para selecionar a grelha correta.

### Orientação {: #section-menu }

A coluna da esquerda contém, de cima para baixo:

- A lista **Biblioteca**: **Todos**, **Imagens**, **Conjuntos de imagens**, **Sons**, **Conjuntos de áudio** e **Conjuntos de rotações personalizadas**, cada um com a sua contagem. Clique num deles para mostrar apenas esse tipo. Tal como as listas de itens guardados nos editores, recolhe-se numa linha.
- O espaço ocupado na base de dados ativa, por tipo de recurso.
- A zona de carregamento e os botões **Novo conjunto de imagens**, **Novo conjunto de áudio** e **Novo conjunto de rotações personalizadas**.

Os recursos do tipo escolhido aparecem à direita, sob uma faixa com o nome do tipo e quantos recursos contém.

---

## Adicionar Recursos {: #adding-assets }

A parte de baixo da coluna da esquerda disponibiliza quatro controlos para adicionar novos recursos à biblioteca, individualmente ou em lote:

1. **Zona de carregamento (Drop Zone):** Arraste e solte ficheiros diretamente na área tracejada ou clique para abrir o explorador de ficheiros. Pode carregar vários ficheiros em simultâneo.
   - Formatos de imagem suportados: `.png`, `.jpg`, `.jpeg`, `.svg`, `.gif`, `.webp`.
   - Formatos de áudio suportados: `.wav`, `.mp3`, `.ogg`.
2. **Novo conjunto de imagens:** Abre o Editor de conjuntos de imagens para combinar várias imagens em animações e medidores visuais de estado.
3. **Novo conjunto de áudio:** Abre o Editor de conjuntos de áudio para programar sequências de sons acionadas por temporizadores, voltas restantes ou combustível.
4. **Novo conjunto de rotações personalizadas:** Abre o Editor de rotação para desenhar esquemas especializados de alternância de pistas.

---

## Biblioteca de Recursos & Ações {: #asset-library }

A biblioteca à direita apresenta os recursos visuais e sonoros armazenados na sua base de dados.

Ao passar o cursor sobre qualquer cartão de recurso são reveladas ações rápidas:
- **Reprodução de áudio:** Clique no botão de reprodução nos cartões de som para ouvir o áudio imediatamente sem abrir nenhum editor.
- **Pré-visualização de imagem:** Apresenta a imagem em resolução total e detalha cada fotograma dos conjuntos de imagens.
- **Renomear diretamente:** Clique no nome para renomear rapidamente o recurso na própria grelha.
- **Eliminar recurso:** Clique no ícone do caixote do lixo para remover ficheiros desnecessários da base de dados.

Também pode clicar nos recursos para os selecionar. Com elementos selecionados, a barra de ferramentas superior oferece ações para edição e eliminação em lote.

---

## Filtros e Opções de Visualização {: #filter-tabs }

O Gestor de Recursos disponibiliza estas ferramentas para encontrar e organizar os seus ficheiros com facilidade:

- **Lista Biblioteca (coluna da esquerda):** Filtre a biblioteca por tipo de recurso (a sua escolha é gravada e restaurada automaticamente ao voltar ao Gestor de Recursos). Cada entrada mostra quantos recursos desse tipo tem:
  - **Todos:** Apresenta todos os ficheiros armazenados na base de dados.
  - **Imagens:** Ficheiros de imagem estáticos (`.png`, `.jpg`, `.svg`, etc.).
  - **Conjuntos de imagens:** Animações e medidores formados por várias imagens.
  - **Sons:** Ficheiros de som individuais (`.wav`, `.mp3`, `.ogg`).
  - **Conjuntos de áudio:** Coleções sonoras vinculadas a valores numéricos.
  - **Conjuntos de rotações personalizadas:** Esquemas de rotação de pistas das mangas.
- **Modos de visualização (topo da biblioteca):** Alterne entre **Vista de lista**, **Miniaturas pequenas**, **Miniaturas médias** e **Miniaturas grandes**.
- **Filtrar por nome (topo da biblioteca):** Campo de pesquisa em tempo real que filtra instantaneamente a lista à medida que escreve.

---

## Conjuntos de imagens e mapeamento percentual {: #image-sets }

Um **Conjunto de imagens** reúne vários fotogramas num único recurso onde cada imagem é parametrizada com uma **Percentagem (`0%`–`100%`)**:

*   **Seleção dinâmica:** Quando atribuído ao **Medidor de Combustível**, o Race Coordinator AI converte o estado atual em percentagem (`combustível / capacidade × 100`) e apresenta `0%` quando vazio ou o valor mais próximo.
*   **Recalcular percentagens (`sync`):** Arraste várias imagens para o Editor de conjuntos de imagens e clique em recalcular para ordenar ficheiros numerados e calcular automaticamente `0%`–`100%`.

---

## Conjuntos de áudio e valores de acionamento {: #audio-sets }

Um **Conjunto de áudio** permite programar sons ou mensagens de voz associadas a marcos concretos da corrida:

*   **Tempo em segundos:** Utilizado nos temas para contagens decrescentes e avisos de tempo restante da manga.
*   **Número de voltas:** Utilizado nos temas para anunciar as voltas restantes do líder da corrida.
*   **Percentagem de combustível (%):** Utilizado nas opções de piloto para alertas de reserva e abastecimento concluído.

### Modos duplos: Restante vs. Decorrido

Cada entrada pode ser configurada com um modo específico:
*   **Restante (Contagem decrescente):** É acionado à medida que a corrida se aproxima do final ou do zero.
*   **Decorrido (Contagem progressiva):** É acionado à medida que a corrida avança desde a partida.

---

## Utilização de recursos na aplicação

Assim que forem carregados ou criados, os seus ficheiros ficam imediatamente disponíveis em todos os módulos:

- Selecione efeitos sonoros no [Editor de Corridas](race-editor.pt.md#media-audio) para voltas rápidas e fanfarras de final de corrida.
- Associe imagens no [Editor de Pilotos](driver-editor.pt.md) para carros e avatares.
- Configure indicadores visuais no [Editor de Layout](layout-editor.pt.md).
- Associe conjuntos de rotações personalizadas no [Editor de Corridas](race-editor.pt.md).
