# Assistente de IA

O **Assistente de IA** integrado ajuda você a entender os recursos do Race Coordinator AI, localizar configurações na interface e revisar alterações propostas antes de aplicá-las.

## Abrir o assistente {: #opening }

Clique no ícone **Assistente de IA** (`smart_toy`) no lado direito da barra de ferramentas em qualquer página de configuração. O assistente identifica automaticamente a página atual (como **Editor de Corrida** ou **Editor de Pista**), seu idioma e a versão instalada.

## Fazer perguntas e encontrar controles {: #asking }

- Faça perguntas em linguagem natural (por exemplo, *"Como funciona o tempo de deriva?"*).
- As respostas usam a **Central de Ajuda** online, guias selecionados e resumos de fóruns (com cópia offline incluída no instalador).
- Clique em **Mostre-me onde** para destacar o controle na tela, ou **Abrir página recomendada** se a opção pertencer a outro editor.

## Modo de revisão apenas diff (Editores de Corrida e Pista) {: #diff-review }

Quando você pedir para configurar opções no **Editor de Corrida** ou **Editor de Pista**, clique em **Revisar alterações**:

1. As seções inalteradas são ocultadas, exibindo apenas os campos alterados com valor atual e proposto.
2. Clique em **Aceitar** (`check`) ou **Rejeitar** (`close`) em cada campo, ou use **Aceitar tudo** / **Rejeitar tudo**.
3. Clique em **Concluir revisão** para voltar ao editor completo com as alterações aceitas aplicadas ao histórico de Desfazer/Refazer.

## Provedores, cota diária e opções gratuitas {: #providers }

Abra **Configurações do assistente** (`tune`) para atualizar a base de conhecimento ou escolher como o assistente responde às perguntas:

### Relay comunitário gratuito e cota diária {: #quota }

- **Padrão sem configuração (`HYBRID`):** Usa o relay comunitário gratuito no Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct-fast`) com alternância local automática.
- **Limite diário:** Para manter o serviço gratuito disponível para todos, cada instalação conta com uma cota diária (padrão de **25 perguntas de IA por dia**, contabilizadas anonimamente pelo ID da instalação e reiniciadas às **00:00 UTC**).
- **Alternância local automática:** Ao atingir a cota diária (ou sem internet), o assistente muda automaticamente para **LOCAL** — pesquisa na Central de Ajuda, **Mostre-me onde**, links de artigos e predefinições continuam funcionando sem limite diário.

## Avaliar respostas e relatar problemas {: #feedback }

Cada resposta do assistente exibe botões discretos de **Útil** (`thumb_up`) e **Não útil** (`thumb_down`) no canto superior direito da mensagem:

- Clicar em **Útil** registra feedback anônimo sobre a qualidade da resposta.
- Clicar em **Não útil** abre a caixa **Relatar um bug** já preenchida com sua pergunta exata, a resposta recebida, versão da base de conhecimento e um resumo higienizado do contexto, permitindo abrir um problema reproduzível no GitHub com um clique.

### Apenas ajuda local e predefinições (Offline) {: #local-only }

- **100 % offline (`LOCAL_ONLY`):** Usa apenas sua base local da Central de Ajuda, predefinições e **Mostre-me onde** sem chamadas de IA pela rede.

### Google Gemini (Chave de API gratuita) {: #gemini-setup }

Use uma chave pessoal gratuita do Gemini fora da cota comunitária e sem cobranças:

1. Acesse o [Google AI Studio](https://aistudio.google.com) e entre com uma conta Google comum.
2. Clique em **Get API key** → **Create API key** em um projeto **sem** cartão de crédito nem conta de faturamento vinculada. *(Sem faturamento ativo, as requisições param no limite gratuito e nunca geram cobranças.)*
3. No Race Coordinator AI, abra **Configurações do assistente** (`tune`), selecione **Google Gemini**, cole a chave e clique em **Salvar configurações**.
4. **Seleção de modelo:** Deixe **Modelo** em branco para usar o padrão (`gemini-3.5-flash-lite`), ou informe outro modelo gratuito compatível (ex.: `gemini-2.5-flash-lite`).

### Groq (Chave de API gratuita) {: #groq-setup }

Use uma chave gratuita da Groq para modelos Llama rápidos:

1. Entre no [GroqCloud Console](https://console.groq.com) e abra **API Keys** → **Create API Key** (o plano gratuito não exige cartão para uso básico).
2. Em **Configurações do assistente** (`tune`), escolha **Groq**, cole sua chave e salve.
3. **Seleção de modelo:** Deixe em branco para `llama-3.1-8b-instant` ou informe outro modelo da Groq como `llama-3.3-70b-versatile`.

### Servidor local Ollama {: #ollama-setup }

Execute modelos localmente no seu próprio computador sem cotas em nuvem nem chaves de API:

1. Instale o [Ollama](https://ollama.com) e baixe um modelo (por exemplo `ollama pull llama3.2`).
2. Certifique-se de que o Ollama esteja em execução (URL padrão: `http://localhost:11434`).
3. Em **Configurações do assistente** (`tune`), escolha **Ollama**, confirme `http://localhost:11434`, deixe **Modelo** em branco para `llama3.2` (ou informe seu modelo) e salve.
