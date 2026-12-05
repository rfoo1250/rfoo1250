const path = require('node:path');
const sharp = require('sharp');

const assets = path.join(__dirname, '../assets');
sharp(path.join(assets, 'jpeg/headshot_main.jpg'))
  .rotate()
  .resize(150, 150, { fit: 'cover', position: 'centre' })
  .webp({ quality: 80 })
  .toFile(path.join(assets, 'jpeg/headshot_header.webp'))
  .then(({ size }) => console.log(`Generated 150×150 header thumbnail (${size} bytes)`))
  .catch((error) => { console.error(error); process.exitCode = 1; });
