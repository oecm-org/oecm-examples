// Writes the model of the marketplace: npm run generate
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { marketplaceText } from './write.ts';

const file = join(import.meta.dirname, '../models/marketplace/oecm.yaml');
writeFileSync(file, marketplaceText());
console.log(`Wrote ${file}`);
