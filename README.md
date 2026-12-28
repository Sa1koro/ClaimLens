# ClaimLens 对读

[论文对读](https://sa1koro.github.io/ClaimLens/) · [追查勘误](https://sa1koro.github.io/ClaimLens/#audit) · [带入自己的材料](https://sa1koro.github.io/ClaimLens/#bring) · [盲核实验](https://sa1koro.github.io/ClaimLens/#study)

同一个百分比出现在回答和原文里，统计的却可能是两样东西。ClaimLens 让读者从一句 AI 回答回到论文，再把带有适用条件和出处的句子写进笔记。

![点击回答与论文中的词组，相互定位统计对象](preview.png)

## 用一分钟核对一句回答

1. 在第一句点 **74.5%**，再点 **生成陈述**。看 PDF 原页的两组词。金色标出正在看的位置，另一处保留青色作对照。颜色不表示系统的正误判断。
2. 反过来点原页上的彩色文字。试着保留统计对象、改数字，或者保留数字、改统计对象。点整页看段落前后的限制。
3. 选择保留、改写或存疑。上方「笔记」可以导出给 Obsidian 或 Notion 的 Markdown。页面内存只保留到刷新或关闭。
4. 试试「回放转述过程」。以同一篇论文为底本的多次转述可能重复放大同一处误解。案例中二手转述均为模拟。

阅读页支持 1–4 选句，方向键切换词组，P 看论文原页，E 写笔记，Esc 关闭对话框。

## 论文本身也可能需要修正

「追查勘误」对照 [2010 年原刊](https://doi.org/10.1257/aer.100.2.573)、[原作者勘误表 1](https://carmenreinhart.com/wp-content/uploads/2020/02/36_data.pdf#page=8) 和 [Herndon 等的复核工作论文表 2、3](https://www.peri.umass.edu/wp-content/uploads/joomla/images/WP322.pdf#page=21)。选择不同年份和加权口径，逐国排除数据，再把当下的计算与出处附在笔记里。按表 2 已四舍五入的国均值近似复算，只展示一条逐步调整路径。作者勘误与复核文章采用的口径不同。不能从一处异常直接推断动机。

## 使用现有 Coding Agent

在「我的材料」复制完整核对指令，或把 [claim-skill](skills/claim-skill/SKILL.md) 交给支持技能的 Agent。传入你的回答与有权使用的原件，要求按约定输出 JSON。导入后可检查短引是否为所附上下文的精确子串，按底本标识归并转述，比较候选改写，编辑并导出笔记。底本与上下文由外部 Agent 提供。仍须核查出版记录和原件，文本匹配不能证明来源真实、独立或足以支持结论。

网页本身不请求在线大模型，不传输导入材料。示例、候选出处和质询预先编排，可离线运行。下载整个仓库后用浏览器打开 index.html 即可。打开外部链接和使用外部 Agent 取决于各自的服务。

## 读者真的更会查错吗？

[研究方案](PROTOCOL.md) 是待开展的试点，尚无用户成效数据。快速体验 3 题只展示操作。正式任务 12 题，先初判，再核对、选择出处并写最终笔记。按参与者比较 A 引用列表、B 增加候选原段定位、C 再加预制的模型质询。B、C 含错配，C 还含可能带偏读者的问题。导出 JSON、CSV 和隐藏条件的盲评表，分别看读者发现了什么、最后写进笔记的是什么。

## 论文与许可

- Liu、Zhang、Liang (2023). [Evaluating Verifiability in Generative Search Engines](https://aclanthology.org/2023.findings-emnlp.467/)，PDF 第 4、6、7 页。
- Gao、Yen、Yu、Chen (2023). [Enabling Large Language Models to Generate Text with Citations](https://aclanthology.org/2023.emnlp-main.398/)，PDF 第 2、3 页。
- Rajpurkar、Jia、Liang (2018). [Know What You Don’t Know: Unanswerable Questions for SQuAD](https://aclanthology.org/P18-2124/)，PDF 第 2、4 页。

上述论文节选与原页出自 ACL Anthology，© Association for Computational Linguistics，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。原页为灰度图，叠加高亮；英文摘录合并换行，题目和中文解释为改编。

