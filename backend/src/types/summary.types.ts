export interface AiFileSummary {
  summary: string;        // file kya karti hai (2-3 lines)
  purpose: string;        // project mein kyun hai (1 line)
  keyPoints: string[];    // andar ki zaroori cheezein
  connections: string[];  // kin files se judi hai
}

export interface FileSummaryResult extends AiFileSummary {
  path: string;
  language: string;
  model: string;
  cached: boolean;
}