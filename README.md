# MochiTree — Time Machine Spatial Installation

模块化拆分后的 3D 交互式奶龙时空圣诞树（原生 ES Modules + 独立 CSS + 外部 WebP 精灵资产，无需构建步骤即可直接部署到任何静态网站或子目录）。

## 目录结构

```text
mochi-tree/
├── index.html                    # 语义化入口页（支持任意静态子路径部署）
├── assets/
│   └── sprites/                  # 提取的 9 角度 360° 奶龙 WebP 序列帧 + 挤出喷嘴
│       ├── mochi-0.webp ... mochi-8.webp
│       └── nozzle.webp
├── css/
│   ├── tokens.css                # 亮/暗双主题设计变量与动效曲线
│   ├── base.css                  # 基础重置、画布层级、暗角、画廊模式
│   ├── chrome.css                # 顶栏、底栏、Time Machine 歌词/共鸣 HUD
│   └── overlays.css              # 工作台抽屉、火漆信弹窗、海报导出、响应式
└── js/
    ├── main.js                   # 主入口与 60fps 渲染循环编排
    ├── config.js                 # 全局常量、高定配色、镜头预设与状态中心
    ├── utils.js                  # 数学工具、MIDI 频率换算、光晕纹理工厂
    ├── audio/
    │   ├── timeMachineScore.js   # 《Time Machine》(D♭大调原调) 完整音符、爵士七和弦与歌词
    │   └── soundEngine.js        # Web Audio 空间声场：卷积混响、立体声延迟、Rhodes+拨弦合成、时光倒流音效
    ├── scene/
    │   ├── postfx.js             # 双尺度光学辉光 + 变形光晕 + 时光倒流径向色散后处理
    │   ├── environment.js        # 极光穹顶、3200 星河、逆行流星、镜湖声波涟漪、指针流体雪花
    │   ├── tree.js               # 26500 松针粒子、丝带、珠宝、伯利恒之星、3D 时空星轮
    │   ├── mochiAtlas.js         # 异步 WebP 贴图加载与 3x3 动态视线/眨眼/釉色图集
    │   ├── mochiSystem.js        # 奶龙软体物理、6 种空间形态、喷嘴挤出、篝火茶会、相框与信笺
    │   ├── constellations.js     # 3D 拨弦星轨琴弦、浮空音符星尘、歌词与共鸣 HUD
    │   └── effects.js            # 3D 双层菊花烟火与星尘火花
    └── ui/
        ├── controls.js           # 主题切换、时光倒流、Time Machine 自动演奏、微风/手势控制
        ├── interaction.js        # 3D 射线检测、划过弹奏 Time Machine、拖拽弹射与快捷键
        └── modals.js             # 照片上传挂载、火漆信读写与分享、典藏海报导出
```

## 核心亮点

- **划过奶龙即弹《Time Machine》**：按原曲 **D♭ 大调**（`G♭maj7 → Fm7 → E♭m7 → A♭7 → D♭maj7`）逐音衔接《Time Machine》（mj apanay ft. aren park）主歌与副歌，每划过一只奶龙自动推进下一个音符，重拍自动铺入丝绒爵士七和弦。
- **3D 星轨琴弦 & 歌词共鸣**：连续划过奶龙会在它们之间织出真实振动的 3D 发光琴弦，屏幕浮现音符星尘、同步英文歌词与共鸣进度条。
- **3D 时空星轮 + 时光倒流（Time Warp）**：随着演奏充能，环绕树体的三层时空星轮逐渐点亮加速；点击顶栏时光倒流图标（或按 `T`），或弹完副歌高潮 *"I wish I could go back in time"*，触发径向色散星轨扭曲、逆重力上升金雪、流星倒飞与全树烟花盛典。
- **零构建直接部署**：全部使用相对路径（`./css/...`, `./js/...`, `./assets/...`），可直接部署至 Vercel / Netlify / Cloudflare Pages / GitHub Pages / Nginx 任意目录。

## 本地预览与部署

由于使用 ES Modules，需通过 HTTP 服务访问（不能直接双击 `file://` 打开）：

```bash
# 任意静态服务器即可，例如：
npx serve .
# 或
python3 -m http.server 8080
```

部署到已有网站子目录（例如 `https://yoursite.com/nailong/`）时，直接将整个 `mochi-tree/` 目录内容上传至对应目录即可生效。

## 快捷键

- `Space`：挤出一只新奶龙
- `1` ~ `6`：切换空间形态（松塔 / 心形 / 镜湖 / 星云 / 星环 / 双螺旋）
- `T`：开启 / 关闭时光倒流（Time Warp）
- `W`：触发全树多米诺音浪
- `F`：发射星穹烟火
- `M`：召唤许愿流星
- `C`：开启电影巡游 +《Time Machine》自动演奏
- `H`：纯画廊沉浸模式
