# AI Chat Assistant

一个基于 Vite、React、TypeScript 的 AI 聊天助手，使用阿里云百炼兼容 OpenAI 的聊天接口，并通过 Vercel Serverless API 代理保护服务端密钥。

## 线上地址

- Production: https://ai-chat-assistant-drab.vercel.app

## 技术栈

- Vite
- React
- TypeScript
- Tailwind CSS
- Vercel Serverless Functions
- 阿里云百炼 DashScope 兼容模式接口

## 本地开发

```bash
npm install
npm run dev
```

本地开发前复制环境变量示例：

```bash
cp .env.example .env
```

然后在 `.env` 中配置：

```bash
QWEN_API_KEY=your_qwen_api_key_here
QWEN_API_URL=https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions
QWEN_MODEL=qwen-plus
```

## 构建

```bash
npm run build
```

## 代码检查

```bash
npm run lint
```

## 部署说明

项目已部署到 Vercel。生产环境需要在 Vercel Project Settings 中配置以下环境变量：

- `QWEN_API_KEY`
- `QWEN_API_URL`
- `QWEN_MODEL`

注意：真实 API Key 不要提交到 GitHub。项目中的 `.env` 已加入 `.gitignore`，请只提交 `.env.example`。
