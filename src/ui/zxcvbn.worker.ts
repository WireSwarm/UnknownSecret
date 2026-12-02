// Rôle : Web Worker de zxcvbn : analyse un mot de passe hors du fil principal (le paquet zxcvbn pèse lourd, il ne doit ni figer l'interface ni entrer dans le paquet principal).
// Contrainte : protocole `{ id, password }` vers `{ id, result }` ; l'id permet de relier la réponse à la demande même si plusieurs partent à la suite.
import zxcvbn from "zxcvbn";

self.onmessage = (event: MessageEvent<{ id: number; password: string }>) => {
  const { id, password } = event.data;
  self.postMessage({ id, result: password ? zxcvbn(password) : null });
};
