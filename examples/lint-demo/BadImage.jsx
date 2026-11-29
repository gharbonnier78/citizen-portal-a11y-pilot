// Demonstration file for the lint layer (npm run demo:lint).
// These defects are visible as soon as the code is written, without a browser:
// accessibility rules (jsx-a11y) and hard-coded text (formatjs).
export default function BadImage() {
  return (
    <div>
      <img src="/photo.jpg" />
      <div onClick={() => {}}>Click here</div>
      <a href="#">Read more</a>
    </div>
  );
}
