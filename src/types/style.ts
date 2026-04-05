// Core style data types
export interface StyleData {
  id: string;
  name: string;
  description: string;
  immutableRules: string[];
  camera: {
    focal: string[];
    body: string;
    artifacts: string[];
  };
  looks: Look[];
  scenes: Scene[];
  props: Prop[];
  shotLibrary: Shot[];
  framingRules: string[];
  closeupGuard: string[];
  antiPatterns: string[];
  performanceState: string[];
  shotStateHints: string[];
  longSequenceShots: string[];
  shotRoleHints: string[];
  shotRoleTemplates: ShotRoleTemplate[];
  snapshotOverrides?: SnapshotOverrides;
}

export interface SnapshotOverrides {
  camera: {
    body: string;
    artifacts: string[];
  };
  state: string;
  tone: string;
  framingOverride: string;
  closeupOverride: string;
  antiPatternOverride: string;
}

export interface Look {
  id: number;
  name: string;
  description: string;
  hair?: string;
  feet?: string;
  carry?: string;
}

export interface Scene {
  id: number;
  name: string;
  description: string;
  visualMode?: 'default' | 'snapshot';
}

export interface Prop {
  id: number;
  name: string;
  description: string;
}

export interface Shot {
  id: number;
  role: string;
  description: string;
  template: string;
}

export interface ShotRoleTemplate {
  role: string;
  templates: {
    name: string;
    description: string;
  }[];
}
