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

export async function convertToHtml(
  storyJSON: string,
  projectId: string
): Promise<string> {
  const story: StoryData = JSON.parse(storyJSON);
  const outputDir = path.join(process.cwd(), 'exports', projectId, 'html');
  const outputPath = path.join(outputDir, `${story.title.replace(/[^a-zA-Z0-9]/g, '_')}.html`);

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const scenes = story.scenes || [];
  const startScene = scenes.find(s => s.isStart) || scenes[0];

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(story.title)}</title>
  <meta name="author" content="${escapeHtml(story.author || '')}">
  <meta name="description" content="${escapeHtml(story.description || '')}">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Georgia', 'Times New Roman', serif;
      background: #0f0f1a;
      color: #e0e0e0;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    #app {
      max-width: 750px;
      width: 100%;
      padding: 2rem 1.5rem;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    header {
      text-align: center;
      padding: 2rem 0;
      border-bottom: 1px solid #2a2a3e;
      margin-bottom: 2rem;
    }
    header h1 {
      font-size: 2.2rem;
      color: #e94560;
      font-weight: normal;
      letter-spacing: 0.05em;
    }
    header .author {
      color: #888;
      font-size: 0.95rem;
      margin-top: 0.5rem;
    }
    #story {
      flex: 1;
      line-height: 1.9;
      font-size: 1.1rem;
    }
    #story .scene-title {
      font-size: 1.5rem;
      color: #e94560;
      margin-bottom: 1.2rem;
      font-weight: bold;
    }
    #story p {
      margin: 0.8rem 0;
      text-indent: 1.5rem;
    }
    #story p:first-of-type {
      text-indent: 0;
    }
    #choices {
      margin-top: 2rem;
      padding-top: 1.5rem;
      border-top: 1px solid #2a2a3e;
    }
    #choices .choice-btn {
      display: block;
      width: 100%;
      padding: 0.9rem 1.2rem;
      margin: 0.5rem 0;
      background: #1a1a2e;
      color: #e0e0e0;
      border: 1px solid #3a3a5e;
      border-radius: 6px;
      font-size: 1rem;
      font-family: inherit;
      cursor: pointer;
      transition: all 0.2s ease;
      text-align: left;
    }
    #choices .choice-btn:hover {
      background: #e94560;
      border-color: #e94560;
      color: #fff;
      transform: translateX(4px);
    }
    #choices .choice-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
    }
    #restart-btn {
      display: inline-block;
      margin-top: 2rem;
      padding: 0.6rem 1.5rem;
      background: transparent;
      color: #888;
      border: 1px solid #3a3a5e;
      border-radius: 4px;
      cursor: pointer;
      font-family: inherit;
      font-size: 0.9rem;
      transition: all 0.2s;
    }
    #restart-btn:hover {
      color: #e94560;
      border-color: #e94560;
    }
    .fade-in {
      animation: fadeIn 0.4s ease-in;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @media (max-width: 600px) {
      #app { padding: 1rem; }
      header h1 { font-size: 1.6rem; }
    }
  </style>
</head>
<body>
  <div id="app">
    <header>
      <h1>${escapeHtml(story.title)}</h1>
      ${story.author ? `<p class="author">by ${escapeHtml(story.author)}</p>` : ''}
    </header>
    <div id="story"></div>
    <div id="choices"></div>
    <div style="text-align:center;">
      <button id="restart-btn" onclick="restartStory()">↺ Restart Story</button>
    </div>
  </div>

  <script>
    var STORY = ${storyJSON};

    var state = {
      currentSceneId: null,
      variables: {},
      history: []
    };

    function init() {
      if (STORY.variables) {
        state.variables = JSON.parse(JSON.stringify(STORY.variables));
      }
      var startScene = STORY.scenes.find(function(s) { return s.isStart; }) || STORY.scenes[0];
      if (startScene) {
        goToScene(startScene.id);
      }
    }

    function goToScene(sceneId) {
      var scene = STORY.scenes.find(function(s) { return s.id === sceneId; });
      if (!scene) {
        document.getElementById('story').innerHTML = '<p>Scene not found.</p>';
        return;
      }

      state.currentSceneId = sceneId;
      state.history.push(sceneId);

      var storyEl = document.getElementById('story');
      var choicesEl = document.getElementById('choices');

      storyEl.innerHTML = '';
      storyEl.className = 'fade-in';
      setTimeout(function() { storyEl.className = ''; }, 400);

      var titleEl = document.createElement('div');
      titleEl.className = 'scene-title';
      titleEl.textContent = scene.title;
      storyEl.appendChild(titleEl);

      var content = scene.content || '';
      var paragraphs = content.split('\\n').filter(function(l) { return l.trim(); });
      paragraphs.forEach(function(p) {
        var el = document.createElement('p');
        el.textContent = p;
        storyEl.appendChild(el);
      });

      choicesEl.innerHTML = '';
      var choices = scene.choices || [];
      if (choices.length === 0) {
        var endMsg = document.createElement('p');
        endMsg.textContent = '— The End —';
        endMsg.style.cssText = 'text-align:center;color:#888;font-style:italic;margin-top:2rem;';
        choicesEl.appendChild(endMsg);
      } else {
        choices.forEach(function(choice) {
          var btn = document.createElement('button');
          btn.className = 'choice-btn';
          btn.textContent = '→ ' + choice.text;

          if (choice.condition) {
            var conditionMet = evaluateCondition(choice.condition);
            btn.disabled = !conditionMet;
            if (!conditionMet) {
              btn.title = 'This choice is not available';
            }
          }

          btn.addEventListener('click', function() {
            goToScene(choice.targetSceneId);
          });
          choicesEl.appendChild(btn);
        });
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function evaluateCondition(condition) {
      try {
        var expr = condition;
        for (var key in state.variables) {
          var val = state.variables[key];
          var re = new RegExp('\\\\b' + key + '\\\\b', 'g');
          var replacement = typeof val === 'string' ? '"' + val + '"' : val;
          expr = expr.replace(re, replacement);
        }
        return !!Function('"use strict"; return (' + expr + ');')();
      } catch (e) {
        console.warn('Condition evaluation failed:', condition, e);
        return true;
      }
    }

    function restartStory() {
      state.history = [];
      init();
    }

    window.addEventListener('DOMContentLoaded', init);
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
