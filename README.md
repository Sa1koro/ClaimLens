# ClaimLens 对读

[打开对读](https://sa1koro.github.io/ClaimLens/) · [校准题](https://sa1koro.github.io/ClaimLens/#calibrate) · [勘误复算](https://sa1koro.github.io/ClaimLens/#audit) · [导入材料](https://sa1koro.github.io/ClaimLens/#bring) · [错误回放](https://sa1koro.github.io/ClaimLens/#bench) · [盲核实验](https://sa1koro.github.io/ClaimLens/#study)

“平均有 **74.5% 的生成陈述**获得了引用材料的充分支持。”读者点开论文，真的能找到 74.5%。如果只看高亮，哪一步会发现分母错了？

![从模拟摘要回到 PDF，查看 74.5% 被配给了哪个统计对象](preview.png)

## 先保留数字，再保留分母

1. 选中 **74.5%**，看原页 “of citations”。按引用计，原文中的数值确实是 74.5%。
2. 选中 **生成陈述**，原页移到 “51.5% of generated statements”。核对表里改变的是数值这一行。点击原页高亮也能反选；如有漏标或误配，可点任一行批注。
3. 查看落点图。第 04 句没有直接依据，方法页只交代了当年的单轮采集。再看没有图钉的三个入口：[局限](https://sa1koro.github.io/ClaimLens/#limit)、[表 7](https://sa1koro.github.io/ClaimLens/#table7)、[表 8](https://sa1koro.github.io/ClaimLens/#table8)。点附表任一行，再换一张表，系统名保留，指标和数值一起切换。
4. 编辑一条笔记、注明自己核到哪一步，或把缺少的证据留成待查问题。笔记含原句与原页定位，可导出 Markdown 到 Obsidian 或 Notion。内容只保留在当前页面，刷新或关闭前请导出。

快捷键：1–4 选句，← / → 切换口径，P 查看原页，E 编辑，Esc 关闭。示例使用真正的论文页，回答、对齐和改写候选预先编排。页面本身不调用模型。下载仓库后可在浏览器中直接打开 index.html。

## 论文本身也可能需要修正

「追查勘误」对照 [2010 年原刊](https://doi.org/10.1257/aer.100.2.573)、[原作者勘误表 1](https://carmenreinhart.com/wp-content/uploads/2020/02/36_data.pdf#page=8) 和 [Herndon 等的复核工作论文表 2、3](https://www.peri.umass.edu/wp-content/uploads/joomla/images/WP322.pdf#page=21)。选择不同年份和加权口径，逐国排除数据，再把当下的计算与出处附在笔记里。按表 2 已四舍五入的国均值近似复算，只展示一条逐步调整路径。作者勘误与复核文章采用的口径不同。另有一份[合成数据练习](https://sa1koro.github.io/ClaimLens/#raw)，供检查恒定偏移与不同解释。不能从一处异常直接推断动机。

## 使用现有 Coding Agent

在「我的材料」复制完整核对指令，或把 [claim-skill](skills/claim-skill/SKILL.md) 交给支持技能的 Agent。传入你的回答与有权使用的原件，要求按约定输出 JSON。导入后可检查短引是否为所附上下文的精确子串，按底本标识归并转述，逐行复核字段、改正标记、比较候选改写，编辑并导出笔记。底本与上下文由外部 Agent 提供。仍须核查出版记录和原件，文本匹配不能证明来源真实、独立或足以支持结论。

## 三个层次分别验证

- [错误回放与挑战](BENCH.md)：5 段原文、12 条模拟陈述。比较只对数字、再对对象、核完限定词三种读法。可以注入误标、漏标或错误落点。统计的是按规则可见的信号。
- 同一页的 Agent 挑战：下载无答案 JSON，交给外部 Agent 作答，导入返回结果按判断、证据和差异字段评分。方便记录每次失败究竟错在哪里。没有与外部平台对接。
- [读者验证计划](PROTOCOL.md)：用另外两篇论文做三条件交叉盲核。A 自查，B 增加候选原段定位，C 再加逐项对齐。保留正确句和会误导的提示，观察辨别力、正确转误和最终笔记能否被两位评审判为成功纠错。快速体验只展示流程。用户研究尚未开展。

## 论文与许可

- Liu、Zhang、Liang (2023). [Evaluating Verifiability in Generative Search Engines](https://aclanthology.org/2023.findings-emnlp.467/)，PDF 第 4、6、7、10、23、24 页。
- Gao、Yen、Yu、Chen (2023). [Enabling Large Language Models to Generate Text with Citations](https://aclanthology.org/2023.emnlp-main.398/)，PDF 第 2、3 页。
- Rajpurkar、Jia、Liang (2018). [Know What You Don’t Know: Unanswerable Questions for SQuAD](https://aclanthology.org/P18-2124/)，PDF 第 2、4 页。

上述论文节选与原页出自 ACL Anthology，© Association for Computational Linguistics，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。原页为灰度图，叠加高亮；英文摘录合并换行，题目和中文解释为改编。

