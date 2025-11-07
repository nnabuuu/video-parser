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
