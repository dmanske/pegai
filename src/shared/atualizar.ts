// A extensão mora numa pasta do computador. Quando os arquivos de lá mudam (atualização), o Chrome continua com a
// versão antiga até alguém clicar em Recarregar. Aqui ela compara a versão do disco com a que está rodando e se
// recarrega sozinha. Só ao abrir o Chrome ou o ícone da extensão: recarregar no meio de um download o interromperia.
export async function recarregarSeMudou(): Promise<boolean> {
  try {
    const r = await fetch(chrome.runtime.getURL("manifest.json"), { cache: "no-store" });
    const disco = ((await r.json()) as { version?: string }).version;
    if (!disco || disco === chrome.runtime.getManifest().version) return false;
    chrome.runtime.reload();
    return true;
  } catch { return false; } // a pasta sumiu ou está pela metade: segue como está
}
