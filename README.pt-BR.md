# XYOCK — Aprenda, crie e evolua com IA

<div align="center">

**Um espaço de trabalho com IA para programação e aprendizado**

<a href="https://xyock.github.io/xyock/">
  <img src="https://raw.githubusercontent.com/xyock/xyock/main/assets/xyock-badge.svg" alt="Selo oficial xyock" width="260">
</a>

[![Demonstração](https://img.shields.io/badge/Live%20Demo-Open-7AE5B3?style=for-the-badge&logo=github)](https://xyock.github.io/xyock/)
[![GitHub](https://img.shields.io/badge/GitHub-xyock%2Fxyock-181717?style=for-the-badge&logo=github)](https://github.com/xyock/xyock)

[Abrir XYOCK](https://xyock.github.io/xyock/) · [Ajuda](https://xyock.github.io/xyock/help.html)

</div>

---

## Visão geral

XYOCK é um serviço de chat com IA baseado no navegador, criado para ajudar com programação, aprendizado de conceitos técnicos e exploração de ideias. Ele oferece uma interface escura e simples, além de contexto de conversa.

## Recursos principais

- **Chat com IA** — Faça perguntas, explore ideias e receba ajuda com programação.
- **Assistência de código** — Solicite códigos e explicações em várias linguagens de programação.
- **Contexto da conversa** — Continue conversas considerando as mensagens anteriores.
- **Memorizar preferências** — Salve preferências no navegador e utilize-as em solicitações futuras.
- **Chat secreto** — Oferece uma sessão separada do histórico normal de conversas.
- **Histórico de conversas** — Salve e reabra conversas conforme a configuração de autenticação e do backend.
- **Ferramentas do GitHub** — Oferece suporte a fluxos de trabalho relacionados a repositórios.
- **Seleção de modelos** — Escolha entre os modelos de IA configurados no serviço.

## Tecnologias

- HTML, CSS e JavaScript
- [Supabase](https://supabase.com/) — serviços de backend e Edge Functions
- [Kilo AI](https://kilo.ai/) — gateway de modelos
- [GitHub Pages](https://pages.github.com/) — hospedagem do frontend

## Desenvolvimento local

Clone o repositório:

```bash
git clone https://github.com/xyock/xyock.git
cd xyock
```

Você pode abrir `xyock.html` no navegador ou executar o frontend com um servidor web estático local.

### Editor e executor de código local para macOS

O repositório inclui um executor de código baseado no Piston. Instale o Docker Desktop e o Python 3 e, na pasta do repositório, execute:

```bash
chmod +x start-xyock.command
./start-xyock.command
```

Após a inicialização, o editor local estará disponível em `http://127.0.0.1:8000/`. Não execute códigos em que você não confia.

## Implantação do backend

As funções do backend ficam em `supabase/functions/` e as migrações do banco de dados em `supabase/migrations/`. Para implantar em outro projeto, configure o projeto Supabase e a autenticação de acordo com seu ambiente.

**Não coloque chaves de API privadas nem a chave service-role do Supabase no código do frontend.** Use segredos no servidor e políticas adequadas de Row Level Security.

## Privacidade e segurança

- As preferências salvas ficam no `localStorage` do navegador atual e não são sincronizadas automaticamente com outros dispositivos.
- O Chat secreto não possui criptografia de ponta a ponta. Não informe senhas, dados financeiros ou outras informações confidenciais.
- O histórico de conversas depende da autenticação e das políticas do banco de dados configuradas.
- Revise e teste o código gerado por IA antes de utilizá-lo.

## Estado do projeto

XYOCK continua em desenvolvimento. Algumas integrações e funções de conta podem ser experimentais; a disponibilidade depende da configuração e do andamento do projeto.

## Como contribuir

Relatos de bugs, sugestões de recursos e Pull Requests são bem-vindos. Ao relatar um problema, informe o comportamento esperado, o que aconteceu de fato, as etapas para reproduzi-lo e os detalhes do navegador e do sistema operacional.

## Licença

Este repositório ainda não possui uma licença especificada. Até que uma licença seja adicionada, aplicam-se as regras padrão de direitos autorais, e a reutilização não é automaticamente permitida.

---

<div align="center">

<details>
  <summary>🌐 Languages / Langue</summary>

  <p>
    <a href="./README.md">🇺🇸 English</a> ·
    <a href="./README.ko.md">🇰🇷 한국어</a> ·
    <a href="./README.ja.md">🇯🇵 日本語</a> ·
    <a href="./README.zh-CN.md">🇨🇳 简体中文</a>
  </p>
  <p>
    <a href="./README.es.md">🇪🇸 Español</a> ·
    <a href="./README.fr.md">🇫🇷 Français</a> ·
    <a href="./README.de.md">🇩🇪 Deutsch</a> ·
    <a href="./README.pt-BR.md">🇧🇷 Português (Brasil)</a>
  </p>
</details>

</div>
