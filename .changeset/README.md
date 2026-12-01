# Changesets

Every change to a publishable package (`packages/*`) ships with a changeset that describes it for consumers.

```bash
npm run changeset
```

Pick the affected packages, the bump (`patch`, `minor`, `major`) and write a one-line summary in the imperative mood.
All public packages share one version (`fixed` group in `config.json`): a release moves every package to the same
version and creates one GitHub Release, `cosmos-ui@v<version>`.
See `.github/skills/add-changeset/SKILL.md`.
