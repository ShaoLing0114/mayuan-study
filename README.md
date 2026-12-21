# 马原研习社

面向《马克思主义基本原理》课程的无账号刷题网站：打开浏览器就能练，支持章节练习、题型练习、随机组卷、错题本和收藏夹。

- **在线刷题**：<https://shaoling0114.github.io/mayuan-study/>
- **GitHub 仓库**：<https://github.com/ShaoLing0114/mayuan-study>
- **适用设备**：电脑、平板、手机浏览器均可，无需安装 App 或注册账号

## 给同学的功能简介

> 下面这段可以直接复制转发。

- **题量充足**：内置 981 道练习题，覆盖导论和第一至第七章，共 8 个章节。
- **题型齐全**：单选题 351 道、多选题 194 道、判断题 329 道、填空题 107 道。
- **多种练法**：可按章节或题型练习，也可自选章节、题量和比例随机组卷。
- **答完即懂**：提交后立即判题，显示参考答案、简要解析和相关拓展阅读。
- **越练越有数**：自动记录完成度、正确率、错题和收藏，支持继续上次未完成的练习。
- **可带自己的题**：支持导入 JSON、CSV、TSV、TXT、Markdown、XLSX、DOCX 格式的自建题库。
- **可选 AI 解析**：在模型设置中填写自己的 API Key，可请 AI 进一步讲解当前题目；不配置也能正常刷题。
- **记录留在本机**：不需要登录，学习记录保存在当前浏览器，不会上传到本站服务器。

> 题目、参考答案和解析由课程资料整理，并非教师逐题审定的官方答案；部分题目存在版本或口径差异，请以任课教师和教材为准。

## 功能说明

### 刷题与组卷

- 章节练习可再选题型，题型练习可再限章节；可以只练未做题，并选择顺序或随机。点击章节后，还可限定在某一题型内练习。首页的“开始练习”会优先练未做题，全部做完后重新练全库。
- 点击选项后需要再点“确认答案”。提交后显示判题结果、参考答案、简要解析、原资料位置和相关拓展阅读。多选题全对才得分。
- 错题答对后自动移出错题本，星标收藏单独保存。正确率按每道题最近一次提交统计；未提交的题不计入日常练习成绩。
- 随机组卷可勾选任意章节，按数量或按比例设置各题型。按比例时先算总题数，再按各题型权重分配并处理取整余数；各题型内部无放回抽样，最后混排。题量不足会阻止生成，避免强行改变比例。
- 组卷可修改答案，交卷时未作答按错误计分，满分 100 分，按题数等权四舍五入。交卷后可回看题目与解析，也可重练错题。
- 浏览器保存当前题库、收藏、最近一次作答和一份进行中的练习。开始新练习会替换旧的未完成进度，已提交的答题记录会保留。
- 更换设备或浏览器、使用无痕模式、清除站点数据后，记录不会自动迁移或恢复。题库管理里的“导出 JSON”只导出当前题目，不含个人答题历史。

### 自建题库

在右上角“题库管理”中可以用示例文件测试导入。文件只在当前浏览器本地解析，确认后保存为独立题库，不影响内置题库和原有记录。

- 支持 UTF-8 JSON、CSV、TSV、TXT、Markdown，以及标准 XLSX、DOCX；最大 12 MB、最多 10000 题，实际可保存大小还受浏览器存储限额限制。
- 不支持旧版二进制 XLS、DOC、图片、PDF 或任意混排文档。
- Excel 使用第一张工作表，首行写：`章节,题型,题干,A,B,C,D,答案,解析`。选择题最多可用 A 至 H 八个连续选项；题型填写 `单选题`、`多选题`、`判断题`、`填空题`。章节和解析可留空，答案必填。
- 选择题答案写字母，多选可写 `ABC` 或 `A,C`。判断题可写“正确、错误、对、错、T、F”。填空题按完整文本判分，可用半角竖线 `|` 分隔多个可接受答案；判分会忽略空白、部分标点、全半角及英文字母大小写，不做语义评分。
- JSON 可使用模板中的中文字段，也可用 `chapter`、`type`、`question`、`options` 数组、`answer`、`explanation`，或传入含 `questions` 数组的对象。`chapter` 从 0 到 7 表示导论、第一章至第七章；`type` 从 0 到 3 表示单选、多选、判断、填空。
- TXT、Markdown 和 DOCX 按“章节：名称”、独立题型行、“1. 题干”、各选项单独一行、“答案：…”、“解析：…”的格式书写。Word 请用独立段落和手写题号，不要使用自动编号。
- 各格式的示例见 [examples](./examples)。

### 可选的 AI 深入解析

- 在右上角滑杆图标中设置平台、接口根地址、模型和自己的 API Key。内置快捷选项有 DeepSeek、通义千问、智谱 GLM、OpenAI、Google Gemini，也支持自定义 OpenAI Chat Completions 兼容服务。
- 只有提交作答后，主动点击“AI 深入解析”才会向所选服务商发送当前题干、选项、参考答案及你的作答，可能产生服务商费用。不点击就不会发送。
- 密钥仅保留在当前页面内存中，刷新即失效；本仓库不包含任何 API Key。请勿把密钥写进网页、仓库、截图或公共代理，建议使用有消费限额的独立密钥。
- 网站直连时受服务商 CORS 策略、账户额度和模型可用性影响；自定义接口只支持非流式文本服务，根地址需以 `https://` 开头，程序会追加 `/chat/completions`。各厂商接口、模型和资费可能变化。
- AI 生成内容可能出错，仅供参考，请核对教材与任课教师口径。

接口文档：[DeepSeek](https://api-docs.deepseek.com/quick_start/pricing/) · [通义](https://help.aliyun.com/zh/model-studio/compatibility-of-openai-with-dashscope) · [智谱](https://docs.bigmodel.cn/cn/guide/develop/openai/introduction) · [OpenAI](https://platform.openai.com/docs/api-reference/chat/create) · [Gemini](https://ai.google.dev/gemini-api/docs/openai)

## 题库与资料来源

- 内置题库共 981 题，其中单选 351、多选 194、判断 329、填空 107。
- 各章节题量：导论 81、第一章 161、第二章 158、第三章 152、第四章 149、第五章 110、第六章 102、第七章 68；第七章暂无填空题。
- 题干由课程截图和 PDF 转录整理，截图被遮挡处依据上下文补录；第一、二章的重号与跳号沿用原题序对应答案。题量、ID 唯一性和数据结构已校验，但未获教师逐题审定。
- 导论单选第 9 题、第一章判断第 31 题、第三章判断第 44 题、第四章填空第 3 题等属于存在版本或口径差异的题目，建议结合任课教师的讲解辨析。解析为项目编写的简要学习提示，不是教材原文；拓展阅读为章节相关材料，并非逐题出处。
- 题目和解析来自个人学习资料整理，仅供学习交流，请勿用于商业用途；相关版权归原权利人。公开传播或再发布前请自行确认所用课程资料允许的范围。

参考资料：

- [《马克思主义基本原理》2023 年版，高等教育出版社，ISBN 978-7-04-059900-8](https://xuanshu.hep.com.cn/front/h5Mobile/bookDetails?bookId=63cac917938b7cc2960ef83d)
- 导论与第一章：[《共产党宣言》](https://www.marxists.org/chinese/marx-engels2/02/01.htm)、[恩格斯文库](https://www.marxists.org/chinese/engels/)
- 第二章、第三章：[《关于费尔巴哈的提纲》](https://www.marxists.org/chinese/marx/marxist.org-chinese-marx-1845.htm)、[《〈政治经济学批判〉序言》](https://www.marxists.org/chinese/marx-engels2/02/12.htm)
- 第四章、第五章：[《资本论》第一卷节选](https://www.marxists.org/chinese/pdf/marx-engels/mes02.pdf#page=181)、[列宁全集第 26 卷](https://www.marxists.org/chinese/pdf/lenin-collected-works/2017-26.pdf#page=16)
- 第六章、第七章：[《社会主义从空想到科学的发展》](https://www.marxists.org/chinese/engels/marxist.org-chinese-engels-1880a.htm)、[《哥达纲领批判》](https://www.marxists.org/chinese/marx/marxist.org-chinese-marx-1875-4.htm)

## 部署与本地使用

本站是纯静态站点，GitHub Pages 从 `main` 分支根目录发布，无需构建，也没有后端或第三方统计脚本。

- 直接访问上面的在线地址即可，推荐把本站收藏到固定浏览器中使用；记录保存在该浏览器的本地存储中。
- 下载本仓库后可直接双击 `index.html` 离线练习；也可在仓库目录运行 `python -m http.server 8791`，然后打开 <http://127.0.0.1:8791/>。
- 页面入口为 `index.html`，题库为 `bank.js`，交互逻辑在 `app.js`，导入逻辑在 `import.js`，样式在 `style.css`。`assets/` 内为肖像、图标和文档压缩解压库，`examples/` 内为各格式题库模板。
- 可选 AI 解析由浏览器直接请求所填写服务商的接口；本项目没有代理服务器，也不代管任何密钥。

## 隐私与第三方资源

- 核心刷题功能不登录、不联网保存进度、不加载第三方统计或广告。答题记录、错题、收藏、自建题库保存在当前浏览器的本地存储中，可在浏览器设置中清除。
- 站内图标为本地 SVG；字体使用设备自带字体。历史肖像来自 Wikimedia Commons 公有领域资源：[Karl Marx 001](https://commons.wikimedia.org/wiki/File:Karl_Marx_001.jpg)、[Friedrich Engels portrait](https://commons.wikimedia.org/wiki/File:Friedrich_Engels_portrait.jpg)。
- 解压库 [fflate 0.8.2](https://github.com/101arrowz/fflate) 按 MIT 许可随站点分发，许可证见 [assets/fflate-LICENSE.txt](./assets/fflate-LICENSE.txt)。
- 教材、原著和模型服务仅以链接或用户自行配置的方式提供；本仓库不包含教材全文、模型权重或第三方账户。
