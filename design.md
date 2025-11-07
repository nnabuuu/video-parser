# 🎬 AI视频场景分析系统 - NestJS实现指令文档

## 📋 项目概述

**项目名称**: Video Scene Analyzer (NestJS)

**框架**: NestJS + TypeScript

**目标**: 使用NestJS框架构建模块化的视频场景分析系统，使用Claude Vision API分析视频帧，为视障用户生成场景描述。

**核心功能**:
1. 提取视频关键帧（基于场景变化）
2. 提取音频文件
3. 使用Claude Vision分析每一帧
4. 生成结构化的场景描述（JSON）
5. 生成SRT字幕文件
6. 支持配置化部署（包括自定义Anthropic API base URL）

---

## 🛠️ 技术栈

- **框架**: NestJS 10+
- **运行环境**: Node.js 20+
- **语言**: TypeScript
- **配置管理**: @nestjs/config + dotenv
- **视频处理**: FFmpeg (需预装)
- **AI分析**: Anthropic Claude API
- **CLI支持**: Commander.js

---

## 📁 项目结构
```
video-scene-analyzer/
├── src/
│   ├── common/
│   │   ├── interfaces/
│   │   │   └── index.ts                # 公共接口定义
│   │   └── utils/
│   │       └── file.util.ts            # 文件工具函数
│   ├── config/
│   │   └── configuration.ts            # 配置文件
│   ├── modules/
│   │   ├── video-processor/
│   │   │   ├── video-processor.module.ts
│   │   │   └── video-processor.service.ts
│   │   ├── scene-analyzer/
│   │   │   ├── scene-analyzer.module.ts
│   │   │   ├── scene-analyzer.service.ts
│   │   │   └── claude-client.service.ts
│   │   └── report-generator/
│   │       ├── report-generator.module.ts
│   │       └── report-generator.service.ts
│   ├── app.module.ts
│   ├── app.service.ts                  # 主业务编排
│   ├── main.ts                         # HTTP API入口（可选）
│   └── cli.ts                          # CLI入口
├── temp/                               # 临时文件目录
│   ├── frames/
│   ├── audio/
│   └── output/
├── .env.example
├── .env
├── nest-cli.json
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🚀 快速开始

### 1. 安装NestJS CLI并创建项目
```bash
# 安装NestJS CLI（如果还没有）
npm i -g @nestjs/cli

# 创建项目
nest new video-scene-analyzer
cd video-scene-analyzer

# 安装额外依赖
npm install @nestjs/config @anthropic-ai/sdk commander dotenv
```

### 2. 创建目录结构
```bash
# 创建必要的目录
mkdir -p src/config
mkdir -p src/common/interfaces
mkdir -p src/common/utils
mkdir -p src/modules/video-processor
mkdir -p src/modules/scene-analyzer
mkdir -p src/modules/report-generator
mkdir -p temp/frames
mkdir -p temp/audio
mkdir -p temp/output
```

### 3. 配置环境变量

创建 `.env` 文件：
```bash
# Application
NODE_ENV=development
APP_PORT=3000

# Anthropic API Configuration
ANTHROPIC_API_KEY=sk-ant-xxxxx
ANTHROPIC_BASE_URL=https://api.anthropic.com
ANTHROPIC_MODEL=claude-sonnet-4-20250514
ANTHROPIC_MAX_TOKENS=500
ANTHROPIC_TEMPERATURE=0.7

# Processing Configuration
BATCH_SIZE=3
RATE_LIMIT_DELAY_MS=1000
SCENE_CHANGE_THRESHOLD=0.3
FRAME_INTERVAL_SECONDS=5

# File Paths
TEMP_DIR=./temp
FRAMES_DIR=./temp/frames
AUDIO_DIR=./temp/audio
OUTPUT_DIR=./temp/output

# FFmpeg Configuration
FFMPEG_PATH=ffmpeg
FFPROBE_PATH=ffprobe
```

---

## 📝 详细实现规范

### 1. 配置文件

#### `package.json` 修改

在现有的 `package.json` 中添加以下scripts和dependencies：
```json
{
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:prod": "node dist/main",
    "cli": "ts-node src/cli.ts",
    "analyze": "ts-node src/cli.ts analyze"
  },
  "dependencies": {
    "@anthropic-ai/sdk": "^0.32.0",
    "@nestjs/common": "^10.0.0",
    "@nestjs/config": "^3.1.1",
    "@nestjs/core": "^10.0.0",
    "@nestjs/platform-express": "^10.0.0",
    "commander": "^11.1.0",
    "dotenv": "^16.3.1",
    "reflect-metadata": "^0.1.13",
    "rxjs": "^7.8.1"
  }
}
```

#### `nest-cli.json`
```json
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true,
    "assets": [],
    "watchAssets": false
  }
}
```

#### `tsconfig.json` 修改

添加路径别名配置：
```json
{
  "compilerOptions": {
    "module": "commonjs",
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2021",
    "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strictNullChecks": false,
    "noImplicitAny": false,
    "strictBindCallApply": false,
    "forceConsistentCasingInFileNames": false,
    "noFallthroughCasesInSwitch": false,
    "paths": {
      "@/*": ["src/*"],
      "@common/*": ["src/common/*"],
      "@config/*": ["src/config/*"],
      "@modules/*": ["src/modules/*"]
    }
  }
}
```

---

### 2. 配置模块

#### `src/config/configuration.ts`
```typescript
export default () => ({
  app: {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.APP_PORT, 10) || 3000,
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY,
    baseUrl: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com',
    model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
    maxTokens: parseInt(process.env.ANTHROPIC_MAX_TOKENS, 10) || 500,
    temperature: parseFloat(process.env.ANTHROPIC_TEMPERATURE) || 0.7,
  },
  processing: {
    batchSize: parseInt(process.env.BATCH_SIZE, 10) || 3,
    rateLimitDelayMs: parseInt(process.env.RATE_LIMIT_DELAY_MS, 10) || 1000,
    sceneChangeThreshold: parseFloat(process.env.SCENE_CHANGE_THRESHOLD) || 0.3,
    frameIntervalSeconds: parseInt(process.env.FRAME_INTERVAL_SECONDS, 10) || 5,
  },
  paths: {
    tempDir: process.env.TEMP_DIR || './temp',
    framesDir: process.env.FRAMES_DIR || './temp/frames',
    audioDir: process.env.AUDIO_DIR || './temp/audio',
    outputDir: process.env.OUTPUT_DIR || './temp/output',
  },
  ffmpeg: {
    ffmpegPath: process.env.FFMPEG_PATH || 'ffmpeg',
    ffprobePath: process.env.FFPROBE_PATH || 'ffprobe',
  },
});
```

---

### 3. 公共接口定义

#### `src/common/interfaces/index.ts`
```typescript
export interface VideoMetadata {
  duration: number;
  fps: number;
  width: number;
  height: number;
  filepath: string;
}

export interface Frame {
  index: number;
  filename: string;
  filepath: string;
  timestamp: number;
  isSceneChange: boolean;
}

export interface SceneAnalysis {
  frameIndex: number;
  timestamp: number;
  description: string;
  characters: string[];
  actions: string[];
  setting: string;
  mood: string;
}

export interface CharacterInfo {
  name: string;
  actor: string;
  appearance: string;
  clothing: string;
}

export interface ProcessingResult {
  videoMetadata: VideoMetadata;
  frames: Frame[];
  audioPath: string;
  analyses: SceneAnalysis[];
}

export interface ClaudeResponse {
  description: string;
  characters: string[];
  actions: string[];
  setting: string;
  mood: string;
}
```

---

### 4. 视频处理模块

#### `src/modules/video-processor/video-processor.module.ts`
```typescript
import { Module } from '@nestjs/common';
import { VideoProcessorService } from './video-processor.service';

@Module({
  providers: [VideoProcessorService],
  exports: [VideoProcessorService],
})
export class VideoProcessorModule {}
```

#### `src/modules/video-processor/video-processor.service.ts`
```typescript
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import { VideoMetadata, Frame } from '@common/interfaces';

const execAsync = promisify(exec);

@Injectable()
export class VideoProcessorService {
  private readonly logger = new Logger(VideoProcessorService.name);

  constructor(private configService: ConfigService) {}

  /**
   * 完整视频处理流程
   */
  async processVideo(videoPath: string): Promise<{
    metadata: VideoMetadata;
    frames: Frame[];
    audioPath: string;
  }> {
    this.logger.log(`开始处理视频: ${videoPath}`);

    // 确保输出目录存在
    await this.ensureDirectories();

    // 提取元数据
    const metadata = await this.extractMetadata(videoPath);
    this.logger.log(`视频时长: ${metadata.duration.toFixed(1)}秒, FPS: ${metadata.fps}`);

    // 提取关键帧
    const frames = await this.extractKeyFrames(videoPath);
    this.logger.log(`提取了 ${frames.length} 个关键帧`);

    // 提取音频
    const audioPath = await this.extractAudio(videoPath);
    this.logger.log(`音频已提取: ${audioPath}`);

    return { metadata, frames, audioPath };
  }

  /**
   * 创建必要的目录
   */
  private async ensureDirectories(): Promise<void> {
    const dirs = [
      this.configService.get('paths.framesDir'),
      this.configService.get('paths.audioDir'),
      this.configService.get('paths.outputDir'),
    ];

    for (const dir of dirs) {
      await fs.mkdir(dir, { recursive: true });
    }
  }

  /**
   * 提取视频元数据
   */
  async extractMetadata(videoPath: string): Promise<VideoMetadata> {
    const ffprobePath = this.configService.get('ffmpeg.ffprobePath');
    const cmd = `${ffprobePath} -v quiet -print_format json -show_format -show_streams "${videoPath}"`;

    try {
      const { stdout } = await execAsync(cmd);
      const data = JSON.parse(stdout);

      const videoStream = data.streams.find((s: any) => s.codec_type === 'video');

      if (!videoStream) {
        throw new Error('未找到视频流');
      }

      // 计算FPS
      let fps = 24;
      if (videoStream.r_frame_rate) {
        const [num, den] = videoStream.r_frame_rate.split('/').map(Number);
        fps = num / den;
      }

      return {
        duration: parseFloat(data.format.duration),
        fps,
        width: videoStream.width,
        height: videoStream.height,
        filepath: videoPath,
      };
    } catch (error) {
      this.logger.error(`提取元数据失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 提取关键帧
   */
  async extractKeyFrames(videoPath: string): Promise<Frame[]> {
    const framesDir = this.configService.get('paths.framesDir');
    const ffmpegPath = this.configService.get('ffmpeg.ffmpegPath');
    const threshold = this.configService.get('processing.sceneChangeThreshold');

    const pattern = path.join(framesDir, 'frame_%04d.jpg');

    const cmd = `${ffmpegPath} -i "${videoPath}" -vf "select='gt(scene,${threshold})'" -vsync vfr -y "${pattern}" 2>&1`;

    try {
      await execAsync(cmd);

      // 读取生成的帧文件
      const files = await fs.readdir(framesDir);
      const frameFiles = files
        .filter(f => f.startsWith('frame_') && /\.(jpg|jpeg|png)$/i.test(f))
        .sort();

      const frames: Frame[] = frameFiles.map((filename, index) => ({
        index,
        filename,
        filepath: path.join(framesDir, filename),
        timestamp: index * 5, // 估算时间戳
        isSceneChange: true,
      }));

      return frames;
    } catch (error) {
      this.logger.error(`提取关键帧失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 提取音频
   */
  async extractAudio(videoPath: string): Promise<string> {
    const audioDir = this.configService.get('paths.audioDir');
    const ffmpegPath = this.configService.get('ffmpeg.ffmpegPath');
    const outputPath = path.join(audioDir, 'audio.wav');

    const cmd = `${ffmpegPath} -i "${videoPath}" -vn -acodec pcm_s16le -ar 44100 -ac 2 -y "${outputPath}"`;

    try {
      await execAsync(cmd);
      return outputPath;
    } catch (error) {
      this.logger.error(`提取音频失败: ${error.message}`);
      throw error;
    }
  }
}
```

---

### 5. 场景分析模块

#### `src/modules/scene-analyzer/scene-analyzer.module.ts`
```typescript
import { Module } from '@nestjs/common';
import { SceneAnalyzerService } from './scene-analyzer.service';
import { ClaudeClientService } from './claude-client.service';

@Module({
  providers: [SceneAnalyzerService, ClaudeClientService],
  exports: [SceneAnalyzerService],
})
export class SceneAnalyzerModule {}
```

#### `src/modules/scene-analyzer/claude-client.service.ts`
```typescript
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';

@Injectable()
export class ClaudeClientService {
  private readonly logger = new Logger(ClaudeClientService.name);
  private client: Anthropic;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get('anthropic.apiKey');
    const baseUrl = this.configService.get('anthropic.baseUrl');

    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY 未配置');
    }

    this.client = new Anthropic({
      apiKey,
      baseURL: baseUrl,
    });

    this.logger.log(`Claude客户端已初始化 (Base URL: ${baseUrl})`);
  }

  /**
   * 分析图片
   */
  async analyzeImage(
    imageBase64: string,
    userPrompt: string,
    systemPrompt: string,
  ): Promise<string> {
    const model = this.configService.get('anthropic.model');
    const maxTokens = this.configService.get('anthropic.maxTokens');
    const temperature = this.configService.get('anthropic.temperature');

    const maxRetries = 3;
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        this.logger.debug(`调用Claude API (尝试 ${attempt}/${maxRetries})`);

        const message = await this.client.messages.create({
          model,
          max_tokens: maxTokens,
          temperature,
          system: systemPrompt,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: 'image/jpeg',
                    data: imageBase64,
                  },
                },
                {
                  type: 'text',
                  text: userPrompt,
                },
              ],
            },
          ],
        });

        const content = message.content[0];
        if (content.type === 'text') {
          return content.text;
        }

        throw new Error('未获得文本响应');
      } catch (error) {
        lastError = error;
        this.logger.warn(`API调用失败 (尝试 ${attempt}/${maxRetries}): ${error.message}`);

        if (attempt < maxRetries) {
          // 等待后重试
          await this.sleep(1000 * attempt);
        }
      }
    }

    throw new Error(`Claude API调用失败: ${lastError.message}`);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

#### `src/modules/scene-analyzer/scene-analyzer.service.ts`
```typescript
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClaudeClientService } from './claude-client.service';
import * as fs from 'fs/promises';
import { Frame, SceneAnalysis, CharacterInfo, ClaudeResponse } from '@common/interfaces';

@Injectable()
export class SceneAnalyzerService {
  private readonly logger = new Logger(SceneAnalyzerService.name);

  constructor(
    private claudeClient: ClaudeClientService,
    private configService: ConfigService,
  ) {}

  /**
   * 分析所有帧
   */
  async analyzeAllFrames(
    frames: Frame[],
    characters?: CharacterInfo[],
  ): Promise<SceneAnalysis[]> {
    this.logger.log(`开始分析 ${frames.length} 个帧`);

    const analyses: SceneAnalysis[] = [];
    let previousContext = '';

    const batchSize = this.configService.get('processing.batchSize');
    const delayMs = this.configService.get('processing.rateLimitDelayMs');

    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];

      this.logger.log(`[${i + 1}/${frames.length}] 分析帧: ${frame.filename} (${frame.timestamp.toFixed(1)}s)`);

      try {
        const analysis = await this.analyzeSingleFrame(
          frame,
          characters,
          previousContext,
        );

        analyses.push(analysis);
        previousContext = analysis.description;

        this.logger.log(`  ✓ ${analysis.description.substring(0, 60)}...`);

        // Rate limit delay
        if (i < frames.length - 1) {
          await this.sleep(delayMs);
        }
      } catch (error) {
        this.logger.error(`  ✗ 分析失败: ${error.message}`);
        
        // 添加一个空分析结果
        analyses.push({
          frameIndex: frame.index,
          timestamp: frame.timestamp,
          description: '[分析失败]',
          characters: [],
          actions: [],
          setting: '',
          mood: '',
        });
      }
    }

    return analyses;
  }

  /**
   * 分析单个帧
   */
  async analyzeSingleFrame(
    frame: Frame,
    characters?: CharacterInfo[],
    previousContext?: string,
  ): Promise<SceneAnalysis> {
    // 读取图片并转base64
    const imageBuffer = await fs.readFile(frame.filepath);
    const base64Image = imageBuffer.toString('base64');

    // 构建提示词
    const systemPrompt = this.buildSystemPrompt(characters);
    const userPrompt = this.buildUserPrompt(frame.timestamp, previousContext);

    // 调用Claude
    const responseText = await this.claudeClient.analyzeImage(
      base64Image,
      userPrompt,
      systemPrompt,
    );

    // 解析响应
    return this.parseResponse(responseText, frame);
  }

  /**
   * 构建系统提示词
   */
  private buildSystemPrompt(characters?: CharacterInfo[]): string {
    let prompt = `你是一个专业的视频场景解说员，为视障用户描述视频内容。\n\n`;

    if (characters && characters.length > 0) {
      prompt += `角色信息:\n`;
      for (const char of characters) {
        prompt += `- ${char.name} (${char.actor}饰演): ${char.appearance}, 常穿${char.clothing}\n`;
      }
      prompt += '\n';
    }

    prompt += `要求:
1. 用30-50字简洁描述场景
2. 识别画面中的角色
3. 描述主要动作
4. 说明场景环境
5. 捕捉氛围/情绪

输出格式: 只返回JSON，不要包含markdown标记:
{
  "description": "一句话场景描述(30-50字)",
  "characters": ["角色1", "角色2"],
  "actions": ["动作1", "动作2"],
  "setting": "场景环境",
  "mood": "氛围/情绪"
}`;

    return prompt;
  }

  /**
   * 构建用户提示词
   */
  private buildUserPrompt(timestamp: number, previousContext?: string): string {
    let prompt = `请分析这个场景（时间: ${timestamp.toFixed(1)}秒）\n\n`;

    if (previousContext) {
      prompt += `上一场景: ${previousContext}\n\n`;
    }

    prompt += `请用JSON格式返回分析结果。`;

    return prompt;
  }

  /**
   * 解析Claude响应
   */
  private parseResponse(responseText: string, frame: Frame): SceneAnalysis {
    try {
      // 清理可能的markdown代码块
      let jsonText = responseText.trim();
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');

      const parsed: ClaudeResponse = JSON.parse(jsonText);

      return {
        frameIndex: frame.index,
        timestamp: frame.timestamp,
        description: parsed.description || responseText,
        characters: parsed.characters || [],
        actions: parsed.actions || [],
        setting: parsed.setting || '',
        mood: parsed.mood || '',
      };
    } catch (error) {
      this.logger.warn(`JSON解析失败，使用原始文本: ${error.message}`);

      // 如果JSON解析失败，使用原始文本作为描述
      return {
        frameIndex: frame.index,
        timestamp: frame.timestamp,
        description: responseText,
        characters: [],
        actions: [],
        setting: '',
        mood: '',
      };
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

---

### 6. 报告生成模块

#### `src/modules/report-generator/report-generator.module.ts`
```typescript
import { Module } from '@nestjs/common';
import { ReportGeneratorService } from './report-generator.service';

@Module({
  providers: [ReportGeneratorService],
  exports: [ReportGeneratorService],
})
export class ReportGeneratorModule {}
```

#### `src/modules/report-generator/report-generator.service.ts`
```typescript
import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs/promises';
import { SceneAnalysis } from '@common/interfaces';

@Injectable()
export class ReportGeneratorService {
  private readonly logger = new Logger(ReportGeneratorService.name);

  /**
   * 保存JSON报告
   */
  async saveJSON(analyses: SceneAnalysis[], outputPath: string): Promise<void> {
    const output = {
      total_frames: analyses.length,
      analyses,
      generated_at: new Date().toISOString(),
    };

    await fs.writeFile(outputPath, JSON.stringify(output, null, 2));
    this.logger.log(`JSON报告已保存: ${outputPath}`);
  }

  /**
   * 生成SRT字幕
   */
  generateSRT(analyses: SceneAnalysis[]): string {
    const lines: string[] = [];

    for (let i = 0; i < analyses.length; i++) {
      const analysis = analyses[i];
      const nextTimestamp =
        i < analyses.length - 1 ? analyses[i + 1].timestamp : analysis.timestamp + 5;

      lines.push(`${i + 1}`);
      lines.push(
        `${this.formatSRTTime(analysis.timestamp)} --> ${this.formatSRTTime(nextTimestamp)}`,
      );
      lines.push(`[场景描述] ${analysis.description}`);
      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * 保存SRT字幕
   */
  async saveSRT(analyses: SceneAnalysis[], outputPath: string): Promise<void> {
    const srt = this.generateSRT(analyses);
    await fs.writeFile(outputPath, srt);
    this.logger.log(`SRT字幕已保存: ${outputPath}`);
  }

  /**
   * 格式化SRT时间
   */
  private formatSRTTime(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 1000);

    return `${this.pad(h, 2)}:${this.pad(m, 2)}:${this.pad(s, 2)},${this.pad(ms, 3)}`;
  }

  private pad(num: number, size: number): string {
    return num.toString().padStart(size, '0');
  }
}
```

---

### 7. 主应用模块

#### `src/app.module.ts`
```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration';
import { VideoProcessorModule } from './modules/video-processor/video-processor.module';
import { SceneAnalyzerModule } from './modules/scene-analyzer/scene-analyzer.module';
import { ReportGeneratorModule } from './modules/report-generator/report-generator.module';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: '.env',
    }),
    VideoProcessorModule,
    SceneAnalyzerModule,
    ReportGeneratorModule,
  ],
  providers: [AppService],
})
export class AppModule {}
```

#### `src/app.service.ts`
```typescript
import { Injectable, Logger } from '@nestjs/common';
import { VideoProcessorService } from './modules/video-processor/video-processor.service';
import { SceneAnalyzerService } from './modules/scene-analyzer/scene-analyzer.service';
import { ReportGeneratorService } from './modules/report-generator/report-generator.service';
import { ConfigService } from '@nestjs/config';
import { CharacterInfo, ProcessingResult } from './common/interfaces';

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    private videoProcessor: VideoProcessorService,
    private sceneAnalyzer: SceneAnalyzerService,
    private reportGenerator: ReportGeneratorService,
    private configService: ConfigService,
  ) {}

  async analyzeVideo(
    videoPath: string,
    characters?: CharacterInfo[],
  ): Promise<ProcessingResult> {
    this.logger.log('🎬 开始视频分析流程\n');

    // Step 1: 预处理
    this.logger.log('📹 Step 1: 预处理视频...');
    const { metadata, frames, audioPath } =
      await this.videoProcessor.processVideo(videoPath);
    this.logger.log(`✓ 提取了 ${frames.length} 个关键帧\n`);

    // Step 2: 场景分析
    this.logger.log('🎨 Step 2: 分析场景...');
    const analyses = await this.sceneAnalyzer.analyzeAllFrames(frames, characters);
    this.logger.log(`✓ 分析完成\n`);

    // Step 3: 生成报告
    this.logger.log('📊 Step 3: 生成报告...');
    const outputDir = this.configService.get('paths.outputDir');
    await this.reportGenerator.saveJSON(
      analyses,
      `${outputDir}/analysis.json`,
    );
    await this.reportGenerator.saveSRT(analyses, `${outputDir}/scenes.srt`);
    this.logger.log('✓ 报告已生成\n');

    // 统计
    this.logger.log('📈 处理统计:');
    this.logger.log(`- 视频时长: ${metadata.duration.toFixed(1)}秒`);
    this.logger.log(`- 分析帧数: ${analyses.length}`);
    this.logger.log(
      `- 识别角色: ${new Set(analyses.flatMap(a => a.characters)).size}`,
    );
    this.logger.log(`\n📁 输出文件:`);
    this.logger.log(`  • ${outputDir}/analysis.json`);
    this.logger.log(`  • ${outputDir}/scenes.srt`);
    this.logger.log(`  • ${audioPath}`);

    return {
      videoMetadata: metadata,
      frames,
      audioPath,
      analyses,
    };
  }
}
```

---

### 8. CLI接口

#### `src/cli.ts`
```typescript
#!/usr/bin/env node
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AppService } from './app.service';
import { Command } from 'commander';
import * as fs from 'fs/promises';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'error', 'warn'],
  });

  const appService = app.get(AppService);

  const program = new Command();

  program
    .name('video-analyzer')
    .description('AI-powered video scene analyzer for blind users')
    .version('1.0.0');

  program
    .command('analyze')
    .description('Analyze a video file')
    .argument('<videoPath>', 'Path to video file')
    .option('-c, --characters <path>', 'Path to characters JSON file')
    .option('-o, --output <dir>', 'Output directory (overrides .env)')
    .action(async (videoPath, options) => {
      try {
        // 检查视频文件是否存在
        await fs.access(videoPath);

        let characters;
        if (options.characters) {
          const json = await fs.readFile(options.characters, 'utf-8');
          characters = JSON.parse(json);
          console.log(`📋 加载了 ${characters.length} 个角色信息\n`);
        }

        // 执行分析
        await appService.analyzeVideo(videoPath, characters);

        console.log('\n🎉 分析完成！');
        await app.close();
        process.exit(0);
      } catch (error) {
        console.error('❌ 错误:', error.message);
        if (error.code === 'ENOENT') {
          console.error('   视频文件不存在');
        }
        await app.close();
        process.exit(1);
      }
    });

  if (process.argv.length < 3) {
    program.help();
  }

  await program.parseAsync(process.argv);
}

bootstrap();
```

---

### 9. HTTP API (可选)

#### `src/main.ts`
```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  const port = process.env.APP_PORT || 3000;
  
  await app.listen(port);
  logger.log(`🚀 Application is running on: http://localhost:${port}`);
}

bootstrap();
```

---

## 🎯 实现步骤

### Step 1: 初始化项目
```bash
# 安装NestJS CLI
npm i -g @nestjs/cli

# 创建项目
nest new video-scene-analyzer
cd video-scene-analyzer

# 安装依赖
npm install @nestjs/config @anthropic-ai/sdk commander dotenv
```

### Step 2: 创建配置和结构
```bash
# 创建目录结构
mkdir -p src/config
mkdir -p src/common/interfaces
mkdir -p src/modules/video-processor
mkdir -p src/modules/scene-analyzer
mkdir -p src/modules/report-generator
mkdir -p temp/{frames,audio,output}

# 创建 .env 文件
cp .env.example .env
# 编辑 .env，填入你的 ANTHROPIC_API_KEY
```

### Step 3: 创建所有文件

按照上述规范依次创建：

1. `src/config/configuration.ts`
2. `src/common/interfaces/index.ts`
3. `src/modules/video-processor/*`
4. `src/modules/scene-analyzer/*`
5. `src/modules/report-generator/*`
6. `src/app.module.ts`
7. `src/app.service.ts`
8. `src/cli.ts`

### Step 4: 测试运行
```bash
# 设置环境变量（如果没有在.env中）
export ANTHROPIC_API_KEY="your-api-key"

# 使用CLI分析视频
npm run cli analyze cat_city.mp4

# 或者直接运行
ts-node src/cli.ts analyze cat_city.mp4

# 带角色信息
ts-node src/cli.ts analyze cat_city.mp4 --characters characters.json
```

---

## ✅ 验收标准

**必须实现的功能**:
1. ✅ 完整的NestJS模块化架构
2. ✅ ConfigModule正确管理所有配置（包括Anthropic base URL）
3. ✅ 依赖注入正确使用
4. ✅ 所有服务使用Logger记录日志
5. ✅ CLI命令正常工作
6. ✅ 成功提取视频关键帧
7. ✅ 成功调用Claude API分析场景
8. ✅ 生成JSON和SRT报告
9. ✅ 错误处理完善（重试机制、文件检查等）

**期望的控制台输出**:
```
🎬 开始视频分析流程

📹 Step 1: 预处理视频...
[VideoProcessorService] 开始处理视频: cat_city.mp4
[VideoProcessorService] 视频时长: 180.4秒, FPS: 24
[VideoProcessorService] 提取了 23 个关键帧
[VideoProcessorService] 音频已提取: ./temp/audio/audio.wav
✓ 提取了 23 个关键帧

🎨 Step 2: 分析场景...
[SceneAnalyzerService] 开始分析 23 个帧
[SceneAnalyzerService] [1/23] 分析帧: frame_0001.jpg (0.0s)
[SceneAnalyzerService]   ✓ 猫警长站在城市街道上，神情严肃...
[SceneAnalyzerService] [2/23] 分析帧: frame_0002.jpg (5.2s)
[SceneAnalyzerService]   ✓ 猫警长走进警察局大厅...
...
✓ 分析完成

📊 Step 3: 生成报告...
[ReportGeneratorService] JSON报告已保存: ./temp/output/analysis.json
[ReportGeneratorService] SRT字幕已保存: ./temp/output/scenes.srt
✓ 报告已生成

📈 处理统计:
- 视频时长: 180.4秒
- 分析帧数: 23
- 识别角色: 2

📁 输出文件:
  • ./temp/output/analysis.json
  • ./temp/output/scenes.srt
  • ./temp/audio/audio.wav

🎉 分析完成！
```

---

## 🔧 可选功能增强

完成基础功能后可以添加：

1. **HTTP API接口**: 添加REST API支持
2. **WebSocket支持**: 实时推送处理进度
3. **队列系统**: 使用Bull处理异步任务
4. **缓存机制**: 使用Redis缓存分析结果
5. **数据库持久化**: 保存处理历史
6. **HTML报告**: 生成可视化报告

---

## 📚 参考文档

- **NestJS官方文档**: https://docs.nestjs.com/
- **Anthropic API文档**: https://docs.anthropic.com/
- **FFmpeg文档**: https://ffmpeg.org/documentation.html

---

## 🚀 开始实现

请使用Claude Code按照此文档逐步实现系统。建议实现顺序：

1. 配置层 (`configuration.ts`)
2. 接口定义 (`interfaces/index.ts`)
3. 视频处理服务
4. Claude客户端服务
5. 场景分析服务
6. 报告生成服务
7. 主应用服务
8. CLI接口

**关键提示**:
- 每完成一个模块，先测试该模块是否工作
- 确保所有配置从ConfigService读取
- 使用Logger记录关键步骤
- 添加适当的错误处理
