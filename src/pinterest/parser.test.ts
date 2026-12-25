// Rodar: npm test. Formatos do PinResource (números, perfis e endereços inventados).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ErroPin, mp4sDoM3u8, pinParaPost } from "./parser.ts";

const base = { id: "100000000000000001", created_at: "Thu, 15 Jan 2026 15:22:13 +0000", pinner: { username: "padaria.exemplo", image_large_url: "https://i.pinimg.com/140x140_RS/aa.jpg" } };

test("imagem: a original (orig), com título e descrição na legenda", () => {
  const p = pinParaPost({
    ...base, title: "Bolo de cenoura", description: "Receita fácil",
    images: { "236x": { url: "https://i.pinimg.com/236x/c2/a.jpg", width: 236, height: 133 }, orig: { url: "https://i.pinimg.com/originals/c2/a.png", width: 853, height: 480 } },
  });
  assert.equal(p.midias.length, 1);
  assert.equal(p.midias[0].url, "https://i.pinimg.com/originals/c2/a.png");
  assert.equal(p.midias[0].ext, "png");
  assert.equal(p.legenda, "Bolo de cenoura\n\nReceita fácil");
  assert.equal(p.autor, "padaria.exemplo");
  assert.equal(p.origem, "pin");
  assert.equal(p.url, "https://www.pinterest.com/pin/100000000000000001/");
  assert.equal(p.postadoEm, "2026-01-15T15:22:13.000Z");
  assert.equal(p.carrossel, false);
});

test("vídeo: o MP4 inteiro (V_720P), nunca o .m3u8 em pedaços", () => {
  const p = pinParaPost({
    ...base,
    images: { orig: { url: "https://i.pinimg.com/originals/ac/capa.jpg", width: 1080, height: 1920 } },
    videos: { video_list: {
      V_HLSV4: { url: "https://v1.pinimg.com/videos/iht/hls/ac/x.m3u8", width: 1080, height: 1920 },
      V_720P: { url: "https://v1.pinimg.com/videos/iht/expMp4/ac/x_720w.mp4", width: 1080, height: 1920 },
    } },
  });
  assert.deepEqual(p.midias.map((m) => [m.ext, m.url]), [["mp4", "https://v1.pinimg.com/videos/iht/expMp4/ac/x_720w.mp4"]]);
});

test("vídeo com mais de um MP4: o maior", () => {
  const p = pinParaPost({ ...base, videos: { video_list: {
    V_EXP3: { url: "https://v1.pinimg.com/a_360.mp4", width: 360, height: 640 },
    V_EXP7: { url: "https://v1.pinimg.com/a_720.mp4", width: 720, height: 1280 },
  } } });
  assert.equal(p.midias[0].url, "https://v1.pinimg.com/a_720.mp4");
});

test("vídeo só em pedaços (.m3u8): avisa em vez de baixar a capa no lugar", () => {
  assert.throws(() => pinParaPost({ ...base,
    images: { orig: { url: "https://i.pinimg.com/originals/capa.jpg", width: 1, height: 1 } },
    videos: { video_list: { V_HLSV4: { url: "https://v1.pinimg.com/x.m3u8", width: 1080, height: 1920 } } },
  }), ErroPin);
});

test("pin com quadros: cada quadro na ordem, foto original e vídeo MP4", () => {
  const p = pinParaPost({ ...base, images: { orig: { url: "https://i.pinimg.com/originals/capa.jpg" } }, story_pin_data: { pages: [
    { blocks: [{ block_type: 1 }, { block_type: 2, image: { images: { "736x": { url: "https://i.pinimg.com/736x/7f/q1.jpg", width: 736, height: 1104 }, originals: { url: "https://i.pinimg.com/originals/7f/q1.jpg", width: 1600, height: 2400 } } } }] },
    { blocks: [{ block_type: 3, video: { video_list: { V_HLSV3_MOBILE: { url: "https://v1.pinimg.com/q2.m3u8" }, V_EXP7: { url: "https://v1.pinimg.com/q2.mp4", width: 720, height: 1280 } } } }] },
  ] } });
  assert.deepEqual(p.midias.map((m) => [m.indice, m.ext, m.url]), [
    [0, "jpg", "https://i.pinimg.com/originals/7f/q1.jpg"],
    [1, "mp4", "https://v1.pinimg.com/q2.mp4"],
  ]);
  assert.equal(p.carrossel, true);
});

test("carrossel: a maior imagem de cada quadro", () => {
  const p = pinParaPost({ ...base, carousel_data: { carousel_slots: [
    { images: { "236x": { url: "https://i.pinimg.com/236x/s1.jpg", width: 236, height: 236 }, "736x": { url: "https://i.pinimg.com/736x/s1.jpg", width: 736, height: 736 } } },
    { images: { "736x": { url: "https://i.pinimg.com/736x/s2.webp", width: 736, height: 900 } } },
  ] } });
  assert.deepEqual(p.midias.map((m) => [m.ext, m.url]), [["jpg", "https://i.pinimg.com/736x/s1.jpg"], ["webp", "https://i.pinimg.com/736x/s2.webp"]]);
});

test("autor: quem criou (native_creator) vale mais que quem salvou", () => {
  const p = pinParaPost({ ...base, native_creator: { username: "oficina.exemplo" }, images: { orig: { url: "https://i.pinimg.com/originals/x.jpg" } } });
  assert.equal(p.autor, "oficina.exemplo");
});

test("sem mídia nenhuma: erro claro", () => {
  assert.throws(() => pinParaPost({ ...base }), ErroPin);
});

const HASH = "aa/bb/cc/aabbccddeeff00112233445566778899";
const HLS = `https://v1.pinimg.com/videos/iht/hls/${HASH}.m3u8`;
const MP4 = `https://v1.pinimg.com/videos/iht/expMp4/${HASH}_720w.mp4`;

test("endereço dos pedaços (.m3u8) → onde o MP4 inteiro costuma estar", () => {
  assert.deepEqual(mp4sDoM3u8(HLS), [MP4, "https://v1.pinimg.com/videos/iht/720p/aa/bb/cc/aabbccddeeff00112233445566778899.mp4"]);
  assert.deepEqual(mp4sDoM3u8("https://v1.pinimg.com/x.m3u8"), []);
});

test("vídeo que só lista pedaços: em vez de desistir, leva os MP4 a conferir (candidatas)", () => {
  const p = pinParaPost({ ...base,
    images: { orig: { url: "https://i.pinimg.com/originals/capa.jpg", width: 736, height: 1308 } },
    videos: { video_list: { V_HLSV4: { url: HLS, width: 720, height: 1280 }, V_HLSV3_MOBILE: { url: HLS, width: 720, height: 1280 } } },
  });
  assert.equal(p.midias.length, 1);
  assert.equal(p.midias[0].ext, "mp4");
  assert.equal(p.midias[0].url, MP4);
  assert.equal(p.midias[0].candidatas?.length, 2);
  assert.equal(p.midias[0].altura, 1280);
});

test("vídeo com MP4 pronto não leva candidatas", () => {
  const p = pinParaPost({ ...base, videos: { video_list: { V_HLSV4: { url: HLS }, V_720P: { url: MP4, width: 720, height: 1280 } } } });
  assert.equal(p.midias[0].candidatas, undefined);
});
