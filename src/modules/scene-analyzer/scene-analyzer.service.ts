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
