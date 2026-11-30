# Factory Architect simulation rules

## Robotics

The SCARA arm uses two rotary links (0.84 m and 0.68 m), a vertical quill and a wrist axis. Forward kinematics maps J1/J2 to the horizontal workspace; inverse kinematics solves a reachable target against the installed hardware's joint and reach limits. Targets outside the workspace or joint limits are rejected. Motor speed, motor torque and payload ratings constrain movement. Joint transitions are interpolated over a duration calculated from configured speed/torque constraints. The workshop exposes individual J1–J4 commands, named waypoints and a direct SCARA X/Z target through the adapter; all use these same constraints. J4 is limited to the installed ±360° range.

The Cartesian gantry uses bounded axis movement. The articulated six-axis model currently uses a taught-pose approximation, not a full general-purpose six-axis kinematics solver. Non-SCARA end-effector pose and grasp placement are therefore educational approximations.

## Grippers and products

Mechanical jaws pick compatible workpieces within grasp range and payload. Vacuum pickup requires a valid contact and excludes the hex workpiece. Magnetic pickup is limited to supported metallic/hex workpieces. The engine owns the `held` association; the product's scene position follows the robot end effector until release. The introductory gripper challenge can open/close an empty gripper for demonstration, but this path does not attach a product. All pickup operations default to requiring a physically graspable workpiece. Sensor detection reserves the detected product so a nearby feeder item cannot be substituted between reading and grasping.

A release transfers the item through a connected output port or into the configured output/storage/reject zone. Invalid paths and full storage generate faults. There is no arbitrary product teleportation to simulate a completed sorting cycle.

## Sensors

Colour, proximity, weight, vision, barcode and quality inspection readings derive from actual product properties, positions and station state. They are deterministic. Station-relative detection ranges are 1.10 m for colour, 0.40 m for proximity, 0.35 m for weight, 0.90 m for camera vision, 0.60 m for barcode and 0.95 m for quality inspection. Proximity reports the calculated distance in millimetres. Readings are unavailable when the corresponding sensor is not installed or no product is within its range. Sensor runtime fields expose whether the sensor is active and whether a product has been detected.

Quality inspection uses the workpiece's deterministic `qualityStatus`. The feeder marks every fifth generated part as reject and the remainder as pass, making tests repeatable rather than random.

## Factory and material transport

Input stations spawn workpieces only after the program sends `production.start`. A feeder respects its configured spawn interval and a cap of twelve in-flight workpieces. Workpieces follow valid typed connections. Conveyors transport products at configured belt speed/direction and stop when disabled, paused, stopped or emergency-stopped. Product queues and station boundaries prevent unlimited spawning and unconstrained transfer.

Storage obeys configured capacity. Assembly, quality control and packaging use deterministic configured processing times. The current assembly line models one product per station cycle; combining two separate components is a known remaining limitation. A disconnected or blocked route does not silently count as a successful output.

## Missions and telemetry

Mission criteria are stored as runtime booleans rather than trusting pre-marked static mission template criteria. First Pick is checked against successful pickup/release cycles. Colour Sorter requires at least ten handled workpieces and at least 95% correct routing, including valid reject routing. Assembly Line criteria derive from actual assembly, QC and packaging events. Throughput history, cycle time, product counters and faults are calculated from recorded engine events.

## Robotics Workshop challenge evaluation

The first workshop milestone contains seven SCARA challenges. Challenge evaluation is external to the simulation engine and reads the current factory snapshot: component/joint interaction evidence, forward-kinematic target tolerance, successful and rejected inverse-kinematic target trials, actual gripper end-stop states, and a newly sorted product in `m1_out`. The Blockly challenge additionally requires the shared program runtime to finish successfully. A UI click alone cannot complete a challenge. Student progress is stored separately in browser local storage.
