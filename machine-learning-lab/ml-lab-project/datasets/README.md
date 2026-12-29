# Dataset notes

The website reads only these local files. Full column descriptions are in `dataset-manifest.json`.

| File | Source |
|---|---|
| `iris.csv` | [UCI Iris](https://archive.ics.uci.edu/dataset/53/iris), DOI 10.24432/C56C76, CC BY 4.0. R. A. Fisher (1936). 150 rows, unchanged. |
| `penguins.csv` | [palmerpenguins](https://github.com/allisonhorst/palmerpenguins) (Horst, Hill, Gorman), CC0. Data: Dr Kristen Gorman and Palmer Station LTER. 344 rows with real missing values, unchanged. |
| `fruit`, `veg`, `minibeasts`, `harvest` | Original classroom examples. Illustrative, not measurements. |
| `animals`, `creatures`, `island` | Hand-written from common animal facts. `colour` is a typical colour and a deliberately weak clue. Simplified (for example one body covering each). |
| `recycling`, `seeds`, `sensors` | **Simulated.** Randomly generated for teaching. `sensors` includes about 8% randomly assigned labels. |

Deliberate errors in training data are not stored in the files; the game adds them per mission.
Review the source licences before reusing the Iris or penguin files elsewhere.
