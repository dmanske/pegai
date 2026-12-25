// Travas do projeto: nenhum arquivo de código passa de 600 linhas e nenhum texto de tela é cortado com "…".
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(fileURLToPath(import.meta.url), "..", "..", "..");

function arquivos(pasta: string): string[] {
  return readdirSync(join(raiz, pasta)).flatMap((nome) => {
    const caminho = `${pasta}/${nome}`;
    if (statSync(join(raiz, caminho)).isDirectory()) return arquivos(caminho);
    return /\.(ts|mjs|css|html)$/.test(nome) && !nome.endsWith(".test.ts") ? [caminho] : [];
  });
}

const todos = ["src", "scripts", "public"].flatMap(arquivos);

test("nenhum arquivo de código passa de 600 linhas", () => {
  assert.ok(todos.length > 20, `só achei ${todos.length} arquivos`);
  const grandes = todos.filter((a) => readFileSync(join(raiz, a), "utf8").trimEnd().split("\n").length > 600);
  assert.deepEqual(grandes, []);
});

test("texto de tela não corta (sem text-overflow: ellipsis nem line-clamp)", () => {
  const cortam = todos.filter((a) => /text-overflow:\s*ellipsis|line-clamp/.test(readFileSync(join(raiz, a), "utf8")));
  assert.deepEqual(cortam, []);
});
