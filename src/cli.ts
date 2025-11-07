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
