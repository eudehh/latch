#!/usr/bin/env bash
# Blocks commits that contain key material or tokens.
# Usage: scripts/check-secrets.sh            -> checks staged files (pre-commit)
#        scripts/check-secrets.sh --all      -> checks every tracked + untracked, non-ignored file
set -euo pipefail

if [[ "${1:-}" == "--all" ]]; then
  files=$( { git ls-files; git ls-files --others --exclude-standard; } | sort -u)
else
  files=$(git diff --cached --name-only --diff-filter=ACMR)
fi
[[ -z "$files" ]] && exit 0

fail=0
report() { echo "  ✗ $1: $2" >&2; fail=1; }

# 1) Forbidden file names (keypairs, wallets, env files, private keys).
name_re='(keypair[^/]*\.json|(^|/)id\.json|(^|/)wallet[^/]*\.json|\.pem$|\.key$|(^|/)\.env($|\.)|(^|/)target/)'
while IFS= read -r f; do
  [[ "$f" == *.env.example ]] && continue
  if [[ "$f" =~ $name_re ]]; then report "$f" "forbidden file name"; fi
done <<< "$files"

# 2) Forbidden content.
patterns=(
  '\[ *([0-9]{1,3} *, *){63}[0-9]{1,3} *\]'   # Solana keypair JSON (64-byte array)
  '[1-9A-HJ-NP-Za-km-z]{86,88}'                # base58-encoded 64-byte secret key
  '-----BEGIN [A-Z ]*PRIVATE KEY-----'
  'ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}'
  'sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{32,}'
  'AKIA[0-9A-Z]{16}'
  'xox[baprs]-[A-Za-z0-9-]{10,}'
  '(api[_-]?key|secret|token)["'"'"' ]*[:=] *["'"'"'][A-Za-z0-9_\-]{20,}["'"'"']'
)
while IFS= read -r f; do
  [[ -f "$f" ]] || continue
  [[ "$f" == "scripts/check-secrets.sh" ]] && continue
  [[ "$f" == *.lock || "$f" == *lock.yaml || "$f" == *lock.json ]] && continue
  for p in "${patterns[@]}"; do
    if grep -qE -- "$p" "$f" 2>/dev/null; then report "$f" "matches secret pattern /$p/"; fi
  done
done <<< "$files"

if [[ $fail -ne 0 ]]; then
  echo "🔒 check-secrets: commit blocked. Remove the secret (and rotate it if it was ever pushed)." >&2
  exit 1
fi
echo "🔒 check-secrets: clean"
