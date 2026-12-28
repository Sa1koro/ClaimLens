# ClaimLens 对读

点击 AI 回答中的一句话，查看论文里对应的原句，再决定是否把它写进自己的笔记。ClaimLens 是一个中文论文阅读交互原型，用来研究逐句定位证据能否帮助读者发现回答中的错误。

**[在线体验对读](https://sa1koro.github.io/ClaimLens/)**　｜　[下载离线版](https://github.com/Sa1koro/ClaimLens/raw/refs/heads/main/index.html)

离线使用时，保存 `index.html` 后用浏览器打开即可。题目、原文摘录和六张论文原页都放在这个文件里，只有查看外部论文和许可链接时需要联网。

![对读界面，左侧是四条待核对的中文结论，右侧标出论文原文中的统计对象和百分比](preview.png)

## 从一个百分比开始

示例回答里写着“平均有 74.5% 的生成陈述得到了引用材料的充分支持”。在论文第 7 页能找到 74.5%，但这个数字的分母是什么？

1. 在「核对示例」里点选一条结论，对照右侧的英文原句。
2. 点击「查看高亮原页」，读一读原文前后的限定条件。
3. 选择「原文支持」「有误」或「暂不能判断」，查看解析。

中文结论和对应引文均已预先编排，用于模拟阅读 AI 摘要的过程。原型直接在浏览器里运行。

## 对照体验

选择「对照体验」后，每人阅读两篇新论文，每篇四道题。两种界面都可以查看全部摘录和原页。

| 界面 | 如何查找证据 |
| --- | --- |
| A 引用列表 | 按论文顺序浏览四段引文，自行找到相关段落。 |
| B 逐句定位 | 点击结论跳转到相应段落，仍可上下浏览其他引文。 |

四种任务序列平衡论文与界面的先后顺序，每组内随机出题。完成两组后可以查看个人的错误发现率、误报率、暂缓判断和单题用时，并导出逐题 CSV。

作答记录只存在当前页面内存中，刷新或关闭页面会清空。需要保存时，请先导出 CSV。

「验证设计」介绍了计划招募 24 人的探索性研究。单次体验结果仅供个人复盘，研究尚待开展。

## 论文和署名

以下页码按 PDF 文件计数。

- Nelson F. Liu, Tianyi Zhang, Percy Liang (2023). [Evaluating Verifiability in Generative Search Engines](https://aclanthology.org/2023.findings-emnlp.467/). 第 6、7 页。
- Tianyu Gao, Howard Yen, Jiatong Yu, Danqi Chen (2023). [Enabling Large Language Models to Generate Text with Citations](https://aclanthology.org/2023.emnlp-main.398/). 第 2、3 页。
- Pranav Rajpurkar, Robin Jia, Percy Liang (2018). [Know What You Don’t Know: Unanswerable Questions for SQuAD](https://aclanthology.org/P18-2124/). 第 2、4 页。

论文原文与页面来自 ACL Anthology，© Association for Computational Linguistics，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。英文摘录合并了换行，原页转为灰度并在展示时叠加高亮。中文模拟结论和解析依据论文改编。
