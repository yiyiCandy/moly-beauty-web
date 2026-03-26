// Prompt generation types
export interface GenerateOptions {
  styleId: string;
  lookId: number;
  sceneId: number;
  propIds?: number[];
  N: number;
  ratio: string;
  customYaml?: any;
}

export interface PromptOutline {
  look: string;
  scene: string;
  performanceCore: string;
  shots: string[];
}

export interface PromptResult {
  outline: PromptOutline;
  promptPack: string;
  charCount: number;
  compressed: boolean;
  compressionSteps?: string[];
}

export interface HistoryItem extends PromptResult {
  id: string;
  timestamp: number;
  config: GenerateOptions;
}
