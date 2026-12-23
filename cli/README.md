# tslkit CLI

Copy three.js TSL components from [tslkit](https://tslkit.vercel.app) into your project, or add your own to the library.

```bash
npx @md_mosabbir/tslkit add windmill            # one component, plus the helpers it needs
npx @md_mosabbir/tslkit add trees grass water   # several
npx @md_mosabbir/tslkit list                    # everything in the library
npx @md_mosabbir/tslkit push ./src/my-tower.ts  # put your own component into tslkit
```

## add

Files land in `src/tslkit/` (or `tslkit/` when there is no `src/`); change it with `--dir`. Existing files are kept unless you pass
`--overwrite`. If `three` is not in your package.json, it is installed with your package manager (`--no-install` skips that).

## push

`push` checks your file the way the library expects it:

- it starts with a `/** ... */` comment saying what the thing is and where it came from,
- it imports only from `three/webgpu`, `three/tsl`, or tslkit files by relative path (`../lib/builder`),
- it exports at least one function or class.

Then it adds the file to `registry/<category>/`, writes its entry in `registry/manifest.ts`, and opens a pull request on
github.com/Md-Mosabbir/tslkit with the GitHub CLI (`gh`). Inside a tslkit checkout it only writes the files, so you can
commit them yourself.

```bash
npx @md_mosabbir/tslkit push ./src/tower.ts --category props --title "Stone tower" --description "A round stone tower with a red roof."
```

Options: `--name` (default: the file name), `--category` (props, nature, fx, characters, items, landmarks, vehicles,
scenes, lib), `--title`, `--description`, `--credit`, `--usage <file>` (a snippet that runs in the site's playground).
