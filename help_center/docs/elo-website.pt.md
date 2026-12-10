# Site de classificações

O **site de classificações** mostra as classificações ELO de todos os clubes que as partilham, com gráficos, recordes e resultados de corridas: [daufderheide.github.io/racecoordinator_elo_data](https://daufderheide.github.io/racecoordinator_elo_data/). Cada clube tem a sua própria página, e **All drivers** reúne numa lista os pilotos de todos os clubes.

## Colocar o seu clube no site {: #join }

O seu clube aparece no site assim que partilha as classificações com o **Sync Clube**:

1. Abra o **Explorador ELO** e clique no ícone de sincronização na barra de ferramentas.
2. Ligue **Ativar sincronização ELO do clube** e **Ativar Cloud Hub**.
3. Informe o **Nome do clube** e, se quiser, uma **Localização**. Deixe **URL do Cloud Hub** e **Chave de acesso** em branco.
4. Clique em **Salvar Configurações de Sync**. A app regista o seu clube no hub oficial e mostra a **Chave de acesso** do seu clube. Clique em **Abrir site** para ver a página do seu clube.

Para adicionar outro PC do mesmo clube, informe nele essa **Chave de acesso** (com a **URL do Cloud Hub** em branco). A partir daí, cada PC envia as suas corridas depois de cada corrida, ao iniciar e com **Sincronizar Agora**. O site é atualizado alguns minutos depois.

Veja [Sync ELO do Clube](elo-explorer.md#community-rankings) para todas as configurações, incluindo o arquivo USB para um PC sem internet.

## O que há no site {: #whats-on-it }

- **Clubes**: um cartão por clube com o número de pilotos e corridas, e a volta mais rápida.
- **A página de um clube**: a classificação com a pontuação, a forma e a tendência de cada piloto, gráficos de como as pontuações mudaram, os que mais subiram e desceram, os dias de corrida, os recordes da pista por faixa, os carros mais usados, os pilotos mais consistentes, as voltas, as voltas na liderança e os tempos de reação, e os últimos resultados.
- **A página de um piloto**: a sua pontuação ao longo do tempo, as suas corridas, as melhores voltas e os carros que usou.
- **A página de uma corrida**: os resultados, e um gráfico de voltas quando o clube partilha os tempos de volta. O gráfico deixa de fora a largada parada e as voltas com acidente, por isso mostra o ritmo real.
- **All drivers**: os pilotos de todos os clubes numa só lista.

As pontuações são **exatamente as que o Explorador ELO mostra** no seu PC: o site nunca as volta a calcular.

## O que o seu clube partilha {: #what-is-shared }

- **Pilotos por apelido**, com a pontuação, corridas, vitórias, pódios e histórico de pontuação. Só contam corridas reais; as corridas de demonstração nunca são enviadas.
- **Dados de corrida** de cada corrida: como foi corrida, a pista e as suas faixas, as voltas de cada piloto, a melhor volta e a média, a consistência, as voltas na liderança, os pontos, as queimas de largada e o tempo de reação, e o carro usado (nome, marca, classe, escala e motor; sem fotos ou notas).
- **Tempos de volta** só quando você marca **Partilhar também cada tempo de volta no site do clube** no Sync Clube. Está desligado por padrão.

## O mesmo piloto em mais de um PC {: #same-driver }

Cada PC dá aos seus pilotos um **ID do Club Sync** próprio, por isso a mesma pessoa registada em dois PCs começa como dois pilotos. O Club Sync nunca os une pelo nome. Quando os nomes coincidem, o Club Sync pergunta «A mesma pessoa?»; também pode vinculá-los você mesmo colando o ID do outro PC no [Editor de Pilotos](driver-editor.md#club-sync-id). Depois de vinculados, o site mostra-os como um só piloto.

## Tirar um clube do site {: #remove }

O hub oficial é gerido pela equipa do Race Coordinator AI. Para tirar o seu clube do site, desligue **Ativar Cloud Hub** e peça na [página do Race Coordinator AI no GitHub](https://github.com/daufderheide/racecoordinator_ai/issues).

## O seu próprio hub {: #own-hub }

Um clube ou um grupo de clubes também pode ter o seu próprio hub, sem custo, com um repositório no **GitHub** e um **Cloudflare Worker**. Uma pessoa configura-o uma vez; os PCs da pista só precisam do endereço do hub e de uma chave.

1. **Repositório de dados**: crie um repositório no GitHub e copie para ele o conteúdo da pasta `cloud/elo-sync-hub/github-repo-template/`. Torne-o **público** e defina **Settings → Pages → Source** como **GitHub Actions** se quiser o seu próprio site de classificações.
2. **Token de acesso**: crie um token fine-grained do GitHub com **Contents: Read and write** só nesse repositório.
3. **Worker**: no painel do Cloudflare, crie um Worker, cole `cloud/elo-sync-hub/worker/index.js` e faça o deploy. Adicione as variáveis `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_TOKEN` (secreta) e `CLUB_KEYS_JSON` (secreta: os clubes e as suas chaves de acesso).
4. **PCs da pista**: no Sync Clube, informe o endereço do Worker como **URL do Cloud Hub** e a chave do seu clube de `CLUB_KEYS_JSON` como **Chave de acesso**.

Todos os passos estão no [README do hub no GitHub](https://github.com/daufderheide/racecoordinator_ai/tree/develop/cloud/elo-sync-hub#readme).
