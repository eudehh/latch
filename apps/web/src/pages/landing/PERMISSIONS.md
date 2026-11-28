# Permission evidence

These are source-verified capabilities for distinct owner, guardian and authorized
watchtower keys. This is a review of the checked-in program and SDK, not a claim
about a deployed binary. Owner and guardian must differ at creation
([create_vault.rs:51](../../../../../programs/veto/src/instructions/lifecycle/create_vault.rs:51))
and rotation ([rotate_guardian.rs:25](../../../../../programs/veto/src/instructions/admin/rotate_guardian.rs:25)).
Watchtower authorization does not enforce key distinctness; reusing an owner or
guardian key also gives that key its other role's capabilities
([authorize_watchtower.rs:22](../../../../../programs/veto/src/instructions/admin/authorize_watchtower.rs:22)).

| Column | Owner key | Guardian key | Watchtower key | Program and SDK evidence |
| --- | --- | --- | --- | --- |
| Withdraw anywhere | ✓ After timelock; strict mode also needs guardian approval | ✕ Cannot initiate | ✕ Cannot initiate | `RequestWithdrawal.owner: Signer` and `has_one = owner` ([request_withdrawal.rs:16](../../../../../programs/veto/src/instructions/withdrawal/request_withdrawal.rs:16)); `open_request` fixes the delay ([vault.rs:185](../../../../../programs/veto/src/state/vault.rs:185)); execution requires active/current/executable state and a pinned destination ([execute_withdrawal.rs:22](../../../../../programs/veto/src/instructions/withdrawal/execute_withdrawal.rs:22), [line 47](../../../../../programs/veto/src/instructions/withdrawal/execute_withdrawal.rs:47)); `require_executable` enforces timelock and strict approval ([withdrawal_request.rs:55](../../../../../programs/veto/src/state/withdrawal_request.rs:55)). SDK: [requestWithdrawal:104](../../../../../sdk/src/client.ts:104), [executeWithdrawal:120](../../../../../sdk/src/client.ts:120). |
| Freeze | ✓ Yes | ✓ Yes | ✓ If authorized | `Freeze.authority: Signer` ([freeze.rs:8](../../../../../programs/veto/src/instructions/emergency/freeze.rs:8)) plus `can_defend` ([freeze.rs:17](../../../../../programs/veto/src/instructions/emergency/freeze.rs:17)) accepts owner, guardian or the registered watchtower ([vault.rs:62](../../../../../programs/veto/src/state/vault.rs:62)). SDK: [freeze:143](../../../../../sdk/src/client.ts:143), builder [instructions.ts:190](../../../../../sdk/src/instructions.ts:190). |
| Unfreeze | ✕ No | ✓ Yes | ✕ No | `guardian: Signer` and `has_one = guardian` ([unfreeze.rs:9](../../../../../programs/veto/src/instructions/emergency/unfreeze.rs:9)); vault must be frozen ([vault.rs:102](../../../../../programs/veto/src/state/vault.rs:102)). SDK: [unfreeze:163](../../../../../sdk/src/client.ts:163), builder [instructions.ts:209](../../../../../sdk/src/instructions.ts:209). |
| Rescue to safe address | ✕ No | ✓ Frozen vault only | ✕ No | Guardian signer/relationship ([rescue.rs:10](../../../../../programs/veto/src/instructions/emergency/rescue.rs:10)); destination owner equals `policy.safe_address`, mint matches ([rescue.rs:18](../../../../../programs/veto/src/instructions/emergency/rescue.rs:18)); requires frozen vault and nonzero funds ([rescue.rs:31](../../../../../programs/veto/src/instructions/emergency/rescue.rs:31)). SDK: [rescue:167](../../../../../sdk/src/client.ts:167), builder [instructions.ts:216](../../../../../sdk/src/instructions.ts:216). |
| Change rules alone | ✓ Tighten only | ✓ Tighten only | ✕ No | `TightenPolicy.authority: Signer`, owner-or-guardian check and rejection of relaxation ([tighten_policy.rs:12](../../../../../programs/veto/src/instructions/admin/tighten_policy.rs:12), [line 21](../../../../../programs/veto/src/instructions/admin/tighten_policy.rs:21)); safe-address change is always a relaxation ([policy.rs:53](../../../../../programs/veto/src/state/policy.rs:53)); general updates require both signers and `has_one` constraints ([update_policy.rs:12](../../../../../programs/veto/src/instructions/admin/update_policy.rs:12)). Removing trust accepts either key ([remove_trusted_address.rs:17](../../../../../programs/veto/src/instructions/admin/remove_trusted_address.rs:17)); adding trust requires both ([add_trusted_address.rs:8](../../../../../programs/veto/src/instructions/admin/add_trusted_address.rs:8)). SDK builders: [tightenPolicy:159](../../../../../sdk/src/instructions.ts:159), [updatePolicy:152](../../../../../sdk/src/instructions.ts:152), [removeTrustedAddress:145](../../../../../sdk/src/instructions.ts:145), [addTrustedAddress:138](../../../../../sdk/src/instructions.ts:138). |

“Cannot initiate” is deliberate: execution is permissionless for an already
eligible request, including execution by a guardian or watchtower fee payer. It
cannot redirect the destination ([execute_withdrawal.rs:11](../../../../../programs/veto/src/instructions/withdrawal/execute_withdrawal.rs:11)).
Trusted instant withdrawals still require the owner, an allowlisted destination
and the cumulative limit ([withdraw_trusted.rs:12](../../../../../programs/veto/src/instructions/withdrawal/withdraw_trusted.rs:12),
[line 29](../../../../../programs/veto/src/instructions/withdrawal/withdraw_trusted.rs:29),
[vault.rs:177](../../../../../programs/veto/src/state/vault.rs:177)).

“Rules” in this table means withdrawal policy and trusted destinations. Guardian
can separately revoke the watchtower ([revoke_watchtower.rs:13](../../../../../programs/veto/src/instructions/admin/revoke_watchtower.rs:13)).
Standard mode provides an intervention window, not an indefinite veto: an
uncanceled request may execute after the delay without guardian approval
([policy.rs:9](../../../../../programs/veto/src/state/policy.rs:9)).

The three-line SDK example uses the real exported `Veto` class
([sdk/src/index.ts:1](../../../../../sdk/src/index.ts:1)), its connection constructor
([client.ts:30](../../../../../sdk/src/client.ts:30)) and `freeze(PublicKey,
TransactionSigner)` ([client.ts:143](../../../../../sdk/src/client.ts:143)). Connection,
vault address and guardian signer are caller-provided variables, not sample keys.
