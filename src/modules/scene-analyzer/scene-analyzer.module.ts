import { Module } from '@nestjs/common';
import { SceneAnalyzerService } from './scene-analyzer.service';
import { ClaudeClientService } from './claude-client.service';

@Module({
  providers: [SceneAnalyzerService, ClaudeClientService],
  exports: [SceneAnalyzerService],
})
export class SceneAnalyzerModule {}
