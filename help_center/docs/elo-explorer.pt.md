# Explorador de Classificação ELO

O **Explorador ELO** permite consultar, auditar, simular e resetar classificações ELO **fora de uma corrida em andamento**. Acesse por **Configuração → Arquivo → Explorador ELO**, pelo cabeçalho de **Classificação ELO**, ou diretamente pelo **Editor de Temporada**, **Resultados de Temporada**, **Editor de Pilotos** e **Editor de Corridas**.

---

## Escopos e Filtros

- **Geral**: Classificação histórica completa considerando todas as corridas válidas.
- **Por Corrida**: Série ELO independente calculada apenas para execuções de uma corrida específica.
- **Temporada**: ELO calculado exclusivamente nas corridas de uma temporada salva.
- **Real / Demo e Filtros**: Separa corridas reais e demo, com filtros de Pilotos/Equipes, janela de atividade e busca.

---

## Quatro Visões de Análise

1. **Classificação e Gráfico**: Tabela ordenável, exportação CSV e gráfico temporal (clique em um piloto para abrir **Detalhes do Piloto** ou em uma corrida para **Corrida a Corrida**).
2. **Detalhes do Piloto**: Picos e mínimas na carreira, maior ganho/perda, vitórias reais vs. esperadas, gráfico comparativo, registro cronológico e **Confronto Direto**.
3. **Corrida a Corrida**: Auditoria de todas as corridas (Contadas, Treino, Excluída, Pré-Reset, <2 Pilotos, Duplicada) com alternância de exclusão e detalhes por duelo.
4. **Simulador de Confrontos**: Monte qualquer grid hipotético para visualizar probabilidades e pontos ELO em disputa.

---

## Reset Não Destrutivo e Regras

- **Resetar ELO** *(Diretor)*: Define uma data de corte sem apagar corridas, recordes ou estatísticas; pode ser revertido a qualquer momento em **Restaurar**.
- **Regras ELO**: Teste parâmetros personalizados ou salve novos padrões de Fator K, Rating Inicial, rodadas provisórias e regras de equipe/grupo.

---

## Sync ELO do Clube (USB Offline e Cloud Hub)

Por padrão, o Explorador opera em **modo PC único**. Diretores podem ativar **Sync do Clube** no cabeçalho para compartilhar o ranking entre pistas do clube:

- **Vínculo automático por `(Nome, Apelido)`**: Pares exatos conectam pilotos entre pistas automaticamente, enquanto colisões parciais são destacadas na janela de sincronização.
- **Pacote USB Offline (`.rcelo.json`)**: Exporte corridas pendentes para USB, importe arquivos de outro PC ou use um computador com internet para enviar o arquivo USB ao Cloud Hub.
- **Hub Automático na Nuvem / GitHub**: Configure ID do Clube, pista, chave de acesso e URL do Hub para enviar e receber corridas automaticamente com fila local offline.

---

## Classificação da comunidade {: #community-rankings }

Mostre a classificação do seu clube no site **Race Coordinator AI Driver Rankings**, ao lado de outros clubes. Abra a janela de sincronização com **Club Sync** e use o cartão **Classificação da comunidade RC AI** no topo:

- Ative **Partilhar a nossa classificação com a comunidade**, escreva o **Nome do clube** (e, se quiser, uma localização) e clique em **Guardar**. O clube regista-se sozinho; não é preciso conta nem configuração.
- O site mostra as classificações **exatamente como o ELO Explorer**: lá nada é recalculado. Os pilotos aparecem pela alcunha.
- A app envia a classificação ao arrancar e após cada corrida. **Enviar agora** envia-a de imediato e **Abrir o site** abre a página do seu clube.
- Desative para deixar de enviar. Enquanto o site não estiver disponível, o cartão mostra **Em breve**.
