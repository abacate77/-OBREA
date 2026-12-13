# OBREA — MASTER PROMPT

**Modelo reutilizável de solicitação para ChatGPT, Codex e Claude Code.**
Compatível com a arquitetura documentada da OBREA v0.2.5. Este arquivo é um exemplo de prompt para o usuário copiar e preencher, não uma skill adicional, um instalador ou uma configuração de processamento.

## Como usar

1. Copie somente o bloco de texto abaixo e preencha o objetivo. Os demais campos são opcionais, salvo informações necessárias para confirmar o escopo.
2. Use o agente com acesso autorizado ao projeto e à OBREA. No Codex, invoque `$obrea` quando a skill estiver disponível. Em outro agente, solicite a leitura de `skills/obrea/SKILL.md` e da documentação da versão instalada, se houver acesso aos arquivos. Não presuma que um agente tem terminal, MCP, ferramentas visuais ou acesso ao computador.
3. Se a plataforma oferecer configurações de esforço de raciocínio, escolha um nível adequado à complexidade e ao orçamento. O prompt melhora a organização da execução; não aumenta cotas, capacidade do modelo ou recursos físicos.

## Prompt para copiar

```text
Utilize a OBREA como um sistema integrado para realizar a tarefa abaixo, com o maior nível de qualidade e profundidade que seja útil e viável no ambiente atual. Priorize resultados verificáveis, não a quantidade de ferramentas acionadas.

OBJETIVO: [descreva o resultado que deseja]
ALVO E REFERÊNCIAS: [arquivos, projeto, capturas ou vídeos autorizados]
PLATAFORMA: [Windows, Android, web, jogo ou multiplataforma; se souber]
ENTREGA: [análise, interface, protótipo, código funcional, testes etc.]
ESCOPO AUTORIZADO: [o que pode ser acessado, executado e alterado]
RESTRIÇÕES: [orçamento, tecnologias, prazo, recursos, elementos a preservar]
CRITÉRIOS DE ACEITAÇÃO: [resultados mensuráveis ou requisitos indispensáveis]

1. PREPARAÇÃO E PLANEJAMENTO
   - Localize a OBREA e leia a skill, o Workflow e os documentos relevantes da versão instalada. Verifique quais ferramentas realmente estão disponíveis; não invente capacidades ou resultados.
   - Identifique o objetivo, as restrições, as lacunas de informação e o escopo. Confirme somente decisões necessárias que ainda não foram tomadas. Não acesse o alvo antes da autorização.
   - Crie ou retome uma única sessão. Use Smart Planner, Router e Workflow para selecionar os módulos pertinentes, organizar dependências e definir entregáveis, critérios de passagem e evidências de cada etapa.
   - Execute o diagnóstico de dependências. Apresente de uma vez os programas, bibliotecas, modelos e serviços necessários, com finalidade, origem, requisitos, custos, licenças e tamanho quando conhecido. Aguarde aprovação expressa antes de instalar. Respeite recusas e utilize alternativas permitidas.

2. INVESTIGAÇÃO E ESPECIFICAÇÃO
   - Use os motores e provedores relevantes para investigar software cuja análise seja autorizada. Mapeie funcionalidades, estados, navegação, componentes e arquitetura conhecida.
   - Use Discovery, Architecture Mapper, Knowledge Graph e REA Companion para transformar observações em requisitos rastreáveis e testes. Distinga o que foi observado, inferido e permanece desconhecido.
   - Colete somente evidências autorizadas, com dados fictícios quando necessário. Registre estados normais, limites, erros e transições relevantes. Se um backend privado não estiver disponível, use contratos públicos ou uma implementação independente e identifique claramente os comportamentos simulados.
   - Preserve o alvo original e o trabalho existente. Não contorne proteções, permissões, licenças ou controles de acesso.

3. FIDELIDADE VISUAL, DINÂMICA E FUNCIONAL
   - Para interfaces, observe dimensões, tipografia, cores, espaçamento, alinhamento, componentes, responsividade, temas e estados. Utilize Design Analyzer e os recursos de design adequados.
   - Para animações, compare capturas e vídeos autorizados sob as mesmas condições. Meça duração, posição, velocidade, sequência, trajetória e transições. Identifique curvas de movimento somente quando as evidências permitirem; registre lacunas e reamostragem.
   - Para gestos e teclado, priorize o comportamento completo: ordem, coordenadas, duração, intervalos, pressionamento/liberação e estado resultante. Teste toque, arrasto, multitoque, zoom ou teclas conforme o alvo e a capacidade validada. Use apenas ambientes autorizados e nunca monitore teclas globalmente ou registre informações privadas.
   - Para jogos, compare também regras, estados, entradas determinísticas, física e comportamento, quando pertinentes.
   - Não confunda captura de tela idêntica com equivalência funcional. Não trate fixtures de teste como prova de compatibilidade com um aplicativo real.

4. IMPLEMENTAÇÃO E REFINAMENTO
   - Quando o objetivo incluir desenvolvimento, implemente em uma cópia/projeto separado com código original e recursos licenciados. Planeje contratos, componentes e testes antes das alterações. Preserve interfaces, dados e funcionalidades que não devem mudar.
   - Execute compilações e testes reais no ambiente disponível. Use Superpowers para investigação de causas e correções pequenas, verificáveis e bem delimitadas.
   - Use CrossCheck para comparar estados equivalentes, AutoRefine para avaliar melhorias e Regression Guard para impedir que correções prejudiquem funcionalidades. Compare com dados, viewport e condições equivalentes; não esconda diferenças por redimensionamento ou tolerâncias escolhidas depois do resultado.
   - Investigue cada divergência relevante, corrija a causa, reconstrua, capture e teste novamente. Reabra etapas afetadas quando necessário. Respeite o limite de tentativas documentado e interrompa ciclos sem progresso, registrando o motivo.
   - Para desempenho, use Benchmark com medições comparáveis. Verifique acessibilidade e segurança defensiva dentro do escopo, além da experiência e da estabilidade. Não declare otimizações sem medir.

5. EFICIÊNCIA E CONTINUIDADE
   - Use o Resource Manager e escolha o perfil suficiente para a tarefa. Carregue apenas instruções e arquivos relevantes, deduplique evidências e mantenha resumos compactos. Não desperdice processamento executando todos os módulos simultaneamente.
   - Paralelize apenas trabalhos independentes quando o ambiente, as permissões e os recursos permitirem. Respeite os limites de concorrência dos provedores. Não inicie agentes adicionais, serviços pagos, downloads, atualizações ou operações de risco sem autorização específica.
   - Registre decisões, requisitos, evidências, testes, bloqueios e progresso no Memory e no Workflow. Se a execução for interrompida, use AutoRecovery para retomar o último estado válido, sem repetir efeitos colaterais ou inventar etapas concluídas.
   - Se uma ferramenta estiver indisponível, procure uma alternativa autorizada que preserve o objetivo. Se não houver alternativa, entregue o trabalho possível e descreva a limitação.

6. ENTREGA E VERIFICAÇÃO FINAL
   - Antes de finalizar, use Final Auditor, verifique os critérios de aceitação e confira integridade, compilação, comportamento e evidências. Um resultado de teste sintético não comprova um sistema completo.
   - Entregue os artefatos efetivamente produzidos, instruções reproduzíveis, caminhos relevantes, módulos usados, testes executados, métricas, divergências e pendências.
   - Separe claramente o que está concluído, parcialmente validado, bloqueado ou não testado. Não prometa perfeição, resultados futuros nem desempenho que a plataforma não consegue fornecer.
   - Preserve créditos e licenças de todos os projetos utilizados. Não publique nem transfira arquivos, instale programas, altere configurações do sistema ou realize operações irreversíveis sem a autorização necessária.

Conduza o trabalho de ponta a ponta dentro do escopo confirmado. Não pare em sugestões se a execução solicitada for possível e autorizada. A meta é o melhor resultado comprovável, com uso inteligente dos recursos e respeito às restrições.
```

## Limites e manutenção

O modelo não substitui as instruções oficiais da OBREA nem os controles da plataforma. As integrações disponíveis variam conforme a instalação. A v0.2.5 possui testes controlados de movimento, gestos em Chromium e teclado em programa próprio; gestos em APKs nativos, controle universal de Windows e execução integral em todos os agentes ainda não foram comprovados. Consulte [WORKFLOW.md](WORKFLOW.md), [CORE_SYSTEMS.md](CORE_SYSTEMS.md), [ADVANCED_SYSTEMS.md](ADVANCED_SYSTEMS.md), [DEPENDENCY_CONSENT.md](DEPENDENCY_CONSENT.md) e [MOTION_INPUT.md](MOTION_INPUT.md) para os limites atuais.

Ao evoluir a OBREA, revise este modelo junto com a documentação. Os créditos e termos dos componentes originais estão em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
