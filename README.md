# OBREA — Obunga Reverse Engineer Anything

**Analyze. Understand. Rebuild.**

OBREA é uma skill unificada para Codex que coordena ferramentas existentes de análise autorizada de software, observação visual, reconstrução independente e verificação. Não substitui os motores originais nem reivindica autoria sobre eles.

## Prompt modelo — máximo desempenho

Use o **[MASTER PROMPT](MASTER_PROMPT.md)**: um modelo reutilizável para ChatGPT, Codex e Claude Code, com planejamento, seleção de módulos, fidelidade visual e dinâmica, refinamento, validação e gestão de recursos. Copie o prompt, preencha seu objetivo e utilize-o com a OBREA disponível no ambiente. Ele não instala ferramentas nem altera limites de processamento.

## O que a OBREA acrescenta (v0.1.1)

| Recurso | Implementação atual |
| --- | --- |
| Entrada única | `$obrea`, com dez modos e confirmação de escopo |
| Coordenação | Rotas para REA, Craft Anything, Companion e Games em uma sessão |
| Sessões locais | Arquivos separados de escopo, evidências, requisitos, design, decisões, testes e limitações |
| Instalação | Script Windows x64, revisões fixadas e verificação SHA-256 e assinatura do Craft CLI |
| Diagnóstico | Verifica revisões, arquivos, resposta dos CLIs e dependências no PATH |
| Validação | Teste de exemplo REA Games: 19/19 casos, 24.044 entradas, 24.063 estados idênticos no ambiente de desenvolvimento |

Os resultados acima não representam uma garantia de equivalência de qualquer aplicativo. A OBREA acrescenta coordenação, instalação e gestão de evidências; as capacidades de engenharia reversa e verificação pertencem aos respectivos motores upstream.

## Instalação (Windows x64)

Requisitos: Git, Node.js 22+, PowerShell. Revise o script antes de executar.

```powershell
.\install.ps1
# Ou escolher um disco:
.\install.ps1 -Root D:\ObungaREA
```

Reinicie o Codex e invoque `$obrea`. Se a REA original estiver ativa, preserve seu backup e desative apenas a entrada antiga; mantenha o MCP. Se o servidor REA não estiver registrado, configure-o separadamente conforme a documentação oficial. Não instale as outras skills como entradas duplicadas.

## Modos

1. Funcionamento e arquitetura
2. Design, telas e navegação
3. Capturar prints, vídeos e áudio
4. Reconstruir interface
5. Reconstruir funcionalidades
6. Jogos, mods e animações
7. Comparar e validar
8. ULTRA REBUILD
9. Retomar sessão
10. Diagnóstico

Os modos são rotas de trabalho; sua disponibilidade depende dos motores e das ferramentas instaladas.

## Créditos e licenças

| Projeto | Autores e colaboradores | Licença upstream | Contribuição |
| --- | --- | --- | --- |
| [REA — Reverse Engineer Anything](https://github.com/morluto/rea) | morluto e colaboradores | MIT | Análise técnica de artefatos e evidências de execução |
| [Craft Anything](https://github.com/storytold/craft-anything) | ArtCraft Team e colaboradores do Craft Anything | MIT / Apache 2.0 (consulte o upstream) | Motor de observação e reconstrução |
| [REA Reconstruction Companion](https://github.com/ShadowSwaps/REA-Reconstruction-Companion) | ShadowSwaps e colaboradores | MIT | Requisitos, evidências e validação de reconstruções |
| [REA Games](https://github.com/erkamyaman/rea-games) | Erkam Yaman e colaboradores do rea-games | MIT | Testes reproduzíveis de comportamento de jogos |

Agradecemos a todos os autores, mantenedores e colaboradores, inclusive os das dependências transitivas. Consulte [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) e os avisos de cada projeto original. O arquivo engines.lock.json registra as revisões e o pacote utilizados. Este repositório não redistribui o código-fonte nem os binários upstream; o instalador obtém os componentes dos seus respectivos repositórios. A OBREA é uma integração independente, sem afiliação oficial.

## Diagnóstico e testes

No diretório de instalação: `node obunga.mjs doctor`, `node obunga.mjs menu`, `node obunga.mjs craft-capabilities` e `node obunga.mjs games-test`.

## Limitações e próximos passos

- Validar a sessão completa no Codex e a conexão MCP em execução.
- Configurar e testar ADB, Scrcpy, FFmpeg e automação Windows.
- Implementar captura audiovisual, análise de animações e comparação visual integradas.
- Melhorar testes de ponta a ponta e recuperação de sessões.

Use apenas software cuja análise seja autorizada, dados fictícios e recursos licenciados. Não contorne proteções nem publique credenciais, dados privados, sessões ou capturas. A presença de um motor não confirma a disponibilidade de todas as suas capacidades.


## v0.1.1 — testes e componentes adicionais

- MCP REA 6.10.1: initialize e tools/list aprovados (263 ferramentas anunciadas; não testadas individualmente).
- Detecção local de ADB, MuMu, Scrcpy e FFmpeg. Scrcpy 5.1 e FFmpeg 8.1 foram instalados e seus pacotes conferidos com SHA-256.
- Teste sintético audiovisual: vídeo com áudio gerado, 20 quadros extraídos, SSIM 1 para imagens iguais e 0,333334 para diferentes.
- Teste web isolado com Playwright: três estados, duas transições, capturas e propriedades visuais; sem acesso a contas ou sites reais.
- Checkpoints locais e retomada de sessão; testes de assinatura Ed25519, integridade e proteção contra build antigo (4/4). Não existe canal de atualização em produção.
- A automação geral de aplicativos, gravação de apps reais, integração Figma, isolamento de executáveis desconhecidos e validação dentro do Codex continuam pendentes.

Instale as dependências opcionais de mídia com `./install-media.ps1 -Root D:\ObungaREA` (apenas com autorização de download). Os hashes e origens estão em `tools.lock.json`. Comandos adicionais: `node obunga.mjs mcp-test`, `android-doctor`, `new-session`, `session list`, `session resume ID`, `session visual-selftest ID`, `web-selftest ID`, `update-selftest` (prefixe os últimos com `node obunga.mjs`).

Créditos adicionais: [scrcpy](https://github.com/Genymobile/scrcpy) (Genymobile e colaboradores, Apache 2.0), [FFmpeg](https://ffmpeg.org/) e [FFmpeg-Builds](https://github.com/BtbN/FFmpeg-Builds) (build GPL, consulte avisos upstream), [Playwright](https://github.com/microsoft/playwright) (Microsoft e colaboradores, Apache 2.0). As ferramentas são obtidas externamente, não redistribuídas neste repositório.

Android/MuMu: Android 12 booted and ADB connected. The controlled Display Settings fixture produced a PNG (45,033 bytes) and a two-second Scrcpy recording (42,740 bytes, without audio). Command: `node obunga.mjs android-selftest ID SERIAL` for an explicitly authorized local emulator; it opens Display Settings and records only after checking foreground. Windows fixture: UI Automation InvokePattern was unsupported; this is an experimental, unpassed test. No arbitrary desktop capture has been validated.

## v0.1.2 - Windows control provider

UI Automation returned a Pane without InvokePattern on the controlled WinForms button. OBREA now tries UIA first and uses a bounded Win32 native button fallback for recognized classes in the authorized same-session process. It discovers child buttons from the selected window, reads identity and bounds, validates PID/name, and verifies state transitions. Regression: Home -> Settings -> Home, three states, two clicks, different fixture screenshots, and rejection of wrong PID/name. Run `node obunga.mjs windows-selftest ID` with a fresh session. Only the native WinForms fixture is validated; arbitrary desktop apps, Electron, WPF, custom-rendered controls and general desktop screenshot/video capture are not certified. No global mouse input or elevated access.

## v0.2.0 - modular expansion

See [MODULES.md](MODULES.md) for all 19 upstream repositories, optional runtimes and route selection; see [MODULE_TESTS.md](MODULE_TESTS.md) for actual smoke-test results and limitations. Install references separately with install-modules.ps1; optional runtime groups with install-runtimes.ps1. The single active skill remains obrea. No external model weights or commercial services are enabled.

## v0.2.1 - unified workflow and CrossCheck

See [WORKFLOW.md](WORKFLOW.md) for the mandatory adaptive plan, evidence gates, bounded refinement and shared module responsibilities. The workflow CLI and PNG comparator passed controlled component tests; this is not an autonomous complete reconstruction engine or a certification of live Codex execution.

## v0.2.2 - core systems

See [CORE_SYSTEMS.md](CORE_SYSTEMS.md) for AutoRefine, persistent per-session memory and managed resource profiles. Run `node obunga.mjs core-selftest` for the owned synthetic regression suite. General project code corrections remain agent-driven and require separate functional acceptance.

## v0.2.3 - advanced systems

See [ADVANCED_SYSTEMS.md](ADVANCED_SYSTEMS.md) for the twelve integrated systems and their limits. Run `node obunga.mjs advanced-selftest` for the controlled regression. Signed local update staging is implemented; production distribution remains disabled until key provisioning and installation validation.

## v0.2.4 - consolidated dependency approval

See [DEPENDENCY_CONSENT.md](DEPENDENCY_CONSENT.md). A read-only preflight collects all relevant missing tools and external requirements in one plan. Only explicitly approved catalog groups are installed; denied or manual items stay untouched. Run `node obunga.mjs dependency-selftest` to test the consent gate without installing anything.

## v0.2.5 - motion and interaction fidelity

See [MOTION_INPUT.md](MOTION_INPUT.md) for bounded video tracking, mobile browser touch replay and owned Windows key replay. Run `node obunga.mjs motion-input-selftest` for controlled tests. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for expanded upstream attribution. Native Android gesture automation and general-purpose input recording are not certified.
