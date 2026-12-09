import fs from 'node:fs';
import path from 'node:path';
import { generateProjectReportBuffer } from '../src/utils/projectReportDocx';

async function main() {
  const buffer = await generateProjectReportBuffer();
  const rootTarget = path.resolve(process.cwd(), 'NoteVault_Project_Report.docx');

  fs.writeFileSync(rootTarget, buffer);

  console.log(
    `Generated NoteVault_Project_Report.docx (${buffer.byteLength} bytes) at project root.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
