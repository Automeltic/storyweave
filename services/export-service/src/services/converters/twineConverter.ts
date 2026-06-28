import path from 'path';
import fs from 'fs';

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

export async function convertToTwine(
  storyJSON: string,
  projectId: string
): Promise<string> {
  const story: StoryData = JSON.parse(storyJSON);
  const outputDir = path.join(process.cwd(), 'exports', projectId, 'twine');
  const outputPath = path.join(outputDir, `${story.title.replace(/[^a-zA-Z0-9]/g, '_')}.html`);

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const scenes = story.scenes || [];
  const startScene = scenes.find(s => s.isStart) || scenes[0];
  const startPassageName = startScene ? startScene.title : 'Start';

  const passagesHtml = scenes.map(scene => {
    const pid = scene.id.replace(/-/g, '').slice(0, 8);
    const tags = (scene.tags || []).join(' ');
    const isStart = scene.isStart ? 'true' : 'false';
    const position = scene.isStart ? '100,100' : `${Math.random() * 800 + 100},${Math.random() * 600 + 100}`;

    const contentLines = (scene.content || '').split('\n').filter(l => l.trim());
    const contentHtml = contentLines.map(line => `<p>${escapeHtml(line)}</p>`).join('\n');

    const choicesHtml = (scene.choices || []).map(choice => {
      const targetScene = scenes.find(s => s.id === choice.targetSceneId);
      const targetName = targetScene ? targetScene.title : choice.targetSceneId;
      return `<p>[[${escapeHtml(choice.text)}->${escapeHtml(targetName)}]]</p>`;
    }).join('\n');

    const body = contentHtml + (choicesHtml ? '\n' + choicesHtml : '');

    return `  <tw-passagedata pid="${pid}" name="${escapeHtml(scene.title)}" tags="${escapeHtml(tags)}" position="${position}" start="${isStart}">${escapeHtml(body)}</tw-passagedata>`;
  }).join('\n');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(story.title)}</title>
  <meta name="author" content="${escapeHtml(story.author || '')}">
  <meta name="description" content="${escapeHtml(story.description || '')}">
  <script>
    window.storyFormat = "Harlowe-3.2.1";
    window.startPassage = "${escapeHtml(startPassageName)}";
    window.storyTitle = "${escapeHtml(story.title)}";
  </script>
  <style>
    body { margin: 0; padding: 0; background: #1a1a2e; color: #eee; font-family: Georgia, serif; }
    #story-container { max-width: 800px; margin: 0 auto; padding: 2em; min-height: 100vh; }
    .passage { display: none; }
    .passage.active { display: block; }
    .passage h1 { font-size: 2em; color: #e94560; margin-bottom: 0.5em; }
    .passage p { line-height: 1.8; margin: 1em 0; }
    .passage a { color: #0f3460; background: #e94560; padding: 0.3em 0.8em; border-radius: 4px; text-decoration: none; display: inline-block; margin: 0.3em; cursor: pointer; transition: background 0.2s; }
    .passage a:hover { background: #ff6b81; }
  </style>
</head>
<body>
  <div id="story-container">
    <div id="passages">
${passagesHtml}
    </div>
  </div>
  <script>
    (function() {
      var passages = document.querySelectorAll('tw-passagedata');
      var container = document.getElementById('story-container');
      var passageMap = {};
      var currentPassage = null;

      passages.forEach(function(p) {
        var name = p.getAttribute('name');
        var content = p.textContent || p.innerText;
        passageMap[name] = content;
        if (p.getAttribute('start') === 'true') {
          currentPassage = name;
        }
      });

      if (!currentPassage) {
        currentPassage = window.startPassage || passages[0].getAttribute('name');
      }

      function renderPassage(name) {
        var content = passageMap[name];
        if (!content) {
          container.innerHTML = '<p>Passage not found: ' + name + '</p>';
          return;
        }

        var html = '<div class="passage active">';
        html += '<h1>' + name + '</h1>';
        html += content.replace(/\\[\\[([^\\]]+)\\]\\]/g, function(match, linkText) {
          var parts = linkText.split('->');
          var text = parts[0].trim();
          var target = parts.length > 1 ? parts[1].trim() : text;
          return '<a onclick="window.goToPassage(\\'' + target.replace(/'/g, "\\\\'") + '\\')">' + text + '</a>';
        });
        html += '</div>';
        container.innerHTML = html;
      }

      window.goToPassage = function(name) {
        renderPassage(name);
        window.scrollTo(0, 0);
      };

      renderPassage(currentPassage);
    })();
  </script>
</body>
</html>`;

  fs.writeFileSync(outputPath, html);
  return outputPath;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
