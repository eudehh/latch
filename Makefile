# SBPF v3 is NOT active on devnet/mainnet yet (checked 2026-11-26), but Anchor 1.2
# defaults to it. Always build v0 so the binary is deployable and loads in LiteSVM.
ARCH ?= v0
export NODE_OPTIONS := --max-old-space-size=4096

.PHONY: build test unit lint fmt check secrets setup sdk sdk-install watchtower watchtower-unit

build:
	anchor build --arch $(ARCH)

# Integration tests load target/deploy/veto.so, so they need a fresh build.
test: build
	cargo test -p veto

unit:
	cargo test -p veto --lib

lint: build
	cargo fmt --check
	cargo clippy -p veto --all-targets -- -D warnings

fmt:
	cargo fmt

check: secrets lint test sdk watchtower

secrets:
	scripts/check-secrets.sh --all

# Run once after cloning: enables the secret-blocking pre-commit hook.
setup:
	git config core.hooksPath .githooks
	@echo "pre-commit secret guard enabled"

sdk-install:
	pnpm install

# SDK typecheck + unit + e2e (boots a throwaway local validator with the built program).
sdk: build
	pnpm --filter @veto/sdk check

# Watchtower typecheck + unit + e2e (real validator: live stream, backfill, freeze).
watchtower: build
	pnpm --filter @veto/watchtower check

watchtower-unit:
	pnpm --filter @veto/watchtower test:unit
