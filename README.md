# Multi-Robot MuJoCo Web Example

An interactive browser simulation built with React, Three.js, `mujoco-react`, and MuJoCo WASM. The selectable scenes use independent physical robot instances—not visual-only clones.

[Open the live demo](https://shuaijun-liu.github.io/web-robot-example-0/)

## Verified scenes

### Franka Demo7 — board offloading and palletizing

Select **Franka Demo7**, then **Play task**. The board is ready for collection at the end of a stationary roller bed. Arms 1 and 3 lift its north/south edges. Arms 2 and 4 take the east/west edges before either donor lets go, carry it clear of the two end stops, and lower it onto a rubber-lined pallet. Completion requires the board to rest within 12 mm of the pallet center, with all fingers released and all four arms home. The 22 phases take **48.9 simulated seconds**.

![Four arms transferring a wooden board from the roller bed to the pallet](artifacts/screenshots/relay-handover-2026-12-02.png)

[Workcell redesign, contact checks and before/after views](docs/progress/2026-12-02-board-offloading.md) · [Original relay design and board provenance](docs/progress/2026-10-07-panel-relay.md).

### Franka Demo6 — bench tool hanger assembly

Select **Franka Demo6 → Play task**. Arm 3 takes the hook from a parts tray and presents it in a three-pad jig. Arm 1 steadies the socket while Arm 2 turns the hook upright and seats its shoulder. Arm 4 carries the upright hanger to the inspection nest, releases it, and clears the bench. The final reading is taken from the free hook tip against a **285 ± 3 mm** height gauge. Use **Socket** for a close-up of the joint or **Gauge** to sight along the inspection marks.

[Workcell overview](artifacts/screenshots/hanger-layout-2026-12-02.png) · [Final gauge reading](artifacts/screenshots/hanger-gauge-2026-12-02.png) · [Design, contact tests and timing](docs/progress/2026-12-02-tool-hanger.md).

### Franka Demo5 — guest welcome tray

Select **Franka Demo5 → Play task** to prepare a one-room tea and coffee order. Arms 1 and 3 pull open the two pantry drawers. Arms 2 and 4 each pick one carton while leaving the spare in its own lane, then take turns at the service tray. A force sensor under the scale measures the **90 g** tea portion and the **190 g** finished order. Both drawers are closed and all four arms return home. **Stock** and **Order** switch to inspection close-ups without changing the simulation.

[Open pantry](artifacts/screenshots/pantry-stock-2026-12-02.png) · [Finished order on the scale](artifacts/screenshots/pantry-scale-2026-12-02.png) · [Before/after, design and contact measurements](docs/progress/2026-12-02-guest-pantry.md).

### Franka Demo4 — vegetable stock prep

Select **Franka Demo4 → Play task**. Arms 2 and 4 load a carrot and a tomato while the pot rests on a wooden trivet. Arms 1 and 3 then grasp opposite handles, carry the loaded pot to a separate cold burner, set it down and return home. The final reading measures how far the pot is from the burner center; both ingredients must still be inside. The task ends before heating. Use **Pot** to see the loading clearance and **Burner** to inspect the finish.

[Loading close-up](artifacts/screenshots/stockpot-load-2026-12-02.png) · [Final placement](artifacts/screenshots/stockpot-seated-2026-12-02.png) · [Design, sources and contact verification](docs/progress/2026-12-02-stockpot.md).

### Franka Demo3 — scan-to-collect checkout

Select **Franka Demo3 → Play task**. Arm 1 presents each carton while Arm 2 aims the handheld reader at its printed barcode. The receipt fills from the decoded lines. Arm 3 picks up each verified item from the transfer pad and packs its assigned bay. Arm 4 slides the loaded tray to pickup; the scanner goes back in its cradle. Use **Intake**, **Reader**, and **Pickup** for close inspection.

[Packaging & intake](artifacts/screenshots/checkout-intake-2026-12-02.png) · [Reading a carton](artifacts/screenshots/checkout-read-2026-12-02.png) · [Order at pickup](artifacts/screenshots/checkout-dispatch-2026-12-02.png) · [Design and physical checks](docs/progress/2026-12-02-scan-to-collect.md).

### Franka Demo2 — four-arm physical egg sorting

Select **Franka Demo2 → Run four-arm sorting**. Four arms pack four cartons from a single mixed crate: ivory, brown, pale green and cream. Each egg must be supported in its own pocket and released upright before the order is accepted. Conflicting approaches to the crate take turns; safe transport and placement overlap. Select **Mixed crate** for a close-up or click a shell colour to inspect that arm’s carton. The completion slip reports the measured worst tilt and pocket offset. Reset clears the slip.

The egg shells retain the RoboDojo surface print. The open crate has through-handles and external ribs; each moulded-fibre carrier holds four open source-derived sockets. The Menagerie UMI long fingers still grasp by contact, without object attachment. [Mixed crate](artifacts/screenshots/egg-packing-crate-2026-12-02.png) · [Finished carton](artifacts/screenshots/egg-packing-packed-2026-12-02.png) · [Design and verification](docs/progress/2026-12-02-egg-packing.md).

![Four arms sharing the workcell with staggered source access](artifacts/screenshots/demo2-four-arm-parallel.png)

Native, browser-engine and actual-page replay pass for all 16 eggs: 216 simulated seconds, about 170 seconds of overlapping arm movement, and four completed eggs per arm. Actual-page checks also pass Reset during carrying and after manual gripper input. [Measurements and progress](docs/progress/2026-09-09-demo2-four-arm.md).

![All 16 eggs placed and all four arms returned home](artifacts/screenshots/demo2-four-arm-complete.png)

Expand **Single-egg checks** for the original transfer and the physical post-placement regrasp/reseat trial; Reset between programs. Both retain their own checks. Class selection uses known scene metadata, not camera recognition. Demo1 / Assembly1 remain unchanged, and Demo1 remains the default entry.

The Demo2 panel can collapse to expose more of the workcell and shows total/per-arm progress, shared-path waiting and simulation pause status. [October optimization notes and two next-scene proposals](docs/progress/2026-10-07-demo2-polish.md).

| Franka Panda — 4 arms | SO101 — 4 arms | XLeRobot — 2 robots |
|---|---|---|
| [![Four Franka Panda arms around graspable cubes](artifacts/screenshots/franka.png)](artifacts/screenshots/franka.png) | [![Four SO101 arms on a shared work table](artifacts/screenshots/so101.png)](artifacts/screenshots/so101.png) | [![Two XLeRobots facing across an arm-height table](artifacts/screenshots/xlerobot.png)](artifacts/screenshots/xlerobot.png) |

### Franka Assembly1 and Assembly2 — fourth-scene variants

| Assembly1 — procedural physical tools | Assembly2 — converted RoboTwin tools |
|---|---|
| [![Four Panda arms around Assembly1 with procedural tools](artifacts/screenshots/franka-assembly1.png)](artifacts/screenshots/franka-assembly1.png) | [![Four Panda arms around Assembly2 with RoboTwin tool meshes](artifacts/screenshots/franka-assembly2.png)](artifacts/screenshots/franka-assembly2.png) |

These are two independently selectable implementations of the same four-arm assembly staging area. Both use a `0.90 m` Panda ring, slotted aluminum frame, loose cross-member, mounting plate, four fasteners, three tool stations, and handover pad. Assembly1 now gives each beam end one hollow circular interface and one hollow square interface, adds recessed dual-arm grasp pockets, keeps four lateral retention stops, and uses four matching round fasteners. Its scripted flow assigns Arm 2 the horizontal double-face hammer and ends Step 4 with a staged strike/recovery after the first fastener is placed. Assembly2 keeps the related task geometry while using converted RoboTwin tool meshes with palette-baked color regions and simple collision proxies.

Both assembly scenes use real MuJoCo contact for grasping. Panda finger stiffness, damping, friction, and contact dimensionality are tuned so the screwdriver, torque driver, and hammer can survive an unsupported gravity hold; there is no proximity attachment, weld, magnetic grasp, or scripted object following. The XLeRobot rack also has a collision proxy covering its complete visible height, preventing the blue chassis from entering the arm-height table.

### PiPER and UR5e Assembly1 — alternate industrial arms

| AgileX PiPER — native grippers | UR5e — Robotiq 2F-85 grippers |
|---|---|
| [![Four AgileX PiPER arms around the Assembly1 workcell](artifacts/screenshots/piper-assembly1.png)](artifacts/screenshots/piper-assembly1.png) | [![Four UR5e arms with Robotiq grippers around the Assembly1 workcell](artifacts/screenshots/ur5e-assembly1.png)](artifacts/screenshots/ur5e-assembly1.png) |

These additive scenes preserve the procedural Assembly1 frame, cross-member, fasteners, tools, and handover stations while replacing the four Panda arms. `Piper Assembly1` uses four six-axis AgileX PiPER arms with their native coupled grippers on a `0.78 m` ring; `UR5e Assembly1` uses four six-axis UR5e arms with independently namespaced Robotiq 2F-85 grippers on a `0.90 m` ring. Both are manual scenes with per-arm target selection, IK gizmos, and physical gripper control; they do not run the Panda-specific three-step automation.

[![XLeRobot driven forward until its blue rack stops immediately before the table](artifacts/screenshots/xlerobot-collision-stop.png)](artifacts/screenshots/xlerobot-collision-stop.png)

### Collaborative task and room variants

| SO101 Gearbox — compact workcell | SO101 Home Lab — complete room | XLeRobot Kitting — mobile home task |
|---|---|---|
| [![Compact four-arm SO101 gearbox workcell](artifacts/screenshots/so101-gearbox.png)](artifacts/screenshots/so101-gearbox.png) | [![SO101 gearbox workcell inside a furnished home lab with G1 and Go2 arm](artifacts/screenshots/so101-home-lab.png)](artifacts/screenshots/so101-home-lab.png) | [![Two mobile XLeRobots in a furnished kitchen and kitting room](artifacts/screenshots/xlerobot-kitting.png)](artifacts/screenshots/xlerobot-kitting.png) |

`SO101 Gearbox` is the compact precision-assembly scene: four arms share one reachable housing, gear, shaft/spacer, cover, and press-pin workcell. `SO101 Home Lab` keeps that workcell unchanged while expanding the room to a south-open 10 m × 8.4 m layout. Its furniture remains outside a protected 1.6 m center radius and includes a detailed lounge, dual-screen office, static G1 display, static Go2-with-arm charging bay, maintenance cabinet, tool board, and service cart. `XLeRobot Kitting` places two independently drivable robots in a three-wall home kitchen for picking, scanning, handoff, and delivery tasks.

### Unitree Action Lab — dynamic G1 and Go2 + Airbot

| Greeting & Scan — 10 s | Locomotion Suite — 25 s |
|---|---|
| [![Unitree G1 greeting beside a Go2 carrying an Airbot arm](artifacts/screenshots/unitree-action-lab.png)](artifacts/screenshots/unitree-action-lab.png) | [![Unitree G1 walking beside a Go2 carrying an Airbot arm](artifacts/screenshots/unitree-locomotion-suite.png)](artifacts/screenshots/unitree-locomotion-suite.png) |

[Watch Greeting & Scan (MP4)](artifacts/videos/unitree-action-lab.mp4) · [Watch the complete Locomotion Suite (MP4)](artifacts/videos/unitree-locomotion-suite.mp4)

This isolated scene contains only a dynamic Unitree G1, a dynamic Go2 carrying a six-joint Airbot arm, and the contact-enabled floor. Its action selector preserves the original 10-second greeting and adds a complete 25-second locomotion program: settle, G1 squat, G1 stand, G1 gait, stabilization, Go2 diagonal gait, stabilization, and a final coordinated greeting. Both are deterministic actuator-only programs that drive 47 named MuJoCo actuators. They do not use a learned policy, scripted body transforms, root `qpos` writes, mocap, welds, or automatic attachment. Gravity, floating-base balance, ground contacts, and joint dynamics remain active throughout.

| Scene | Physical layout | Shared workspace |
|---|---|---|
| Franka Demo2 | Four Pandas with sourced UMI long fingers | Sixteen mixed eggs, four trays; verified Arm 1 single-egg transfer |
| Franka Panda | Four 7-DOF arms at 90° intervals, facing the center | Three free-joint, graspable cubes |
| SO101 | Four 6-actuator arms at 90° intervals, facing the center | One table with a `0.800 m` top and three graspable cubes |
| XLeRobot | Two complete dual-arm mobile robots, facing one another | One four-leg table; its top is exactly `0.775 m`, matching the arm mounting height |
| Franka Assembly1 | Four 7-DOF arms on a larger `0.900 m` ring | Detailed procedural tools and explicit frame/cross-member interfaces |
| Franka Assembly2 | Same robot and task layout as Assembly1 | Multi-color RoboTwin tool meshes with stable collision proxies |
| Piper Assembly1 | Four PiPER arms on a `0.780 m` ring | Procedural Assembly1 workcell and native PiPER grippers |
| UR5e Assembly1 | Four UR5e arms on a `0.900 m` ring | Procedural Assembly1 workcell and Robotiq 2F-85 grippers |
| SO101 Gearbox | Four SO101 arms in the original compact framing | Precision gearbox housing, gears, shafts, spacers, cover, and press pins |
| SO101 Home Lab | Same four-arm workcell in a detailed 10 m × 8.4 m room | Lounge, office, static G1, and static Go2-with-arm service zone |
| XLeRobot Kitting | Two mobile dual-arm robots in a three-wall home kitchen | Produce, packages, scanner, transfer tray, sink, stove, refrigerator, and storage |
| Unitree Action Lab | One floating-base G1 and one floating-base Go2 with a six-joint Airbot arm | Selectable policy-free 10-second greeting and 25-second locomotion programs on a shared floor |

The app starts running with the IK gizmo visible, matching the original interactive example. Use **Control target** to select an individual Franka, PiPER, UR5e, or SO101 arm, or one complete XLeRobot, without reloading the shared scene. Unitree Action Lab instead exposes a dedicated run/pause/restart action panel and no IK or keyboard target.

## Run locally

Node.js 22 is recommended and is also used by the deployment workflow.

```bash
nvm use
npm ci
npm run dev
```

Open `http://localhost:3000`. PiPER and UR5e/Robotiq assets are shipped locally; older Franka, SO101, and XLeRobot scenes still load their robot mesh files from the upstream model repositories, so their first visit may take longer than later cached visits.

## Controls

Keyboard and IK controls now work on every physical instance. Franka, PiPER, UR5e, and SO101 offer `Arm 1–4`; XLeRobot offers `Robot 1–2`, with each selected robot retaining its original base, head, and two-arm key map. Only the selected control block is written, so switching targets preserves the other robots' poses.

| Key | Franka selected arm | SO101 selected arm | Selected XLeRobot |
|---|---|---|---|
| WASD | — | End-effector forward/back/up/down | Drive base |
| Q/E | — | End-effector left/right | — |
| R/F | — | Wrist pitch | Head pan |
| Z/C | — | Wrist roll | — |
| V | Toggle gripper | Toggle gripper | Left gripper |
| B | — | — | Right gripper |
| 7–0, Y/U/I/O | — | — | Left arm |
| H–L, N–/ | — | — | Right arm |

The panel also provides pause, speed, gravity compensation, reset, IK gizmo, contacts, sites, and joints controls. The gizmo follows only the selected Franka/SO101 TCP. Double-click selection and Ctrl/Cmd-click body dragging remain scene-wide. The top-left FPS/time/memory panels report whole-scene performance, not one robot.

## Implementation

The original layouts are centralized in [`src/sceneLayouts.js`](src/sceneLayouts.js), while the collaborative task layouts live in [`src/collaborativeSceneLayouts.js`](src/collaborativeSceneLayouts.js). The detailed SO101 room environment is isolated in [`src/so101HomeLabEnvironment.js`](src/so101HomeLabEnvironment.js), both Franka assembly variants share their installation contract in [`src/frankaAssemblyLayouts.js`](src/frankaAssemblyLayouts.js), the PiPER/UR5e variants are defined in [`src/alternateAssemblyLayouts.js`](src/alternateAssemblyLayouts.js), and the dynamic Unitree scene/action definitions live in [`src/unitreeActionLab.js`](src/unitreeActionLab.js) and [`src/unitreeActionSequence.js`](src/unitreeActionSequence.js). Each upstream robot is loaded as an MJCF model asset and inserted into a parent scene with MuJoCo `attach` elements and per-instance prefixes such as `r0_`, `r1_`, and so on. This keeps cross-references namespaced and produces independent physics for every instance.

Runtime selection and cameras are defined in [`src/configs.ts`](src/configs.ts). Target namespaces and control offsets are defined in [`src/controlTargets.js`](src/controlTargets.js); the selected-instance IK controller resolves explicit joint addresses and actuator indices instead of assuming the first block. The Unitree locomotion targets and bounded root-feedback corrections are isolated in [`src/unitreeLocomotionController.js`](src/unitreeLocomotionController.js), while [`src/unitreeDynamicsAdapter.js`](src/unitreeDynamicsAdapter.js) only reads free-root state for feedback and diagnostics. Browser smoke tests reject a scene unless it contains exactly 4 roots in each Franka scene, 4 SO101 roots, 2 XLeRobot roots, or the expected G1/Go2 pair in Unitree Action Lab.

## Verification

```bash
npm test
npx tsc --noEmit
npm run build
npm run build:pages
```

For reproducible screenshots, run the Vite server and then:

```bash
npm run capture:scenes
npm run verify:controls
node scripts/verify-alternate-assembly-browser.mjs
npm run verify:unitree-action
npm run verify:unitree-action-browser
npm run capture:unitree-action-video
```

`verify:controls` selects every controllable instance, including all four arms in both SO101 task scenes, then checks that keyboard and IK input change only the selected actuator block. `verify:unitree-action-browser` runs the complete 25-second locomotion program and checks physical root displacement, ground contacts, finite state, final height/tilt, phase coverage, and the absence of direct root-state control. G1 and Go2 in Home Lab are intentionally static room assets and do not add control targets. `FRANKA_ASSET_DIR` and `XLEROBOT_ASSET_DIR` can point both browser scripts at local upstream assets to avoid repeated network downloads. The offline compiler helper is available as `node scripts/validate-mjcf.mjs <scene> <asset-directory>`. Set `GRASP_REPORT=1` and optionally `GRASP_TOOL=manual_screwdriver|torque_driver|hammer` to run an unsupported physical gravity-hold check for either Franka assembly scene.

## GitHub Pages

Every push to `main` runs [`.github/workflows/pages.yml`](.github/workflows/pages.yml), executes tests and type checking, builds with the `/web-robot-example-0/` base path, and deploys the generated site through GitHub Pages Actions.

## Model sources

- Franka Panda: [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie/tree/main/franka_emika_panda)
- AgileX PiPER: [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie/tree/main/agilex_piper) (MIT; vendored locally)
- Universal Robots UR5e: [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie/tree/main/universal_robots_ur5e) (BSD-3-Clause; vendored locally)
- Robotiq 2F-85: [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie/tree/main/robotiq_2f85) (BSD-2-Clause; vendored locally)
- SO101 and XLeRobot: [MuJoCo-GS-Web](https://github.com/Vector-Wangel/MuJoCo-GS-Web/tree/main/assets/robots/xlerobot)
- Assembly2 screwdriver, drill, and hammer: [RoboTwin](https://github.com/RoboTwin-Platform/RoboTwin) (MIT; converted locally from selected GLB assets)
- Unitree G1: [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie/tree/main/unitree_g1) (BSD-3-Clause)
- Go2 + Airbot: [UniLab](https://github.com/unilabsim/UniLab) (Apache-2.0; locally adapted actuator and root names)

Assembly2 ships only the three selected converted tool meshes, their palette partitions, and source base-color textures. Exact source paths, licenses, and conversion details are recorded in [`public/assets/franka-assembly2/THIRD_PARTY_NOTICES.md`](public/assets/franka-assembly2/THIRD_PARTY_NOTICES.md).
