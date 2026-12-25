// Rodar: npm test. O Chrome recusa o download ("Invalid filename") quando o nome tem caractere
// invisível (U+200B, U+200E, U+00AD, tags de emoji), controle ou meio emoji (surrogate solto):
// conferido com chrome.downloads.download.
import { test } from "node:test";
import assert from "node:assert/strict";
import { caminhoPadrao, nomeDoPost } from "./nome.ts";
import type { Post } from "../shared/types.ts";

const post = (legenda: string, extra: Partial<Post> = {}): Post => ({
  codigo: "CxYz123AbcD", autor: "padaria.exemplo", url: "", origem: "reel", legenda, postadoEm: "2026-01-15T12:00:00.000Z",
  fotoPerfil: "", midias: [], carrossel: false, miniatura: null, ...extra,
});

/** As regras do Chrome que já nos derrubaram. */
function aceitoPeloChrome(nome: string) {
  assert.equal(/[\p{Cc}\p{Cf}]/u.test(nome), false, `caractere invisível ou de controle em ${JSON.stringify(nome)}`);
  assert.equal(nome.isWellFormed(), true, `meio emoji em ${JSON.stringify(nome)}`);
  assert.equal(/^[\s.]|[\s.]$/u.test(nome), false, `começa ou termina com espaço/ponto: ${JSON.stringify(nome)}`);
}

test("legenda com espaço de largura zero, marca de direção e hífen mole: saem do nome", () => {
  const nome = nomeDoPost(post("Bolo​ de‎ ce­noura⁠ fofinho﻿"));
  aceitoPeloChrome(nome);
  assert.equal(nome, "2026-01-15 Bolo de cenoura fofinho [CxYz123AbcD]");
});

test("legenda só de invisíveis: cai no nome padrão", () => {
  assert.equal(nomeDoPost(post("​​‎")), "2026-01-15 post de @padaria.exemplo [CxYz123AbcD]");
});

test("letras enfeitadas (2 unidades cada) com mais de 50: o corte não deixa meia letra", () => {
  const nome = nomeDoPost(post("a" + "𝓑".repeat(60)));
  aceitoPeloChrome(nome);
});

test("tag de emoji (bandeira da Inglaterra) e tab: nome aceito", () => {
  aceitoPeloChrome(nomeDoPost(post("Jogo\tna \u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F} hoje")));
});

test("sem legenda: nome padrão por tipo", () => {
  assert.equal(nomeDoPost(post("")), "2026-01-15 post de @padaria.exemplo [CxYz123AbcD]");
  assert.equal(nomeDoPost(post("", { origem: "story" })), "2026-01-15 story de @padaria.exemplo [CxYz123AbcD]");
  assert.equal(nomeDoPost(post("", { origem: "pin" })), "2026-01-15 pin de @padaria.exemplo [CxYz123AbcD]");
});

test("data no fuso de quem baixa, não em UTC", () => {
  // 15/01 às 22h no fuso local: em UTC já pode ser dia 16
  const local = new Date(2026, 0, 15, 22, 0, 0);
  assert.ok(nomeDoPost(post("x", { postadoEm: local.toISOString() })).startsWith("2026-01-15 "));
});

test("nome normal não muda (contrato com o que já foi baixado)", () => {
  assert.equal(nomeDoPost(post("O melhor bolo 🍰 #receita")), "2026-01-15 O melhor bolo [CxYz123AbcD]");
});

test("caminho padrão (reserva quando o Chrome recusa o nome): só letras simples, mesma pasta e extensão", () => {
  assert.equal(
    caminhoPadrao("Instagram/padaria.exemplo/CxYz123AbcD/2026-01-15 Bolo​ de cenoura ✨ [CxYz123AbcD] 02.mp4"),
    "Instagram/padaria.exemplo/CxYz123AbcD/2026-01-15 Bolo de cenoura [CxYz123AbcD] 02.mp4",
  );
  // as pastas de cima já são limpas em pastas.ts e podem ter acento: aqui só muda a do post e o arquivo
  assert.equal(caminhoPadrao("Referências/Vídeos/padaria.exemplo/Bolo\u200b ✨ [x]/info.json"), "Referências/Vídeos/padaria.exemplo/Bolo [x]/info.json");
});
