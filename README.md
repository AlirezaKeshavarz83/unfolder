# Unfolder

Unfolder is a browser-only origami instruction memorization tool. It lets you build named `n x m` square grids, color every shared segment black, red, or blue, and export the paper as a PNG.

The app has no backend and no required package install. Canvases are saved in the browser with `localStorage`.

## Fishbone

Fishbone is an origami piece by Pouria Mahmoudkhan.

| Folded piece | Unfolder grid |
| --- | --- |
| ![Fishbone origami piece by Pouria Mahmoudkhan](assets/fishbone.png) | ![Fishbone crease grid in Unfolder](assets/fishbone-grid.png) |

## Features

- Shared physical segments for horizontal edges, vertical edges, and both diagonals in every square.
- Brush mode for painting black, red, or blue.
- Cycle mode where left-click advances `black -> red -> blue -> black` and right-click reverses.
- Named canvases with create, duplicate, delete, rename, and per-canvas grid size.
- Per-canvas paper and background colors.
- PNG export of the paper grid.
- Static files that can be deployed directly to GitHub Pages.

## Prerequisites

- A modern browser.
- Python 3 for the local static server scripts.
- Git for version control and GitHub deployment.

## Local Development

```sh
make install
make run
```

Then open <http://localhost:8000>.

You can also open `index.html` directly in a browser, but the local server more closely matches GitHub Pages.

## Useful Commands

```sh
make run          # start a local static server
make check        # run lightweight project checks
make deploy-check # confirm GitHub Pages deployment files exist
make clean        # remove local cache files
```

## Deploying To GitHub Pages

1. Create a new GitHub repository.
2. Add it as the remote:

   ```sh
   git remote add origin git@github.com:YOUR_USER/YOUR_REPO.git
   ```

3. Push the default branch:

   ```sh
   git push -u origin main
   ```

4. In GitHub, open the repository settings and set Pages to deploy from GitHub Actions.
5. Pushes to `main` will run `.github/workflows/pages.yml` and publish the static site.

Because this is a static app, GitHub Pages can serve it without a build step.

## Storage

Canvas data is stored under the browser key:

```text
unfolder:v1
```

Clearing site data for the app will clear saved canvases.
