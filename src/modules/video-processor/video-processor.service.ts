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
