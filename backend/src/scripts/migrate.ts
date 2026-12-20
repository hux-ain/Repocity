import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { sql } from '../config/db';

async function migrate(): Promise<void> {
  const schemaPath = path.join(process.cwd(), 'db', 'schema.sql');
  console.log(`📄 Reading ${schemaPath}`);

  const fileContent = await readFile(schemaPath, 'utf-8');

  // Comments hatao, phir har ";" par alag query banao
  const statements = fileContent
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .split(';')
    .map((statement) => statement.trim())
    .filter((statement) => statement.length > 0);

  console.log(`🔧 Running ${statements.length} statements...\n`);

  for (const [index, statement] of statements.entries()) {
    const preview = statement.split('\n')[0];
    await sql.query(statement);
    console.log(`   ✅ ${index + 1}. ${preview}`);
  }

  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `;

  console.log(`\n📦 Tables in database: ${tables.map((t) => t.table_name).join(', ')}`);
  console.log('🎉 Migration complete!');
}

migrate()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  });