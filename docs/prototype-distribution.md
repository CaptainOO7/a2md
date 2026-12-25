# Prototype distribution

[Public demo](https://captainoo7.github.io/a2md/) · [GitHub source](https://github.com/CaptainOO7/a2md) · [Gitee mirror](https://gitee.com/captainoo7/a2md)

## Published prototype

[Deploy pinned prototype](https://github.com/CaptainOO7/a2md/actions/workflows/deploy-pages.yml) uses GitHub Pages in Actions mode. A push to main changing the deployment workflow or a manual run on the default branch packages only `web/` from `v0.9.0-ui-prototype`. The workflow checks the tag against `97f8692373cb1e001d10f4d57698067f5354fa81`, verifies 18 files and rejects symlinks. Later application changes do not trigger deployment. A future change to the pin requires explicit review.

The read-only package job uses official checkout and upload-pages-artifact actions without a build. Only the deployment job has Pages write and OIDC token permissions. It runs in the github-pages environment. See [GitHub's custom workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

This public, unauthenticated demo retains the V0.8.0 frontend implementation. Use synthetic examples. Document processing, verification and one-way Markdown delivery are simulations. Browser-local records and historical snapshots are subject to storage limits and clearing. Original binary files are excluded. The GitHub Pages origin has separate storage from localhost. Other projects under the same `captainoo7.github.io` origin can share origin storage, so the path is not a security boundary. Browser profiles also remain independent. Exported JSON is readable and restore replaces the local workspace.

## One-way repository distribution

GitHub is authoritative. Use the [Gitee copy](https://gitee.com/captainoo7/a2md) for cloning and pulling only. Submit changes on GitHub. No reverse synchronization, deletion, feature refs or PR refs are part of the workflow.

[Sync main and releases to Gitee](https://github.com/CaptainOO7/a2md/actions/workflows/sync-gitee.yml) runs on pushes to main, version-tag pushes (`v` followed by a digit), manual dispatch from main and daily at 03:23 UTC. Scheduled execution can be delayed. A single concurrency group lets the running job finish. Reconciliation reads current GitHub refs, so a newer pending job can cover superseded events. Use annotated version tags.

The full checkout uses main even for a tag event. The script snapshots authoritative refs again, fetches current objects, checks ancestry and annotated tag identities, then pushes only explicit main and version-tag refspecs. It requests an atomic push first. Only an explicit unsupported-atomic response permits an ordinary non-forcing push. A partial failure needs inspection and another reconciliation. Verification compares the original and current GitHub refs, then checks every intended object and peeled target on Gitee. A concurrent source change causes the check to fail safely. Destination-only refs are left alone.

### Operations

- **Manual run.** Open the sync workflow, select **Run workflow**, choose **main** and run it. Alternatively use `gh workflow run sync-gitee.yml --ref main` from the GitHub checkout. Inspect the run log for the verified main, tag objects and peeled commits.
- **Rotation.** Issue a replacement personal access token with repository write permission for `captainoo7`. Update the `GITEE_SYNC_A2MD_TOKEN` repository secret under Settings → Secrets and variables → Actions or use `gh secret set GITEE_SYNC_A2MD_TOKEN` with protected stdin. Update the authorized local source separately if required. Verify a manual run before revoking the old token. Never put values in URLs, workflow files, shell history or logs. The temporary askpass script contains only an environment lookup.
- **Conflict.** Stop on a divergent main, changed tag, missing permission or verification mismatch. Compare both repositories and preserve any unexpected work. Obtain explicit owner approval for any repair beyond ordinary fast-forward reconciliation. Never replace tags or force updates. If only the network, source freshness or credentials changed, correct that cause and run again.
- **Office access.** Office DNS, proxies or egress controls may restrict GitHub, Actions or Pages independently. A successful clone from Gitee does not prove access to Pages. If Pages is unavailable, serve the pinned release locally from an accessible clone using the [README instructions](../README.md#run-locally). Check hosted runner connectivity separately. No office-wide connectivity guarantee is implied.

## Verification

Compare main, annotated tag objects and peeled targets from both repositories. Check the Gitee default branch separately.

```sh
git ls-remote https://github.com/CaptainOO7/a2md.git refs/heads/main 'refs/tags/v[0-9]*'
git ls-remote https://gitee.com/captainoo7/a2md.git refs/heads/main 'refs/tags/v[0-9]*'
git ls-remote --symref https://gitee.com/captainoo7/a2md.git HEAD
```

From the GitHub checkout with the release tag available, compare every deployed asset with the pinned release. Run the smoke scenario in disposable browser profiles. Without `A2MD_PAGES=1` this suite uses the local preview.

```bash
set -eo pipefail
git ls-tree -r --name-only v0.9.0-ui-prototype web | while read -r file; do
  curl -fsS "https://captainoo7.github.io/a2md/${file#web/}" | cmp - <(git show "v0.9.0-ui-prototype:$file")
done
A2MD_PAGES=1 A2MD_BROWSER=chrome node tests/browser.cjs hosted
A2MD_PAGES=1 A2MD_BROWSER=edge node tests/browser.cjs hosted
```

The smoke test checks the project path, title, dependency URLs, sample conversion, source mapping, manual decisions, approval, simulated delivery, library, actual JSON download, replacement and reloaded state. Its file input uses CDP. Screenshots go to the printed disposable run directory. No real account, user file or production provider is needed.
