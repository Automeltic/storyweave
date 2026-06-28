import path from 'path';
import fs from 'fs';

export async function convertToJson(
  storyJSON: string,
  projectId: string
): Promise<string> {
  const story = JSON.parse(storyJSON);
  const outputDir = path.join(process.cwd(), 'exports', projectId, 'json');
  const outputPath = path.join(outputDir, `${story.title.replace(/[^a-zA-Z0-9]/g, '_')}.json`);

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const prettyJson = JSON.stringify(story, null, 2);
  fs.writeFileSync(outputPath, prettyJson, 'utf-8');

  return outputPath;
}
