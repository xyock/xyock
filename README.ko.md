# XYOCK — AI로 배우고, 만들고, 성장하는 공간

<div align="center">

**코딩과 학습을 위한 AI 워크스페이스**

<a href="https://xyock.github.io/xyock/">
  <img src="https://raw.githubusercontent.com/xyock/xyock/main/assets/xyock-badge.svg" alt="xyock 공식 배지" width="260">
</a>

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open-7AE5B3?style=for-the-badge&logo=github)](https://xyock.github.io/xyock/)
[![GitHub](https://img.shields.io/badge/GitHub-xyock%2Fxyock-181717?style=for-the-badge&logo=github)](https://github.com/xyock/xyock)
[![최신 릴리스](https://img.shields.io/badge/Latest%20Release-V.0.2-9B8CFF?style=for-the-badge&logo=github)](https://github.com/xyock/xyock/releases/latest)

[서비스 열기](https://xyock.github.io/xyock/) · [도움말](https://xyock.github.io/xyock/help.html)

</div>

## ✦ XYOCK API Key — 발급 빠른 시작

> [!TIP]
> **나만의 XYOCK API Key 발급하기**
>
> 1. [XYOCK](https://xyock.github.io/xyock/)에 **로그인**합니다. API Key 관리는 로그인한 계정에서만 사용할 수 있습니다.
> 2. **API & Developers** 화면을 엽니다. 노트북·데스크톱에서는 사이드바의 반짝이는 열쇠 아이콘을 누르고, 휴대폰에서는 메뉴를 열어 **API & Developers** 버튼을 누릅니다.
> 3. **New API key**를 선택합니다.
> 4. **Token name**에 키를 구분할 이름을 입력합니다. 예: `My website`, `Python project`.
> 5. 만료 기간을 선택합니다: **30일, 90일, 180일, 1년 또는 Unlimited(무제한)**.
> 6. **Create key**를 누릅니다. 다음 형식의 키가 생성됩니다: `xyock_` 뒤에 대문자·소문자 알파벳과 숫자를 섞은 무작위 32자.
> 7. **복사** 버튼을 누르거나 `.txt` 파일을 다운로드합니다. 발급 직후 화면에서는 눈 모양 버튼으로 키를 표시하거나 숨길 수 있습니다.
>
> **중요:** 전체 키 문자열은 발급 직후에만 표시됩니다. **Done**을 누르거나 화면을 닫기 전에 반드시 복사하거나 다운로드하세요. 나중에 기존 키의 원문을 다시 확인할 수는 없습니다.

### 발급한 키 관리하기

- **Your keys** 목록에서 키 이름, 일부가 가려진 키, 생성일, 만료일, 마지막 사용일(정보가 있는 경우), 상태를 확인할 수 있습니다.
- 보안을 위해 기존 키는 전체 문자열 대신 마스킹된 값과 마지막 네 글자만 표시됩니다.
- **Revoke**를 누르면 해당 키가 폐기 상태로 바뀝니다. 폐기한 키는 사용하지 마세요.
- 계정당 활성 키는 최대 **5개**입니다. 한도에 도달하면 기존 키 하나를 폐기한 뒤 새 키를 발급하세요.
- 선택할 수 있는 만료 기간은 30일, 90일, 180일, 1년 또는 Unlimited(무제한)입니다.

### API Key 보안 수칙

- API Key는 비밀번호처럼 취급하세요. 공개 저장소, 스크린샷, 채팅 메시지, 이슈 제보 등에 올리지 마세요.
- 공개 HTML, 브라우저 JavaScript, 모바일 앱/APK 내부에 넣지 마세요. 파일을 열어보는 사람이 키를 추출할 수 있습니다.
- 서버에서 사용할 때는 비공개 환경 변수나 시크릿 관리 서비스에 보관하세요.
- 키가 노출된 것 같으면 즉시 폐기하고 새 키를 발급하세요.

> [!WARNING]
> **현재 가능한 기능:** XYOCK은 계정별 API Key 발급과 관리 기능(생성, 발급 직후 표시/숨기기, 복사, 다운로드, 목록 조회, 폐기)을 제공합니다.
>
> **아직 제공되지 않는 기능:** 현재 발급한 키를 받아 AI 답변을 생성하는 공개 XYOCK 추론/채팅 완성 API는 아직 연결되지 않았습니다. 따라서 외부 앱에서 이 키로 AI 답변을 요청할 수는 없습니다. 사용량 집계와 대시보드에 제안값으로 표시된 월간·요청·토큰 한도도 아직 실제로 집행되지 않습니다. 공개 API와 한도 적용은 정식 제공 시 별도로 안내할 예정입니다.

---

## 개요
## 개요

XYOCK은 프로그래밍, 기술 학습, 아이디어 탐색을 돕는 브라우저 기반 AI 채팅 서비스입니다. 어두운 테마의 가벼운 인터페이스와 대화 맥락 기능을 제공합니다.

## 주요 기능

- **AI 채팅** — 질문하고 아이디어를 탐색하며 프로그래밍 도움을 받을 수 있습니다.
- **코드 지원** — 여러 프로그래밍 언어의 코드 작성과 설명을 요청할 수 있습니다.
- **대화 맥락** — 이전 대화를 바탕으로 후속 질문을 이어갈 수 있습니다.
- **환경설정 기억** — 저장한 선호 설정을 브라우저에 보관하고 이후 요청에 활용합니다.
- **시크릿 채팅** — 일반 대화 기록과 분리된 별도 채팅 세션을 제공합니다.
- **대화 기록** — 설정된 로그인 및 백엔드 기능에 따라 대화를 저장하고 다시 열 수 있습니다.
- **GitHub 도구** — 저장소와 관련된 작업을 지원합니다.
- **모델 선택** — 서비스에 설정된 AI 모델 중에서 선택할 수 있습니다.
- **API 키 관리** — 로그인한 사용자는 `xyock_` API 키를 발급하고, 표시/숨기기, 복사, 다운로드, 조회 및 폐기할 수 있습니다.

## 다운로드

네이티브 설치 파일은 소스 코드 릴리스와 별도로 관리됩니다.

- [Windows, macOS, Linux, Android 설치 파일](https://github.com/xyock/xyock/releases/tag/app-downloads)
- [XYOCK 다운로드 센터](https://xyock.github.io/xyock/download.html)

## 사용 기술

- HTML, CSS, JavaScript
- [Supabase](https://supabase.com/) — 백엔드 및 Edge Functions
- [Kilo AI](https://kilo.ai/) — 모델 게이트웨이
- [GitHub Pages](https://pages.github.com/) — 프런트엔드 호스팅

## 개발 환경 실행

저장소를 복제합니다.

```bash
git clone https://github.com/xyock/xyock.git
cd xyock
```

프런트엔드는 `xyock.html`을 브라우저에서 열거나 로컬 정적 웹 서버로 실행할 수 있습니다.

### macOS 로컬 코드 편집기 및 실행기

저장소에는 Piston 기반 코드 실행기가 포함되어 있습니다. Docker Desktop과 Python 3을 준비한 뒤 저장소 폴더에서 다음을 실행하세요.

```bash
chmod +x start-xyock.command
./start-xyock.command
```

실행이 완료되면 로컬 편집기를 `http://127.0.0.1:8000/`에서 사용할 수 있습니다. 신뢰할 수 없는 코드는 실행하지 마세요.

## 백엔드 배포

백엔드 함수는 `supabase/functions/`, 데이터베이스 마이그레이션은 `supabase/migrations/`에 있습니다. 별도 프로젝트에 배포할 경우 Supabase 프로젝트와 인증 설정을 본인 환경에 맞게 구성해야 합니다.

**비공개 API 키나 Supabase service-role 키를 프런트엔드 코드에 입력하지 마세요.** 서버 측 시크릿과 적절한 Row Level Security 정책을 사용하세요.

## 개인정보 및 보안

- 저장된 환경설정은 현재 브라우저의 `localStorage`에 보관되며, 자동으로 다른 기기에 동기화되지 않습니다.
- 시크릿 채팅은 종단 간 암호화 기능이 아닙니다. 비밀번호나 금융 정보 등 민감한 정보는 입력하지 마세요.
- 대화 기록 기능은 설정된 인증 및 데이터베이스 정책에 따라 달라집니다.
- AI가 생성한 코드는 사용하기 전에 검토하고 테스트하세요.

## 릴리스

정식 소스 릴리스에는 미스터리한 버전 표기 **✦ XYOCK V.0.2 ✦**를 사용합니다. Git 태그는 정렬과 버전 관리가 쉽도록 `V.0.2`로 유지합니다.

- [최신 릴리스](https://github.com/xyock/xyock/releases/latest)
- [전체 릴리스](https://github.com/xyock/xyock/releases)

## 프로젝트 상태

XYOCK은 계속 개발 중인 프로젝트입니다. 일부 연동 및 계정 기능은 실험적일 수 있으며, 제공 여부는 프로젝트 설정과 개발 상황에 따라 달라질 수 있습니다.

## 기여하기

버그 제보, 기능 제안 및 Pull Request를 환영합니다. 문제를 제보할 때는 기대한 동작, 실제 동작, 재현 단계, 사용 중인 브라우저와 운영체제 정보를 포함해 주세요.

## 라이선스

현재 저장소에는 별도의 라이선스가 지정되어 있지 않습니다. 라이선스가 추가되기 전까지 기본 저작권 규칙이 적용되며, 재사용이 자동으로 허용되는 것은 아닙니다.

---

<div align="center">

**XYOCK** · AI로 배우고, 만들고, 성장하세요.

</div>
---

<div align="center">

<details>
  <summary>🌐 Languages / 언어 선택</summary>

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
