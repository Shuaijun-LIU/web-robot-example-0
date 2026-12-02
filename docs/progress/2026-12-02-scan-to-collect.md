# Demo3 · 茶和咖啡扫码取货

任务终点是一份能直接在取货端拿走的双件订单。与 Demo5 的抽屉补货、重量核验不同，Demo3 考验的是**展示可读表面、确认身份、交接、分格装箱和有支撑的推送**。展示给用户的两条订单记录来自读码器，不是播放进度。

| 工位 | 动作与完成条件 |
|---|---|
| 入料与读码 | Arm 1 从入料盘夹起一盒，展示侧面的条码。Arm 2 持手持读码器，对准后停留 0.45 秒；确认读到本次订单所需编码才通过。 |
| 交接与装箱 | Arm 1 先放到中央衬胶托座，确认有承托后张爪离开；Arm 3 再抓取，茶放左格，咖啡放右格。Arm 2 随后把扫描器放回托座。 |
| 取货 | Arm 4 张开两指在托盘外侧推送，在无动力滑道上推进约 404 mm，然后退出。完成时检查两盒仍在各自格内并由托盘支撑、托盘停在取货端、扫描器由底座支撑、四臂回到初始位。 |

## 材质与可见结构

- 保留 RoboTwin 的茶盒、咖啡盒、扫描器和托盘（分类、版本与原始网格哈希见[资产清单](../../public/assets/franka-cooperative/manifest.json)）。保留包装纸印刷与扫描器外壳，在实际被展示的包装面加哑光纸签和墨条，在读头外表面顺着原模型的斜面嵌入深红色光窗。
- 入料盘为圆角塑料浅箱，模压筋、手指提口和防滑内衬各有几何结构。交接托座的橡胶面略高于金属座；扫描器托座通过两片衬胶侧翼托住头部，握柄两侧留给夹指。没有漂浮的道具标签。
- 轨道是连续三段的缎面拉丝钢床，配低摩擦滑条、侧导向、铆钉和末端橡胶止挡。托盘底面接触滑条，没有移动平台或隐藏电机；中间隔条把两件商品分开。[钢纹贴图出处与改色说明](../../public/assets/franka-cooperative/README.md#franka-demo3-scan-to-collect-checkout)。
- 两纸盒接触壳取自可见网格，托盘按可见表面分成 25 个局部凸件，不用会封住容积的大凸包。商品和扫描器始终是独立自由刚体，任务控制器只写机械臂执行器。

## 读码与验收

条码均为此场景专用的 EAN-8 测试码（非商品的真实零售标识）。从读头光窗发出 385 条共面的射线，以首先碰到的可见表面判别纸、墨或遮挡；忽略隐藏接触壳和读头自身。解码检查空白边、起止和中间保护条、左右编码和校验位，再与该订单项比对。这是理想化线扫描器，不是由 RGB 图像训练的识别器。

| 检查 | 结果 |
|---|---|
| 两次 WASM 完整回放，分别静置 1 s 和 3 s 再启动 | 茶 `25031010`、咖啡 `25031027`；读距约 55 mm。保持工件和读头姿态不变、用另一纸盒遮挡时，两次回放的两项均读不到；用另一项编码验收，同样被拒。 |
| 7 s 实际推送（每次 3,500 个物理步） | 没有接触信号的瞬间，直接测量轨面上方可见底部顶点，测得的最大间隙上界为 0.0812 / 0.0662 mm。不是按托盘中心高度推算。 |
| 指端与可见表面 | 每隔 25 步抽取真实接触点，比对原始 OBJ 三角面；两轮中扫描器、茶盒、咖啡盒、托盘的最大距离分别为 1.63、2.27、0.88、0.15 mm（向上取整）。这是可见网格与接触近似之间的误差，不是零误差断言。 |
| 页面验收 | 通过页面选择 Demo3、播放、暂停、真实物理步进、两次读码、推盘、四臂归位和 Reset；重置后收据清空。完整动作 70 段，132.6 仿真秒，不含初始静置。 |

[原生物理报告](../../artifacts/reports/cooperative-scan-native.json) · [WASM 1 s](../../artifacts/reports/cooperative-scan-wasm.json) · [WASM 3 s](../../artifacts/reports/cooperative-scan-wasm-settle-1500.json) · [浏览器运行](../../artifacts/reports/cooperative-scan-browser.json)。

[全景](../../artifacts/screenshots/checkout-layout-2026-12-02.png) · [入料](../../artifacts/screenshots/checkout-intake-2026-12-02.png) · [读码](../../artifacts/screenshots/checkout-read-2026-12-02.png) · [取货](../../artifacts/screenshots/checkout-dispatch-2026-12-02.png) · [四臂归位](../../artifacts/screenshots/checkout-complete-2026-12-02.png)。

## 复现

```bash
uv run --with numpy --with trimesh --with pillow --with scipy --with shapely python scripts/checkout_bench.py
uv run --with 'mujoco==3.3.7' --with numpy python scripts/solve-cooperative-tasks.py --scene scan
node --test test/checkout-optics.test.mjs
node --test --test-name-pattern='scan complete' test/cooperative-wasm.test.mjs
COOPERATIVE_SETTLE_TICKS=1500 node --test --test-name-pattern='scan complete' test/cooperative-wasm.test.mjs
# Start the dev server separately, then point the page verifier at it:
SCENE_URL=http://127.0.0.1:4185/ node scripts/verify-checkout-browser.mjs
```
