# Agent Research 产品需求文档

## 1. 产品愿景

### 定位
一个**对话式 Agent 研究助手**，用户通过自然语言对话与 AI 交互，Agent 理解用户意图后自动规划并执行研究任务，最终生成结构化报告。

### 核心理念
- **对话即界面**：摒弃表单式交互，用户像聊天一样使用
- **人机协作**：AI 提供研究方案，人类确认方向，而非全自动黑盒
- **透明执行**：工具调用过程对用户可见，建立信任

---

## 2. 核心功能

### 必须实现

1. **智能意图分析**
   - LLM 动态判断用户意图（非硬编码规则）
   - 意图类型：
     - `greeting` - 问候/闲聊 → 友好回复
     - `clarify` - 需求模糊 → 给出研究方向选项
     - `confirm` - 需求明确 → 生成研究计划并询问确认
     - `executing` - 用户已确认 → 开始执行研究

2. **交互式确认流程**
   - Agent 生成研究计划（主题、方向、预计时间、工具）
   - 展示给用户并询问："是否按此方向执行？"
   - 用户确认后才进入执行阶段

3. **方向澄清机制**
   - 当用户输入模糊（如"研究特斯拉"），给出 3-5 个具体选项
   - 用户选择后进入确认流程

4. **可见的工具调用**
   - 执行过程中实时显示："正在搜索..."、"正在抓取..."
   - 工具状态可视化（执行中/完成/失败）

5. **研究报告生成**
   - 研究完成后输出结构化报告
   - 报告应包含研究过程总结

### 暂不实现
- 长期记忆/对话历史持久化
- 多 Agent 协作
- 报告导出功能

---

## 3. 交互方式

### 对话流程示例

```
用户: 你好
Agent: 你好！我是你的智能研究助手。有什么想研究的吗？
（状态: greeting）

---

用户: 研究特斯拉
Agent: 特斯拉有很多研究方向，你想了解哪方面？
  1. 自动驾驶技术 (FSD)
  2. 2024年财报与市场表现
  3. 与竞争对手对比
（状态: clarify）

用户: 选1
Agent: 好的，我将研究特斯拉FSD技术，包括：
  - 最新版本v12的技术突破
  - 安全数据和监管进展
  - 预计3分钟
  [确认开始] [调整方向]
（状态: confirm）

用户: 确认
Agent: ⚙️ 正在搜索: 特斯拉 FSD...
Agent: ⚙️ 正在抓取页面内容...
（状态: executing）

Agent: [生成研究报告]
（状态: completed）
```

### 状态流转

```
start
  ↓ 用户输入
analyzing (LLM分析意图)
  ↓
  ├─→ greeting ──→ 结束
  │
  ├─→ clarify ──→ 用户选择 ──→ analyzing
  │
  └─→ confirm ──→ 用户确认 ──→ executing
                    ↓
              completed
```

### 界面要求

- **聊天式界面**：参考 ChatGPT / Claude
- **消息类型**：
  - 普通文本消息
  - 选项卡片（带选择按钮）
  - 确认卡片（展示计划 + 确认/取消按钮）
  - 工具调用状态（动态图标 + 文字）
  - 报告卡片

---

## 4. 设计参考

- **ChatGPT** - 简洁的对话界面
- **Claude** - 优雅的排版和间距
- **Perplexity** - 研究过程的展示方式

重点：现代、简洁、清晰的视觉层次、流畅的动画

---

## 5. 技术栈（待定）

根据新设计重新选择，可能选项：
- Next.js + Tailwind
- React + Vite + Tailwind
- 其他现代前端方案

---

## 6. 关键约束

1. 这是一个**全新开始**，不考虑旧代码
2. 前端设计必须**现代化、美观**
3. 对话流程必须**流畅自然**
4. 意图识别**不能硬编码**，由 LLM 动态判断

## Skill routing

When the user's request matches an available skill, ALWAYS invoke it using the Skill
tool as your FIRST action. Do NOT answer directly, do NOT use other tools first.
The skill has specialized workflows that produce better results than ad-hoc answers.

Key routing rules:
- Product ideas, "is this worth building", brainstorming → invoke office-hours
- Bugs, errors, "why is this broken", 500 errors → invoke investigate
- Ship, deploy, push, create PR → invoke ship
- QA, test the site, find bugs → invoke qa
- Code review, check my diff → invoke review
- Update docs after shipping → invoke document-release
- Weekly retro → invoke retro
- Design system, brand → invoke design-consultation
- Visual audit, design polish → invoke design-review
- Architecture review → invoke plan-eng-review
