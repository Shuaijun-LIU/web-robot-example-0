# Demo2 · 四臂鲜蛋装托

把一箱混放的 16 枚蛋分为四份，每份四枚同色、各占一个托位。保留四臂的共享取料区、让行顺序、216 秒动作时长和 UMI 长指。分类按场景已知的四种外观类别分配，不把颜色当作物种，也不把它描述成视觉识别。任务终点是四托都可以检查，而不只是机械臂走完轨迹。

## 物体、材质与结构

- **蛋壳**：从 RoboDojo 原蛋资产恢复了原始贴图与逐面 UV。取原图的亮度变化，分别乘以象牙白、棕、浅绿和奶油色；不改变蛋形来制造类别差异。测试逐个对比可视网格与原始实体的顶点和三角形顶点顺序，两者一致。蛋仍是 45–60 g 的独立自由刚体。
- **入料箱**：原来的四片实心直板改成有贯通提手的周转箱壁，带上沿和外侧加强筋。箱底与四组 RoboDojo 内衬留在原有位置，机械臂仍能夹到蛋的中段。
- **成品托**：保留原有四个承蛋口，补成一体式托体。模压纸浆纹理、低圆肩、可拆托口、侧边和小色签分别表达材料和用途。截取基准模型时漏掉的端面，用既有碰撞件的共面截面恢复；腔体没有加实体盖。第一版高圆肩碰到了倾斜的手指，未采用。最终版沿孔口外侧降低高度，给张开的手指留出了空间。
- [模型、资产出处与改动](../../public/assets/franka-egg-sorting/README.md) · [初始质量、类别和资产哈希](../../public/assets/franka-egg-sorting/manifest.json)。蛋、四孔内衬和 UMI 夹爪均沿用已收录的 benchmark；箱体和纸浆托外壳是场景工装，不冒充来源模型。

## 动作与交付验收

没有改全局夹爪力度、重量或合格阈值。中间的一个版本里，Arm 2 在松开最后一枚棕蛋的同时抬腕，蛋倾到约 20.06°。保留这一步的总时长、夹爪命令、竖直撤出通道和起止姿态，只让腕先停住、让手指先松开，再走原来的 12 mm 抬升段。对应蛋在最终固定轨迹中的落稳倾角为原生 11.38°、WASM 10.65°。

独立的单蛋检查也单独复测：参考托位落稳后把张开指令从 130 调到 148（0–255 指令范围，**不是力**），两指都离开后才能过关。独立的“重新摆正”程序没有改脚本；WASM 检查中的蛋从 24.38° 重新夹取后落到 0.24°。

点击 **Mixed crate** 检查来料，点击任一臂卡片上的颜色检查对应成品托。只有在所有目标蛋均通过原有支撑、脱指、速度、倾角与偏心检查，以及机械臂实际关节都回到初始容差后，才显示最终倾角和偏心；这两个读数来自终态，不是预设值。Reset 清除结果。

| 验证 | 结果 |
|---|---|
| 实际网页完整运行 | 16/16，每臂 4 枚，四臂归位；最大倾角 **14.76°**，最大水平偏心 **3.68 mm**。216 仿真秒，约 169.66 秒有至少两臂同时运动。Reset 通过，浏览器错误和 MuJoCo 警告均为零。[报告](../../artifacts/reports/egg-packing-browser.json) |
| 固定轨迹独立回放 | [原生 MuJoCo](../../artifacts/reports/demo2-four-arm-native.json)、[WASM](../../artifacts/reports/demo2-four-arm-wasm.json) 均为 16/16。WASM 最大非许可接触深度 0.0552 mm、夹持接触深度 0.429 mm，均在原有阈值内，并非宣称网格绝对零穿透。 |
| 托体几何 | 对 16 个空托位分别检查孔中心和周边，共 1,536 个圆肩采样；显示面与碰撞面高度差小于 0.001 mm，提手中心也确为贯通。[测量](../../artifacts/reports/egg-packing-geometry.json) |
| 独立动作 | [普通单蛋取放](../../artifacts/reports/demo2-first-egg-wasm.json) · [倾斜后再夹取、摆正](../../artifacts/reports/demo2-egg-reseat-wasm.json) |

[混合来料箱](../../artifacts/screenshots/egg-packing-crate-2026-12-02.png) · [空蛋托](../../artifacts/screenshots/egg-packing-empty-2026-12-02.png) · [四臂工作中](../../artifacts/screenshots/egg-packing-parallel-2026-12-02.png) · [装满的棕蛋托](../../artifacts/screenshots/egg-packing-packed-2026-12-02.png) · [最终全景](../../artifacts/screenshots/egg-packing-complete-2026-12-02.png)。

## 复现

```bash
# Uses the already packaged source meshes. Add --egg-usdz to rebuild the shell atlas.
uv run --with numpy --with scipy --with 'shapely>=2.1' --with pillow python scripts/egg_packing_bench.py
uv run --with 'mujoco==3.3.7' --with numpy python scripts/verify-egg-packing-geometry.py
# Idempotently apply only the final brown release timing to the existing four-arm plan.
python3 scripts/egg_release_timing.py
node --test test/egg-packing-assets.test.mjs test/egg-transfer-wasm.test.mjs test/egg-sorting-wasm.test.mjs
# Start the dev server separately:
SCENE_URL=http://127.0.0.1:4185/ node scripts/verify-egg-packing-browser.mjs
```
