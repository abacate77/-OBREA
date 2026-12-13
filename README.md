# OBREA — Obunga Reverse Engineer Anything

**Analyze. Understand. Rebuild.**

OBREA é uma skill unificada para Codex que coordena ferramentas existentes de análise autorizada de software, observação visual, reconstrução independente e verificação. Não substitui os motores originais nem reivindica autoria sobre eles.

## O que a OBREA acrescenta (v0.1.0)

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
