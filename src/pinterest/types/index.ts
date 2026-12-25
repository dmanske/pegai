// Formato do pin como o Pinterest devolve em /resource/PinResource/get/ (só o que usamos).
// Imagem, vídeo, carrossel e pin com quadros.

export interface VersaoImagem { url?: string; width?: number; height?: number }
export type MapaImagens = Record<string, VersaoImagem | undefined>;

export interface VersaoVideo { url?: string; width?: number; height?: number }
export interface VideosPin { video_list?: Record<string, VersaoVideo | undefined> }

export interface BlocoQuadro {
  block_type?: number;
  type?: string;
  image?: { images?: MapaImagens };
  video?: VideosPin;
}

export interface PessoaPin { username?: string; image_large_url?: string; image_medium_url?: string }

export interface PinBruto {
  id?: string;
  title?: string;
  grid_title?: string;
  description?: string;
  closeup_unified_description?: string;
  link?: string | null;
  created_at?: string;
  images?: MapaImagens;
  videos?: VideosPin | null;
  story_pin_data?: { pages?: { blocks?: BlocoQuadro[] }[] } | null;
  carousel_data?: { carousel_slots?: { images?: MapaImagens }[] } | null;
  pinner?: PessoaPin;
  native_creator?: PessoaPin | null;
}
