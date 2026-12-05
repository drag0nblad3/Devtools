# Consolidated systems: remaining realization work

Previous integrated revision 093d3954adec7235f5800d8da6cba1de4c7c0c21 passed Toolkit, advanced native smoke, realization and portable benchmark workflows at inspection; general geometry workflow was still running.

## Contact load solver

contact-wrench-support.mjs uses a bounded projected least-squares solve for 3D contact force and torque matching. Caller supplies required net contact force (e.g. mass times desired acceleration minus gravity) and torque about the center. contactFrictionRays constructs a conservative four-direction friction cone; explicit grip=true permits opposing normal directions only for actual authorized gripping contacts. Per-contact sum of ray magnitudes is capped. No contact forces are applied to Godot bodies here. Result complete means weighted residual within tolerance, unresolved does not prove infeasibility; budget is separate. This is a load feasibility diagnostic, not a dynamic stability guarantee or full rigid-body simulation. Direct checks verified accelerated floor support and wall grip support, insufficient force rejection and budget behavior.

## Estate settlement

regional-estate-settlement.mjs composes existing death/estate and allocation tools. Approved debts are paid before heir allocations; insufficient estate stock blocks rather than silently choosing insolvency policy. All recipients must be living pinned individuals, so credits survive aggregation; promote/pin explicitly before settlement. Revision checks, exact integer conservation, estate zeroing, receipt deduplication and a single returned state make settlement atomic when published by the consumer. Debts are approved claims against this estate, and their paid IDs are returned for consumer loan-ledger reconciliation; real debt law, priority, insolvency and authorization are consumer-owned. No automatic external debt mutation. Run node --test tests/consolidated-outstanding.test.mjs. Native and full Node CI pending at commit.
