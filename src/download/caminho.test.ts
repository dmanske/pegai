// Um Chrome controlado por automação manda todo download para outra pasta, com nome sorteado, e avisa
// "complete" do mesmo jeito: a extensão confere onde o arquivo caiu antes de dizer "Salvo".
import { test } from "node:test";
import assert from "node:assert/strict";
import { caiuNoLugarCerto, textoSalvo } from "./caminho.ts";

const pedido = "Pegai Downloads/Instagram/0 - Chegando/@padaria.exemplo - Bolo [CxYz123AbcD]/2026-01-15 Bolo [CxYz123AbcD].mp4";

test("arquivo na pasta pedida, dentro de Downloads: certo", () => {
  assert.equal(caiuNoLugarCerto(`/home/pessoa/Downloads/${pedido}`, pedido), true);
});

test("Chrome de automação: nome sorteado em outra pasta: errado", () => {
  assert.equal(caiuNoLugarCerto("/home/pessoa/.automacao/downloads/00000000-0000-0000-0000-000000000000", pedido), false);
});

test("mesmo nome, mas fora da pasta pedida: errado", () => {
  assert.equal(caiuNoLugarCerto("/home/pessoa/Downloads/2026-01-15 Bolo [CxYz123AbcD].mp4", pedido), false);
});

test("Windows (barra invertida): certo", () => {
  assert.equal(caiuNoLugarCerto(`C:\\Users\\pessoa\\Downloads\\${pedido.replace(/\//g, "\\")}`, pedido), true);
});

test("acentos em formas diferentes (macOS devolve NFD): certo", () => {
  const comAcento = "Instagram/autor/X/2026-01-15 Você já viu [X].mp4";
  assert.equal(caiuNoLugarCerto(`/home/pessoa/Downloads/${comAcento.normalize("NFD")}`, comAcento.normalize("NFC")), true);
});

test("Chrome trocou um caractere do nome, mas a pasta é a pedida: certo", () => {
  assert.equal(caiuNoLugarCerto("/home/pessoa/Downloads/Pegai Downloads/Instagram/0 - Chegando/@padaria.exemplo - Bolo [CxYz123AbcD]/2026-01-15 Bolo _CxYz123AbcD_.mp4", pedido), true);
});

test("Chrome não informou o arquivo (vazio): não acusa erro", () => {
  assert.equal(caiuNoLugarCerto("", pedido), true);
});

// Um Chrome com outra pasta de downloads salva certo, mas em outro lugar: o botão diz a pasta de verdade.
test("mensagem de salvo: mostra a pasta onde o Chrome gravou de verdade", () => {
  assert.equal(
    textoSalvo(5, "/home/pessoa/Downloads/Pegai Downloads/Instagram/0 - Chegando/x/a 01.mp4", "Pegai Downloads/Instagram/0 - Chegando/x"),
    "Salvo: 5 arquivos em ~/Downloads/Pegai Downloads/Instagram/0 - Chegando/x",
  );
});

test("mensagem de salvo: fora da pasta Downloads, avisa", () => {
  assert.equal(
    textoSalvo(1, "/home/pessoa/testes/x/a.mp4", "x"),
    "Salvo: 1 arquivo em ~/testes/x (atenção: este Chrome não salva na pasta Downloads)",
  );
});

test("mensagem de salvo: sem o caminho do Chrome, usa a pasta pedida", () => {
  assert.equal(textoSalvo(2, "", "Pinterest/autor/123"), "Salvo: 2 arquivos em Downloads/Pinterest/autor/123");
});
