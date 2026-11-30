# Sparse sliced environmental transport

SparseField supports large finite 2D/3D lattices with a sparse map of nonzero cells. Each step visits only active source cells, using six nonnegative directional transfer fractions whose sum cannot exceed one. Symmetric coefficients model face-connected diffusion; asymmetric coefficients model a simple first-order directed drift. Closed outer boundaries and blocked cells retain the would-be outgoing mass, and decay applies uniformly. No implicit pruning, so diffusion can eventually fill the whole domain. This is not a Navier–Stokes solver, pressure field or continuous advection accuracy guarantee.

Call begin, then advance with an explicit active-cell budget; all reads see the old published state until complete. Cancellation or capacity/overflow failure discards the candidate step. Deposits, withdrawals and dynamic wall changes must occur between steps. Blocking a nonempty cell fails; explicitly remove or transfer its material first. A separate bounded active-cell capacity prevents unbounded field growth; react to a capacity failure, don't silently skip simulation time. Snapshot sorts active IDs and is not a sliced operation.

Tests compare every cell with the dense reference under symmetric diffusion, check conservation, barriers, directional drift, dynamic openings, cancellation, and sparse work counts. A million-cell domain with one initial source visits fewer than 1,000 active source cells over ten steps (versus 10 million dense cell visits, not a measured time ratio). Sparse overhead may make dense storage preferable at high occupancy. For per-agent queries expose only local samples, never the entire authoritative field.

    node --test tests/sparse-field.test.mjs
