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
