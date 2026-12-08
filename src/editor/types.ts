export interface ProjectMeta {
  name: string;
  file: string;
  title: string;
  format: string;
  fps: number;
  sceneCount: number;
  mtimeMs: number;
  invalid?: boolean;
}

export interface AgentCursorState {
  agentId: string;
  name: string;
  role: string;
  color: string;
  target: string;
  offsetX: number;
  offsetY: number;
  action: string;
  clicking: boolean;
  status: string;
  projectName: string | null;
  seekFrame: number | null;
  updatedAt: number;
}

export interface AgentLogEntry {
  id: string;
  agentId: string;
  agentName: string;
  color: string;
  message: string;
  timestamp: string;
}
