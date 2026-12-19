# 第一阶段改造使用与部署指南

本阶段在 `ShiJieMath v2027.5` 基线上新增了四项能力，同时保持原有纯离线课程与 `course-manifest.mjs` 校验闭环完整可用：

1. **多学科底座（`src/platform/`）与原创圆锥曲线知识卡（`content/knowledge/math/conics/cards.json`）**
   - 预留 `math` / `physics` / `chemistry` / `biology` 统一 `SubjectSpec` 与 `KnowledgeCard` Schema。
   - 当前启用高中数学（11 张圆锥曲线知识卡），供 AI 伴读做 `[片段ID]` 严格溯源。
2. **细粒度自适应分层引擎（`src/adaptive/`）**
   - 圆锥曲线错因拆分为 5 类：`conic.geometry`、`conic.setup`、`conic.discriminant`、`conic.vietaChord`、`conic.invariant`。
   - 依据答题正确率与提示依赖度自动判定三档水平（`foundation` / `consolidation` / `challenge`），支持手动覆盖，并已同步登记到 `src/backup.ts` 备份白名单（键名 `adaptive-v1`）。
3. **二次曲线三联动实验（`src/labs/conics/ConicLab.tsx`）**
   - 基于 `JSXGraph` 实现 `line-ellipse`（联立 `Δ` / 韦达 / 弦长 / 面积 / 投影对比）、`focus-eccentricity`（椭圆/双曲线/抛物线焦半径与离心率）和 `fixed-invariant`（定点参数扫描与残影）。
   - 支持全屏 `Enlarge` 保活与 `onSnapshot` 参数同步给 AI 学伴。
4. **AI 智能体陪伴学习（`server/ai-server.mjs` + `src/companion/`）**
   - 参考 `resource_sharing` 项目实现启发式伴读、BM25 + 目录常驻检索、`[片段ID]` 溯源、末尾可点击延伸追问，以及闪卡 / 随堂小测 / 思维导图 Studio 工具。
   - 未启动后端或未配置 Key 时自动降级为离线模式，不影响任何本地课程与实验。

---

## 本地启动

### 1. 纯离线学习（无需 AI Key）
```powershell
npm.cmd run build
node server.mjs
```
打开 `http://127.0.0.1:4173`。

### 2. 开启 AI 学伴（开发联调）
1. 复制 `.env.example` 为 `.env`，填入服务端 `DEEPSEEK_API_KEY`（兼容任意 OpenAI Chat Completions 格式接口）。
2. 终端 A 启动轻量 AI 伴读服务（默认端口 `4174`，兼容 Node 24）：
   ```powershell
   node server/ai-server.mjs
   ```
3. 终端 B 启动前端开发服务器（已配置 `/api/ai` 代理至 `127.0.0.1:4174`）：
   ```powershell
   npm.cmd run dev
   ```

## 服务器部署建议
- 静态前端：运行 `npm.cmd run build`，将 `dist/` 交给 Nginx / Caddy 托管。
- AI 伴读接口：用 systemd / pm2 / Docker 常驻运行 `node server/ai-server.mjs`，将 `/api/ai/` 反向代理到 `http://127.0.0.1:4174`。
- `.env` 仅留在服务端，**不要**提交到 Git 或加 `VITE_` 前缀。

## 校验命令
```powershell
node scripts/course-manifest.mjs --check
python scripts/verify-conics.py
npm.cmd run build
npm.cmd run build:pages
```

## 后续扩展物化生（Phase 2+）
1. 在 `content/knowledge/<subject>/<module>/cards.json` 新增对应学科的原创结构化知识卡；
2. 在 `src/platform/subjects.ts` 将对应学科 `enabled` 设为 `true` 并注册课程入口；
3. 按需新增学科专属交互实验组件（如物理受力/运动学、化学平衡曲线、生物遗传概率图），复用同一套 `src/adaptive/` 错因画像和 `src/companion/` AI 伴读侧栏。
