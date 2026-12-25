// A árvore das pastas: tudo cai na caixa de entrada da rede. Rodar: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { chegando, nomeDaPasta, pastaDoPost, pastaGeral } from "./pastas.ts";
import { caminhoPadrao } from "./nome.ts";
import type { Post } from "../shared/types.ts";

const geral = "Pegai Downloads";
const post = (x: Partial<Post>): Post => ({ codigo: "CxYz123AbcD", autor: "padaria.exemplo", url: "", origem: "post", legenda: "Bolo de cenoura fofinho 🍰 #receita", postadoEm: null, fotoPerfil: "", midias: [], carrossel: false, miniatura: null, ...x });

test("tudo cai na caixa de entrada da rede", () => {
  assert.equal(pastaDoPost(geral, post({})), "Pegai Downloads/Instagram/0 - Chegando/@padaria.exemplo - Bolo de cenoura fofinho [CxYz123AbcD]");
  assert.equal(pastaDoPost(geral, post({ origem: "pin", codigo: "12345" })), "Pegai Downloads/Pinterest/0 - Chegando/@padaria.exemplo - Bolo de cenoura fofinho [12345]");
  assert.equal(chegando(geral, "pinterest"), "Pegai Downloads/Pinterest/0 - Chegando");
});

test("sem legenda: diz o que é, e dois stories do mesmo perfil não se misturam", () => {
  assert.equal(nomeDaPasta(post({ legenda: "", origem: "story", codigo: "111" })), "@padaria.exemplo - story [111]");
  assert.notEqual(nomeDaPasta(post({ legenda: "", origem: "story", codigo: "111" })), nomeDaPasta(post({ legenda: "", origem: "story", codigo: "222" })));
});

test("legenda ou perfil com barra não cria subpasta", () => {
  assert.equal(nomeDaPasta(post({ legenda: "Antes/Depois: casa", autor: "a/b" })).includes("/"), false);
});

test("pasta geral: aceita subpasta, vazia volta ao padrão e nunca sai do Downloads", () => {
  assert.equal(pastaGeral(" Minhas coisas / Refs "), "Minhas coisas/Refs");
  assert.equal(pastaGeral(""), "Pegai Downloads");
  assert.equal(pastaGeral("../../Documentos"), "Documentos");
});

test("nome recusado pelo Chrome: simplifica só o post, sem criar outra pasta geral ao lado", () => {
  assert.equal(caminhoPadrao(`Referências/Instagram/0 - Chegando/@a - Você já viu [x]/2026-12-01 Você já viu [x] 01.mp4`),
    "Referências/Instagram/0 - Chegando/@a - Voce ja viu [x]/2026-12-01 Voce ja viu [x] 01.mp4");
});
