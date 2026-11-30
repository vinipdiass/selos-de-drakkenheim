# Selos de Drakkenheim

Coleta de componentes de monstros, estudo de receitas, fabricação e Contaminação de Drakkenheim para **Foundry VTT V13 e V14** e **D&D 5e 5.3.x a 6.0.x**, com interface em português.

## Instalação

Na tela inicial do Foundry, abra **Módulos adicionais → Instalar módulo** e cole este endereço em **Manifest URL**:

```text
https://github.com/vinipdiass/selos-de-drakkenheim/releases/latest/download/module.json
```

Depois, ative **Selos de Drakkenheim** em **Gerenciar módulos** no seu mundo D&D 5e. Para atualizar, use **Atualizar** na lista de módulos.

O pacote permite Foundry V13.347 ou posterior das gerações 13 e 14 e D&D 5e 5.3.x a 6.0.x. O manifesto mantém V13.351 como versão verificada. A integração de V14 ainda precisa de uma sessão em mundo real. Não exige Socketlib.

## Recursos

- Contaminação de 0 a 6 com controles na aba de efeitos, infecções cumulativas, sintomas nos descansos, Enfraquecido e rolagens de progressão e mutação no chat.
- Coleta por ícones ao clicar com o botão direito em um inimigo com 0 PV.
- Coleta exige um Container chamado **Monster Harvesting Tools** e guarda os componentes dentro dele.
- Estudo no descanso longo descobre receitas aleatórias compatíveis ainda desconhecidas; o limite padrão usa o modificador de Inteligência.
- **Estudar** permanece disponível no grimório e na bancada. Fora do descanso, o jogador envia componentes e o mestre aceita ou recusa antes do sorteio, sem consumir materiais ou análises do descanso.
- Controles das janelas usam SVGs locais para fechar e alternar controles.
- Descobertas anunciadas no chat com os nomes dos itens em português e inglês.
- Grimório, bancada com arrasto de componentes e fabricação com aprovação do mestre.
- O mestre pode ensinar e remover receitas de um personagem.
- O mestre vincula itens físicos às receitas pelo ícone do grimório ou pelo catálogo. Os vínculos e ícones são globais, com vários resultados por raridade.
- Sem resultado vinculado, o jogador consulta a receita, mas não pode forjá-la. O item escolhido é entregue ao inventário do solicitante após a aprovação.
- **Ver item** no grimório e na bancada mostra a descrição e os detalhes públicos de cada resultado vinculado, inclusive de compêndios restritos ao mestre.
- Componentes superiores podem atender a requisitos de raridade menor.
- A coleta pode ser configurada por token do mapa ou token protótipo; criaturas sem cadastro recebem uma anatomia inicial estimada.
- O estudo apresenta os materiais disponíveis antes dos indisponíveis.

Leia o [manual completo](selos-de-drakkenheim/README.md) para configurar criaturas, receitas e itens de resultado. Os [Releases](https://github.com/vinipdiass/selos-de-drakkenheim/releases) incluem o manifesto e o ZIP para instalação manual.

## Desenvolvimento e validação

Os arquivos de execução estão em `selos-de-drakkenheim/`. O catálogo importa 223 monstros, 73 receitas e 345 registros de ingredientes da planilha fornecida ao projeto. A planilha original e arquivos de mundos do Foundry não são distribuídos neste repositório. As referências das imagens externas estão no manual.

Com Node.js 22 ou posterior:

```shell
node --test tests/*.test.mjs
node tools/check.mjs
```

Para gerar o ZIP no Windows:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/package.ps1
```

A versão 1.5.0 passou em 190 testes automatizados e verificações de interface com APIs simuladas e o CSS do Foundry. A Contaminação foi conferida em duas sessões de mestre e jogador, incluindo efeitos cumulativos, testes de mutação, descanso, Enfraquecido, comandos concorrentes e preservação do inventário. Os hooks foram conferidos no código oficial do D&D 5e 5.3.1 e no sistema 6.0.6 instalado com Foundry V14.370. A validação em navegador ainda precisa ser complementada por uma sessão em mundo real, especialmente em V14 e com fichas ou módulos de descanso de terceiros.
