import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const repositoryRoot = process.cwd();
const catalogPath = path.join(repositoryRoot, "docs/casos-de-teste.md");
const catalog = readFileSync(catalogPath, "utf8");
const lines = catalog.split(/\r?\n/);
const casePattern = /^\|\s*([A-Z]+-\d+)\s*\|\s*`([^`]+)`\s*\|/;
const sourcePattern = /\]\((\.\.\/[^)]+\.test\.tsx?)\)/g;

const seenIds = new Set<string>();
const problems: string[] = [];
const declaredCount = catalog.match(/(\d+) declarações `it\(\.\.\.\)` em (\d+) arquivos/);
let section = "(before first section)";
let sources: string[] = [];
let documentedCases = 0;
const documentedTests = new Set<string>();

for (const [index, line] of lines.entries()) {
  const heading = line.match(/^##\s+(.+)$/);
  if (heading) {
    section = heading[1];
    sources = [];
  }

  for (const match of line.matchAll(sourcePattern)) {
    const sourcePath = path.resolve(path.dirname(catalogPath), match[1]);
    if (!sources.includes(sourcePath)) sources.push(sourcePath);
  }

  const testCase = line.match(casePattern);
  if (!testCase) continue;

  documentedCases += 1;
  const [, id, title] = testCase;
  if (seenIds.has(id)) problems.push(`${id}: ID repetido na linha ${index + 1}.`);
  seenIds.add(id);

  const existingSources = sources.filter(existsSync);
  if (existingSources.length === 0) {
    problems.push(`${id}: nenhuma fonte de teste válida na seção "${section}".`);
    continue;
  }

  const matchingSource = existingSources.find((sourcePath) =>
    readFileSync(sourcePath, "utf8").includes(`it("${title}"`),
  );

  if (!matchingSource) {
    problems.push(`${id}: título não encontrado nos testes da seção "${section}": ${title}`);
  } else {
    documentedTests.add(`${matchingSource}\0${title}`);
  }
}

function findTestFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return findTestFiles(entryPath);
    return /\.(?:test|spec)\.tsx?$/.test(entry.name) ? [entryPath] : [];
  });
}

const actualTests: Array<{ sourcePath: string; title: string }> = [];
for (const root of ["apps", "packages"]) {
  for (const sourcePath of findTestFiles(path.join(repositoryRoot, root))) {
    const source = readFileSync(sourcePath, "utf8");
    for (const match of source.matchAll(/\bit\(\s*"([^"]+)"/g)) {
      actualTests.push({ sourcePath, title: match[1] });
    }
  }
}

for (const testCase of actualTests) {
  const key = `${testCase.sourcePath}\0${testCase.title}`;
  if (!documentedTests.has(key)) {
    problems.push(`Teste sem caso no inventário: ${path.relative(repositoryRoot, testCase.sourcePath)} — ${testCase.title}`);
  }
}

if (!declaredCount) {
  problems.push("A introdução deve declarar a contagem de declarações it(...).");
} else if (
  Number(declaredCount[1]) !== documentedCases ||
  Number(declaredCount[1]) !== actualTests.length ||
  Number(declaredCount[2]) !== new Set(actualTests.map((testCase) => testCase.sourcePath)).size
) {
  problems.push(
    `Contagem divergente: introdução ${declaredCount[1]} casos/${declaredCount[2]} arquivos, ` +
      `tabela ${documentedCases} casos, código ${actualTests.length} casos/` +
      `${new Set(actualTests.map((testCase) => testCase.sourcePath)).size} arquivos.`,
  );
}

if (problems.length > 0) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`Inventário consistente: ${documentedCases} casos e todos os testes-fonte mapeados.\n`);
}
