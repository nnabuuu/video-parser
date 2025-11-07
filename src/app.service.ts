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
