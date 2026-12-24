# Gerenciador de Bancos de Dados

O **Gerenciador de Bancos de Dados** permite organizar, fazer backup, restaurar e alternar entre bancos de dados SQLite isolados no Race Coordinator 2. Cada banco de dados mantém uma coleção autônoma de pilotos, equipes, pistas, corridas, eventos, temporadas, layouts de interface e recursos multimídia.

---

## Visão Geral {: #overview }

A tela do Gerenciador de Bancos de Dados está organizada como os editores:

1. **Coluna da esquerda**: O nome do banco selecionado, a lista **Bancos de dados salvos** e um menu de secções. A lista mostra todos os arquivos de banco de dados disponíveis na sua pasta local do aplicativo, com o banco ativo assinalado como **Ativo**. Clique num banco para ver os seus detalhes à direita. Com mais de seis bancos aparece uma caixa de filtro, e a lista recolhe-se numa linha tal como o menu de secções.
2. **Cartões (lado direito)**: O banco selecionado em cartões no grupo **Banco de dados**: **Estado** (se está em uso, e o controle para alternar), **Conteúdo** (contagens de pilotos, equipes e mais) e **Armazenamento** (registros de corridas, corridas salvas e tamanho do arquivo). Cada cartão mostra um resumo de uma linha no cabeçalho; clique no cabeçalho para o abrir ou fechar.
3. **Barra de Ferramentas (Cabeçalho superior)**: Fornece ações para criar, importar, exportar, duplicar, redefinir ou excluir bancos de dados.

Use o botão **«** no topo da coluna da esquerda para a recolher numa barra estreita; **»** volta a mostrá-la.

---

## Estatísticas do Banco de Dados {: #database-statistics }

Quando um banco de dados é selecionado na lista, os cartões **Conteúdo** e **Armazenamento** exibem estatísticas em tempo real e o uso do disco:

| Métrica | Descrição |
| :--- | :--- |
| **Pilotos** | Número total de perfis de pilotos configurados. |
| **Equipes** | Número total de equipes de corrida. |
| **Carros slot** | Número total de carros slot. |
| **Pistas** | Número total de configurações de pistas e interfaces de hardware. |
| **Corridas** | Número total de formatos de corridas e rotações de baterias. |
| **Eventos** | Número total de eventos com múltiplas rodadas. |
| **Temporadas** | Número total de campeonatos de temporada e pontuações. |
| **Recursos** | Número total de imagens, clipes de áudio, conjuntos de imagens, conjuntos de áudio e rotações. |
| **Registros de Corridas** | Número de registros de resultados de corridas concluídas e espaço em disco utilizado (em MB). |
| **Corridas Salvas** | Número de sessões de corrida salvas em andamento ou pausadas e espaço em disco utilizado (em MB). |
| **Tamanho Total** | O tamanho físico do arquivo de banco de dados SQLite no disco (em MB). |

---

## Alternando entre Bancos de Dados {: #switching-databases }

O Race Coordinator 2 opera com apenas um banco de dados ativo por vez. O status do banco selecionado é exibido no cartão **Estado**:

- <span class="material-icons" style="color: #4ade80; vertical-align: middle;">check_circle</span> **Ativo**: O banco de dados utilizado atualmente pelo sistema para cronometragem em tempo real, corridas e armazenamento.
- <span class="material-icons" style="color: #94a3b8; vertical-align: middle;">check_circle_outline</span> **Usar Banco de Dados**: Aparece para um banco de dados que não está ativo no momento.

### Como alternar

1. Clique em qualquer banco inativo na lista **Bancos de dados salvos**.
2. No cartão **Estado**, clique em **Usar Banco de Dados**.
3. Confirme a alteração na caixa de diálogo.

> [!WARNING]
> Alternar entre bancos de dados redefine imediatamente o estado da sessão de corrida ativa e recarrega todos os recursos, pilotos e configurações a partir do novo banco ativado.

---

## Criando um Banco de Dados {: #creating-a-database }

Para criar um novo banco de dados:

1. Clique no botão **Adicionar** (<span class="material-icons" style="vertical-align: middle;">add</span>) na barra de ferramentas superior.
2. Insira um nome exclusivo para o novo banco de dados na janela modal.
3. Clique em **OK**. O Race Coordinator 2 criará um banco SQLite limpo inicializado com o esquema padrão e recursos básicos.

---

## Copiando um Banco de Dados {: #copying-a-database }

Para duplicar um banco existente:

1. Selecione o banco de dados que deseja copiar na lista **Bancos de dados salvos**.
2. Clique no botão **Copiar** (<span class="material-icons" style="vertical-align: middle;">content_copy</span>) na barra de ferramentas.
3. Insira um nome exclusivo para a cópia.
4. Clique em **OK**. Todos os pilotos, pistas, corridas, temporadas, recursos e histórico serão clonados no novo arquivo.

---

## Excluindo um Banco de Dados {: #deleting-a-database }

Para excluir permanentemente um banco de dados:

1. Selecione o banco de dados que deseja remover na lista **Bancos de dados salvos**.
2. Clique no botão **Excluir** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">delete</span>) na barra de ferramentas.
3. Confirme a exclusão na janela modal.

> [!NOTE]
> O banco de dados atualmente ativo não pode ser excluído. Para excluí-lo, primeiro alterne para outro banco.

---

## Redefinição de Fábrica e Recuperação de Corridas Padrão {: #factory-reset }

Se você excluiu as corridas padrão de fábrica (*Lap Based*, *Fuel Race*, *Practice*), pistas ou pilotos iniciais, pode recuperá-los no **Gerenciador de Bancos de Dados** (`Gerenciar → Bancos de dados`):

1. **Redefinir o banco ativo**: Selecione o banco ativo, clique no botão **Redefinir** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">restart_alt</span>) na barra de ferramentas e aprove os avisos. Todos os pilotos, pistas, corridas e recursos personalizados serão substituídos pelos padrões de fábrica (exporte um backup `.zip` antes, se desejar).
2. **Criar um novo banco sem apagar seus dados atuais**: Clique em **Adicionar** (`+`) no Gerenciador de Bancos de Dados para criar um banco separado já inicializado com todas as corridas e padrões de fábrica.

> [!TIP]
> Se você excluiu apenas um **layout de tela** padrão (em vez de uma corrida), abra o **Editor de Layouts** (`Gerenciar → Layouts`) e clique em **Adicionar Layout** (`+` / Criar novo layout) para recriá-lo a partir dos modelos sem redefinir o banco de dados.

---

## Backup e Restauração / Importação e Exportação {: #import-and-export }

### Exportação (Backup)

Para criar um arquivo portátil de backup de um banco de dados:

1. Selecione o banco que deseja exportar.
2. Clique no botão **Exportar** (<span class="material-icons" style="vertical-align: middle;">file_download</span>) na barra de ferramentas.
3. O Race Coordinator 2 gerará um arquivo `.zip` com registro de data e hora contendo o arquivo SQLite e todos os recursos binários armazenados.

### Importação (Restauração)

Para importar um arquivo de banco de dados exportado anteriormente:

1. Clique no botão **Importar** (<span class="material-icons" style="vertical-align: middle;">file_upload</span>) na barra de ferramentas.
2. Selecione um arquivo `.zip` no seu computador.
3. Insira um nome exclusivo para o banco importado.
4. O Race Coordinator 2 descompactará e registrará o banco de dados na sua instalação local.
