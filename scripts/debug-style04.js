#!/usr/bin/env node

import fs from 'fs';

const content = fs.readFileSync('/Users/yoyo/.claude/skills/moly-beauty/references/styles/04.md', 'utf-8');

// Test the looks section regex
const looksSection = content.match(/## 👗.*?(?:穿搭库|穿搭).*?\n([\s\S]*?)(?=\n## (?:🏞️|🌊|🏚️|🍂))/);

console.log('Looks section found:', !!looksSection);

if (looksSection) {
  console.log('First 500 chars of looks section:');
  console.log(looksSection[1].substring(0, 500));

  const lookMatches = looksSection[1].matchAll(/\*\s+\*\*Look (\d+) \((.+?)\)\*\*[：:](.*?)(?=\n\s*\*\s+\*\*Look|\n## |$)/gs);
  const matches = Array.from(lookMatches);
  console.log('\nNumber of looks found:', matches.length);

  if (matches.length > 0) {
    console.log('\nFirst look:');
    console.log('ID:', matches[0][1]);
    console.log('Name:', matches[0][2]);
    console.log('Description preview:', matches[0][3].substring(0, 100));
  }
} else {
  console.log('No looks section found!');

  // Try to find where the looks section is
  const looksStart = content.indexOf('## 👗');
  if (looksStart !== -1) {
    console.log('\nFound 👗 at position:', looksStart);
    console.log('Content around it:');
    console.log(content.substring(looksStart, looksStart + 200));
  }
}
