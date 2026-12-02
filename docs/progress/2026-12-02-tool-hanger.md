# Demo6 · 台式工具挂架装配与钩高检验

任务交付一件能独立站立、钩尖落在指定位置的台式挂架。用已有的 robosuite 1.5.2 `HookFrame` 和 `StandWithMount` 做工件，保留原来的开口、抓持尺寸、自由关节和质量。四面的方管是真实的空腔；钩杆的肩部落在管口上。固定的高度规读数来自仿真几何，不模拟人工目测或视觉识别。

## 操作与验收

| 工位 | 机械臂动作 | 可以观察的结果 |
|---|---|---|
| 北侧来料盒 → 东侧交接夹具 | Arm 3 从开边的衬胶料盒拿出侧躺的挂钩，放在三点承托的夹具上 | 握持部和细杆由不同高度的垫块支撑，Arm 2 可以从侧面进指 |
| 中央装配座 | Arm 1 夹稳底座，Arm 2 把挂钩翻正，先入孔 12 mm，再下降并轻压到肩部承重 | 按 **Socket** 可看管口和插杆；松爪后插杆仍坐在方管里 |
| 西侧检验座 | Arm 4 从侧面夹住立柱，抬起成品，重新摆平，确认检验座承重后松爪退开 | 四臂归位；按 **Gauge** 沿量规视线查看钩尖，面板显示实测高度 |

量规的两条指针对应距工作台 **282 mm / 288 mm** 的实际内缘。判定取挂钩顶端中心在量规坐标系中的位置。除高度 ±3 mm 外，落座的 X/Y 偏差分别不得超过 4/6 mm。还必须同时满足插接、检验座支撑、两件成品无手指接触和四臂归位。负例测试把插好的整件平移 10 mm，保留真实插接，单独触发量规失败。

## 材质与干涉修正

原来四块同色平台改为有手指缺口的备料盒、三点交接夹具、窄装配鞋、检验座。台面上的固定工装都用同一组几何体显示和碰撞。立柱漆面、露出的金属管口、钢制钩杆和带色环的胶套区分用途；漆面和色环在原工件外表面上分区，不增加夹持厚度。固定工装由[生成脚本](../../scripts/insertion_bench.py)定义，两件工件的原始模型保存在[资产目录](../../public/assets/franka-cooperative/insertion-sources)。

初次落座时，量规立柱挡住 Arm 4 的手掌，成品偏离检验目标约 8 mm。量规沿观察方向后移 75 mm，指针高度保持不变，夹手与量规共用空间的问题随之消失。将 Arm 4 的落座分为悬停、摆平、下降和小步确认承重，最后才允许松爪。

## 回放记录

| 受控轨迹 | 直接播放（WASM） | 静置 3 秒后播放（WASM） |
|---|---:|---:|
| 完成阶段 / 仿真时长 | 49 / 96.05 s | 49 / 96.05 s |
| 最终钩高 | 284.915 mm | 284.915 mm |
| 最终插入深度 | 107.000 mm | 107.000 mm |
| 空载验证至归位期间的最大插杆横向偏差 | 0.175 mm | 0.159 mm |
| 机械臂非预期穿透 / 量规接触 | 0 / 0 | 0 / 0 |
| 插杆与插座最大数值压入 | 0.040 mm | 0.041 mm |
| 工件与工装表面最大数值压入 | 0.181 mm | 0.181 mm |

每 2 ms 审核接触。成品搬运和释放过程中，两次分别有 13 和 10 个采样点短暂没有插座接触记录；两次的插杆深度始终在 106.992–107.041 mm 内，最终承重与脱爪均实际成立。

Chromium 实测完成全部 49 个阶段，并通过暂停、Reset、Demo6 → Demo5 → Demo6 切换。最终页面读数和物理记录一致，未报告页面异常或 MuJoCo 警告。TypeScript 检查及 Pages 路径的生产构建通过。

[旧版全景](../../artifacts/screenshots/insertion-layout-2026-10-07.png) · [新版全景](../../artifacts/screenshots/hanger-layout-2026-12-02.png) · [入孔前](../../artifacts/screenshots/hanger-alignment-2026-12-02.png) · [落座后](../../artifacts/screenshots/hanger-seated-2026-12-02.png) · [量规读数](../../artifacts/screenshots/hanger-gauge-2026-12-02.png) · [四臂归位](../../artifacts/screenshots/hanger-complete-2026-12-02.png)

[原生 MuJoCo](../../artifacts/reports/cooperative-insertion-native.json) · [WASM](../../artifacts/reports/cooperative-insertion-wasm.json) · [延迟启动](../../artifacts/reports/cooperative-insertion-wasm-extra-settle-1500.json) · [浏览器页面](../../artifacts/reports/cooperative-insertion-browser.json)
