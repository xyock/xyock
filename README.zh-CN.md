# XYOCK — 用 AI 学习、创造与成长

<div align="center">

**面向编程与学习的 AI 工作空间**

<a href="https://xyock.github.io/xyock/">
  <img src="https://raw.githubusercontent.com/xyock/xyock/main/assets/xyock-badge.svg" alt="xyock 官方徽标" width="260">
</a>

[![在线体验](https://img.shields.io/badge/Live%20Demo-Open-7AE5B3?style=for-the-badge&logo=github)](https://xyock.github.io/xyock/)
[![GitHub](https://img.shields.io/badge/GitHub-xyock%2Fxyock-181717?style=for-the-badge&logo=github)](https://github.com/xyock/xyock)

[打开 XYOCK](https://xyock.github.io/xyock/) · [帮助中心](https://xyock.github.io/xyock/help.html)

</div>

---

## 项目简介

XYOCK 是一款基于浏览器的 AI 聊天服务，旨在帮助用户编程、学习技术知识和探索创意。它采用简洁的深色界面，并支持对话上下文。

## 主要功能

- **AI 聊天** — 提出问题、探索想法并获取编程帮助。
- **代码辅助** — 使用多种编程语言请求代码编写和讲解。
- **对话上下文** — 根据之前的消息继续交流。
- **记住偏好** — 将保存的偏好设置存储在浏览器中，并用于后续请求。
- **隐私聊天** — 提供与常规聊天记录分开的独立会话。
- **聊天记录** — 根据身份验证和后端配置保存并重新打开对话。
- **GitHub 工具** — 支持与代码仓库相关的工作流程。
- **模型选择** — 从服务配置的 AI 模型中进行选择。

## 技术栈

- HTML、CSS、JavaScript
- [Supabase](https://supabase.com/) — 后端服务与 Edge Functions
- [Kilo AI](https://kilo.ai/) — 模型网关
- [GitHub Pages](https://pages.github.com/) — 前端托管

## 本地开发

克隆代码仓库：

```bash
git clone https://github.com/xyock/xyock.git
cd xyock
```

可以在浏览器中打开 `xyock.html`，也可以使用本地静态 Web 服务器运行前端。

### macOS 本地代码编辑器与运行器

仓库包含基于 Piston 的代码运行器。请先安装 Docker Desktop 和 Python 3，然后在仓库目录中运行：

```bash
chmod +x start-xyock.command
./start-xyock.command
```

启动后，可通过 `http://127.0.0.1:8000/` 使用本地编辑器。请勿运行不可信的代码。

## 后端部署

后端函数位于 `supabase/functions/`，数据库迁移文件位于 `supabase/migrations/`。部署到其他项目时，请根据自己的环境配置 Supabase 项目和身份验证设置。

**不要将私有 API 密钥或 Supabase service-role 密钥写入前端代码。** 请使用服务端密钥和适当的 Row Level Security 策略。

## 隐私与安全

- 保存的偏好设置存储在当前浏览器的 `localStorage` 中，不会自动同步到其他设备。
- 隐私聊天并非端到端加密。请勿输入密码、金融信息或其他敏感信息。
- 聊天记录功能取决于已配置的身份验证和数据库策略。
- 使用 AI 生成的代码前，请先检查并测试。

## 项目状态

XYOCK 仍在持续开发中。部分集成和账户功能可能处于实验阶段，具体可用性取决于项目配置和开发进度。

## 参与贡献

欢迎提交 Bug 报告、功能建议和 Pull Request。报告问题时，请提供预期行为、实际行为、复现步骤以及浏览器和操作系统信息。

## 许可证

此代码仓库目前尚未指定许可证。在添加许可证之前，默认版权规则仍然适用，代码并不会因此自动获得再使用许可。

---

<div align="center">

<details>
  <summary>🌐 Languages / 言語を選択</summary>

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
