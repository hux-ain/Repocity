// AI se hum mermaid code nahi lete, sirf saaf data. Mermaid code frontend khud banata hai.

export interface UseCaseDiagram {
  systemName: string;
  actors: { id: string; name: string }[];
  useCases: { id: string; name: string }[];
  links: { actor: string; useCase: string }[];
  relations: { from: string; to: string; type: 'include' | 'extend' }[];
}

export interface ClassNode {
  name: string;
  stereotype: string;      // "model", "controller", "service", "interface"...
  path: string | null;     // asli file (na mile to null)
  attributes: string[];    // "+email: string"
  methods: string[];       // "+login(email, password): User"
}

export type ClassRelationType = 'inheritance' | 'implementation' | 'composition' | 'aggregation' | 'association' | 'dependency';

export interface ClassDiagram {
  classes: ClassNode[];
  relations: { from: string; to: string; type: ClassRelationType; label: string }[];
}

export type ActivityStepType = 'start' | 'action' | 'decision' | 'end';

export interface ActivityDiagram {
  title: string;
  steps: { id: string; type: ActivityStepType; label: string }[];
  transitions: { from: string; to: string; label: string }[];
}

export interface SequenceDiagram {
  title: string;
  participants: { id: string; name: string; kind: 'actor' | 'participant' | 'database' }[];
  messages: { from: string; to: string; text: string; kind: 'call' | 'reply' }[];
}

export interface RepoDiagrams {
  useCase: UseCaseDiagram;
  classDiagram: ClassDiagram;
  activity: ActivityDiagram;
  sequence: SequenceDiagram;
}

export interface RepoDiagramsResult extends RepoDiagrams {
  readFiles: string[];
  model: string;
  cached: boolean;
  createdAt: string;
}
