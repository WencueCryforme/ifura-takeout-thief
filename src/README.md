# 源码目录说明

```text
src/
├── main.js
├── styles.css
├── config/
│   ├── design.js
│   ├── events.js
│   ├── roles.js
│   ├── scenes.js
│   └── upgrades.js
├── core/
│   ├── audio.js
│   ├── engine.js
│   ├── format.js
│   ├── formulas.js
│   └── state.js
├── scene/
│   ├── World.js
│   ├── fpProps.js
│   ├── kit.js
│   ├── props.js
│   └── themes/
│       ├── index.js
│       ├── luxury.js
│       ├── market.js
│       ├── office.js
│       └── university.js
└── ui/
    ├── app.js
    └── icons.js
```

## 入口与样式

- `main.js`: 应用入口,组装本地存档、班次引擎、音频、3D 世界与界面,并处理 WebGL 不可用时的降级。
- `styles.css`: 全局样式、设计变量、响应式布局、班次 HUD、小票放大栏、按住进度环、事件横幅与动效,含减少动效偏好适配。

## config

- `design.js`: 设计细节 `DESIGN` 与基础规则 `BASE_RULES`,包括按住取餐时长、进度回落、视线三态节奏、突发概率与风险倍率。
- `events.js`: 四处档口的生活化突发状况文案,包括群消息与巡查、帮手分神与突然折返。
- `roles.js`: 四种预设身份的名称、加成、主场档口与文案。
- `scenes.js`: 四处档口的解锁条件、收益、封签率、视线周期、警戒与文案。
- `upgrades.js`: 六项强化的效果、初始费用、费用增长与等级上限。

## core

- `formulas.js`: 纯函数数值公式,包括修饰值、封签率、单笔收益、连击、强化费用、代班命中率、离线收益与解锁进度。
- `state.js`: `GameState` 本地存档读写、数据清洗、离线结算、购买强化、身份与档口选择、金币收支、统计与重置。
- `engine.js`: `GameEngine` 班次状态机,负责每单三只袋子的尾号小票、目标袋与金色封签、限时、视线三态、突发与回马枪、按住取餐进度判定、暴击与错拿、连击、警戒、结算与自动代班。
- `audio.js`: `AudioEngine` 使用 Web Audio API 合成操作音效、判定音效、视线预警与事件提示音、氛围音乐与低音,不加载外部音频文件。
- `format.js`: 数字、百分比、倍率与时长格式化。

## scene

- `World.js`: Three.js 第一人称近景世界管理,负责渲染器与竖屏视场适配、固定机位与转头视角、屏幕射线直接取袋与封签、按住抬袋、得手飞袋与失手晃动、值守人员与夜猫视线动画、静态灯光与警戒反馈。
- `fpProps.js`: 第一人称近景道具,包括带平台色条与尾号小票的外卖袋、金色封签、带招牌的暂存架、按住与悬停高亮球体及值班角色。
- `kit.js`: 场景搭建公共工具,包括材质、辉光纹理、几何体助手、Canvas 贴图、楼体立面纹理、招牌、跑马灯、灯光与悬挂灯泡。
- `props.js`: 程序化道具,包括饮品、外卖袋、夜猫、树木、路灯、单车、电动车、摊位、货箱、灯笼、立牌、自动售货机、豪车与路桩。
- `themes/index.js`: 主题建造器索引。
- `themes/university.js`: 大学宿舍楼下近景: 宿管值班台、暂存架、纸箱顶夜猫与宿舍楼窗格。
- `themes/office.js`: 写字楼外卖架近景: 前台值班台、加班灯与暂存架。
- `themes/market.js`: 夜市后巷近景: 炸串摊、霓虹与暂存架。
- `themes/luxury.js`: 云顶豪宅门厅近景: 礼宾代收台、门厅灯与暂存架。

## ui

- `app.js`: `AppUI` 主界面控制器,把状态、引擎、音频与 3D 世界接到 DOM,管理直接按住袋子取餐、拖空白处转头、悬停与数字键选袋、小票放大栏、进度环、接管按钮、事件横幅、班次 HUD、浮动文字、Toast、设置抽屉、帮助弹窗与重置确认。
- `icons.js`: 内联 SVG 图标库与图标水合函数。

## 调整入口

- 修改标题、存档键、默认值、取餐节奏、视线与突发参数: `config/design.js`。
- 调整突发状况文案: `config/events.js`。
- 调整身份、档口或强化数值: 对应 `config/` 文件。
- 新增或替换主题场景: 在 `scene/themes/` 添加建造器并注册到 `themes/index.js`,同时在 `config/scenes.js` 补齐档口配置。
