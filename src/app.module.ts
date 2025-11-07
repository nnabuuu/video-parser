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
