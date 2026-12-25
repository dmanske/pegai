// Story aberto pela bolinha do feed: a URL é /stories/<usuario>/ SEM o número do story. O número sai do React
// da própria mídia (formatos do Instagram, números inventados).
import { test } from "node:test";
import assert from "node:assert/strict";
import { idDoStoryNaArvore } from "./story.ts";

/** Monta uma cadeia de fibers (do elemento para cima) com as props de cada nível. */
function cadeia(...props: Record<string, unknown>[]) {
  let pai: Record<string, unknown> | null = null;
  for (const p of [...props].reverse()) pai = { tag: 0, memoizedProps: p, return: pai, child: null };
  return pai;
}

test("story em vídeo: número vem do player (coreVideoPlayerMetaData.videoFBID)", () => {
  const f = cadeia(
    { className: "x1" },
    {},
    { coreVideoPlayerMetaData: { videoFBID: "1000000000000000001", isLive: false } },
  );
  assert.equal(idDoStoryNaArvore(f), "1000000000000000001");
});

test("story em vídeo: número dentro de coreVideoPlayerProps", () => {
  const f = cadeia({}, { coreVideoPlayerProps: { coreVideoPlayerMetaData: { videoFBID: "1000000000000000001" } } });
  assert.equal(idDoStoryNaArvore(f), "1000000000000000001");
});

test("story em foto: número vem de media.pk (ou media.id com o dono depois do _)", () => {
  assert.equal(idDoStoryNaArvore(cadeia({ alt: "" }, { media: { pk: "1000000000000000002" } })), "1000000000000000002");
  assert.equal(idDoStoryNaArvore(cadeia({ media: { id: "1000000000000000002_10000000001" } })), "1000000000000000002");
});

test("o nível mais perto da mídia vale (não pega o story vizinho de cima)", () => {
  const f = cadeia(
    { media: { pk: "1000000000000000002" } },
    { media: { pk: "9999999999999999999" } },
  );
  assert.equal(idDoStoryNaArvore(f), "1000000000000000002");
});

test("sem número na árvore: null (não adivinha)", () => {
  assert.equal(idDoStoryNaArvore(cadeia({}, { media: { pk: "abc" } }, { videoFBID: "123" })), null);
  assert.equal(idDoStoryNaArvore(null), null);
});
