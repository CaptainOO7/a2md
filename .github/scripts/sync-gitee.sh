#!/usr/bin/env bash
set -euo pipefail
: "${GITEE_SYNC_A2MD_TOKEN:?Missing Gitee repository secret}"
target=https://gitee.com/captainoo7/a2md.git
umask 077
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# Use the authoritative remote at execution time, including for reruns and tag events.
snapshot() {
  git ls-remote "$1" refs/heads/main 'refs/tags/v[0-9]*' | LC_ALL=C sort -k2
}
snapshot origin >"$tmp/source"
git fetch --no-tags origin refs/heads/main 'refs/tags/v*:refs/distribution/tags/v*'
declare -a specs=()
while read -r oid ref; do
  case "$ref" in
    refs/heads/main) main=$oid ;;
    *'^{}') continue ;;
    refs/tags/*)
      test "$(git cat-file -t "$oid")" = tag || { echo "Expected annotated $ref"; exit 1; }
      commit=$(git rev-parse "$oid^{commit}")
      grep -Fxq "$commit"$'\t'"$ref^{}" "$tmp/source"
      ;;
    *) exit 1 ;;
  esac
  specs+=("$oid:$ref")
done <"$tmp/source"
: "${main:?No authoritative main}"
git cat-file -e "$main^{commit}"

snapshot "$target" >"$tmp/before"
while read -r oid ref; do
  if [[ $ref == refs/heads/main ]]; then
    git merge-base --is-ancestor "$oid" "$main" || {
      echo 'Gitee main is unknown or divergent. No push attempted.' >&2
      exit 1
    }
  elif grep -Fqx "$oid"$'\t'"$ref" "$tmp/source"; then
    continue
  elif awk -v name="$ref" '$2 == name { found=1 } END { exit !found }' "$tmp/source"; then
    echo "Conflicting Gitee tag $ref. No push attempted." >&2
    exit 1
  fi
done <"$tmp/before"

# Never store credentials or forward them on redirects.
cat >"$tmp/askpass" <<'ASK'
#!/bin/sh
case "$1" in
  "Username for 'https://gitee.com'"*) printf '%s\n' captainoo7 ;;
  "Password for 'https://captainoo7@gitee.com'"*) printf '%s\n' "$GITEE_SYNC_A2MD_TOKEN" ;;
  *) exit 1 ;;
esac
ASK
chmod 700 "$tmp/askpass"
publish() {
  GIT_TERMINAL_PROMPT=0 GIT_ASKPASS="$tmp/askpass" LC_ALL=C \
    git -c credential.helper= -c http.followRedirects=false -c push.followTags=false \
    push "$@" "$target" "${specs[@]}"
}
if ! publish --atomic 2>"$tmp/error"; then
  if ! grep -Fq 'does not support --atomic push' "$tmp/error"; then
    cat "$tmp/error" >&2
    exit 1
  fi
  echo '::warning::Atomic push unavailable. A failed push may need reconciliation.'
  publish || { echo '::error::Possible partial update. Inspect refs before retrying.'; exit 1; }
fi
snapshot origin >"$tmp/current"
snapshot "$target" >"$tmp/after"
diff -u "$tmp/source" "$tmp/current"
# Gitee-only refs are left untouched. Require every source object and peeled target.
while read -r oid ref; do
  grep -Fqx "$oid"$'\t'"$ref" "$tmp/after" || { echo "Mismatch $ref"; exit 1; }
  echo "Verified $oid $ref"
done <"$tmp/source"
