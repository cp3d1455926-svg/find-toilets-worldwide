# 贡献指南

感谢您对"全球找厕所"项目的关注！我们欢迎各种形式的贡献。

## 如何贡献

### 报告问题
1. 在GitHub Issues中搜索是否已有相同问题
2. 如果没有，请创建新的Issue
3. 提供详细的问题描述、复现步骤和环境信息

### 提交代码
1. Fork项目仓库
2. 创建功能分支：`git checkout -b feature/your-feature`
3. 提交更改：`git commit -m 'feat: add some feature'`
4. 推送到分支：`git push origin feature/your-feature`
5. 创建Pull Request

### 代码规范
- 使用TypeScript严格模式
- 遵循项目ESLint配置
- 提交前运行测试：`npm test`
- 使用语义化提交信息

### 提交信息格式
```
<type>(<scope>): <subject>

<body>

<footer>
```

类型(type)：
- `feat`: 新功能
- `fix`: 修复bug
- `docs`: 文档更新
- `style`: 代码格式调整
- `refactor`: 重构
- `test`: 测试相关
- `chore`: 构建/工具相关

示例：
```
feat(map): add toilet marker clustering

- Implement marker clustering for better performance
- Add custom cluster icons
- Optimize for mobile devices

Closes #123
```

## 开发环境设置

### 前置要求
- Node.js 18+
- npm 或 yarn
- Git

### 步骤
1. 克隆项目
2. 安装依赖
3. 配置环境变量
4. 启动开发服务器

详细步骤请参考 `docs/development.md`

## 项目结构
```
find-toilets-worldwide/
├── frontend/          # Next.js前端应用
├── backend/           # Express后端API
├── docs/              # 项目文档
├── .github/           # GitHub配置
├── README.md
├── CONTRIBUTING.md
└── LICENSE
```

## 功能请求
我们欢迎功能请求！请在Issues中创建带有"enhancement"标签的Issue，详细描述：
1. 功能描述
2. 使用场景
3. 期望的行为
4. 可能的实现方案

## 文档贡献
文档改进同样重要！您可以：
- 修复错别字
- 添加使用示例
- 改进API文档
- 翻译文档

## 行为准则
- 尊重所有参与者
- 接受建设性批评
- 专注于对社区最有利的事情
- 对其他社区成员表示同理心

## 许可证
贡献即表示您同意您的代码在MIT许可证下发布。

## 联系方式
如有任何问题，请通过GitHub Issues联系我们。