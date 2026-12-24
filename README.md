# ADDER — Open Arithmetic Benchmark & Automated Discovery Website

[![Live Website](https://img.shields.io/badge/Website-Live%20on%20GitHub%20Pages-22bfd7?logo=githubpages&logoColor=white)](https://sjtu-yongfu-research-grp.github.io/adder-website/)
[![License: CC BY 4.0](https://img.shields.io/badge/License-CC%20BY%204.0-green?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by/4.0/)
[![PDK: Nangate45](https://img.shields.io/badge/PDK-Nangate45%20%2B%20OpenSTA%203.1.0-ffc83e)](#dataset-structure-and-schema)
[![GitHub stars](https://img.shields.io/github/stars/SJTU-YONGFU-RESEARCH-GRP/adder-website?style=flat&logo=github&label=Stars)](https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder-website/stargazers)
[![GitHub last commit](https://img.shields.io/github/last-commit/SJTU-YONGFU-RESEARCH-GRP/adder-website?style=flat&logo=github&label=Last%20Commit)](https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder-website/commits/main)

**ADDER** (`adder-website`) is the interactive open-science benchmark explorer and architecture discovery portal from [SJTU-YONGFU-RESEARCH-GRP](https://github.com/SJTU-YONGFU-RESEARCH-GRP). It pairs a standardized 45 nm Nangate45 + OpenSTA 3.1.0 characterization dataset ([`data.json`](data.json)) with a zero-build static web application covering **25 distinct classical digital adder architectures** (`8–512` bits) and **97 distinct policy-driven exact adder proposals** (from 100 generated candidates, `8–256` bits).

- **Live website**: https://sjtu-yongfu-research-grp.github.io/adder-website/ (short alias used in the OJCAS 2026 paper: https://sjtu-yongfu-research-grp.github.io/adder, which redirects automatically with query and hash preserved)
- **Website repository**: https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder-website
- **Umbrella lab**: https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder-lab
- **Baseline RTL catalog**: https://github.com/SJTU-YONGFU-RESEARCH-GRP/core-adder
- **100-idea playground**: https://github.com/SJTU-YONGFU-RESEARCH-GRP/idea-adders
- **Benchmark dataset**: [`data.json`](data.json)
- **License**: CC BY 4.0 (see [`LICENSE`](LICENSE))

> [!TIP]
> **Like our website? Give it a ★ Star for more updates!**
> If you find this benchmark explorer useful for computer arithmetic, RTL synthesis, or EDA research, please click **`★ Star`** in the [live website header](https://sjtu-yongfu-research-grp.github.io/adder-website/) or **Star & Watch** this [GitHub repository](https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder-website). Your stars directly motivate and help prioritize upcoming releases — including wider bit-width sweeps, additional open PDKs, new exact/approximate adder families, and richer interactive dossiers!

## TL;DR

- **Synthesis & STA flow**: Dual-flow 45 nm Nangate45 (`Nangate45_typ.lib`) via Yosys 0.64 + OpenSTA 3.1.0 (`BUF_X4` input driver + `10.0 fF` output load): **Flow A** (`abc -fast`, structure-preserving) for the 25 classical baselines, and **Flow B** (default `abc`) for the 97 distinct policy adders; unified post-route evaluation via OpenROAD 26Q2 (`0.55` GP density, `repair_design` + `repair_timing -setup`, bisected `T_min` with `<= 0.02 ns` bracket, `WNS >= 0`) + Verilator 5.022 (`1,005`-vector VCD, `1004/0` functional check, `0` router-reported DRC)
- **Area terminology**: Pre-layout views report **Cell Area** (standard-cell area); the **Post-Route 256-bit Physical Evaluation** table (Paper Table V) reports pre-layout **Cell Area**, total active **Design Area**, and **Adder-Only Area** (separating the 770 `DFF_X1` wrapper + CTS)
- **Classic Designs**: **25** distinct parameterized classical adders across 7 bit widths (`8`, `16`, `32`, `64`, `128`, `256`, `512` bits; `175/175` Flow A & Flow B pass; `Vedic` and `Carry Completion Sensing` excluded, `Carry Bypass / Skip` merged, `Carry Chain` merged into `RCA`)
- **New Ideas**: **97** distinct exact policy-driven adders (deduplicated from 100 generated candidates across 3 identical-logic RTL pairs) with **582/582** Flow B OpenSTA coverage (`97/97` across `8`, `16`, `32`, `64`, `128`, and `256` bits)
- **Novelty & equivalence collapse**: **10** architectures classified `novel` against the classical taxonomy; **75/97** Flow B 256-bit designs converge to `1566.21 µm²` (`8.2579–9.2437 ns`), whereas **0/96** completing Flow A 256-bit designs (`96/97` PASS within `1800 s`, `1` exiting in post-`techmap` `opt`) collapse to that footprint (preserving unpruned control at `46.4×` median area bloat)
- **256-bit Pareto frontier (Flow B)**: **HGGCBA** (`idea3`), **HTPEA** (`idea23`), **MECFA** (`idea11`), and **MFDTA** (`idea22`)
- **Featured case studies**: **HGGCBA** (`idea3`, Balanced `#2` / Pure PPA `#1`, `m=4: 3.6832 ns` Flow B / `m*=16: 1.5213 ns` Flow A pre-layout, `T_min = 1.35 ns` & lowest `4.57 pJ·ns` adder-only EDP post-route—`10%–14%` lower than matched CGP and `1.5×–1.7×` lower than Knowles/Kogge–Stone), **MECFA** (`idea11`, Balanced `#3`, `novel`, `5.8663 ns` pre / `4.88 ns` post Flow B, `36%` lower `EDP_add` than Flow B RCA), and **PWCFA** (`idea93`, Balanced `#5`, `novel`, `8.5514 ns` / `1566.21 µm²` pre, `7.44 ns` post Flow B validating equivalence collapse)
- **Frontend stack**: Static HTML5, CSS3, and vanilla JavaScript (`index.html`, `design.html`, `idea.html`, `app.js`, `styles.css`, `.nojekyll`) deployed on GitHub Pages

## Table of contents

- [Website preview](#website-preview)
- [Interactive features](#interactive-features)
  - [Classic Design](#classic-design)
  - [New Ideas leaderboard](#new-ideas-leaderboard)
  - [Pareto Analysis](#pareto-analysis)
  - [Architecture and Taxonomy](#architecture-and-taxonomy)
  - [3-Way Compare Matrix](#3-way-compare-matrix)
- [Dataset structure and schema](#dataset-structure-and-schema)
  - [Verified dataset summary](#verified-dataset-summary)
  - [JSON schema](#json-schema)
- [Quick start (local preview)](#quick-start-local-preview)
- [Project layout](#project-layout)
- [Related repositories](#related-repositories)
- [Like, star, and stay updated](#like-star-and-stay-updated)
- [License](#license)
- [Contact](#contact)

## Website preview

Explore the live interactive dashboard at **[sjtu-yongfu-research-grp.github.io/adder-website](https://sjtu-yongfu-research-grp.github.io/adder-website/)**.

<p align="center">
  <a href="https://sjtu-yongfu-research-grp.github.io/adder-website/#benchmarking">
    <img src="assets/pareto-analysis.png" alt="ADDER Pareto Analysis interactive chart on Nangate45 + OpenSTA 3.1.0" width="100%"/>
  </a>
</p>
<p align="center"><em>Pareto Analysis view comparing Area, Delay, Power, and Energy (PDP) frontiers across bit widths with clickable bubble dossiers and SVG export.</em></p>

<table>
  <tr>
    <th>New Ideas — Customizable Joint Leaderboard</th>
    <th>Classic Design — 512-bit Baseline Table</th>
  </tr>
  <tr>
    <td>
      <a href="https://sjtu-yongfu-research-grp.github.io/adder-website/#ideas">
        <img src="assets/new-ideas.png" alt="New Ideas customizable Joint PPA + Novelty leaderboard" width="460"/>
      </a>
      <div align="center"><code>index.html#ideas</code></div>
    </td>
    <td>
      <a href="https://sjtu-yongfu-research-grp.github.io/adder-website/#database">
        <img src="assets/classic-design.png" alt="Classic Design 512-bit comparison table" width="460"/>
      </a>
      <div align="center"><code>index.html#database</code></div>
    </td>
  </tr>
  <tr>
    <th>Architecture &amp; Taxonomy</th>
    <th>Individual Dossier (HGGCBA)</th>
  </tr>
  <tr>
    <td>
      <a href="https://sjtu-yongfu-research-grp.github.io/adder-website/#taxonomy">
        <img src="assets/architecture-taxonomy.png" alt="Policy-driven adder architecture flow and keyword taxonomy" width="460"/>
      </a>
      <div align="center"><code>index.html#taxonomy</code></div>
    </td>
    <td>
      <a href="https://sjtu-yongfu-research-grp.github.io/adder-website/idea.html?slug=idea3">
        <img src="assets/idea-dossier.png" alt="IDEA3 Hierarchical Group-Generate Carry-Bypass Adder dossier page" width="460"/>
      </a>
      <div align="center"><code>idea.html?slug=idea3</code></div>
    </td>
  </tr>
</table>

## Interactive features

### Classic Design

The **Classic Design** tab ([`#database`](https://sjtu-yongfu-research-grp.github.io/adder-website/#database)) provides a searchable, sortable 512-bit comparison table across all **25** distinct parameterized classical adder architectures from `core-adder` (`Bcd`, `Brent Kung`, `Brent Kung Hybrid`, `Carry Bypass / Skip`, `Carry Generate Propagate`, `Carry Lookahead`, `Carry Lookahead Bcd`, `Carry Save`, `Carry Select`, `Conditional Sum`, `Dadda Tree`, `Error Correcting`, `Han Carlson`, `Knowles`, `Kogge Stone`, `Ladner Fischer`, `Ling`, `Lynch Swartzlander`, `Manchester`, `Radix Cla`, `Redundant Binary`, `Ripple Carry`, `Serial`, `Sparse Kogge Stone`, and `Wallace Tree`). Clicking any architecture opens its dedicated dossier page (`design.html?slug=<slug>`) featuring a zoomable Mermaid datapath diagram with SVG download, 8-bit to 512-bit scaling plots and OpenSTA metrics table, complexity notes, and literature references.

### New Ideas leaderboard

The **New Ideas** tab ([`#ideas`](https://sjtu-yongfu-research-grp.github.io/adder-website/#ideas)) ranks all **97** distinct policy-driven exact adders (deduplicated from 100 generated candidates) using a live-editable Joint PPA + Novelty score:

$$\text{Joint} = w_{\text{nov}} \cdot \frac{\text{Novelty}}{5} + w_{\text{delay}} \cdot \frac{\min(D)}{D} + w_{\text{area}} \cdot \frac{\min(A)}{A} + w_{\text{power}} \cdot \frac{\min(P)}{P}$$

Users can adjust weights directly via inline numeric fields, range sliders, or one-click presets (**Balanced** `50/25/15/10`, **Pure PPA** `0/50/30/20`, **Pure Novelty** `100/0/0/0`, **Low-Power Edge** `25/15/30/30`), switch STA bit widths (`8b`–`256b`, all with `97/97` coverage), filter by `All (97)`, `Novel`, `Pareto`, `Non-Collapsed`, or `Has STA @ Width`, inspect the **Joint Preset Sensitivity & Rank Trajectories** SVG chart (**Paper Fig. 4**, with `Export SVG`), and click into per-architecture dossiers (`idea.html?slug=idea3`) with mathematical policy formulations, verification coverage, and width-scaling curves.

### Pareto Analysis

The **Pareto Analysis** tab ([`#benchmarking`](https://sjtu-yongfu-research-grp.github.io/adder-website/#benchmarking)) displays physical PPA trade-offs (**Paper Fig. 5**) across **Classic Designs (25)**, **New Ideas (97)**, or **Combined (Nangate45)**, alongside a **Case-Study Width Scaling** chart (**Paper Fig. 7**) comparing **HGGCBA**, **MECFA**, and **PWCFA** from 8-bit to 256-bit and the **Post-Route 256-bit Physical Evaluation** table (**Paper Table V**). Controls include four axis pairs (**Cell Area vs. Delay**, **Power vs. Delay**, **Energy (PDP) vs. Delay**, **Cell Area vs. Energy (PDP)**), bit widths (`8-bit` to `256-bit`, plus `512-bit` for Classic Designs), `Pareto-Optimal Only` and `Focus Main Cluster` filters, Linear/Log axis toggles, X/Y Max range sliders, zoom controls, clickable bubble inspection cards, and `Export SVG`. Note that `db_carry_save` (3:2 redundant carry-save compressor) is excluded from carry-propagating adder (CPA) Pareto frontier calculations.

### Architecture and Taxonomy

The **Architecture & Taxonomy** tab ([`#taxonomy`](https://sjtu-yongfu-research-grp.github.io/adder-website/#taxonomy)) presents a vector diagram (**Paper Fig. 3**) of the common policy-driven adder pipeline (bitwise `P/G/K` generation, block-local statistical features, stateful/temporal context signals, deterministic control policy, and exact carry-evaluation paths) with `Export SVG`, alongside structured mathematical definitions across four taxonomy pillars and Yosys/ABC synthesis equivalence collapse notes.

### 3-Way Compare Matrix

Clicking **Compare** in the header (or pressing **`C`** on the keyboard) opens a side-by-side matrix comparing any three classical or discovered architectures across source kind, Joint rank/score, novelty score, area, delay, $F_{\max}$, power, and Pareto/collapse status, with presets for **Top Champions**, **Pareto Top-3**, and **Classical Prefix**.

## Dataset structure and schema

### Verified dataset summary

All website views are backed by [`data.json`](data.json), verified directly against its top-level keys (`classical`, `ideas`, `champions`, `keywords`):

| Collection | Entries | Bit widths covered | Key verified highlights |
| --- | --- | --- | --- |
| `classical` | 25 | `8`, `16`, `32`, `64`, `128`, `256`, `512` (25/25) | Standardized Nangate45 + OpenSTA baselines, Mermaid diagrams, references |
| `ideas` | 97 | `8`, `16`, `32`, `64`, `128`, `256` (`97/97`) | 10 `novel` ideas; 75/97 Flow B collapsed (`1566.21 µm²` @ 256b); 4 2-D Pareto @ 256b |
| `champions` | 3 | `8`–`256` | `idea3` (`3.6832 ns`), `idea11` (`5.8663 ns`), `idea93` (`8.5514 ns`) @ 256b (Flow B) |
| `keywords` | 5 groups | Corpus-wide (`idea1`–`idea100`) | 6 terms per category across Carry-Path, Control, Stateful, Local, Verification |

### JSON schema

**Classical entry (`data.json` → `classical[]`)**:

```json
{
  "slug": "db_kogge_stone",
  "name": "Kogge Stone",
  "kind": "classical",
  "area_512": 8293.35,
  "freq_512_mhz": 755.8,
  "delay_512_ns": 1.3231,
  "power_512_mw": 0.843,
  "scaling": [
    { "width": 8, "area": 54.53, "delay": 0.3414, "freq": 2929.12, "power": 0.0065, "cells": 44 },
    { "width": 512, "area": 8293.35, "delay": 1.3231, "freq": 755.8, "power": 0.843, "cells": 8059 }
  ]
}
```

**Discovered idea entry (`data.json` → `ideas[]`)**:

```json
{
  "slug": "idea3",
  "idea_id": 3,
  "name": "Hierarchical Group-Generate Carry-Bypass Adder (HGGCBA)",
  "joint_rank": 1,
  "joint_score": 0.852,
  "nov_score": 3.52,
  "ppa_score": 1.0,
  "decision": "incremental",
  "pareto_256": true,
  "collapsed_cla": false,
  "area_256": 1887.27,
  "delay_256_ns": 3.6964,
  "fmax_256_mhz": 270.53,
  "power_256_mw": 0.227,
  "sta_scaling": [
    { "width": 256, "area": 1887.27, "delay": 3.6964, "fmax": 270.53, "power": 0.227 }
  ]
}
```

## Quick start (local preview)

Because [`app.js`](app.js), [`design.html`](design.html), and [`idea.html`](idea.html) load [`data.json`](data.json) using the browser `fetch()` API, serve the repository over a local HTTP server rather than opening HTML files with `file://`:

```bash
git clone https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder-website.git
cd adder-website
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser. External runtime dependencies are limited to browser-loaded CDN fonts (`Inter`, `JetBrains Mono`) and `mermaid@10` on `design.html`, plus an optional live GitHub API star-count lookup.

## Project layout

```text
adder-website/
├── .nojekyll                      # Disables Jekyll processing on GitHub Pages
├── LICENSE                        # CC BY 4.0 license deed
├── README.md                      # Project documentation and screenshots
├── index.html                     # Main 4-tab explorer and 3-way compare modal
├── design.html                    # Individual classic adder dossier and Mermaid diagram
├── idea.html                      # Individual new-idea dossier and policy equations
├── app.js                         # Interactive sorting, Joint scoring, Pareto/preset SVG charts
├── styles.css                     # Neo-brutalist theme and responsive layout
├── data.json                      # Verified Nangate45 + OpenSTA benchmark dataset
└── assets/                        # Website screenshots embedded in README.md
    ├── architecture-taxonomy.png
    ├── classic-design.png
    ├── idea-dossier.png
    ├── new-ideas.png
    └── pareto-analysis.png
```

## Related repositories

| Repository | Role |
| --- | --- |
| [adder-website](https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder-website) | Interactive open-science benchmark and 100-idea discovery portal |
| [adder-lab](https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder-lab) | Umbrella research orchestrator for digital binary adder design and benchmarking |
| [core-adder](https://github.com/SJTU-YONGFU-RESEARCH-GRP/core-adder) | Parameterized classical adder Verilog RTL library and verification |
| [adder-model](https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder-model) | Behavioral Python / Verilog-A modeling |
| [adder_benchmarking](https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder_benchmarking) | Multi-PDK PPA benchmarking and dashboard export |
| [idea-adders](https://github.com/SJTU-YONGFU-RESEARCH-GRP/idea-adders) | 100 exploratory policy-driven exact adder implementations |

## Like, star, and stay updated

We actively maintain **ADDER** as an open community resource for arithmetic hardware designers and EDA researchers. To support future updates and follow new releases:

1. **Star the website or repo**: Click **`★ Star`** in the top-right corner of **[sjtu-yongfu-research-grp.github.io/adder-website](https://sjtu-yongfu-research-grp.github.io/adder-website/)** or hit **Star** at the top of this GitHub page.
2. **Watch for updates**: Click **Watch → All Activity** (or **Releases / Custom**) on GitHub to receive alerts when new PDK benchmarks, RTL implementations, or interactive analysis tools land.
3. **Share feedback or contribute**: Open an [issue](https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder-website/issues) to request new bit widths, adder topologies, export formats, or visualization features.

## License

This repository and its benchmark dataset are licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)**. See [`LICENSE`](LICENSE) and https://creativecommons.org/licenses/by/4.0/.

## Contact

- **Live Explorer**: https://sjtu-yongfu-research-grp.github.io/adder-website/
- **Issues & Feature Requests**: https://github.com/SJTU-YONGFU-RESEARCH-GRP/adder-website/issues
- **Organization**: https://github.com/SJTU-YONGFU-RESEARCH-GRP
