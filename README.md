<p align="center">
  <a href="https://github.com/rfoo1250">
    <img src="https://readme-typing-svg.demolab.com?font=Press+Start+2P&size=16&pause=1200&color=58A6FF&center=true&vCenter=true&width=700&height=80&lines=Hi%2C+I'm+Rui+Heng+Foo+%F0%9F%91%8B;Software+Engineer+%7C+Developer;MS+CS+%40+Arizona+State+University" alt="Typing SVG" />
  </a>
</p>

Master's graduate in Computer Science at **Arizona State University**, with experience in full-stack development and applied ML research. I've shipped real projects, contributed to peer-reviewed work (CIKM 2025), and TAed core CS courses. I like building things that work... sometimes things for laughs.

---

### Local development

Install Node.js and npm, then run the setup script from the repository root:

```sh
./scripts/setup.sh    # macOS / Linux / Git Bash
```

```bat
scripts\setup.bat
```

To update frontend and backend dependencies within their `package.json` version ranges and recompile Sass:

```sh
./scripts/update.sh   # macOS / Linux / Git Bash
```

```bat
scripts\update.bat
```

Header, Hobbies, and Journey previews use generated WebP images with original-image fallbacks. Originals are preserved. After adding or replacing images, regenerate them with:

```sh
npm --prefix frontend run generate:images
```

The generator reads image paths from both Journey JSON files and the Hobbies list in `frontend/scripts/generate-images.cjs`. It creates 480px/960px previews (maximum height 640px) and larger detail images (within 1600×1200px), preserving proportions and never enlarging small originals. Generated assets and their manifest live in `frontend/assets/generated/`; commit these alongside the source changes. Journey modals request detail images only when opened. To change Hobbies images, update both the HTML fallback and the generator's Hobbies list and `data-image-preview` path.

Updates can change both lockfiles and generated CSS. Review the changes and test the site before committing. These scripts do not deploy the site or Worker. See [the development guide](docs/how_to_dev.md) for local server and Worker configuration.

Run the accessibility markup and interaction checks with `node frontend/scripts/check-accessibility.cjs`. Browser and screen-reader checks are listed in [the development guide](docs/how_to_dev.md#accessibility-checks).

---

### Interests

- Applied machine learning & data mining
- Full-stack web development
- Systems & backend engineering
- Research-to-product work

---

### Skills

<br>
<p align="center">
  <img src="https://skillicons.dev/icons?i=py,java,js,ts,html,css,react,nodejs,flask,git,linux,postgres" />
</p>

---

### What I'm Looking For

New grad roles in **software engineering**, **backend/full-stack development**, or **ML engineering**. I work well in research-adjacent teams and care about shipping consistent, reliable, maintainable code.

---

<p align="center">
  <a href="https://rfoo1250.github.io/rfoo1250/?version=pro">
    <img src="https://img.shields.io/badge/Portfolio-111827?style=for-the-badge&logo=githubpages&logoColor=white" alt="Portfolio" />
  </a>
  <a href="https://www.linkedin.com/in/rui-heng-foo/">
    <img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" />
  </a>
  <a href="https://scholar.google.com/citations?user=5wa2slsAAAAJ&hl=en">
    <img src="https://img.shields.io/badge/Google_Scholar-4285F4?style=for-the-badge&logo=googlescholar&logoColor=white" alt="Google Scholar" />
  </a>
</p>
