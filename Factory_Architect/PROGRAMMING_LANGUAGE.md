# Factory Architect programming language

## Execution model

Blockly and the Python-like editor share a single restricted interpreter. Blockly's workspace serializer generates the same command language consumed by the Python editor. The shared runtime exposes only the factory API objects installed by `LiveFactoryAdapter`.

The interpreter does not call `eval`, `new Function`, dynamic imports, browser globals, network APIs or filesystem APIs. Attribute access is limited to the explicitly supplied API objects. Unknown names, missing functions, unsupported syntax and invalid arguments become line-associated runtime errors.

## Supported syntax

```python
# comments
count = 0
colour = colour_sensor.read()
if colour == "red":
    arm.move_to("station_A")
elif colour == "blue":
    arm.move_to("station_B")
else:
    arm.move_to("reject_bin")

for index in range(3):
    factory.wait(0.2)

while True:
    if proximity_sensor.detect_object():
        gripper.close()
```

Supported constructs include numeric/string/boolean/None literals, variables and assignment, `if` / `elif` / `else`, `while`, `for` over controlled `range(...)`, parentheses, arithmetic (`+ - * / %`), comparisons, boolean `and` / `or` / `not`, function calls and comments. Indentation defines code blocks. Loop iteration and total instruction budgets prevent an accidental infinite program from blocking the browser.

Not supported: imports, classes, arbitrary user-defined functions, list/dictionary literals, comprehensions, exception handling, file/network access, attribute mutation, arbitrary Python modules and arbitrary JavaScript execution. Unsupported constructs are intentionally rejected.

## Robotics API

| API | Behaviour |
| --- | --- |
| `arm.move_to(name)` | Move to a calibrated station waypoint using the configured arm model and limits. |
| `arm.move_joint(joint, value)` / `arm.rotate_joint(joint, value)` | Move one supported joint to a constrained target. |
| `arm.lift(height_mm)` | Move the vertical axis within its configured range. |
| `arm.rotate(angle_deg)` | Rotate the wrist within configured limits. |
| `gripper.open()` / `gripper.release()` | Release a currently held compatible object. |
| `gripper.close()` / `gripper.pick_up()` | Attempt a hardware-specific pickup at the current end effector. |
| `colour_sensor.detect_object()` / `.read()` | Detect a product and read its colour; successful detection reserves that product for pickup. |
| `proximity_sensor.detect_object()` / `.read()` | Detect the nearest product in the sensor envelope and report distance. |
| `weight_sensor.read()` | Read mass of the detected/current inspection product. |
| `barcode_scanner.read()` | Read the product's deterministic barcode identifier. |
| `qc_sensor.read()` | Read pass/reject from the active quality-control sensor. |
| `vision_camera.detect_object()` / `.read()` | Detect and read a product at a station with a vision sensor. |
| `factory.start_conveyor(id)` / `factory.stop_conveyor(id)` | Start or stop a configured conveyor by ID/name alias. |
| `factory.send_signal(name)` | Enable/disable production with `production.start` / `production.stop`; other signals are logged. |
| `factory.wait(seconds)` | Wait cooperatively in simulation time. |

A sensor or robot operation fails clearly when the needed hardware is absent, a target is unreachable, a joint limit is exceeded, a payload is unsupported or a conveyor does not exist.

## Execution controls

The adapter supports Run, Pause, Resume, Stop and Reset. The runtime yields between instructions, checks cancellation between operations and emits variable snapshots as assignments execute. Step mode runs one top-level non-structural instruction at a time, but currently uses a best-effort structural-line heuristic; complex nested control flow is not a fully featured debugger. The browser can remain responsive while an ordinary program waits or loops, subject to the runtime budget.
