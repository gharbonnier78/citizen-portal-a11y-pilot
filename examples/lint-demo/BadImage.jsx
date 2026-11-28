// Fichier de démonstration de la couche lint (npm run demo:lint).
// Ces défauts sont visibles dès l'écriture du code, sans navigateur.
export default function BadImage() {
  return (
    <div>
      <img src="/photo.jpg" />
      <div onClick={() => {}}>Cliquer ici</div>
      <a href="#">En savoir plus</a>
    </div>
  );
}
