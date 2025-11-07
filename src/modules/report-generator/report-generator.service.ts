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
