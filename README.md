# 简历助手（Resume Autofill）

一个完全在浏览器本地运行的简历资料管理与网页表单辅助填写扩展。同一套代码可构建 Chrome、Edge 和 Firefox 版本。

## 功能

- 编辑姓名、年龄、身份证号、户籍、联系方式、个人链接、英语等级/证书、技能和个人简介。
- 新增、删除并保存多条教育、实习、工作和项目经历。
- 教育记录支持本科、硕士、博士等层次，以及学校、学院、专业、学位、起止时间、GPA/平均成绩和成绩排名。
- 实习和工作记录支持公司、部门、职位、地点、起止时间和内容描述；项目支持名称、角色、时间、技术栈、链接和描述。
- 从不超过 10 MB 的 PDF 或 DOCX 中提取文本，并用中英文启发式规则识别身份信息及多章节经历。
- 根据 `autocomplete`、`label`、ARIA、占位符、字段名、输入类型、祖先容器和章节标题识别普通网页表单。
- 多条经历按同类字段在网页中的出现顺序映射；填写前展示字段、依据、置信度和值，可逐项取消。
- 用户确认后才填写，并触发冒泡的 `input` 与 `change` 事件以兼容常见前端框架。

## 隐私与安全

- 简历文件在弹窗内解析，资料仅写入 `browser.storage.local`，无服务器、遥测或云端 AI。
- 身份证号属于敏感信息。浏览器本地存储默认不等同于加密保险箱，请保护浏览器账号和设备访问权限。
- 不自动提交表单，不填写密码、文件、复选框、单选框和提交按钮。
- PDF/DOCX 解析与网页字段匹配均为启发式结果，保存和填写前请复核。

## 本地开发

要求 Node.js 20.12 或更高版本。

```bash
npm install
npm run dev              # Chrome 开发模式
npm run dev:firefox      # Firefox 开发模式
npm run typecheck
npm test
npm run build:chrome
npm run build:firefox
```

依赖在 `package.json` 与 `package-lock.json` 中锁定。构建结果位于 `.output/` 下对应的浏览器目录。

## 安装构建产物

### Chrome / Edge

1. 执行 `npm run build:chrome`。
2. Chrome 打开 `chrome://extensions`；Edge 打开 `edge://extensions`。
3. 开启“开发者模式”，选择“加载已解压的扩展程序”。
4. 选择 `.output/chrome-mv3`。Edge 使用同一份 Chromium 构建产物。

### Firefox

1. 执行 `npm run build:firefox`。
2. 打开 `about:debugging#/runtime/this-firefox`。
3. 选择“临时载入附加组件”，打开 `.output/firefox-mv2/manifest.json`。

临时扩展会在 Firefox 重启后移除；正式长期安装需要 Mozilla 签名。

## 使用流程

1. 打开扩展弹窗，手动录入资料，或选择 PDF/DOCX 在本地解析。
2. 在教育、实习、工作、项目分组中新增、删除或修改条目，然后点击“保存资料”。
3. 在目标网站中先添加足够数量的教育/经历表格行，再打开扩展点击“识别字段”。
4. 检查匹配章节、依据与置信度，取消不希望填写的项目。
5. 点击“确认填写”，回到网页复核内容并自行提交。

## 多条经历映射规则

- 同类字段按网页出现顺序对应资料中的第 1、2、3 条记录，例如第一个“学校”填本科、第二个“学校”填硕士。
- 扩展会读取字段祖先容器的 class、id 和标题，用于区分教育、实习、工作和项目中的同名“公司”“职位”“开始时间”等字段。
- 为避免错填，缺少章节上下文的通用重复字段会被跳过；扩展不会自动点击网站的“新增经历”按钮。

## 支持范围与限制

- 支持普通 `input`、`textarea`、`select` 和 `contenteditable`；网站自定义组件、跨域 iframe、Shadow DOM 和复杂富文本编辑器不保证支持。
- Word 文件仅支持 DOCX，不支持旧版二进制 DOC。
- 浏览器内部页面、扩展商店及其他禁止内容脚本运行的页面无法填充。
- 首版保存一份资料档案，但档案内可包含多条教育、实习、工作和项目记录。

## 项目结构

```text
entrypoints/popup/App.tsx             弹窗导入、识别和确认流程
entrypoints/popup/ProfileEditor.tsx   分组资料与多条经历编辑器
entrypoints/content.ts                网页扫描、顺序映射与确认后填充
lib/resume.ts                         资料模型、旧数据迁移和简历文本解析
lib/documentParser.ts                 PDF/DOCX 本地文本提取
lib/fieldMatcher.ts                   多章节字段匹配与置信度
lib/storage.ts                        浏览器本地存储
```

## 验收条件

1. 新增身份字段和多条经历保存后，关闭并重新打开弹窗仍能读取；旧版资料可自动迁移。
2. PDF/DOCX 可在本地提取身份、教育、实习、工作和项目信息。
3. 普通中英文表单可显示新增字段的匹配依据与置信度，多条记录按顺序映射。
4. 取消的预览项不会修改；确认项会触发标准输入事件。
5. Chrome/Edge 使用 Chromium 构建，Firefox 使用 Firefox 构建。
6. 类型检查、单元测试和双浏览器构建全部通过。
