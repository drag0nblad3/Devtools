# Project-neutral scene regression runner

    node bin/scene-regression.mjs godot-lab examples/scene-regression.json

Supply a trusted Godot project root and a JSON manifest {version:1,cases:[{id,script,marker,timeoutMs?,minimum?}]}. Each case runs an existing .gd script in a separate headless process; all scripts must resolve inside the project. No arbitrary shell command or implicit game build. The caller owns scripts and expected assertions; marker must be present, exit zero, no script/parse/error lines, no timeout. Cases continue after failure, bounded output tails in report and full raw logs on disk. Linux XDG directories isolated per case, other platforms require a disposable user environment. Test scripts can mutate the trusted project or perform I/O; this is not a sandbox. Project import/generated resources are caller responsibility. Results report local paths; retain/upload relevant logs before cleanup. No screenshots or frame-time measurements from headless execution. Real visual comparison remains in performance-lab.md.

The example uses the native input, playback, camera and composition checks. Consumer plans should specify their own rules, scenes, action scripts, expected state and markers. Combine with portable gameplay-regression for rule tests and existing render galleries for actual visual evidence.
