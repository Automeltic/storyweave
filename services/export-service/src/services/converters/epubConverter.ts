import path from 'path';
import fs from 'fs';
import archiver from 'archiver';
import { v4 as uuidv4 } from 'uuid';

interface StoryData {
  id: string;
  title: string;
  author?: string;
  description?: string;
  scenes: SceneData[];
  variables?: Record<string, any>;
  metadata?: Record<string, any>;
}

interface SceneData {
  id: string;
  title: string;
  content: string;
  choices: ChoiceData[];
  isStart?: boolean;
  tags?: string[];
}

interface ChoiceData {
  text: string;
  targetSceneId: string;
  condition?: string;
}

export async function convertToEpub(
  storyJSON: string,
  projectId: string
): Promise<string> {
  const story: StoryData = JSON.parse(storyJSON);
  const outputDir = path.join(process.cwd(), 'exports', projectId, 'epub');
  const epubPath = path.join(outputDir, `${story.title.replace(/[^a-zA-Z0-9]/g, '_')}.epub`);

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const tempDir = path.join(outputDir, `temp_${uuidv4().replace(/-/g, '').slice(0, 8)}`);
  fs.mkdirSync(tempDir, { recursive: true });
  fs.mkdirSync(path.join(tempDir, 'META-INF'));
  fs.mkdirSync(path.join(tempDir, 'OEBPS'));

  const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
  fs.writeFileSync(path.join(tempDir, 'META-INF', 'container.xml'), containerXml);

  const scenes = story.scenes || [];
  const startScene = scenes.find(s => s.isStart) || scenes[0];
  const sortedScenes = scenes.map(s => s.id === startScene?.id ? { ...s, order: 0 } : { ...s, order: 1 })
    .sort((a, b) => a.order - b.order);

  const chapterFiles: string[] = [];
  sortedScenes.forEach((scene, index) => {
    const chapterId = `chapter_${index + 1}`;
    const chapterContent = buildChapterContent(scene, index + 1);
    const chapterPath = path.join(tempDir, 'OEBPS', `${chapterId}.xhtml`);
    fs.writeFileSync(chapterPath, chapterContent);
    chapterFiles.push(chapterId);
  });

  const css = `@namespace epub "http://www.idpf.org/2007/ops";
body {
  font-family: Georgia, 'Times New Roman', serif;
  line-height: 1.6;
  margin: 0;
  padding: 0;
  color: #333;
}
h1 {
  font-size: 1.8em;
  text-align: center;
  margin-top: 2em;
  margin-bottom: 1em;
  font-weight: normal;
  color: #1a1a1a;
}
h2 {
  font-size: 1.4em;
  margin-top: 1.5em;
  margin-bottom: 0.5em;
  color: #2a2a2a;
}
p {
  text-indent: 1.5em;
  margin: 0.5em 0;
  text-align: justify;
}
p.first {
  text-indent: 0;
  margin-top: 1em;
}
.scene-title {
  text-align: center;
  font-size: 1.6em;
  margin-top: 2em;
  margin-bottom: 1.5em;
  font-weight: bold;
  color: #1a1a1a;
  page-break-before: always;
}
.choice {
  margin: 0.8em 0 0.8em 2em;
  font-style: italic;
  color: #555;
}
hr {
  border: none;
  border-top: 1px solid #ccc;
  margin: 1.5em 0;
}
`;
  fs.writeFileSync(path.join(tempDir, 'OEBPS', 'styles.css'), css);

  const manifestItems = chapterFiles.map((id, i) =>
    `    <item id="${id}" href="${id}.xhtml" media-type="application/xhtml+xml"/>`
  ).join('\n');

  const spineRefs = chapterFiles.map((id) =>
    `    <itemref idref="${id}"/>`
  ).join('\n');

  const contentOpf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="BookId">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">
    <dc:identifier id="BookId">urn:uuid:${uuidv4()}</dc:identifier>
    <dc:title>${escapeXml(story.title)}</dc:title>
    <dc:creator>${escapeXml(story.author || 'Unknown Author')}</dc:creator>
    <dc:language>en</dc:language>
    <dc:description>${escapeXml(story.description || '')}</dc:description>
    <meta name="cover" content="cover"/>
  </metadata>
  <manifest>
    <item id="styles" href="styles.css" media-type="text/css"/>
${manifestItems}
  </manifest>
  <spine>
${spineRefs}
  </spine>
  <guide>
    <reference type="text" title="Start" href="${chapterFiles[0] || 'chapter_1'}.xhtml"/>
  </guide>
</package>`;
  fs.writeFileSync(path.join(tempDir, 'OEBPS', 'content.opf'), contentOpf);

  const ncx = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE ncx PUBLIC "-//NISO//DTD ncx 2005-1//EN" "http://www.daisy.org/z3986/2005/ncx-2005-1.dtd">
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="urn:uuid:${uuidv4()}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle>
    <text>${escapeXml(story.title)}</text>
  </docTitle>
  <navMap>
    <navPoint id="navpoint-1" playOrder="1">
      <navLabel>
        <text>Start</text>
      </navLabel>
      <content src="${chapterFiles[0] || 'chapter_1'}.xhtml"/>
    </navPoint>
  </navMap>
</ncx>`;
  fs.writeFileSync(path.join(tempDir, 'OEBPS', 'toc.ncx'), ncx);

  await createEpubArchive(tempDir, epubPath);

  fs.rmSync(tempDir, { recursive: true, force: true });

  return epubPath;
}

function buildChapterContent(scene: SceneData, chapterNum: number): string {
  const paragraphs = (scene.content || '')
    .split('\n')
    .filter(line => line.trim())
    .map((line, i) => {
      const cls = i === 0 ? 'first' : '';
      return `    <p class="${cls}">${escapeXml(line)}</p>`;
    })
    .join('\n');

  const choices = (scene.choices || []).map(choice =>
    `    <p class="choice">→ ${escapeXml(choice.text)}</p>`
  ).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <title>${escapeXml(scene.title)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css"/>
</head>
<body>
  <h1 class="scene-title">${escapeXml(scene.title)}</h1>
${paragraphs}
${choices ? `  <hr/>\n${choices}` : ''}
</body>
</html>`;
}

function createEpubArchive(sourceDir: string, outputPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outputPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', resolve);
    archive.on('error', reject);

    archive.pipe(output);
    archive.directory(sourceDir, false);
    archive.finalize();
  });
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
