export interface VideoMetadata {
  duration: number;
  fps: number;
  width: number;
  height: number;
  filepath: string;
}

export interface Frame {
  index: number;
  filename: string;
  filepath: string;
  timestamp: number;
  isSceneChange: boolean;
}

export interface SceneAnalysis {
  frameIndex: number;
  timestamp: number;
  description: string;
  characters: string[];
  actions: string[];
  setting: string;
  mood: string;
}

export interface CharacterInfo {
  name: string;
  actor: string;
  appearance: string;
  clothing: string;
}

export interface ProcessingResult {
  videoMetadata: VideoMetadata;
  frames: Frame[];
  audioPath: string;
  analyses: SceneAnalysis[];
}

export interface ClaudeResponse {
  description: string;
  characters: string[];
  actions: string[];
  setting: string;
  mood: string;
}
