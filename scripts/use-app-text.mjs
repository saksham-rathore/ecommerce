import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function visit(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) { visit(path); continue; }
    if (!entry.name.endsWith('.tsx') || entry.name === 'AppText.tsx') continue;
    const source = readFileSync(path, 'utf8');
    const updated = source.replace(/import\s*\{([^}]*)\}\s*from 'react-native';/g, (match, names) => {
      const imports = names.split(',').map((name) => name.trim()).filter(Boolean);
      const moved = imports.filter((name) => name === 'Text' || name === 'TextInput');
      if (moved.length === 0) return match;
      const remaining = imports.filter((name) => !moved.includes(name));
      return `${remaining.length ? `import { ${remaining.join(', ')} } from 'react-native';\n` : ''}import { ${moved.join(', ')} } from '@/components/AppText';`;
    });
    if (updated !== source) writeFileSync(path, updated);
  }
}

visit('app');
visit('components');
