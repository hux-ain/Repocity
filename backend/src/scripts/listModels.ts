import { env } from '../config/env';

interface GeminiModel {
  name: string;                       // "models/gemini-...-flash"
  displayName: string;
  supportedGenerationMethods?: string[];
}

interface ListModelsResponse {
  models?: GeminiModel[];
  nextPageToken?: string;
}

async function listModels(): Promise<void> {
  const models: GeminiModel[] = [];
  let pageToken = '';

  do {
    const url = new URL('https://generativelanguage.googleapis.com/v1beta/models');
    url.searchParams.set('pageSize', '100');
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const response = await fetch(url, {
      headers: { 'x-goog-api-key': env.GEMINI_API_KEY },
    });

    if (!response.ok) {
      throw new Error(`Gemini API error (${response.status}): ${await response.text()}`);
    }

    const data = (await response.json()) as ListModelsResponse;
    models.push(...(data.models ?? []));
    pageToken = data.nextPageToken ?? '';
  } while (pageToken);

  const textModels = models.filter((model) =>
    model.supportedGenerationMethods?.includes('generateContent')
  );

  const flashModels = textModels.filter((model) => model.name.includes('flash'));

  console.log('\n⚡ Flash models (in mein se ek chuno):\n');
  for (const model of flashModels) {
    console.log(`   ${model.name.replace('models/', '').padEnd(40)} ${model.displayName}`);
  }

  console.log(`\n📦 Total text models available: ${textModels.length}`);
}

listModels().catch((error) => {
  console.error('❌ Failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});