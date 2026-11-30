# Explicit field backend conversion

Convert completed-state checkpoints between native dense, sparse and packed-active fields using runtime/field_checkpoint.gd. Existing restore validators check each source. convert(source.checkpoint(), "packed-active", capacity) returns a new checkpoint or an empty dictionary. Restore into a separate instance and replace the world's reference only after success at a simulation boundary. Published cell values, barriers, shape and revision are preserved; no automatic switching, pruning or coefficient conversion. Dense supports symmetric diffusion only. Later floating-point summation order can differ across backends; don't promise bitwise replay after switching.

Conversion is synchronous and may allocate an additional temporary source validator and output, so budget memory and time. Domains above two million cells cannot be converted to packed/dense; insufficient capacity rejects conversion. Tests cover all nine directions, wall preservation, continued symmetric transport, oversized sparse coordinates and rejection.

    godot --headless --path godot-lab -s check_field_checkpoint.gd
