# GLB vertex-cache candidates

`tools/mesh/optimize_glb.py` calls the Blood implementation in `blood-meshoptimizer` v0.1.1 for one GLB mesh/primitive at a time. It reads dense float32 `POSITION` and uint16 or uint32 triangle indices, writes a reordered index stream in the existing component width, and leaves the source alone. It refuses malformed chunk boundaries, multiple/external buffers, compressed or sparse accessors, non-triangle modes, and shared index accessors. Skinning and morph data remain byte-for-byte untouched because the tool only changes an unshared index stream. It does not simplify geometry or create LODs.

Linux invocation (Blood 0.0.26, used by the package):

```sh
export BLOOD_BIN=/teamspace/studios/this_studio/.blood/toolchains/v0.0.26/blood
export BLOOD_MESHOPT_ROOT=/tmp/dzprod/tools/blood-meshoptimizer
export BLOOD_MATH_ROOT=/teamspace/studios/this_studio/blood-ecosystem/bloodshot/pkg/math
python3 tools/mesh/optimize_glb.py \
  dist/production/props/field-supply-locker.glb \
  dist/optimized/field-supply-locker.glb 3 0
```

The last two arguments are zero-based mesh and primitive indices. Run it once per primitive, feeding each output into the next invocation when producing a whole asset. Keep source GLBs unchanged.

## Candidate measurements

| Prop | Primitives | Source bytes | Candidate bytes | Result |
|---|---:|---:|---:|---|
| Field supply locker | 19 | 1,317,672 | 1,317,672 | Six repeated detailed panels improved 1.08594 → 0.84375 transformed vertices/triangle (22.3%); remaining parts unchanged. |
| Medical trauma case | 9 | 1,425,464 | 1,425,464 | Five repeated detailed panels improved 1.08594 → 0.84375; one part improved 1.72222 → 1.66667; remaining parts unchanged. |

Each output is a sibling under `dist/optimized/`. Validation compared all primitives: oriented triangle multisets match, mesh and node/skin metadata match, and non-index binary views are byte-identical. That preserves positions, normals, UVs, colors, material bytes, skin weights and morph attributes. File sizes are unchanged because only triangle order moved. No LODs were generated: these props are low-poly and index reordering preserves the exact surface.

The package source is the `lassenordahl/blood-meshoptimizer` v0.1.1 MIT project. Keep its `LICENSE` and `NOTICE` with any redistributed optimizer copy. The generated prop GLBs remain project assets; this workflow adds no third-party model or texture data.
