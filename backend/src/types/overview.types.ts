export interface OverviewLayer {
  name: string;        // "Frontend", "API", "Database"...
  description: string;
  paths: string[];     // is layer ke asli folders ya files
}

export interface FlowNode {
  id: string;
  label: string;
}

export interface FlowEdge {
  from: string;
  to: string;
  label: string;
}

export interface FolderNote {
  path: string;        // asli folder, jaise "src/services"
  description: string;
}

export interface RepoOverview {
  summary: string;      // project kya karta hai
  purpose: string;      // kyun bana
  audience: string;     // kaun use karega
  features: string[];   // scope: kya karta hai
  outOfScope: string[]; // scope: kya nahi karta
  techStack: string[];
  layers: OverviewLayer[];
  flow: { nodes: FlowNode[]; edges: FlowEdge[] }; // "kaise kaam karta hai" diagram
  folders: FolderNote[];
}

export interface RepoOverviewResult extends RepoOverview {
  readFiles: string[];
  model: string;
  cached: boolean;
  createdAt: string;
}
