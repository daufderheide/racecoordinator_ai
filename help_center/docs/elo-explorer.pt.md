# Explorador de Classificação ELO

O **Explorador ELO** permite consultar, auditar, simular e resetar classificações ELO **fora de uma corrida em andamento**. Acesse por **Configuração → Arquivo → Explorador ELO**, pelo cabeçalho de **Classificação ELO**, ou diretamente pelo **Editor de Temporada**, **Resultados de Temporada**, **Editor de Pilotos** e **Editor de Corridas**.

---

## Escopos e Filtros

O escopo e os filtros ficam na coluna da esquerda, em **Filtros**. Abaixo deles, a lista **Pilotos classificados** mostra todos os pilotos e equipes classificados; clique num deles para abrir a vista **Detalhes do Piloto**. As quatro visões são abas à direita, e cada uma mostra os resultados em cartões que se abrem e fecham. Use o botão **«** no topo da coluna da esquerda para a recolher numa barra estreita; **»** volta a mostrá-la.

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

## Sync ELO do Clube (USB Offline e Cloud Hub) {: #community-rankings }

Por padrão, o Explorador opera em **modo PC único**. Diretores podem ativar **Sync do Clube** no cabeçalho para compartilhar o ranking entre pistas do clube ou publicar online:

- **Identidade do clube**: Informe o **Nome do clube** (obrigatório) e uma **Localização** opcional.
- **Pilotos reconhecidos pelo ID**: Cada piloto tem um ID global que viaja com a sincronização; assim, um piloto renomeado mantém uma só classificação e dois pilotos diferentes com o mesmo nome nunca são unidos por engano. Os pilotos nunca são unidos só pelo nome: um diretor responde à pergunta «A mesma pessoa?» ou vincula-os colando o **ID do Club Sync** do piloto no [Editor de Pilotos](driver-editor.pt.md#club-sync-id).
- **Perguntas «A mesma pessoa?»**: Quando o Nome, o Apelido ou ambos coincidem com um piloto de outro PC, a janela de sincronização pergunta se são a mesma pessoa. Clique em **Mesma pessoa** ou **Pessoas diferentes**; a resposta vai para todos os PCs do clube na próxima sincronização ou arquivo USB. O botão de sincronização mostra quantas aguardam («2 para verificar») e a lista **Pilotos vinculados** permite **Desvincular** um par.
- **Dados de corrida para o site**: Cada corrida sincronizada traz também como foi corrida (por tempo ou voltas, baterias), a pista e o comprimento das suas faixas, os totais de cada piloto (voltas, melhor volta, média e mediana, consistência, voltas na liderança, voltas e melhor volta por faixa, pontos, queimas de largada, tempo de reação) e o carro usado (nome, marca, classe, escala, motor; sem fotos ou notas). Marque **Partilhar também cada tempo de volta no site do clube** para enviar também cada volta; está desligado por padrão. Os tempos de volta são só para o site: os outros PCs nunca os descarregam.
- **Pacote USB Offline (`.rcelo.json`)**: Exporte corridas pendentes para USB, importe arquivos de outro PC ou use um computador com internet para enviar o arquivo USB ao Cloud Hub.
- **Hub Automático na Nuvem / GitHub**: Ative o **Cloud Hub** para enviar corridas concluídas automaticamente, receber atualizações de outros PCs e publicar o ranking online (exibido por apelido, exatamente como calculado no Explorador):
  - **Hub oficial RC AI**: Deixe **URL do Cloud Hub** e **Chave de acesso** em branco no primeiro PC para registrar automaticamente e gerar a chave (compartilhe com outros PCs do clube ou clique em **Abrir site**).
  - **Hub personalizado**: Informe sua própria URL do Cloudflare Worker (`cloud/elo-sync-hub/`) e **Chave de acesso** para usar seu próprio repositório GitHub.

Veja [Site de classificações](elo-website.md) para o que o site mostra, o que o seu clube compartilha e como ter o seu próprio hub.
