# Mercadinho RPG

Sistema web para gerenciamento de uma campanha de RPG entre amigos, com identidade visual inspirada em um portal corporativo de supermercado.

## Sobre o projeto

O **Mercadinho RPG** foi pensado para centralizar as fichas dos personagens e a administração da campanha. A proposta inclui uma área individual para jogadores consultarem e editarem suas fichas e um painel do mestre para gerenciar cadastros e acompanhar os personagens.

## Tecnologias

A versão atualmente presente neste repositório utiliza:

- **TypeScript** — tipagem e desenvolvimento da aplicação.
- **React** — construção da interface em componentes.
- **Vite** — ambiente de desenvolvimento e build.
- **Lucide React** — ícones da interface.
- **CSS** — estilos, layout e temas visuais.

> **Nota:** o `package.json` e os arquivos atualmente publicados neste repositório ainda não incluem a integração com Firebase. Quando a integração estiver presente no código enviado, esta seção poderá ser atualizada para documentar Authentication, Cloud Firestore e as regras de segurança utilizadas.

## Executar localmente

Pré-requisitos: Node.js e npm.

```bash
npm install
npm run dev
```

Para gerar a versão de produção:

```bash
npm run build
npm run preview
```

## Status

Projeto em desenvolvimento, com foco em fichas de personagem, gerenciamento de jogadores e ferramentas para o mestre da campanha.
