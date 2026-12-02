// Rôle : télécharge un texte comme fichier (lien temporaire sur un Blob), comme l'export d'origine.
// Contrainte : navigateur seulement ; le lien est ajouté puis retiré du DOM et l'URL révoquée.
export function downloadText(filename: string, text: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
