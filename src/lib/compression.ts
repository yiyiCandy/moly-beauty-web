/**
 * 7-step compression algorithm for moly-beauty prompts
 * Target: ≤1500 characters
 */

export interface CompressionResult {
  compressed: string;
  steps: string[];
}

export function compressPrompt(prompt: string, target: number = 1500): CompressionResult {
  let current = prompt;
  const steps: string[] = [];

  // Step 1: Remove prop details (keep prop names)
  if (current.length > target) {
    current = removePropDetails(current);
    steps.push('Step 1: 删除道具细节');
  }

  // Step 2: Remove texture/tech words
  if (current.length > target) {
    current = removeTextureTech(current);
    steps.push('Step 2: 删除材质技术词');
  }

  // Step 3: Truncate at punctuation
  if (current.length > target) {
    current = truncateAtPunctuation(current);
    steps.push('Step 3: 标点处截断');
  }

  // Step 4: Weaken vibe (keep action + gaze)
  if (current.length > target) {
    current = weakenVibe(current);
    steps.push('Step 4: 弱化情绪词');
  }

  // Step 5: Merge immutable to negative
  if (current.length > target) {
    current = mergeImmutableToNegative(current);
    steps.push('Step 5: 合并死命令到负面');
  }

  // Step 6: Compress makeup (only if necessary)
  if (current.length > target) {
    current = compressMakeup(current);
    steps.push('Step 6: 压缩妆容描述');
  }

  // Step 7: Remove some artifacts
  if (current.length > target) {
    current = removeArtifacts(current);
    steps.push('Step 7: 删除部分artifacts');
  }

  return { compressed: current, steps };
}

function removePropDetails(text: string): string {
  // Remove detailed prop descriptions, keep only prop names
  const propPattern = /([，、])(一[个把瓶束台辆本朵块根]|半块)[^，。；]+/g;
  return text.replace(propPattern, (match, sep) => {
    // Extract just the prop name (first few characters)
    const words = match.slice(sep.length).split(/[，、]/);
    return sep + words[0].slice(0, 8);
  });
}

function removeTextureTech(text: string): string {
  // Remove texture and technical terms
  const techWords = [
    '材质', '质感', '纹理', '肌理', '颗粒感', '胶片感',
    '层次感', '空气感', '呼吸感', '氛围感'
  ];

  let result = text;
  techWords.forEach(word => {
    const pattern = new RegExp(`[，、]?${word}[，、]?`, 'g');
    result = result.replace(pattern, '，');
  });

  // Clean up double commas
  result = result.replace(/，+/g, '，');
  return result;
}

function truncateAtPunctuation(text: string): string {
  // Truncate shot line2 at punctuation marks
  const lines = text.split('\n');
  const compressed = lines.map(line => {
    if (line.startsWith('#')) return line; // Keep shot titles
    if (line.includes('；')) return line; // Keep anchor zone

    // For shot line2, keep only first 2-3 clauses
    const parts = line.split('，');
    if (parts.length > 3) {
      return parts.slice(0, 3).join('，');
    }
    return line;
  });

  return compressed.join('\n');
}

function weakenVibe(text: string): string {
  // Remove emotion words, keep action + gaze
  const emotionWords = [
    '充满.*?感', '像.*?一样', '带着.*?气息', '展现.*?感觉',
    '有种.*?感', '仿佛.*?般', '宛如.*?的'
  ];

  let result = text;
  emotionWords.forEach(pattern => {
    const regex = new RegExp(`[，、]?${pattern}[，、]?`, 'g');
    result = result.replace(regex, '，');
  });

  // Clean up
  result = result.replace(/，+/g, '，');
  result = result.replace(/，\n/g, '\n');
  return result;
}

function mergeImmutableToNegative(text: string): string {
  // This would merge immutable rules into negative prompt
  // For now, just ensure negative section is concise
  return text.replace(/负面=([^；\n]+)/, (match, neg) => {
    const parts = neg.split('、');
    if (parts.length > 4) {
      return `负面=${parts.slice(0, 4).join('、')}`;
    }
    return match;
  });
}

function compressMakeup(text: string): string {
  // Compress makeup description (only if necessary)
  return text.replace(/makeup=([^；\n]+)/, (match, makeup) => {
    if (makeup.length > 18) {
      // Keep only key elements
      const compressed = makeup
        .replace(/极度|非常|特别|十分/g, '')
        .replace(/必须|一定要|务必/g, '')
        .slice(0, 18);
      return `makeup=${compressed}`;
    }
    return match;
  });
}

function removeArtifacts(text: string): string {
  // Remove some artifacts to save space
  const artifactWords = ['轻颗粒', '边缘轻虚', '少量过曝', '轻暗角', '轻雾'];

  let result = text;
  let removed = 0;

  artifactWords.forEach(word => {
    if (removed < 2 && result.includes(word)) {
      result = result.replace(word, '');
      removed++;
    }
  });

  // Clean up
  result = result.replace(/\+\+/g, '+');
  result = result.replace(/\+，/g, '，');
  return result;
}
