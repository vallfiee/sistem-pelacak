const fs = require("node:fs");
const path = require("node:path");

const source = path.join(__dirname, "..", "www", "siren.wav");
const destinationDirectory = path.join(__dirname, "..", "android", "app", "src", "main", "assets");
const destination = path.join(destinationDirectory, "siren.wav");

if (!fs.existsSync(source)) {
  throw new Error(`Missing siren audio asset: ${source}`);
}

if (!fs.existsSync(path.join(__dirname, "..", "android", "app", "src", "main"))) {
  throw new Error("Android platform not found. Run `npx cap add android` first.");
}

fs.mkdirSync(destinationDirectory, { recursive: true });
fs.copyFileSync(source, destination);
console.log(`Copied siren audio asset to ${destination}`);
