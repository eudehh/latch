/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/veto.json`.
 */
export type Veto = {
  "address": "CCGR17jqvyJUnk8TnwVVFuZoY8FToc1LpMZ84B3kZfG1",
  "metadata": {
    "name": "veto",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Created with Anchor"
  },
  "instructions": [
    {
      "name": "addTrustedAddress",
      "discriminator": [
        168,
        218,
        223,
        44,
        222,
        28,
        58,
        147
      ],
      "accounts": [
        {
          "name": "owner",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "guardian",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "wallet",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "approveWithdrawal",
      "discriminator": [
        75,
        48,
        146,
        122,
        201,
        158,
        210,
        123
      ],
      "accounts": [
        {
          "name": "guardian",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "relations": [
            "request"
          ]
        },
        {
          "name": "request",
          "writable": true
        }
      ],
      "args": []
    },
    {
      "name": "authorizeWatchtower",
      "discriminator": [
        99,
        74,
        205,
        109,
        112,
        153,
        151,
        40
      ],
      "accounts": [
        {
          "name": "owner",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "guardian",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "watchtower",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "cancelWithdrawal",
      "discriminator": [
        183,
        104,
        181,
        250,
        28,
        128,
        210,
        70
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "relations": [
            "request"
          ]
        },
        {
          "name": "request",
          "writable": true
        },
        {
          "name": "owner",
          "writable": true,
          "relations": [
            "vault"
          ]
        }
      ],
      "args": []
    },
    {
      "name": "createVault",
      "discriminator": [
        29,
        237,
        247,
        208,
        193,
        82,
        54,
        135
      ],
      "accounts": [
        {
          "name": "owner",
          "writable": true,
          "signer": true
        },
        {
          "name": "guardian",
          "docs": [
            "The guardian co-signs creation, proving the key exists and is controlled.",
            "A typo'd guardian in strict mode would otherwise lock funds forever."
          ],
          "signer": true
        },
        {
          "name": "mint",
          "docs": [
            "Only the classic SPL Token program is accepted (see `token_program`), which",
            "rules out Token-2022 extensions (transfer hooks, permanent delegate, ...) in the MVP."
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "owner"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ]
          }
        },
        {
          "name": "vaultTokenAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116,
                  95,
                  116,
                  111,
                  107,
                  101,
                  110,
                  115
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "args",
          "type": {
            "defined": {
              "name": "createVaultArgs"
            }
          }
        }
      ]
    },
    {
      "name": "deposit",
      "discriminator": [
        242,
        35,
        198,
        137,
        82,
        225,
        242,
        182
      ],
      "accounts": [
        {
          "name": "depositor",
          "signer": true
        },
        {
          "name": "vault"
        },
        {
          "name": "vaultTokenAccount",
          "writable": true
        },
        {
          "name": "source",
          "writable": true
        },
        {
          "name": "mint",
          "relations": [
            "vault"
          ]
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "executeWithdrawal",
      "discriminator": [
        113,
        121,
        203,
        232,
        137,
        139,
        248,
        249
      ],
      "accounts": [
        {
          "name": "vault",
          "writable": true,
          "relations": [
            "request"
          ]
        },
        {
          "name": "vaultTokenAccount",
          "writable": true
        },
        {
          "name": "request",
          "writable": true
        },
        {
          "name": "destination",
          "writable": true,
          "relations": [
            "request"
          ]
        },
        {
          "name": "owner",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "mint",
          "relations": [
            "vault"
          ]
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "freeze",
      "discriminator": [
        255,
        91,
        207,
        84,
        251,
        194,
        254,
        63
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true
        },
        {
          "name": "vault",
          "writable": true
        }
      ],
      "args": []
    },
    {
      "name": "freezeAll",
      "discriminator": [
        187,
        113,
        158,
        131,
        118,
        61,
        214,
        69
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true
        }
      ],
      "args": []
    },
    {
      "name": "removeTrustedAddress",
      "discriminator": [
        32,
        224,
        85,
        76,
        128,
        149,
        130,
        181
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true
        },
        {
          "name": "vault",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "wallet",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "requestWithdrawal",
      "discriminator": [
        251,
        85,
        121,
        205,
        56,
        201,
        12,
        177
      ],
      "accounts": [
        {
          "name": "owner",
          "writable": true,
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true
        },
        {
          "name": "vaultTokenAccount"
        },
        {
          "name": "destination"
        },
        {
          "name": "request",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  114,
                  101,
                  113,
                  117,
                  101,
                  115,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "vault.nextRequestNonce",
                "account": "vault"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "rescue",
      "discriminator": [
        42,
        111,
        16,
        88,
        147,
        101,
        209,
        62
      ],
      "accounts": [
        {
          "name": "guardian",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault"
        },
        {
          "name": "vaultTokenAccount",
          "writable": true
        },
        {
          "name": "safeDestination",
          "writable": true
        },
        {
          "name": "mint",
          "relations": [
            "vault"
          ]
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "revokeWatchtower",
      "discriminator": [
        255,
        83,
        249,
        4,
        3,
        89,
        156,
        39
      ],
      "accounts": [
        {
          "name": "guardian",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true
        }
      ],
      "args": []
    },
    {
      "name": "rotateGuardian",
      "discriminator": [
        71,
        22,
        223,
        22,
        230,
        118,
        101,
        114
      ],
      "accounts": [
        {
          "name": "owner",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "guardian",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "newGuardian",
          "signer": true
        },
        {
          "name": "vault",
          "writable": true
        }
      ],
      "args": []
    },
    {
      "name": "tightenPolicy",
      "discriminator": [
        163,
        53,
        51,
        242,
        144,
        123,
        81,
        79
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true
        },
        {
          "name": "vault",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "newPolicy",
          "type": {
            "defined": {
              "name": "policy"
            }
          }
        }
      ]
    },
    {
      "name": "unfreeze",
      "discriminator": [
        133,
        160,
        68,
        253,
        80,
        232,
        218,
        247
      ],
      "accounts": [
        {
          "name": "guardian",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "revokeWatchtower",
          "type": "bool"
        }
      ]
    },
    {
      "name": "updatePolicy",
      "discriminator": [
        212,
        245,
        246,
        7,
        163,
        151,
        18,
        57
      ],
      "accounts": [
        {
          "name": "owner",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "guardian",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true
        }
      ],
      "args": [
        {
          "name": "newPolicy",
          "type": {
            "defined": {
              "name": "policy"
            }
          }
        }
      ]
    },
    {
      "name": "withdrawTrusted",
      "discriminator": [
        238,
        95,
        27,
        239,
        253,
        148,
        245,
        134
      ],
      "accounts": [
        {
          "name": "owner",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true
        },
        {
          "name": "vaultTokenAccount",
          "writable": true
        },
        {
          "name": "destination",
          "docs": [
            "Verified by its on-chain mint and authority, not by a client-supplied address."
          ],
          "writable": true
        },
        {
          "name": "mint",
          "relations": [
            "vault"
          ]
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "vault",
      "discriminator": [
        211,
        8,
        232,
        43,
        2,
        152,
        117,
        119
      ]
    },
    {
      "name": "withdrawalRequest",
      "discriminator": [
        242,
        88,
        147,
        173,
        182,
        62,
        229,
        193
      ]
    }
  ],
  "events": [
    {
      "name": "deposited",
      "discriminator": [
        111,
        141,
        26,
        45,
        161,
        35,
        100,
        57
      ]
    },
    {
      "name": "guardianRotated",
      "discriminator": [
        88,
        59,
        91,
        25,
        217,
        5,
        140,
        117
      ]
    },
    {
      "name": "policyUpdated",
      "discriminator": [
        225,
        112,
        112,
        67,
        95,
        236,
        245,
        161
      ]
    },
    {
      "name": "rescued",
      "discriminator": [
        121,
        161,
        19,
        44,
        228,
        240,
        254,
        193
      ]
    },
    {
      "name": "trustedAddressAdded",
      "discriminator": [
        176,
        104,
        157,
        122,
        101,
        57,
        28,
        255
      ]
    },
    {
      "name": "trustedAddressRemoved",
      "discriminator": [
        130,
        236,
        77,
        22,
        99,
        104,
        92,
        44
      ]
    },
    {
      "name": "trustedWithdrawal",
      "discriminator": [
        157,
        234,
        53,
        141,
        155,
        47,
        74,
        33
      ]
    },
    {
      "name": "vaultCreated",
      "discriminator": [
        117,
        25,
        120,
        254,
        75,
        236,
        78,
        115
      ]
    },
    {
      "name": "vaultFrozen",
      "discriminator": [
        13,
        199,
        172,
        111,
        88,
        10,
        151,
        247
      ]
    },
    {
      "name": "vaultUnfrozen",
      "discriminator": [
        128,
        194,
        79,
        155,
        85,
        31,
        226,
        170
      ]
    },
    {
      "name": "watchtowerAuthorized",
      "discriminator": [
        245,
        74,
        241,
        108,
        160,
        207,
        184,
        240
      ]
    },
    {
      "name": "watchtowerRevoked",
      "discriminator": [
        4,
        16,
        146,
        74,
        87,
        144,
        112,
        222
      ]
    },
    {
      "name": "withdrawalApproved",
      "discriminator": [
        118,
        139,
        166,
        230,
        81,
        241,
        215,
        154
      ]
    },
    {
      "name": "withdrawalCanceled",
      "discriminator": [
        233,
        225,
        55,
        173,
        87,
        131,
        140,
        42
      ]
    },
    {
      "name": "withdrawalExecuted",
      "discriminator": [
        37,
        78,
        199,
        192,
        51,
        68,
        173,
        162
      ]
    },
    {
      "name": "withdrawalRequested",
      "discriminator": [
        75,
        207,
        21,
        12,
        160,
        102,
        150,
        55
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "unauthorized",
      "msg": "Signer is not authorized for this action"
    },
    {
      "code": 6001,
      "name": "guardianIsOwner",
      "msg": "Guardian must be a different key from the owner"
    },
    {
      "code": 6002,
      "name": "vaultFrozen",
      "msg": "Vault is frozen"
    },
    {
      "code": 6003,
      "name": "vaultNotFrozen",
      "msg": "Vault is not frozen"
    },
    {
      "code": 6004,
      "name": "invalidDelay",
      "msg": "Delay is outside the allowed range"
    },
    {
      "code": 6005,
      "name": "invalidSafeAddress",
      "msg": "Safe address must be set"
    },
    {
      "code": 6006,
      "name": "tooManyTrustedAddresses",
      "msg": "Too many trusted addresses"
    },
    {
      "code": 6007,
      "name": "duplicateTrustedAddress",
      "msg": "Trusted address is already registered"
    },
    {
      "code": 6008,
      "name": "trustedAddressNotFound",
      "msg": "Trusted address is not registered"
    },
    {
      "code": 6009,
      "name": "policyRelaxation",
      "msg": "This change relaxes the policy and requires both owner and guardian"
    },
    {
      "code": 6010,
      "name": "noPolicyChange",
      "msg": "The update does not change anything"
    },
    {
      "code": 6011,
      "name": "zeroAmount",
      "msg": "Amount must be greater than zero"
    },
    {
      "code": 6012,
      "name": "untrustedDestination",
      "msg": "Destination is not a trusted address"
    },
    {
      "code": 6013,
      "name": "mintMismatch",
      "msg": "Destination token account has the wrong mint"
    },
    {
      "code": 6014,
      "name": "spendingLimitExceeded",
      "msg": "Withdrawal exceeds the instant spending limit"
    },
    {
      "code": 6015,
      "name": "insufficientAvailableBalance",
      "msg": "Amount exceeds the vault's uncommitted balance"
    },
    {
      "code": 6016,
      "name": "requestNotPending",
      "msg": "Withdrawal request is not pending"
    },
    {
      "code": 6017,
      "name": "requestStale",
      "msg": "Withdrawal request was invalidated by a policy change or freeze"
    },
    {
      "code": 6018,
      "name": "timelockActive",
      "msg": "Withdrawal timelock has not elapsed"
    },
    {
      "code": 6019,
      "name": "approvalRequired",
      "msg": "Strict mode requires guardian approval of this request"
    },
    {
      "code": 6020,
      "name": "approvalNotRequired",
      "msg": "Approval is only used in strict mode"
    },
    {
      "code": 6021,
      "name": "destinationMismatch",
      "msg": "Destination does not match the request"
    },
    {
      "code": 6022,
      "name": "overflow",
      "msg": "Arithmetic overflow"
    },
    {
      "code": 6023,
      "name": "ownerCannotBeTrusted",
      "msg": "The owner's own address cannot be a trusted destination"
    }
  ],
  "types": [
    {
      "name": "createVaultArgs",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "policy",
            "type": {
              "defined": {
                "name": "policy"
              }
            }
          },
          {
            "name": "trusted",
            "type": {
              "vec": "pubkey"
            }
          }
        ]
      }
    },
    {
      "name": "deposited",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "from",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "guardianRotated",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "oldGuardian",
            "type": "pubkey"
          },
          {
            "name": "newGuardian",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "policy",
      "docs": [
        "The withdrawal policy of a vault."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "safeAddress",
            "docs": [
              "Wallet that owns the token account rescued funds go to. Only the guardian can rescue, and only here."
            ],
            "type": "pubkey"
          },
          {
            "name": "dailyLimit",
            "docs": [
              "Max cumulative amount (base units) of instant trusted withdrawals per spending window."
            ],
            "type": "u64"
          },
          {
            "name": "delaySeconds",
            "docs": [
              "Minimum time between `request_withdrawal` and `execute_withdrawal`."
            ],
            "type": "i64"
          },
          {
            "name": "mode",
            "type": {
              "defined": {
                "name": "securityMode"
              }
            }
          }
        ]
      }
    },
    {
      "name": "policyUpdated",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "old",
            "type": {
              "defined": {
                "name": "policy"
              }
            }
          },
          {
            "name": "new",
            "type": {
              "defined": {
                "name": "policy"
              }
            }
          },
          {
            "name": "updatedBy",
            "type": "pubkey"
          },
          {
            "name": "policyVersion",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "requestStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "pending"
          },
          {
            "name": "approved"
          }
        ]
      }
    },
    {
      "name": "rescued",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "destination",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "securityMode",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "standard"
          },
          {
            "name": "strict"
          }
        ]
      }
    },
    {
      "name": "spendingWindow",
      "docs": [
        "Fixed spending window for cumulative instant-withdrawal limits."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "startedAt",
            "type": "i64"
          },
          {
            "name": "spent",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "trustedAddressAdded",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "wallet",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "trustedAddressRemoved",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "wallet",
            "type": "pubkey"
          },
          {
            "name": "removedBy",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "trustedWithdrawal",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "destination",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "windowSpent",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "vault",
      "docs": [
        "A protected vault for a single mint. Seeds: `[VAULT_SEED, owner, mint]`.",
        "",
        "Scalability: every vault is an independent account with no shared global state,",
        "so the Solana runtime can process instructions on different vaults in parallel."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "guardian",
            "type": "pubkey"
          },
          {
            "name": "watchtower",
            "docs": [
              "Optional restricted key that may only freeze and cancel (opt-in by owner + guardian)."
            ],
            "type": {
              "option": "pubkey"
            }
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "tokenAccount",
            "docs": [
              "PDA token account holding the funds; its authority is this vault PDA."
            ],
            "type": "pubkey"
          },
          {
            "name": "policy",
            "type": {
              "defined": {
                "name": "policy"
              }
            }
          },
          {
            "name": "trusted",
            "docs": [
              "Wallets (token-account authorities) eligible for instant withdrawals."
            ],
            "type": {
              "vec": "pubkey"
            }
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "vaultStatus"
              }
            }
          },
          {
            "name": "policyVersion",
            "docs": [
              "Bumped by every freeze, unfreeze, and security-relevant change. Pending",
              "requests carry the version they were created under; a mismatch kills them."
            ],
            "type": "u64"
          },
          {
            "name": "window",
            "type": {
              "defined": {
                "name": "spendingWindow"
              }
            }
          },
          {
            "name": "outstanding",
            "docs": [
              "Sum of amounts in live (current-version) pending requests. Prevents",
              "requesting more than the vault holds across concurrent requests."
            ],
            "type": "u64"
          },
          {
            "name": "nextRequestNonce",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "tokenAccountBump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "vaultCreated",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "owner",
            "type": "pubkey"
          },
          {
            "name": "guardian",
            "type": "pubkey"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "policy",
            "type": {
              "defined": {
                "name": "policy"
              }
            }
          },
          {
            "name": "trusted",
            "type": {
              "vec": "pubkey"
            }
          }
        ]
      }
    },
    {
      "name": "vaultFrozen",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "frozenBy",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "vaultStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "active"
          },
          {
            "name": "frozen"
          }
        ]
      }
    },
    {
      "name": "vaultUnfrozen",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "watchtowerRevoked",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "watchtowerAuthorized",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "watchtower",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "watchtowerRevoked",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "watchtower",
            "type": "pubkey"
          },
          {
            "name": "revokedBy",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "withdrawalApproved",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "request",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "withdrawalCanceled",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "request",
            "type": "pubkey"
          },
          {
            "name": "canceledBy",
            "type": "pubkey"
          },
          {
            "name": "wasStale",
            "docs": [
              "True if the request was already dead (cleanup of a stale request)."
            ],
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "withdrawalExecuted",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "request",
            "type": "pubkey"
          },
          {
            "name": "destination",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "withdrawalRequest",
      "docs": [
        "A delayed withdrawal. Every field is fixed at creation — nothing can redirect it.",
        "The account is closed when executed or canceled, so it can't be replayed;",
        "the per-vault nonce means its PDA address is never reused either."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "nonce",
            "type": "u64"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "destination",
            "docs": [
              "Destination token account."
            ],
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "policyVersion",
            "docs": [
              "The vault's policy version at creation. If the vault's version moves",
              "(freeze, policy change), this request is dead forever."
            ],
            "type": "u64"
          },
          {
            "name": "requestedAt",
            "type": "i64"
          },
          {
            "name": "executableAt",
            "type": "i64"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "requestStatus"
              }
            }
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "withdrawalRequested",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "request",
            "type": "pubkey"
          },
          {
            "name": "nonce",
            "type": "u64"
          },
          {
            "name": "destination",
            "type": "pubkey"
          },
          {
            "name": "destinationOwner",
            "type": "pubkey"
          },
          {
            "name": "destinationTrusted",
            "type": "bool"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "executableAt",
            "type": "i64"
          },
          {
            "name": "policyVersion",
            "type": "u64"
          }
        ]
      }
    }
  ],
  "constants": [
    {
      "name": "maxDelaySeconds",
      "docs": [
        "Ceiling for the withdrawal timelock, so a typo cannot lock funds for years."
      ],
      "type": "i64",
      "value": "2592000"
    },
    {
      "name": "maxTrustedAddresses",
      "docs": [
        "Maximum number of trusted (whitelisted) destinations per vault.",
        "Bounded so vault account size is fixed and every instruction is O(1) in compute."
      ],
      "type": "u32",
      "value": "10"
    },
    {
      "name": "minDelaySeconds",
      "docs": [
        "Floor for the withdrawal timelock. Enforced on-chain; nothing off-chain can shorten it."
      ],
      "type": "i64",
      "value": "3600"
    },
    {
      "name": "requestSeed",
      "docs": [
        "PDA seed for a withdrawal request: `[REQUEST_SEED, vault, nonce_le_bytes]`."
      ],
      "type": "bytes",
      "value": "[114, 101, 113, 117, 101, 115, 116]"
    },
    {
      "name": "spendingWindowSeconds",
      "docs": [
        "Length of the cumulative spending window for instant (trusted) withdrawals."
      ],
      "type": "i64",
      "value": "86400"
    },
    {
      "name": "vaultSeed",
      "docs": [
        "PDA seed for a vault: `[VAULT_SEED, owner, mint]`."
      ],
      "type": "bytes",
      "value": "[118, 97, 117, 108, 116]"
    },
    {
      "name": "vaultTokensSeed",
      "docs": [
        "PDA seed for the vault's token account: `[VAULT_TOKENS_SEED, vault]`."
      ],
      "type": "bytes",
      "value": "[118, 97, 117, 108, 116, 95, 116, 111, 107, 101, 110, 115]"
    }
  ]
};
