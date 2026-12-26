[![OpenAtlas 开放权重模型图谱，由 Zhuyue AI 发布](docs/openatlas.svg)](https://oss-llm.zhuyue.io/)

# OpenAtlas 开放权重模型图谱

[访问网站](https://oss-llm.zhuyue.io/) · [下载离线版](https://github.com/Bamboo-AI-Team/oss-llm/releases/latest/download/OpenAtlas.html) · [English](README.md) · [参与贡献](CONTRIBUTING.md)

OpenAtlas 帮助推理和训练工程师筛选模型。2026 年 12 月 25 日版收录了 35 张模型卡、18 组架构图解，以及 21 条 Artificial Analysis v5.1.1 同版评测记录。

首次打开时按浏览器偏好选择中文或英文。顶栏可随时切换，偏好保存在当前浏览器。离线版也包含两种语言。首页海报每 3 秒自动切换，可以暂停、滑动或点开放大。

在 [DeepSeek V4.1 Flash](https://oss-llm.zhuyue.io/#model/deepseek-v41-flash) 中选中一层，点击「从此层展开架构」，可直接查看 CSA2 的全局 KV 来源与 Engram 条件记忆。推理和全参训练的显存估算并排显示，调整推理位宽不会改变训练预算。

## 关注开源模型社区

[热门动态](https://oss-llm.zhuyue.io/#trending) 分为模型发布、算法、模型架构、人物与团队、工程工具。每条动态都解释了它为什么重要，并附上原始链接。可在 Bamboo AI 账户中订阅 OpenAtlas Trending，有重大更新的日子才发日报。[采集规则和部署说明](docs/trending.md)

模型筛选器按公司显示标志与名称。点击带标记的 KDA、DSA 等术语，可以阅读 Bamboo AI 原词条并进入相应课程。全参训练统一用 BF16 和 AdamW 估算显存，Kimi 卡片另附官方训练方法说明。

## 回放发布历程

[![世界地图按发布国聚类，气泡面积表示参数量，颜色表示同版智能指数](docs/evolution.svg)](https://oss-llm.zhuyue.io/#evolution/map)

拖动[世界地图](https://oss-llm.zhuyue.io/#evolution/map)的时间轴，或者点击播放。按发布日期依次出现的是本库收录的模型，颜色对应当前同一版本的智能指数。灰色表示没有匹配到分数。

[参数气泡](https://oss-llm.zhuyue.io/#evolution/size)可切换总量与激活量。[指标对比](https://oss-llm.zhuyue.io/#evolution/bars)可查看最大上下文、总参数、激活参数和层数。[架构关系](https://oss-llm.zhuyue.io/#evolution/links)支持多选机制求交集，点击模型查看标签相似度。在[逐层图](https://oss-llm.zhuyue.io/#model/kimi-k31-pro)中选中第 92、93 层，查看连续的两层 Gated DSA。

## 从一次选型开始

1. 在[模型库](https://oss-llm.zhuyue.io/#home)按发布日期浏览，筛选国家和架构。选择最多四个模型，进入[横向对比](https://oss-llm.zhuyue.io/#compare)。
2. 打开 [Kimi K3.1 Pro](https://oss-llm.zhuyue.io/#model/kimi-k31-pro)，调整权重精度和单卡容量。估算常驻权重时看总参数，估算每个 token 的计算量时参考激活参数。还要为 KV 缓存、工作区、激活值与训练状态预留空间。
3. 在[榜单](https://oss-llm.zhuyue.io/#rank)设置预算，查看同一版本的智能指数、分任务成绩、推理档位、耗时和单任务费用。回到模型卡核对发布方的原始测试条件。
4. 对照[更新记录](https://oss-llm.zhuyue.io/#log)及权重仓库，确认许可证、配置与数据采集日期。下载量采用原仓库近 30 天数据，每张卡分别记录采集日。空缺表示尚未核实。

## 读懂长上下文开销

[![DSA 先给 12 个历史位置打分，再选择分数最高的 4 个位置，最后读取对应的键和值](docs/dsa.svg)](https://oss-llm.zhuyue.io/#arch/dsa)

图中仅演示 12 选 4。主注意力少读了三分之二的位置，索引打分、选择和访存仍然需要时间。打开 [DSA](https://oss-llm.zhuyue.io/#arch/dsa) 与 [KDA](https://oss-llm.zhuyue.io/#arch/kda)，拖动上下文长度滑块，对比预填充、解码与缓存。手机端可左右滑动首页横幅，轻点图片播放，双指放大后拖动查看细节。

## 本地使用与开发

安装 Node.js 22 或以上版本。构建只需 Node.js 内置模块。

```sh
git clone https://github.com/Bamboo-AI-Team/oss-llm.git
cd oss-llm
node scripts/build.mjs
```

双击 `dist/index.html` 即可使用，公式、字体、数据和图解均已内嵌。外部论文与原始仓库需要联网。收藏、主题和对比列表保存在当前浏览器中，更换域名后需重新选择。

```sh
npm ci
npm test
npm run dev
```

更新数据时编辑 [src/data.json](src/data.json)，保留已有记录。参考[贡献指南](CONTRIBUTING.md)核对数据口径，并在手机和桌面检查交互。任何静态托管服务均可发布 `dist` 目录。部署后运行 `npm run verify` 核对本站线上版本与本地构建是否一致。

由 [Zhuyue AI](https://zhuyue.io/) 发布 · [MIT 许可](LICENSE) · [第三方声明](THIRD_PARTY_NOTICES.md)
