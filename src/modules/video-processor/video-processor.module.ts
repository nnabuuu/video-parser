import { Module } from '@nestjs/common';
import { VideoProcessorService } from './video-processor.service';

@Module({
  providers: [VideoProcessorService],
  exports: [VideoProcessorService],
})
export class VideoProcessorModule {}
