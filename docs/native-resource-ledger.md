# Native resource transactions

runtime/resource_ledger.gd is a main-thread bounded integer ledger for authoritative resources. Define owner/resource accounts with balances and limits, submit signed transaction legs, optionally check a revision, and commit all or none. By default every resource must conserve quantity; explicit allow_external is reserved for trusted production/consumption. Multiple legs for an account aggregate. No implicit conversion, unit definition, ownership permissions, physical transfer, reservation or AI assignment. For contested access, combine with resource_leases.gd and validate actual legality before committing.

Amounts and aggregate intermediate sums are bounded to +/- 9,007,199,254,740,991 to avoid overflow and retain JS safe-integer compatibility. A batch can return overflow even if later legs would cancel earlier large sums. This differs from the portable BigInt accumulator. Use small integer units and bounded transactions. Revision increments once per nonzero committed batch; rejected and no-op transactions do not change balances. Snapshot/restore uses detached versioned Variant data; no automatic durable save, integrity envelope or cross-language byte compatibility.

    godot --headless --path godot-lab -s check_resource_ledger.gd
