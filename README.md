# ShieldNet

Website of the ShieldNet study: how the detector finds attacks that nobody has labelled yet and keeps false alarms within a proven limit.

**Open the website: https://mdhumayun7.github.io/shieldnet/**

| Page | Content |
|---|---|
| [Overview](https://mdhumayun7.github.io/shieldnet/) | What the study is about, with one real stretch of traffic as a picture and the ten-minute film |
| [Three levels](https://mdhumayun7.github.io/shieldnet/levels.html) | Why the detector has a bottom, a middle and a top level: one simulation in three dimensions for each and one of all three together, drawn from all 20,058 flows of a recorded window, in which you can take any flow and travel with it, with a part to try yourself on each level; can be presented full screen |
| [How it works](https://mdhumayun7.github.io/shieldnet/how.html) | The architecture of the paper block by block, the same figure in three dimensions with a tour that follows one attack flow, and 15 steps with input, processing and output |
| [Live run](https://mdhumayun7.github.io/shieldnet/demo.html) | The Python code of the study runs in your browser, step by step, on real traffic or on your own CSV file |
| [Results](https://mdhumayun7.github.io/shieldnet/results.html) | All planned tests, passed or not, charts and all tables |
| [Evidence and limits](https://mdhumayun7.github.io/shieldnet/evidence.html) | Limits, proofs in plain words, datasets, closest work of 2026, errors found |
| [About](https://mdhumayun7.github.io/shieldnet/about.html) | Who made it |

The live run executes Python in a web worker (Pyodide). There is no server, and nothing is sent anywhere. The first run loads about 36 MB.

To look at the site on your own computer, run `python -m http.server` in this folder and open http://localhost:8000.

The paper is in preparation and has not been peer reviewed. Third-party parts and their licences: see [`NOTICE.md`](NOTICE.md).

Copyright (c) 2026 Md Humayun. The code and texts of the study are not under an open licence yet; please ask before reusing them.
