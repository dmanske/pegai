// Formatos do React do Pinterest (números inventados).
import { test } from "node:test";
import assert from "node:assert/strict";
import { idDoPinNaArvore } from "./arvore.ts";

function cadeia(...props: Record<string, unknown>[]) {
  let pai: Record<string, unknown> | null = null;
  for (const p of [...props].reverse()) pai = { tag: 0, memoizedProps: p, return: pai, child: null };
  return pai;
}

test("pin aberto: pinKey.entityId", () => {
  assert.equal(idDoPinNaArvore(cadeia({}, { pinKey: { entityId: "100000000000000001" } })), "100000000000000001");
});

test("cartão da grade: item com type pin", () => {
  assert.equal(idDoPinNaArvore(cadeia({ className: "x" }, { item: { id: "100000000000000002", type: "pin" } })), "100000000000000002");
});

test("vídeo da grade: pinId", () => {
  assert.equal(idDoPinNaArvore(cadeia({}, { pinId: "100000000000000003" })), "100000000000000003");
});

test("não usa o número da consulta da página (__fragmentOwner), que é o do pin aberto, não o do cartão", () => {
  const f = cadeia({ pinKey: { __fragmentOwner: { variables: { pinId: "100000000000000001" } } } }, { items: [{ id: "1", type: "pin" }] });
  assert.equal(idDoPinNaArvore(f), null);
});

test("o nível mais perto da mídia vale", () => {
  assert.equal(idDoPinNaArvore(cadeia({ pinId: "111111111111111111" }, { item: { id: "222222222222222222", type: "pin" } })), "111111111111111111");
});

test("sem número: null", () => {
  assert.equal(idDoPinNaArvore(cadeia({}, { item: { id: "abc", type: "pin" } }, { item: { id: "123456789012", type: "board" } })), null);
  assert.equal(idDoPinNaArvore(null), null);
});
