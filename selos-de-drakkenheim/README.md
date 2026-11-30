# Selos de Drakkenheim

Módulo em português para **Foundry VTT V13.347 ou posterior das gerações 13 e 14** e **D&D 5e 5.3.x a 6.0.x**. Não exige Socketlib ou outros módulos.

## Instalação pelo manifesto

Na tela inicial do Foundry, abra **Módulos adicionais → Instalar módulo**, cole o endereço abaixo em **Manifest URL** e clique em **Instalar**:

```text
https://github.com/vinipdiass/selos-de-drakkenheim/releases/latest/download/module.json
```

Depois, abra o mundo D&D 5e e ative **Selos de Drakkenheim** em **Gerenciar módulos**. As próximas versões poderão ser obtidas pelo botão **Atualizar** na lista de módulos.

## Instalação manual

1. Extraia `selos-de-drakkenheim-v1.5.1.zip` dentro da pasta `Data/modules` do seu Foundry.
2. Confirme que o arquivo está em `Data/modules/selos-de-drakkenheim/module.json`, sem uma pasta duplicada no caminho.
3. Reinicie o Foundry, abra seu mundo D&D 5e e ative **Selos de Drakkenheim** em **Gerenciar módulos**.

O manifesto e o ZIP são publicados nos [Releases do GitHub](https://github.com/vinipdiass/selos-de-drakkenheim/releases).

## Contaminação de Drakkenheim

Na aba **Efeitos ativos** da ficha, use os botões pequenos **−** e **+** ao lado de **Contaminação X/6**. O proprietário do personagem e o mestre podem ajustar o nível entre 0 e 6. Cada nível cria um efeito passivo cumulativo, de **Infecção 1** até o nível atual, com o ícone `icons/magic/unholy/hand-fire-skeleton-pink.webp`. Ao diminuir o nível, os efeitos dos níveis superiores são removidos. Os efeitos próprios de Infecção são restaurados se forem desativados ou removidos manualmente, conforme o nível de Contaminação salvo.

| Nível | Sintoma |
| --- | --- |
| 1 | Nenhum sintoma adicional. |
| 2 | Metade da cura por Dados de Vida durante um descanso curto, arredondando para baixo. |
| 3 | Bloqueia a recuperação de PV ao concluir um descanso longo. |
| 4 | **Enfraquecido**, com desvantagem em ataques, testes de atributo, perícias e resistências que usam Força. |
| 5 | **Perturbado**, descrito no efeito para aplicação manual. |
| 6 | **Transformação Monstruosa**, registrada no efeito e anunciada no chat. |

Os sintomas se acumulam. Reduzir de 4 para 3 encerra a desvantagem de Força, por exemplo. A cura por Dados de Vida é reduzida antes de aplicar o limite máximo de PV. A automação segue o fluxo de descanso curto do sistema, inclusive ao gastar Dados de Vida na janela desse descanso.

Ao ganhar cada nível, o módulo rola **1d6** e anuncia no chat se o resultado é igual ou inferior ao nível adquirido. Esse resultado indica **Adquire uma mutação!** ou **Nenhuma mutação adquirida.** A mutação específica é definida na mesa. Ao concluir um descanso longo com Contaminação 1 ou superior, rola **1d20**. Um resultado natural 1 aumenta a Contaminação em um nível e provoca também o teste de mutação do novo nível. O limite continua sendo 6.

O mestre conectado processa automaticamente as alterações para manter as sessões sincronizadas. Se não houver mestre conectado, um proprietário conectado assume esse processamento. Os botões dispensam uma aprovação manual. Os comandos internos são privados e ficam ocultos no chat, enquanto as rolagens e os avisos são públicos. O módulo conserva o registro dos comandos e do último descanso para evitar repetir aumentos e rolagens após reconexões.

## Coleta automática pelo jogador

Clique com o **botão direito** no token de um **NPC inimigo, visível, com exatamente 0 PV**, e escolha **Coletar componente**, identificado pelo ícone de ferramentas. A janela mostra as partes cadastradas para aquela criatura em uma **grade de ícones**, com retrato do monstro, nome da parte, categoria e raridade. **Clique no ícone para coletar**: o item vai diretamente para dentro do contêiner **Monster Harvesting Tools** do personagem, sem preencher nome, raridade, descrição, imagem ou outros dados. A parte recebida fica marcada como **Guardado**, permitindo continuar a coleta de outras partes sem reabrir a janela. Os filtros de categoria ajudam a encontrar o material.

**É obrigatório possuir um item chamado `Monster Harvesting Tools`, do tipo `Container` (Contêiner), com quantidade maior que zero, no inventário do próprio personagem.** Um item de outro tipo com esse nome não atende à regra. Sem a ferramenta, os ícones ficam bloqueados e a janela explica o que falta. Adicionar, remover ou renomear a ferramenta atualiza a coleta aberta. A ferramenta não é consumida.

Cada novo componente é armazenado usando o contêiner nativo do D&D 5e. **O jogador pode arrastá-lo para fora depois**, como qualquer item da ficha; o módulo não o devolve automaticamente. Estudo e fabricação continuam aceitando os componentes no inventário, dentro ou fora do contêiner.

O destino é o personagem cujo token você controla. Sem um token controlado, o módulo usa o personagem atribuído ao seu usuário, ou o único personagem que você controla no mundo. Se controlar vários tokens de personagens ao mesmo tempo, selecione somente o personagem que fará a coleta antes de abrir o menu.

Nome, tipo de criatura, raridade, retrato, imagem do componente, características e origem da coleta são preenchidos automaticamente. A origem identifica o próprio token da criatura. Cada parte fornece um componente por cadáver, e esse registro é compartilhado entre os jogadores: outra pessoa não pode retirar a mesma parte novamente. Dois tokens do mesmo monstro contam como cadáveres diferentes.

**É necessário haver um mestre conectado**, mas ele não precisa aprovar cada coleta. A sessão do mestre registra o pedido automaticamente, confere novamente os PV, a parte escolhida, a permissão sobre o inventário e a presença do Container Monster Harvesting Tools, e guarda o item dentro dele. A fabricação continua exigindo aprovação manual, como antes.

O menu de coleta é exclusivo dos jogadores. Para o mestre, o botão direito mantém os controles padrão do Foundry. Na **configuração de um token do mapa** ou na **configuração do token protótipo da ficha de uma criatura**, expanda as opções do cabeçalho e use **Configurar componentes**. Marque ou desmarque as partes disponíveis, adicione componentes personalizados, escolha uma base do catálogo se desejar e salve. A lista do token do mapa pode substituir o padrão do protótipo. Uma lista salva sem partes impede a coleta; **Restaurar padrão automático** volta à anatomia do catálogo ou estimada pela ficha.

Criaturas ausentes da planilha ou sem partes cadastradas recebem uma anatomia inicial estimada a partir do tipo, nome e características da ficha. Por exemplo, mephits recebem pó elemental, dragões recebem pó dracônico e escamas, e constructos não recebem sangue por padrão. Plantas, limos e criaturas incorpóreas usam listas diferentes das criaturas orgânicas. Ataques como mordida, garras e chifrada ajudam a identificar armas naturais. O mestre deve conferir e ajustar as exceções pela configuração de coleta.

## Coleta manual pelo mestre

Nas ferramentas de **Tokens**, o mestre encontra um botão com uma **pata**. Ele também pode abrir o módulo pela aba **Itens**.

Pesquise o nome da criatura e escolha um registro da planilha, um ator do mundo ou um compêndio acessível. Selecione a parte, confira o tipo de criatura e a raridade, e clique em **Criar componente**. O destino padrão é a aba Itens, dentro da pasta **Componentes de Drakkenheim**. Também é possível criar diretamente no inventário de um personagem: nesse caso, ele precisa do Container **Monster Harvesting Tools**, e o componente é guardado dentro dele automaticamente.

O componente recebe, por exemplo:

```text
Garras (Ratling) | (Comum)
```

A descrição contém **TIPO DE ITEM: ARMA NATURAL**, **TIPO DE MONSTRO: MONSTRUOSIDADE**, em maiúsculas e em parágrafos separados, e o retrato da criatura. Quando a criatura vem de um ator do mundo ou compêndio, seu retrato é preenchido automaticamente. Registros exclusivos da planilha não incluem imagens de monstros: informe o retrato no formulário ou selecione o ator correspondente no Foundry.

A raridade específica registrada na planilha tem prioridade. O formulário também mostra o resultado calculado pelo ND, para o mestre poder escolher a exceção adequada. Na coleta automática, a ausência de uma raridade definida na planilha ou de uma faixa de ND usa **Comum** como padrão; o mestre pode ajustar essa raridade na configuração da coleta.

Na coleta manual, **Ânima** exige marcar que a criatura está morta. Outros componentes podem ser registrados conforme a decisão do mestre sobre a anatomia da criatura. O peso padrão é **0,5 kg**, ajustável para escamas, placas e outras partes mais pesadas.

**Origem da coleta** identifica um cadáver. Use o mesmo identificador para todas as partes retiradas desse cadáver. Use identificadores diferentes para criaturas diferentes. Essa informação permite conferir as receitas que exigem múltiplas criaturas. Para essas receitas, não junte materiais de vários cadáveres em uma única pilha com uma única origem.

## Aprender e guardar receitas

O botão com um **livro** nas ferramentas abre o **Grimório do caçador**. As receitas conhecidas aparecem em cartões com ícone, cor de raridade, requisitos e acesso à bancada. Há busca por nome, filtro de raridade, aba **Materiais**, bolsa de componentes arrastáveis, contador de análises e acesso à ficha. A ficha também recebe um acesso pelo cabeçalho e uma seção no inventário com as receitas conhecidas.

Ao concluir um **descanso longo**, abre-se a tela de estudo. O jogador marca **somente os ícones dos componentes** que deseja estudar, acompanhando o contador de análises disponíveis. Os materiais que podem revelar uma receita aparecem antes dos materiais indisponíveis. Ao confirmar, o módulo **sorteia uma receita compatível ainda desconhecida por componente**, salva a descoberta no personagem e só então revela os resultados em cartões. A descoberta também é anunciada publicamente no **chat**, com o nome do personagem e de cada item aprendido **em português e em inglês**, além do componente estudado. A janela não mostra opções de receitas. Fechar antes de confirmar não realiza sorteio nem gasta análises.

O sorteio filtra a categoria, a parte, a raridade e as restrições de criatura exigidas pelo requisito correspondente. Receitas genéricas e específicas entram no mesmo conjunto quando aceitam o componente estudado. Por exemplo, garras raras de Ratling podem revelar tanto a **Adaga Dente de Rato** quanto as **Luvas de Garras**; garras raras de Troll podem revelar as Luvas, mas não a Adaga. Um ingrediente genérico pode revelar uma receita que também tenha outros ingredientes específicos: basta que o componente estudado possa cumprir um dos requisitos dessa receita.

Receitas já conhecidas são removidas antes do sorteio. Uma receita aparece apenas uma vez no conjunto, mesmo quando aceita o material em mais de um requisito. Ao estudar vários componentes, o módulo não repete receitas na mesma análise e organiza os resultados para aproveitar o maior número possível de descobertas compatíveis. Quando não resta nenhuma receita inédita compatível, não há descoberta nem gasto de análise para esse componente.

O estudo não consome materiais. O limite e as análises já realizadas ficam salvos no personagem. O botão **Retomar descanso** no grimório permite usar as análises restantes de uma seleção fechada. Fechar a janela de resultados não desfaz a descoberta nem permite sortear novamente o mesmo componente naquele descanso.

O padrão usa o **modificador de Inteligência**, com mínimo zero, para definir as análises por descanso longo. Por exemplo, Inteligência 16 fornece 3 análises. Em **Configurações do módulo**, o mestre ainda pode escolher o valor total de Inteligência ou desativar a pergunta automática. Uma escolha de modo já salva pelo mestre é preservada.

Se o mestre inicia o descanso e há um proprietário jogador conectado, o convite de análise é enviado a esse jogador. Sem jogador conectado, o mestre pode realizar a análise. Se vários jogadores controlam o mesmo personagem, o convite automático vai para um deles.

**Estudar fora do descanso longo:** o botão **Estudar** está sempre disponível no grimório e na bancada, mesmo sem descanso registrado, sem análises restantes ou sem materiais que possam revelar receitas. A tela mostra os materiais disponíveis primeiro e explica quando não há nada para analisar. Selecione componentes e clique em **Solicitar estudo**. O pedido aparece no chat privado do jogador e dos mestres e na aba **Pedidos**, em **Pedidos de estudo**.

O mestre ativo abre **Revisar estudo** e escolhe **Aceitar** ou **Recusar**. A receita só é sorteada depois de aceitar, com nova conferência dos materiais, do controle do personagem e das receitas conhecidas. Cada material pode revelar uma receita inédita compatível, conforme as mesmas regras do descanso; o jogador nunca escolhe a receita. Esse estudo não consome materiais nem o saldo de análises do descanso longo. O resultado aparece na janela do jogador e as descobertas são anunciadas no chat em português e inglês. A recusa preserva o personagem. Pedidos pendentes podem ser revisados quando o mestre se conectar, e uma aprovação interrompida não sorteia novamente receitas já salvas.

**Para vincular resultados e alterar o ícone de uma receita:** entre como mestre e clique no ícone da receita no grimório de qualquer personagem, ou use **Vincular resultado** no catálogo. Arraste um item físico do mundo, compêndio ou inventário para a área de vínculo; também é possível colar seu UUID. O ícone passa a ser o do item vinculado para todos os personagens. A edição independente de imagem foi substituída por esse vínculo.

Nas receitas de raridade variável, selecione a raridade e vincule as opções desejadas para aquela faixa. Podem existir vários resultados por raridade. O jogador escolhe o item de resultado na bancada. Sem vínculo na raridade escolhida, a fabricação fica bloqueada; os requisitos da receita continuam disponíveis para consulta. O primeiro resultado disponível fornece o ícone padrão do cartão, e a bancada usa a imagem do resultado selecionado. Vínculos antigos são convertidos automaticamente quando o mestre ativo entra.

**Ver o item vinculado:** o botão **Ver item** aparece no cartão da receita no grimório e junto ao resultado escolhido na bancada. Ele abre a imagem, a descrição formatada, a raridade, o tipo e os detalhes públicos disponíveis, como peso, preço e propriedades. Havendo várias opções, a consulta permite alternar entre os resultados e suas raridades. Quando o jogador tem permissão sobre o item original, também aparece **Abrir ficha do item**. A consulta funciona mesmo quando o item está em um compêndio restrito ao mestre: ao vincular, o módulo compartilha apenas a descrição pública, removendo trechos secretos não revelados. Itens não identificados usam sua descrição não identificada. Vínculos existentes recebem essa descrição automaticamente quando o mestre ativo abre o mundo após a atualização; para renovar uma descrição compartilhada depois de editar a origem, vincule o mesmo item novamente. Consultar o resultado não cria itens nem consome materiais.

**Para remover uma receita:** entre como mestre, abra o grimório, selecione o personagem e clique em **Remover receita** no cartão correspondente. O botão aparece somente para o mestre e retira o conhecimento apenas desse personagem. Ele pode aprender a receita novamente, e o mestre pode ensiná-la de novo pelo catálogo. A aprovação de pedidos de fabricação confere novamente se o personagem conhece a receita.

Para ensinar uma receita manualmente: abra o grimório, selecione o personagem e use **Catálogo do mestre**, seguido de **Ensinar**. O mestre também encontra o catálogo pelas ferramentas de coleta. **Nova receita** permite cadastrar uma receita própria com nome em português, nome original em inglês opcional, raridade, categorias, partes, tipos de criatura e quantidades. Receitas personalizadas sem nome original mostram no anúncio que o nome em inglês não foi informado.

## Fabricar com aprovação do mestre

1. O personagem precisa conhecer a receita e possuir os componentes no inventário.
2. Com um resultado vinculado, no grimório clique em **Abrir bancada** e escolha o item que será criado. **Arraste os materiais da bolsa ou do inventário da ficha para os espaços da receita.** Abra **Requisito** abaixo de cada espaço para ler o texto completo; a bancada expande a linha conforme o conteúdo, inclusive com vários requisitos abertos. A janela da bancada permanece aberta junto da ficha. Um clique no material da bolsa também encaixa a primeira unidade compatível, como alternativa ao arrasto.
3. Cada espaço informa o requisito e a raridade mínima exigida. É permitido usar um componente de raridade superior para fabricar um item de raridade menor; partes, criaturas, unidades e origens continuam sendo conferidas. Materiais incompatíveis são recusados com uma explicação na própria janela. A bancada controla as unidades reservadas, permite remover materiais ou limpar a montagem, e confere as receitas que exigem origens diferentes. Selecione a oficina disponível e, opcionalmente, informe o local ou observações. Oficinas de raridade superior também são aceitas.
4. **Solicitar fabricação** fica disponível quando a montagem e a oficina atendem à receita. O botão cria um pedido privado no chat e mostra o estado do pedido na bancada. Nenhum material é consumido nessa etapa.
5. O mestre ativo abre **Pedidos** ou **Revisar fabricação** no chat, confere os materiais, confirma a oficina e os requisitos especiais, e aprova ou recusa.

**O resultado precisa ser vinculado a um item físico do Foundry.** Na aba **Catálogo**, use **Vincular resultado** e cole o UUID do item do mundo ou de um compêndio. O vínculo precisa existir antes de solicitar a fabricação e é conferido novamente na aprovação. O menu de contexto no cabeçalho de um item permite copiar seu UUID.

A planilha contém receitas, não as fichas mecânicas completas dos itens. Por isso o módulo copia o item vinculado: suas atividades, efeitos, dano, cura e demais propriedades são preservados. Não são inventadas estatísticas para os itens de Drakkenheim. O item fabricado recebe quantidade 1, o nome e a imagem do item de resultado escolhido e a raridade da fabricação. Ele é colocado no inventário do personagem que enviou o pedido. O vínculo do catálogo é reutilizado nos próximos pedidos.

A aprovação confere novamente o inventário, a receita conhecida e as quantidades. Apenas as unidades necessárias são consumidas. As pilhas esgotadas permanecem com quantidade zero para permitir recuperação segura. Clique repetido não produz duas cópias do resultado.

Os arrastos aceitam apenas componentes que estejam no inventário do próprio personagem, inclusive quando vêm da ficha padrão do D&D 5e. Arrastar diretamente de um compêndio, de Itens do mundo ou de outro personagem não cria materiais nem atende aos requisitos. A montagem é apenas uma reserva visual: remover um material da bancada não remove nem acrescenta itens no inventário.

Se ocorrer uma falha parcial, o módulo tenta remover o resultado incompleto e restaurar os materiais. Se a sessão for interrompida, o registro de recuperação fica salvo no personagem. Em **Pedidos**, use **Restaurar materiais / concluir registro** para recuperar uma operação interrompida. Um resultado que já foi concluído não é fabricado novamente.

Pedidos enviados sem um mestre conectado permanecem no chat e são registrados quando o mestre entra. Não apague a mensagem antes de o pedido ser registrado. Em mundos com vários mestres, as decisões são processadas pela sessão que o Foundry identifica como **mestre ativo**.

## Dados e interpretação

O catálogo importa **223 monstros**, **73 receitas** e **345 registros de ingredientes** do arquivo `Drakkenheim_Crafting_Reference (Public).xlsx` fornecido pelo usuário. Os nomes próprios das criaturas foram preservados para a busca e a correspondência com os compêndios. Nomes de receitas, tipos, partes e mensagens foram traduzidos.

As frações de ND que o Excel armazenou como datas foram recuperadas, inclusive 1/8, 1/4 e 1/2. As raridades específicas da tabela foram preservadas, mesmo quando diferem da regra geral por ND.

Nas receitas, partes separadas por **vírgula** são componentes distintos. Listas com **or** são alternativas. Tipos ou nomes de criaturas após **from/of** são restrições de origem. Quantidades explícitas de dois componentes são respeitadas. As receitas de raridade **Variável** permitem escolher a raridade antes de montar a combinação.

Condições como causar dano elétrico, possuir a característica metamorfo ou ter imunidade a frio ficam registradas no componente. A coleta tenta preencher essas informações a partir dos campos estruturados da ficha do monstro, e o mestre deve conferir os três campos **Características da criatura de origem** no formulário. O estudo exige uma confirmação positiva para sortear uma receita a partir de um requisito com essa condição; não trata uma condição desconhecida como verdadeira. As alternativas explícitas de criatura continuam válidas por si só, como o coração de um Dragão Branco na receita do Diadema da Geada.

A validação automática não interpreta todo o texto das habilidades da criatura. Não foram adicionados custos em ouro, tempo de fabricação, testes de perícia ou CDs, pois esses dados não estavam nas regras fornecidas.

Para conferir essas características em componentes já coletados, inclusive os criados na versão 1.0.0, o mestre pode abrir o item e usar **Conferir origem do componente** no menu do cabeçalho (ou **Origem**, nas fichas antigas). Componentes antigos sem essa informação continuam válidos para requisitos genéricos; uma condição especial desconhecida não é presumida verdadeira no sorteio.

## Imagens de The Witcher 3

O módulo usa URLs diretos de imagens de componentes de **The Witcher 3**, com seleção por parte e por categoria. Foram conferidos os URLs de osso, garra, coração, sangue, essência, pelo, couro, pó, olho, cérebro, dente e penas no [Games Lantern](https://witcher3.gameslantern.com/crafting-components/monster-bone).

A [categoria da Fandom indicada no pedido](https://witcher-games.fandom.com/wiki/Category:The_Witcher_3_monster_parts) também está integrada por consulta à API da wiki para partes sem URL direto cadastrado. Se as fontes externas estiverem indisponíveis, o módulo usa ícones locais do Foundry. O formulário de coleta aceita um URL manual. O botão **Imagens**, na tela de coleta, permite definir uma imagem padrão por categoria.

Os arquivos de imagem externos não são incluídos no ZIP. As artes de The Witcher pertencem aos respectivos titulares, incluindo a CD Projekt Red. A fonte e os URLs diretos estão documentados em `scripts/images.mjs`.

## Armazenamento e cópias de segurança

- Receitas aprendidas, estudos e registro de recuperação: flags do próprio ator em `flags.selos-de-drakkenheim`.
- Contaminação, último descanso e confirmação de comandos ficam nas flags do ator; as infecções ficam em seus ActiveEffects.
- Componentes: itens `loot` normais com metadados nas flags do módulo.
- Pedidos, receitas personalizadas e vínculos de resultado: configurações do mundo.
- Vínculos de itens e ícones derivados: configuração do mundo `recipeResults`, por receita e raridade.
- Cache de URLs de imagens: configuração do cliente.
- Partes retiradas de cada cadáver e vínculo de criatura: flags do token em `flags.selos-de-drakkenheim`. O componente mantém o identificador do token de origem.

Esses dados acompanham a cópia de segurança normal do mundo. O módulo não modifica a planilha original.

## Validação desta versão

A versão 1.5.1 passa em 191 testes automatizados. A Contaminação tem testes de efeitos cumulativos, redução de sintomas, descanso, limites de PV, mutações, transformação, permissões, comandos simultâneos e recuperação de efeitos interrompidos. A interface foi conferida em duas sessões simuladas de mestre e jogador com o CSS do Foundry, incluindo a preservação do inventário e dos demais efeitos.

Os botões nativos de fechar janela e alternar controles usam ícones SVG locais: X e ajustes, preservando as ações e os rótulos acessíveis do Foundry. Eles não dependem da fonte de ícones.

A abertura do grimório, bancada, estudo e coleta aguarda a criação assíncrona da janela antes de trazê-la para frente. Cliques rápidos reutilizam a janela em abertura. Testes de regressão cobrem o erro `Cannot read properties of undefined (reading 'style')`, foco após fechar uma janela e atualizações do inventário sem mudar o foco.

Testes automatizados cobrem regras de ND, importação, tradução, montagem de receitas, estudo aleatório, permissão do mestre, aprovação, recusa, quantidades, repetição de aprovação e restauração após falhas. A coleta automática também verifica o token inimigo, os PV, a anatomia cadastrada, o inventário de destino, a exigência de Monster Harvesting Tools, ferramentas removidas durante o pedido, armazenamento no contêiner, retirada livre, pedidos simultâneos, partes já retiradas e recuperação após falhas. A bancada tem testes de reserva de unidades, troca e remoção de materiais, compatibilidade, origem dos itens arrastados e mudanças no inventário. Componentes dentro do contêiner continuam cobertos pelos testes de estudo e fabricação.

A interface possui um teste em navegador com o CSS real e as APIs do Foundry simuladas: bloqueio sem ferramentas, atualização ao adicionar ou remover o contêiner, coleta automática e manual para dentro dele, retirada livre dos componentes, coleta por ícones, grimório, estudo e revelação de receitas, anúncio bilíngue no chat, arrasto HTML5 da bolsa e de uma ficha separada, rejeição de materiais incompatíveis ou de outro personagem, pedido sem consumo antecipado e layout em janela compacta. A integração de Contaminação foi conferida no código oficial do D&D 5e 5.3.1 e no código local do D&D 5e 6.0.6 com Foundry V14.370. A compatibilidade de instalação permite as gerações 13 e 14, e o manifesto mantém V13.351 como versão verificada. A geração 14 ainda precisa de validação integrada em um mundo real.

Esta versão ainda precisa de uma sessão de validação dentro de um mundo real do Foundry, especialmente para fichas de terceiros e módulos que substituem o descanso padrão. Não foi instalado nem alterado nenhum mundo durante o desenvolvimento.
