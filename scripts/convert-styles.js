#!/usr/bin/env node

/**
 * Convert moly-beauty style MD files to JSON
 * Usage: node scripts/convert-styles.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STYLES_DIR = '/Users/yoyo/.claude/skills/moly-beauty/references/styles';
const OUTPUT_DIR = path.join(__dirname, '../public/data/styles');

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function parseStyleFile(content, styleId) {
  const lines = content.split('\n');

  const style = {
    id: styleId,
    name: '',
    description: '',
    immutableRules: [],
    camera: {
      focal: [],
      body: '',
      artifacts: []
    },
    looks: [],
    scenes: [],
    props: [],
    shotLibrary: [],
    framingRules: [],
    closeupGuard: [],
    antiPatterns: [],
    performanceState: [],
    shotStateHints: [],
    longSequenceShots: [],
    shotRoleHints: [],
    shotRoleTemplates: []
  };

  // Extract style name from first heading
  const nameMatch = content.match(/# 🟢 风格选项 \d+[：:]\s*(.+)/);
  if (nameMatch) {
    style.name = nameMatch[1].trim();
  }

  // Extract description (second line after title)
  const descMatch = content.match(/当用户请求生成"(.+?)"写真时/);
  if (descMatch) {
    style.description = descMatch[1];
  }

  // Extract immutable rules
  const immutableSection = content.match(/# 🔴 第一层[：:].*?底层死命令.*?\n([\s\S]*?)(?=\n---|\n# 🟢)/);
  if (immutableSection) {
    const rules = immutableSection[1].match(/\d+\.\s*\*\*死命令.*?\*\*[：:](.*?)(?=\n\d+\.|\n---|\n#|$)/gs);
    if (rules) {
      style.immutableRules = rules.map(r => r.replace(/\d+\.\s*\*\*死命令.*?\*\*[：:]/, '').trim());
    }
  }

  // Extract looks (handle all variations - more flexible)
  const looksSection = content.match(/## 👗.*?\n([\s\S]*?)(?=\n## (?:🏞️|🌊|🏚️|🍂))/);
  if (looksSection) {
    const lookMatches = looksSection[1].matchAll(/\*\s+\*\*Look (\d+) \((.+?)\)\*\*[：:](.*?)(?=\n\s*\*\s+\*\*Look|\n## |$)/gs);
    for (const match of lookMatches) {
      const look = {
        id: parseInt(match[1]),
        name: match[2].trim(),
        description: match[3].trim().split('\n')[0].trim()
      };

      // Extract hair, feet, carry
      const hairMatch = match[3].match(/- hair[：:](.+)/);
      if (hairMatch) look.hair = hairMatch[1].trim();

      const feetMatch = match[3].match(/- feet[：:](.+)/);
      if (feetMatch) look.feet = feetMatch[1].trim();

      const carryMatch = match[3].match(/- carry[：:](.+)/);
      if (carryMatch) look.carry = carryMatch[1].trim();

      style.looks.push(look);
    }
  }

  // Extract scenes (handle all emoji variations)
  const scenesSection = content.match(/## (?:🏞️|🌊|🏚️|🍂).*?(?:取景地库|自然取景地库|空间取景地库|街头取景地库).*?\n([\s\S]*?)(?=\n## (?:☂️|🍊|🥖|📷))/);
  if (scenesSection) {
    // Try format 1: **Scene N (name)**：description
    let sceneMatches = scenesSection[1].matchAll(/\*\s+\*\*Scene (\d+) \((.+?)\)\*\*[：:](.*?)(?=\n\s*\*\s+\*\*Scene|\n## |$)/gs);
    let matchesArray = Array.from(sceneMatches);

    if (matchesArray.length === 0) {
      // Try format 2: **Scene N (name)**：description (single line)
      sceneMatches = scenesSection[1].matchAll(/\*\s+\*\*Scene (\d+) \((.+?)\)\*\*[：:](.+?)(?=\n|$)/g);
      matchesArray = Array.from(sceneMatches);
    }

    for (const match of matchesArray) {
      style.scenes.push({
        id: parseInt(match[1]),
        name: match[2].trim(),
        description: match[3].trim()
      });
    }
  }

  // Extract props (handle all emoji variations)
  const propsSection = content.match(/## (?:☂️|🍊|🥖|🕯️|🏺|🚲).*?道具库.*?\n([\s\S]*?)(?=\n## 📷|$)/);
  if (propsSection) {
    // Try format 1: **Prop N**：description
    let propMatches = propsSection[1].matchAll(/\*\s+\*\*Prop (\d+)\*\*[：:](.*?)(?=\n\s*\*\s+\*\*Prop|\n## |$)/gs);
    let matchesArray = Array.from(propMatches);

    if (matchesArray.length === 0) {
      // Try format 2: **Prop N**：description (single line)
      propMatches = propsSection[1].matchAll(/\*\s+\*\*Prop (\d+)\*\*[：:](.+?)(?=\n|$)/g);
      matchesArray = Array.from(propMatches);
    }

    for (const match of matchesArray) {
      const parts = match[2].trim().split(/[，。]/);
      style.props.push({
        id: parseInt(match[1]),
        name: parts[0].trim(),
        description: match[2].trim()
      });
    }
  }

  // Extract camera settings
  const cameraSection = content.match(/### camera\n([\s\S]*?)(?=\n### |$)/);
  if (cameraSection) {
    const focalMatch = cameraSection[1].match(/推荐焦段[：:](.+)/);
    if (focalMatch) {
      style.camera.focal = focalMatch[1].split(/[/／]/).map(f => f.trim());
    }

    const bodyMatch = cameraSection[1].match(/设备气质[：:](.+)/);
    if (bodyMatch) {
      style.camera.body = bodyMatch[1].trim();
    }

    const artifactsMatch = cameraSection[1].match(/artifacts[：:].*?`(.+?)`/g);
    if (artifactsMatch) {
      style.camera.artifacts = artifactsMatch.map(m => m.match(/`(.+?)`/)[1]);
    }
  }

  // Extract framing rules
  const framingSection = content.match(/### framingRules\n([\s\S]*?)(?=\n### |$)/);
  if (framingSection) {
    style.framingRules = framingSection[1]
      .split('\n')
      .filter(line => line.trim().startsWith('-'))
      .map(line => line.replace(/^-\s*/, '').trim());
  }

  // Extract closeup guard
  const closeupSection = content.match(/### closeupGuard\n([\s\S]*?)(?=\n### |$)/);
  if (closeupSection) {
    style.closeupGuard = closeupSection[1]
      .split('\n')
      .filter(line => line.trim().startsWith('-'))
      .map(line => line.replace(/^-\s*/, '').trim());
  }

  // Extract anti-patterns
  const antiSection = content.match(/### antiPatterns\n([\s\S]*?)(?=\n### |$)/);
  if (antiSection) {
    style.antiPatterns = antiSection[1]
      .split('\n')
      .filter(line => line.trim().startsWith('-'))
      .map(line => line.replace(/^-\s*/, '').trim());
  }

  return style;
}

// Convert all style files
const styleFiles = ['01.md', '02.md', '03.md', '04.md', '05.md', '06.md', '07.md', '08.md'];

for (const file of styleFiles) {
  const styleId = file.replace('.md', '');
  const inputPath = path.join(STYLES_DIR, file);
  const outputPath = path.join(OUTPUT_DIR, `${styleId}.json`);

  console.log(`Converting ${file}...`);

  try {
    const content = fs.readFileSync(inputPath, 'utf-8');
    const styleData = parseStyleFile(content, styleId);

    fs.writeFileSync(outputPath, JSON.stringify(styleData, null, 2));
    console.log(`✓ Created ${outputPath}`);
  } catch (error) {
    console.error(`✗ Failed to convert ${file}:`, error.message);
  }
}

console.log('\nConversion complete!');
