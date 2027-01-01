# Collision architecture

Keep movement, hit detection and crowd separation in the fixed 60 Hz Blood simulation. The four cameras share world coordinates and collision rules. Visual meshes can load asynchronously without changing a fight.

## Current model

- One metre spans 20 simulation units. The district occupies 3,000 × 2,200 units. Obstacles have an axis-aligned footprint and a height from `roof`. Streetlights obstruct movement but allow shots and sight lines.
- Infected use circles with radii from 14 to 38 units. [Crowd separation](../src/horde.blood) builds 32 × 24 cells, each 96 units wide, with a one-cell border. The largest possible touching pair spans 76 units between centres. Checking the current cell and eight neighbours therefore covers all possible contacts. Revisit this invariant when changing enemy sizes.
- Each linked list runs in descending index order. Traversal stops when it reaches the current index or lower. The simulation accumulates displacement against the same position snapshot before moving anyone. It clears occupied cells after each pass, so swap-removing an infected leaves no live index in the grid. A single crowded cell can still require quadratic work.
- Sight tests project the segment and footprint onto the two box axes and the segment normal. The simulation samples sight more often near an attacker. Last sightings and sound traces remain stationary behind cover.
- [Projectile penetration](../src/penetration.blood) clips the trajectory against the footprint at contact. An upward shot may leave through the roof. Traversing a panel consumes energy according to material and depth. Damage scales with remaining energy and the velocity components scale together so pitch stays constant. Pillars and bunker walls stop rounds. The simulation samples contact each tick, so very thin geometry at high speed would require a swept contact test.

## Alternatives reviewed

| Library | Best fit | Decision |
| --- | --- | --- |
| [bloodvh 0.1.2](https://github.com/lassenordahl/bloodvh/tree/v0.1.2) | Static mesh queries, occlusion and moving bounding boxes. Its [dynamic tree](https://github.com/lassenordahl/bloodvh/blob/v0.1.2/src/dynamic.blood) offers pair queries and reuses removed IDs. | Consider `BoxBvh` for larger static districts or mesh queries for irregular structures. The current moving population has similar radii, and the fixed grid needs no persistent mapping from tree handles to swap-removed infected. A tree would still require the gameplay contact rules. |
| [bbox3d 0.2.4](https://github.com/Joseluk/bbox3d/tree/16ed1bce7accd2f0bc38b3532af1faf3930b14ff/pkg/bbox3d) | Dynamic props, rigid bodies, [capsule casts](https://github.com/Joseluk/bbox3d/blob/16ed1bce7accd2f0bc38b3532af1faf3930b14ff/pkg/bbox3d/dynamics/mover_queries.blood) and shape queries. Its manifest declares the scheduler capability for threaded stepping. | Reconsider for movable vehicles, piles of props or articulated objects. Adding a second world for static rectangles would duplicate transforms and require synchronization with climbing, dash immunity and the cage. |

These are source and API comparisons. Neither library was installed or benchmarked against this game. The [performance baseline](performance.md) measures the existing renderer and simulation together.

## Verification

The native [horde tests](../src/horde_tests.blood) exercise diagonal cell boundaries, index cleanup, agreement with an exhaustive pair scan at 500 infected, cover routing, loss of sight, projectile attenuation, solid walls and finishers behind cover. Before replacing the grid, compare identical seeded runs at 50, 100, 200 and 500 infected. Include tightly clustered and dispersed groups, count candidate pairs, and measure simulation time separately from drawing. Check contacts against an exhaustive pair scan on the same snapshot.
