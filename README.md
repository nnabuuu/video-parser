# 🎬 AI视频场景分析系统

基于 NestJS 和 Claude Vision API 构建的智能视频场景分析工具，专为视障用户设计，自动提取视频关键帧并生成详细的场景描述和字幕文件。

## ✨ 核心功能

- 🎞️ **智能关键帧提取** - 基于场景变化自动识别关键画面
- 🎵 **音频提取** - 分离视频音轨为独立音频文件
- 🤖 **AI场景分析** - 使用 Claude Vision API 深度分析每一帧
- 📝 **多格式输出** - 生成 JSON 结构化数据和 SRT 字幕文件
- 👥 **角色识别** - 支持自定义角色信息，提高识别准确度
- ⚙️ **灵活配置** - 支持自定义 API 端点、模型参数等

## 🚀 快速开始

### 系统要求

- Node.js 20+
- FFmpeg（需预先安装）
- Anthropic API Key

### 安装 FFmpeg

**macOS:**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt-get install ffmpeg
```

**Windows:**
下载安装包：https://ffmpeg.org/download.html

### 安装项目

```bash
# 克隆项目
git clone <repository-url>
cd video-parse

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入你的 ANTHROPIC_API_KEY
```

### 配置 API Key

编辑 `.env` 文件：

```env
ANTHROPIC_API_KEY=your-actual-api-key-here
```

### 构建项目

```bash
npm run build
```

## 📖 使用指南

### 基础用法

分析单个视频文件：

```bash
npm run cli analyze video.mp4
```

或使用 ts-node 直接运行：

```bash
npm run analyze video.mp4
```

### 高级用法

**带角色信息分析：**

```bash
npm run cli analyze video.mp4 --characters characters.json
```

`characters.json` 示例：

```json
[
  {
    "name": "猫警长",
    "actor": "张三",
    "appearance": "橙色条纹猫，佩戴警徽",
    "clothing": "蓝色警服"
  },
  {
    "name": "白猫警士",
    "actor": "李四",
    "appearance": "白色毛发，圆脸",
    "clothing": "灰色制服"
  }
]
```

**指定输出目录：**

```bash
npm run cli analyze video.mp4 --output ./my-output
```

### 输出文件

分析完成后，会在 `temp/output/` 目录生成：

- **analysis.json** - 完整的场景分析数据
- **scenes.srt** - SRT 格式字幕文件
- **temp/audio/audio.wav** - 提取的音频文件
- **temp/frames/** - 提取的关键帧图片

## ⚙️ 配置说明

### 环境变量

编辑 `.env` 文件自定义配置：

```env
# 应用配置
NODE_ENV=development
APP_PORT=3000

# Anthropic API 配置
ANTHROPIC_API_KEY=your-api-key           # 必填：你的 API 密钥
ANTHROPIC_BASE_URL=https://api.anthropic.com
ANTHROPIC_MODEL=claude-haiku-4-5-20251001  # 推荐：最快最经济
ANTHROPIC_MAX_TOKENS=500                 # 每次请求最大token数
ANTHROPIC_TEMPERATURE=0.7                # 创意度 (0-1)

# 处理配置
BATCH_SIZE=3                             # 批处理大小
RATE_LIMIT_DELAY_MS=1000                 # API调用间隔（毫秒）
SCENE_CHANGE_THRESHOLD=0.3               # 场景变化阈值 (0-1)
FRAME_INTERVAL_SECONDS=5                 # 帧间隔估算（秒）

# 文件路径
TEMP_DIR=./temp
FRAMES_DIR=./temp/frames
AUDIO_DIR=./temp/audio
OUTPUT_DIR=./temp/output

# FFmpeg 配置
FFMPEG_PATH=ffmpeg
FFPROBE_PATH=ffprobe
```

### 模型选择

| 模型 | Model ID | 价格 | 适用场景 |
|------|----------|------|----------|
| **Claude Haiku 4.5** ⚡ | `claude-haiku-4-5-20251001` | $1/$5/MTok | **推荐**：快速、经济、高质量 |
| Claude Sonnet 4.5 | `claude-sonnet-4-5-20250929` | $3/$15/MTok | 平衡选择 |
| Claude Opus 4.1 | `claude-opus-4-1-20250805` | $15/$75/MTok | 复杂场景、高精度需求 |

## 📊 输出格式

### JSON 输出示例

```json
{
  "total_frames": 10,
  "generated_at": "2025-01-07T10:30:00.000Z",
  "analyses": [
    {
      "frameIndex": 0,
      "timestamp": 0,
      "description": "猫警长站在城市街道上，神情严肃地观察周围环境",
      "characters": ["猫警长"],
      "actions": ["站立", "观察"],
      "setting": "城市街道，白天",
      "mood": "紧张、警惕"
    }
  ]
}
```

### SRT 字幕示例

```
1
00:00:00,000 --> 00:00:05,000
[场景描述] 猫警长站在城市街道上，神情严肃地观察周围环境

2
00:00:05,000 --> 00:00:10,000
[场景描述] 猫警长走进警察局大厅，与同事交谈
```

## 🏗️ 项目架构

```
video-scene-analyzer/
├── src/
│   ├── config/                  # 配置管理
│   │   └── configuration.ts
│   ├── common/                  # 公共定义
│   │   └── interfaces/
│   │       └── index.ts
│   ├── modules/                 # 功能模块
│   │   ├── video-processor/     # 视频处理
│   │   ├── scene-analyzer/      # 场景分析
│   │   └── report-generator/    # 报告生成
│   ├── app.module.ts            # 主模块
│   ├── app.service.ts           # 业务编排
│   ├── cli.ts                   # CLI 入口
│   └── main.ts                  # HTTP API 入口
├── temp/                        # 临时文件
│   ├── frames/                  # 关键帧
│   ├── audio/                   # 音频
│   └── output/                  # 输出结果
├── .env                         # 环境配置
└── package.json
```

## 🔧 开发指南

### 启动开发服务器

```bash
npm run start:dev
```

### 构建生产版本

```bash
npm run build
npm run start:prod
```

### 运行测试

```bash
npm test
```

## 📝 CLI 命令

### analyze

分析视频文件并生成场景描述。

**语法：**
```bash
npm run cli analyze <videoPath> [options]
```

**参数：**
- `<videoPath>` - 视频文件路径（必填）

**选项：**
- `-c, --characters <path>` - 角色信息 JSON 文件路径
- `-o, --output <dir>` - 输出目录（覆盖 .env 配置）
- `-h, --help` - 显示帮助信息
- `-V, --version` - 显示版本号

**示例：**
```bash
# 基础分析
npm run cli analyze sample.mp4

# 带角色信息
npm run cli analyze sample.mp4 --characters roles.json

# 指定输出目录
npm run cli analyze sample.mp4 --output ./results
```

## 🎯 使用场景

### 1. 视障用户辅助
为视频内容生成详细的场景描述，帮助视障用户理解视频画面。

### 2. 视频内容索引
快速生成视频内容摘要，便于检索和管理。

### 3. 教育培训
为教学视频自动生成场景说明，提升学习体验。

### 4. 媒体制作
辅助剪辑师快速了解素材内容，提高工作效率。

### 5. 字幕生成
为无字幕视频自动生成场景描述字幕。

## ⚠️ 注意事项

### API 使用限制
- Claude API 有速率限制，可通过 `RATE_LIMIT_DELAY_MS` 调整请求间隔
- 大型视频可能产生较高的 API 费用
- 建议先用短视频测试

### 视频格式
- 支持常见格式：MP4, AVI, MOV, MKV 等
- 视频必须包含有效的视频流
- 建议视频分辨率不超过 1080p

### 磁盘空间
- 关键帧会保存为 JPG 图片
- 音频提取为 WAV 格式
- 确保有足够的临时存储空间

### 性能优化
- 调整 `SCENE_CHANGE_THRESHOLD` 控制提取的帧数量
- 提高阈值 → 提取更少的帧 → 更快速、更便宜
- 降低阈值 → 提取更多的帧 → 更详细、更慢

## 🐛 故障排除

### FFmpeg 未找到
**错误：** `Command failed: ffmpeg...`

**解决：** 确保 FFmpeg 已安装并在系统 PATH 中
```bash
ffmpeg -version
```

### API Key 错误
**错误：** `ANTHROPIC_API_KEY 未配置`

**解决：** 检查 `.env` 文件中的 API Key 是否正确

### 视频文件不存在
**错误：** `视频文件不存在`

**解决：** 检查文件路径是否正确，使用绝对路径或相对于项目根目录的路径

### API 调用失败
**错误：** `Claude API调用失败`

**解决方案：**
1. 检查网络连接
2. 验证 API Key 是否有效
3. 检查账户余额
4. 确认模型 ID 正确

### 内存不足
**错误：** `JavaScript heap out of memory`

**解决：** 增加 Node.js 内存限制
```bash
NODE_OPTIONS="--max-old-space-size=4096" npm run cli analyze video.mp4
```

## 🔐 安全建议

- ⚠️ **不要将 `.env` 文件提交到版本控制**
- ⚠️ **不要在公共场合分享 API Key**
- ⚠️ **定期轮换 API Key**
- ⚠️ **使用环境变量管理敏感信息**

添加到 `.gitignore`：
```
.env
temp/
node_modules/
dist/
```

## 📈 性能基准

基于 Claude Haiku 4.5 模型的典型性能：

| 视频长度 | 提取帧数 | 处理时间 | 估算成本 |
|----------|----------|----------|----------|
| 1 分钟 | ~5-10 | 30-60秒 | $0.01-0.02 |
| 5 分钟 | ~20-40 | 2-4分钟 | $0.05-0.10 |
| 30 分钟 | ~100-200 | 10-20分钟 | $0.30-0.60 |

*实际数值取决于场景变化频率和配置参数*

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

### 开发流程
1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 许可证

MIT License

## 🙏 致谢

- [NestJS](https://nestjs.com/) - 渐进式 Node.js 框架
- [Anthropic Claude](https://www.anthropic.com/) - 强大的 AI 视觉模型
- [FFmpeg](https://ffmpeg.org/) - 多媒体处理框架

## 📞 支持

如有问题或建议，请提交 [Issue](https://github.com/your-repo/issues)

---

**Built with ❤️ using NestJS and Claude Vision API**
