# Consolidated systems: remaining realization work

Previous integrated revision 093d3954adec7235f5800d8da6cba1de4c7c0c21 passed Toolkit, advanced native smoke, realization and portable benchmark workflows at inspection; general geometry workflow was still running.

## Contact load solver

contact-wrench-support.mjs uses a bounded projected least-squares solve for 3D contact force and torque matching. Caller supplies required net contact force (e.g. mass times desired acceleration minus gravity) and torque about the center. contactFrictionRays constructs a conservative four-direction friction cone; explicit grip=true permits opposing normal directions only for actual authorized gripping contacts. Per-contact sum of ray magnitudes is capped. No contact forces are applied to Godot bodies here. Result complete means weighted residual within tolerance, unresolved does not prove infeasibility; budget is separate. This is a load feasibility diagnostic, not a dynamic stability guarantee or full rigid-body simulation. Direct checks verified accelerated floor support and wall grip support, insufficient force rejection and budget behavior.

## Estate settlement

regional-estate-settlement.mjs composes existing death/estate and allocation tools. Approved debts are paid before heir allocations; insufficient estate stock blocks rather than silently choosing insolvency policy. All recipients must be living pinned individuals, so credits survive aggregation; promote/pin explicitly before settlement. Revision checks, exact integer conservation, estate zeroing, receipt deduplication and a single returned state make settlement atomic when published by the consumer. Debts are approved claims against this estate, and their paid IDs are returned for consumer loan-ledger reconciliation; real debt law, priority, insolvency and authorization are consumer-owned. No automatic external debt mutation. Run node --test tests/consolidated-outstanding.test.mjs. Native and full Node CI pending at commit.

## Native movement, rendered skin, playback

advanced_climb_motor.gd is an explicit opt-in kinematic CharacterBody3D adapter: real wall ray, projected desired velocity, limited inward adhesion, gravity on detach, bounded collision slides. It does not claim dynamic body stability, automatic grasping, path planning, physical joint forces, or consumer legality. Use the portable contact wrench diagnostic to authorize candidate grip loads if appropriate. Physics-safe invocation required, no automatic node tick.

advanced_music_transport.gd schedules explicitly bound AudioStreamPlayers by caller seconds, starts at the next update on/after the boundary, reports lateness, uses existing equal-power crossfade and stops outgoing streams. Caller owns readiness, cue-to-clock conversion, pause policy and stream looping; no sample-accurate synchronization guarantee. Test uses two original looped PCM tones and Dummy driver; verifies actual player lifecycle, not human-audible quality.

The existing generated wearable fixture is imported into a Skeleton3D, rendered twice in an actual graphics context with a nonzero bone rotation and compared for changed pixels. CI saves both PNGs and checks that the scene is nonblank and pose changes are visible. This is visual realization evidence, not aesthetic review or proof of no clipping. The existing CPU deformation audit remains the quantitative oracle. Adoption bundles now include the new narrow roots and dependency closure.

Native test: godot --headless --audio-driver Dummy --path godot-lab -s check_consolidated_motion_audio.gd. Render: generate examples/advanced-wearable.mjs fixture JSON, then run Godot with graphics context and -s consolidated_wearable_render.gd -- /absolute/fixture.json /absolute/output-directory. Existing realization workflow contains both commands. Latest full CI pending; no consumer edits or main merge.

### Loan-ledger and original score handoff

regional-loan-estate.mjs derives all outstanding borrower claims from actual loan state, requires explicitly approved IDs, uses existing settleCredit (zero accrual periods) as the isolated estate cash settlement oracle, then publishes actual regional credits, zeroed estate and updated loan balances in a single returned state. Insufficient cash, outstanding receivables owed to the deceased, or missing approvals block the transaction. No write-offs or receivable succession are guessed.

The native transport fixture now loads two generated original 2-second WAV cue arrangements rather than test tones. Run node examples/consolidated-music-cues.mjs /tmp/consolidated-cues, then godot --headless --audio-driver Dummy --path godot-lab -s check_consolidated_motion_audio.gd -- /tmp/consolidated-cues. Consumer selects cue from game state and calls schedule using the authoritative musical clock. Late starts are reported, not silently claimed sample-accurate. The detach regression allows retained upward momentum before gravity lowers the character.

Latest tests are committed; no actual audible review or native GPU/mobile benchmark yet.

### Dynamic feedback and real force realization

dynamic-contact-support.mjs requests capped translational acceleration and angular correction through explicit PD feedback and the existing contact wrench solver. Only a converged supported result yields load proposals. The Godot advanced_contact_loads adapter validates and applies world-space point forces to a RigidBody3D for one physics step; the caller must refresh actual contacts and authorize loads each step. The new fixture transfers solved static gravity-compensation loads from Node into Godot, compares a supported rigid body to a falling control, and checks angular velocity and force caps. This establishes a narrow physical force-response regression if CI passes, not full biped or climbing dynamics. Contact forces must not be blindly added to engine collision impulses when the same support is already modeled by the engine. The fixture deliberately uses collision-disabled bodies to isolate applied forces. No device benchmark or closed-loop dynamic walking proof.
