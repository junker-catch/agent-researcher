# Agent Research

一个**对话式 Agent 研究助手**。用户通过自然语言提出研究需求，Agent 自动完成意图分析、方向澄清、计划确认、工具执行、报告生成五个阶段，最终输出结构化研究报告。

核心特征：**人机协作（Human-in-the-loop）+ 透明执行（Transparent Execution）**。

---

## 技术栈

- **Next.js 16** + **React 19** + **TypeScript**
- **Tailwind CSS 4**
- **Framer Motion** — 流畅动画
- **Claude API** — LLM 意图分析与报告生成
- **Tavily API** — 网络搜索
- **Firecrawl API** — 网页抓取
- **Upstash Redis** — 会话状态持久化

---

## 快速开始

```bash
npm install
```

复制环境变量并填入 API Key：

```bash
cp .env.example .env.local
```

需要的 Key：
- `ANTHROPIC_API_KEY`
- `TAVILY_API_KEY`
- `FIRECRAWL_API_KEY`
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

启动开发服务器：

```bash
npm run dev
```

---

## 核心交互流程

```
用户输入
  ↓
analyzing（LLM 分析意图）
  ↓
  ├─→ greeting ──→ 友好回复
  ├─→ clarify ──→ 给出 3-5 个研究方向选项
  └─→ confirm ──→ 生成研究计划并等待用户确认
                      ↓ 用户点击"确认开始"
                  executing ──→ 实时显示工具执行状态（SSE 推送）
                      ↓
                  completed ──→ 输出结构化报告
```

---

## 项目结构

```
src/
├── app/
│   ├── api/chat/route.ts          # 主对话 API
│   ├── api/chat/stream/route.ts   # SSE 实时状态流
│   ├── page.tsx                   # 聊天界面
│   └── layout.tsx
├── components/chat/
│   ├── ChatMessage.tsx
│   ├── OptionCard.tsx
│   ├── ConfirmCard.tsx
│   ├── ToolStatus.tsx
│   └── ReportCard.tsx
├── lib/
│   ├── orchestration/             # 编排层
│   │   ├── types.ts
│   │   ├── state-machine.ts
│   │   ├── intent-analyzer.ts
│   │   ├── task-planner.ts
│   │   └── result-synthesizer.ts
│   ├── tools/                     # 工具层
│   │   ├── index.ts
│   │   ├── web-search.ts
│   │   └── web-scraper.ts
│   └── store/kv.ts                # Redis 会话存储
```

---

## 演示注意

- 工具执行上限：**最多 5 次搜索 + 3 次抓取**
- 速率限制：**每 IP 每分钟 5 次请求**
- 执行中用户发送新消息会自动中止当前研究并重试

---

Generated with [Claude Code](https://claude.com/claude-code).
