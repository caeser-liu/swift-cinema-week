# 雨燕影社　Swift Cinema

B1 01332 · Visual Coding · 网页游戏 / 经营模拟 / 困难

**直接试玩**　双击 reference/index.html。选一张海报，给小厅补上午后场，用票价下方的减号降价，打开「今晚开映」核对，再确认。全程无须联网。牌价、影厅与收支均为模拟。目标是在七夜内同时守住现金、口碑和累计人次。

|部分|入口|交付内容|
|---|---|---|
|原始需求|brief/request.md|两轮虚构业务委托，8 条可追踪需求|
|输入材料|inputs/design.md|经济规则、六张原创海报、动画街景、机器可读参数、四组回放|
|参考实现|reference/index.html|运行成品、模块化源代码、打包器和运行说明|
|验收|acceptance/rubric.md|8 项视觉、12 项功能、8 项定量，独立账本与端到端复验|

本题的难度来自相互制约的经营目标和排程。增加高价场能提高当日结余，却可能因人次和口碑不够而失去续约。长片锁住下一时段，重复放映消耗需求，装修支出会改变数天后的现金压力。现金不足能让游戏提前结束。哪怕修改备份中的总数，导入仍按原始选择重演。

## 核验

在本目录运行。前 3 项仅需 Python 3.10 或更高版本的标准库。

```text
python verify.py
python reference/build.py --check
python acceptance/oracle.py
python acceptance/verify_ui.py
```

第四项使用可选的 Playwright Python 和 Chromium。可在独立环境运行 `python -m pip install playwright` 和 `python -m playwright install chromium`。如已有兼容 Chromium，可通过环境变量 CHROMIUM 指定可执行文件。运行成品不需要上述工具。请使用新的浏览器上下文验证，避免覆盖自己的游戏进度。verify_ui.py 自行创建临时上下文，默认不改交付文件。

acceptance/runtime.txt 记录一次完整实测。acceptance/screens/ 存有开场、窄屏、逐场结算和续约截图。要重采截图请在副本运行 `python acceptance/verify_ui.py --capture`。不同系统的字体、列车位置和浏览器渲染会略有差别，财务数值应完全相同。授权见 RIGHTS.md。
