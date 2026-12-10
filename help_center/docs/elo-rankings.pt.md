# Classificação ELO de Pilotos

O Race Coordinator AI acompanha a pontuação de habilidade de cada piloto e equipa usando um **sistema de classificação ELO**. Abra a janela **Classificação ELO** na página Dia de Corrida em **Janelas → Classificação ELO** (ou através de um botão de ação personalizado) para consultar o ranking global, ver o que está em jogo na corrida atual e acompanhar as atualizações em tempo real conforme os pilotos terminam.

As corridas de demonstração e as reais têm cada uma a sua própria classificação. Durante uma corrida de demonstração você vê a **classificação de demonstração**, sob um aviso listrado **Dados de demonstração**, para experimentar o ELO sem mexer na sua classificação real. **Ordenar por classificação** na configuração do dia de corrida, o Club Sync e o site de classificações usam sempre só a classificação real. Durante uma corrida com **Usar para o ranking de pilotos** desligado, um aviso no topo indica que essa corrida não muda nenhuma pontuação: você vê as possíveis alterações como pré-visualização.

---

## Cartões de resumo

No topo da janela, quatro cartões fornecem um resumo imediato:

- **Líder ELO**: Mostra o piloto ou equipa com a pontuação ELO mais alta da tabela (incluindo projeções ao vivo durante a corrida).
- **Progresso da corrida**: Indica quantos participantes da corrida atual já concluíram todas as suas mangas programadas (ex.: `2 / 6 Terminaram`).
- **Maior subida**: Destaca o participante que está a ganhar mais pontos ELO com base na classificação atual.
- **Sistema ELO**: Apresenta os parâmetros ativos (`K=32 · Início 1500`).

---

## Filtros e controlos de duelos

- **Separadores de ELO geral e da corrida**: Com uma corrida carregada existem quatro separadores:
  - **Geral: Todos os pilotos**: ELO global calculado sobre todas as corridas pontuáveis para todos os pilotos e equipas.
  - **Geral: Corrida atual**: ELO global filtrado apenas para os participantes da corrida em curso.
  - **Esta corrida: Todos os pilotos**: ELO individual da corrida calculado exclusivamente a partir de execuções anteriores da mesma corrida (a partir de `1500`) com projeções ao vivo.
  - **Esta corrida: Corrida atual**: ELO individual da corrida filtrado apenas para os participantes da corrida atual.
- **Expandir todos os duelos**: Expande ou recolhe os duelos diretos de todos os participantes da corrida atual. Também pode clicar em qualquer linha participante.
- **Corrida sem pontuação**: Se **Usar para o ranking de pilotos** estiver desligado (predefinição para Practice), é exibido um aviso. **Ganho / Perda** e **Prob. vitória** continuam visíveis como pré-visualização, enquanto **Variação na corrida** permanece `0.0`.

---

## Colunas da tabela

Clique em qualquer cabeçalho para ordenar de forma ascendente ou descendente:

| Coluna | Valor principal | Subtexto / Etiquetas |
| :--- | :--- | :--- |
| **Pos.** | Posição ELO global (`#1`, `#2`, …) | **`▲N` / `▼N`** mostra quantas posições globais ganhou ou perdeu face ao início da corrida. |
| **Piloto** | Nome do piloto ou equipa | **`EQUIPA`** para equipas; **`PROV`** se provisório (`< 5` corridas válidas); estado **`Na corrida`**, **`Em corrida (mangas/total)`** ou **`Terminou`**. |
| **Pontuação ELO** | ELO ao vivo (`1512.3`) | **`Pré-corrida → Ao vivo`** (`1521.8 → 1512.3`) durante uma corrida válida. |
| **Variação na corrida** | Alteração ELO ao vivo (`+3.3`, `-9.5`) | **`Corrida #N`** indica a posição geral atual na corrida. |
| **Ganho / Perda** | Ganho máximo (1.º) / perda máxima (último) (`+14.8 / -17.2`) | **`Esp. #N`** é a posição esperada calculada a partir das probabilidades ELO. |
| **Registo** | Corridas válidas e vitórias anteriores | **`Ant.: +/-X.X`** mostra a variação ELO da corrida anterior concluída. |

---

## Duelos diretos

Ao expandir um participante em corrida, aparece um cartão para cada adversário:

- **Adversário e posição**: Nome do adversário, ELO pré-corrida e posição atual na corrida (`#N`).
- **Prob. vitória**: Probabilidade de vitória baseada nos ratings ELO pré-corrida.
- **Vence / Perde**: Pontos ELO exatos ganhos ao bater esse adversário ou perdidos ao terminar atrás dele.
- **Impacto e estado**: Contributo ao vivo deste duelo (`Pendente`, `À frente`, `Atrás`, `Empatado`, passando a `Venceu`, `Perdeu`, `Empate` quando ambos terminam). A soma de todos os impactos corresponde à **Variação na corrida**.

---

## Gráfico de ELO ao longo do tempo

Abaixo da tabela, o gráfico **Evolução do ELO ao longo do tempo** apresenta o progresso dos pilotos consoante o separador ativo:

- **Eixos**: O eixo Y mostra a pontuação **ELO** (com linha de referência inicial) e o eixo X apresenta o **nome da corrida** e a **data / hora** de cada corrida contabilizada (incluindo a corrida em direto).
- **Legenda interativa**: Os mesmos controlos dos gráficos de resultados:
  - **Passar o rato**: Destaca (ou pré-visualiza) a linha do piloto e atenua as restantes.
  - **Clique**: Mostra ou oculta o piloto no gráfico.
  - **Duplo clique**: Isola apenas esse piloto (novo duplo clique repõe todos).
- **Painel de detalhe**: Passe o cursor sobre o gráfico para consultar o nome da corrida, data/hora e variação de cada piloto.

---

## Como o ELO é calculado

As pontuações são calculadas no servidor a partir do histórico de corridas (consulte [Usar para o ranking de pilotos](race-editor.md#general-settings)):

1. **Início e fator K**: Novos pilotos e equipas começam em **`1500.0`**. O peso base por corrida é **`K = 32`**, dividido pelos `(N - 1)` adversários ($k = \frac{32}{N - 1}$).
2. **Probabilidade esperada**: $E_{A,B} = \frac{1}{1 + 10^{(R_B - R_A) / 400}}$.
3. **Atualização**: $S_{A,B} \in \{1.0, 0.5, 0.0\}$ consoante o resultado; $\Delta_A = \sum_{B \neq A} k \cdot (S_{A,B} - E_{A,B})$.
4. **Multiplicador provisório (`PROV`)**: Nas primeiras **5** corridas válidas, as alterações são multiplicadas por **`2×`**.
5. **Grupos, equipas e modo Demo**: Cada grupo é avaliado em separado; as equipas têm pontuação própria; as corridas Demo e reais nunca se misturam.
