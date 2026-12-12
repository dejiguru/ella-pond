#!/bin/bash
set -u
cd "$(dirname "$0")/../.." || exit 1
mkdir -p naming/pond-guard-nigeria/vetting
bash .opencode/skills/product-naming/scripts/check_domains.sh --table -t com,io,app,com.ng deywatch kifigadi deysafe azunche ejaago pondlevel nodiepond lanternpond 2>&1 | tee naming/pond-guard-nigeria/vetting/extensions.txt
