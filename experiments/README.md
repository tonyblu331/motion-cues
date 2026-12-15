Run node --test experiments/phase.test.ts on Node 24. No public exports change.

A window maps progress to a signed interval. phase(-2, 6).window(0.75, 0.25) goes from 4 to 0. Progress clamps to the window. Pass its mapped positions into onCross to observe a numeric MotionValue. Direction refers to the source value. A threshold is active at equality. The initial value sets state silently. Updates from a callback queue behind the current jump. Avoid feedback loops. This prototype has been tested with a synchronous source double only.
