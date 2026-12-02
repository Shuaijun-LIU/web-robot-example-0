# Demo5 · 客房茶咖补给与称重复核

**交付物是一份客房迎宾托盘：一盒茶、一盒咖啡，两个抽屉中各留一盒备货。** 旧版每个抽屉只有一件商品，中央的平板只承托托盘。新版将平板换成台秤，保留包装、木托盘和原来的四臂分工。首页仍是 Demo1；右上选择 **Franka Demo5 → Play task**，可随时用 **Stock / Order / Overview** 换视角。

| 阶段 | 动作 | 仿真中的通过条件 |
|---|---|---|
| 去皮、取货 | 空木托盘坐在秤盘上；Arm 1/3 同时抓住把手，拉开两侧抽屉后退回 | 台秤稳定去皮；两个被动滑轨确实打开并停稳 |
| 双臂取一留一 | Arm 2/4 分别从外侧货位夹起茶盒和咖啡盒，垂直提至越过柜顶 | 两个商品分别与对应夹爪双侧接触，内侧的备货仍在抽屉原位 |
| 分次装盘 | Arm 2 先放茶、退开；Arm 4 再放咖啡。等待的一臂仍握着自己的商品 | 木托盘承重后才松手；左右格独立验收；去皮后的实测净重依次为 **90 ± 4 g、190 ± 4 g** |
| 收尾 | Arm 1/3 从把手推回两抽屉，松开后全部归位 | 同时检查两件在正确格、备货留存、抽屉闭合、最终重量和归位 |

## 模型与物理

- 商品和托盘沿用 RoboTwin 的 `112_tea-box`、`113_coffee-box`、`008_tray`，不重绘包装。两个备货盒同样是独立自由刚体。柜体沿用 RoboCasa 的 Drawer、CabinetDoorPanel029 和 CabinetHandle001，柜板使用其原始木纹；[来源文件、哈希与授权](../../public/assets/franka-cooperative/drawer-manifest.json)。抽屉底和低侧栏采用哑光内衬；满高侧壁曾挡住手掌，降低侧栏后指尖能从上方进入，柜门和滑轨的功能几何未变。
- 两盒用原外观网格的凸包做接触边界。木托盘不同：整盘只用一个凸包会封住凹面，旧分解又在盘底留下约 2.7 mm 的额外厚度。现在从可见盘面分区裁切成 25 个局部凸件，保留薄底、盘沿和开放容积；浅色中隔条同时可见、可碰撞。其它 Demo 不使用这些新碰撞件。
- 秤盘、秤壳和橡胶脚具有不同的材料和实际厚度；秤盘顶面高于台面 35 mm。三轴力传感器位于秤盘安装点，取竖向力除以重力加速度。空盘与托盘总质量约 350 g，**以实测值去皮**，不直接扣名义质量。50 ms 低通后，连续 200 ms 的读数极差不超过 2 g 才接受。秤面 LCD 是实时读数，订单卡保留的是上一次通过验收的读数。
- 四台 Panda 共 32 路执行器，抽屉无电机；回放不写商品位置、不吸附、不用预设重量代替传感器。商品身份和目标格是场景给定的，不声称用相机识别 SKU。

## 验证

| 观测量 | WASM 直接播放 | 先静置 3 秒再播放 |
|---|---:|---:|
| 完成阶段 / 仿真时长 | 43 / 86.4 s | 43 / 86.4 s |
| 最终净重 | 189.9995 g | 189.9981 g |
| 同时握持各自商品的时长 | 14.862 s | 14.870 s |
| 备货相对各自抽屉的最大平面位移 | 0.083 mm | 0.098 mm |
| 非预期机械臂穿透 / 受监控的商品间接触 | 0 / 0 | 0 / 0 |
| 允许的手指接触最大数值压入 | 0.258 mm | 0.250 mm |
| 指端接触点至原始可见商品表面的最大距离（每 40 ms 抽样） | 1.225 mm | 1.221 mm |

每个 2 ms 物理步检查机械臂、备货和各自抽屉的相对位移；可见网格的核查独立使用原 OBJ，共得到 16,679 / 16,602 个真实指端接触点。网格近似误差与仿真碰撞压入是不同指标，不能由“无非预期碰撞”推断两者为零。

对照测试：只放入茶时，实测 90 g 不能通过整单；两盒都在正确格时，另向托盘施加 **30 g 等效向下力**，读数变为 220 g，位置检查仍通过，重量检查单独拒绝。额外载荷只出现在测试夹具中。实际 Chromium 页面验证了完整播放、暂停、称重、Reset 及 Demo5 → Demo3 → Demo5 切换。

[旧版布局](../../artifacts/screenshots/drawer-layout-2026-10-07.png) · [新版布局](../../artifacts/screenshots/pantry-layout-2026-12-02.png) · [开屉看备货](../../artifacts/screenshots/pantry-stock-2026-12-02.png) · [双臂夹取](../../artifacts/screenshots/pantry-pick-2026-12-02.png) · [茶盒入盘](../../artifacts/screenshots/pantry-tea-2026-12-02.png) · [最终秤面](../../artifacts/screenshots/pantry-scale-2026-12-02.png) · [归位](../../artifacts/screenshots/pantry-complete-2026-12-02.png)

[原生 MuJoCo](../../artifacts/reports/cooperative-drawer-native.json) · [WASM](../../artifacts/reports/cooperative-drawer-wasm.json) · [延迟启动](../../artifacts/reports/cooperative-drawer-wasm-extra-settle-1500.json) · [实际页面](../../artifacts/reports/cooperative-drawer-browser.json)

复现：场景生成使用 `scripts/build-drawer-assets.py --robocasa <RoboCasa checkout>`（numpy、Pillow、trimesh、scipy、shapely）；轨迹用 MuJoCo 3.3.7 在仓库根目录运行 `python scripts/solve-drawer-task.py` 生成。浏览器引擎验证为 `node --test test/drawer*.test.mjs`，完整页面为 `SCENE_URL=<dev-server> node scripts/verify-drawer-browser.mjs`。
