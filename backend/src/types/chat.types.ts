export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatResult {
  answer: string;
  relatedFiles: string[]; // asli files jo jawab se judi hain (shehar mein chamakengi)
  readFiles: string[];    // jo files AI ne jawab se pehle khud padhin
  model: string;
}
