# Research verification

Verified on 2026-12-13 for the independent HydroLens AI prototype. HydroLens is not an official IWRI/UM6P product. This file records metadata and implementation implications; it does not claim that literature results have been independently reproduced.

## Institutions and research context

- **IWRI / UM6P.** The university's official research directory identifies the International Water Research Institute within UM6P. The EMPOWERMed consortium describes IWRI work on water management, hydroinformatics and water technologies. This supports the project context, not institutional endorsement. Sources: [UM6P institute directory](https://atlas.um6p.ma/p/en/organisations/international-water-research-institute-iwri-4), [consortium IWRI profile](https://empowermed.zrs-kp.si/sodelavec/mohammed-vi-polytechnic-university/).
- **MATRESA.** IRD describes a remote-sensing approach for groundwater resources in Africa and an objective of establishing a groundwater observatory within IWRI. This verifies the research theme; no public station-level download or license was established in this audit. Do not portray demo stations as MATRESA assets. Source: [IRD MATRESA project](https://www.ird.fr/matresa-contribution-la-mise-en-place-dune-approche-de-teledetection-pour-le-suivi-des-ressources), also listed in [IRD Morocco research](https://www.ird.fr/maroc/recherche). The project page was indexed, but direct retrieval was unavailable in this environment.
- **EMPOWERMed.** The water-accounting project is a PRIMA 2024 research action, dated 1 June 2025–31 May 2028. UM6P/IWRI is identified as coordinator. Its work packages include a database platform, hydrological decision support, and water accounting. Do not confuse it with the similarly named older European energy-poverty project at empowermed.eu. Sources: [official consortium activities](https://empowermed.zrs-kp.si/activities/), [partner-host project record](https://www.zrs-kp.si/projekti/mednarodni-projekti/empowermed/).
- **Al-Haouz-Mejjate.** The verified Springer article studies aquifer geometry near Marrakech, in the basin between the Jebilet and High Atlas. It supports the case-study choice and the importance of subsurface heterogeneity. An approximate map extent or selected climate query point is not an authoritative aquifer boundary. Source: [El Mezouary et al., study area](https://link.springer.com/article/10.1007/s13201-024-02162-x).
- **Lhoussaine El Mezouary.** The Springer paper and DOI registry verify his authorship and 2024 IWRI affiliation. The first three requested references concern geometry, recharge modeling and heterogeneity. Historical article affiliation does not establish a current appointment. Do not infer supervision, recruitment or endorsement from authorship. Sources: [Springer author/article record](https://link.springer.com/article/10.1007/s13201-024-02162-x), [Crossref metadata API](https://api.crossref.org/works/10.1007/s13201-024-02162-x).

## Requested publications: identity, relevance and ingestion decision

DOI year strings are identifiers, not reliable publication dates. Crossref supplied publisher-deposited metadata; DOI content negotiation was used when the REST endpoint returned HTTP 429. Publisher pages were used to verify rights where accessible. No paywalls, authentication barriers or access controls were bypassed. Full-text access and permission to redistribute/ingest are distinct checks.

### 1. Aquifer geometric mapping

**Lhoussaine El Mezouary, Abdessamad Hadri, Mohamed Hakim Kharrou, Younes Fakır, Abderrahman Elfarchouni, Lhoussaine Bouchaou and Abdelghani Chehbouni.** *Contribution to advancing aquifer geometric mapping using machine learning and deep learning techniques: a case study of the AL Haouz-Mejjate aquifer, Marrakech, Morocco.* Applied Water Science 14, article 102. Published online 13 April 2024; issue May 2024. [DOI 10.1007/s13201-024-02162-x](https://doi.org/10.1007/s13201-024-02162-x).

Relevance: inferred aquifer substrate geometry and uncertainty, not a live groundwater monitoring dataset. Publisher explicitly marks full open access and **CC BY 4.0**; third-party material may have separate credit restrictions. Suitable for attributed local ingestion once the original PDF and license record are retained. Publisher data-availability statement points to article/supplementary/reference material; it is not permission to invent or reconstruct well coordinates. [Publisher record and license](https://link.springer.com/article/10.1007/s13201-024-02162-x).

### 2. Recharge modeling

**Lhoussaine El Mezouary, Mohamed Hakim Kharrou, Abdessamad Hadri, Abderrahman Elfarchouni, Younes Fakir, Lhoussaine Bouchaou and Abdelghani Chehbouni.** *Advanced hydrogeological modeling to reduce uncertainty in groundwater recharge estimation in semi-arid aquifers: Case of Al-Haouz-Mejjate aquifer in Morocco.* Chemosphere 392, 144743, December 2025. [DOI 10.1016/j.chemosphere.2025.144743](https://doi.org/10.1016/j.chemosphere.2025.144743).

Relevance: hydrogeological recharge estimation and uncertainty; not a calibration license for the conceptual simulator. **Metadata verified; full-text reuse permission not established.** Crossref returns Elsevier TDM/policy links rather than an unambiguous article Creative Commons license. Publisher page retrieval failed here. Keep a metadata link only; do not auto-download or index based on secondary open-access labels. [Publisher-deposited metadata](https://api.crossref.org/works/10.1016/j.chemosphere.2025.144743), [publisher landing page](https://www.sciencedirect.com/science/article/pii/S0045653525006915).

### 3. Subsurface heterogeneity

**Lhoussaine El Mezouary, Abderhman Elfarchouni (registry spelling), Abdessamad Hadri, Mohamed Hakim Kharrou, Younes Fakır, Lhoussaine Bouchaou and Abdelghani Chehbouni.** *Geostatistical modeling of subsurface heterogeneity in the Al-Haouz-Mejjate aquifer system, morocco: A T-PROGS approach for enhanced hydrogeological characterization.* Scientific African 31, e03163. The publisher lists March 2026, although the DOI contains 2025. [DOI 10.1016/j.sciaf.2025.e03163](https://doi.org/10.1016/j.sciaf.2025.e03163).

Relevance: transition-probability representation of hydrostratigraphy. Publisher search record marks open access; DOI content negotiation retrieved publisher-deposited Crossref metadata explicitly assigning **CC BY 4.0** to the version of record from 29 December 2025. The issue date is March 2026. Suitable for attributed ingestion with the original document/license record retained; direct publisher landing-page retrieval was unavailable here. A simulation result is not a direct observation. [Publisher record](https://www.sciencedirect.com/science/article/pii/S2468227625006313), [publisher-deposited registry metadata](https://api.crossref.org/works/10.1016/j.sciaf.2025.e03163), [institutional bibliography](https://ucarech.uca.ma/open-research/publication.php?id=29707).

### 4. Groundwater vulnerability

**Imane El Bouazzaoui, Yassine Ait Brahim, El Mahdi El Khalki, Adam Najmi and Blaid Bougadir.** *A Summary Analysis of Groundwater Vulnerability to Climate Variability and Anthropic Activities in the Haouz Region, Morocco.* Sustainability 14(22), 14865, 10 November 2022. [DOI 10.3390/su142214865](https://doi.org/10.3390/su142214865).

Relevance: interactions among climate, irrigation and piezometric variability. Publisher and Crossref confirm **CC BY 4.0**, allowing attributed reuse subject to the license and any separate third-party notices. Suitable for attributed local ingestion after retaining the original document and provenance. **El Mezouary is not an author of this paper.** [Publisher article, authors, license](https://www.mdpi.com/2071-1050/14/22/14865).

### 5. Tracers and recharge mechanisms

**Abderrahman El Farchouni, Abdessamad Hadri, Yassine Ait Brahim, Mohammed Hssaisoune, Lhoussaine Bouchaou, Mohamed Ouarani, Meryem Miftah, Houssne Bouimouass, Giulio Castelli, Elena Bresci, Daniele Penna, Azzouz Kchikach and Younes Fakir.** *Groundwater recharge mechanisms in the Haouz-Mejjate aquifer (Morocco): Insights from environmental tracers and self-organizing maps.* Groundwater for Sustainable Development, 101706, November 2026. [DOI 10.1016/j.gsd.2026.101706](https://doi.org/10.1016/j.gsd.2026.101706).

Relevance: recharge pathways using tracers and data analysis. **Metadata verified; full-text license not established.** Crossref supplies TDM/policy links; publisher page retrieval failed. Do not assume the article inherits a supporting dataset's license. El Mezouary is not in the registry author list. [Publisher metadata](https://api.crossref.org/works/10.1016/j.gsd.2026.101706), [publisher landing page](https://www.sciencedirect.com/science/article/pii/S2352801X26001311).

A related data/code release is indexed by the [NLM Dataset Catalog](https://datasetcatalog.nlm.nih.gov/dataset?q=0003452262), which reports 540 water samples and separate data/code licenses. This is a **discovery lead**, not an ingested or independently quality-checked dataset; verify the original repository, version, license and sample provenance before use.

## Environmental datasets and implementation decision

The initial real environmental sample uses **NASA POWER**, not claimed station observations. Its complete request, unmodified response and SHA-256 are preserved in `datasets/nasa_power_sample.json` and the neighboring provenance JSON. See [DATA_SOURCES.md](DATA_SOURCES.md) for variables, units, access policies, deterministic checks and limitations.

CHIRPS, GRACE/GRACE-FO and Copernicus were researched as future adapters. They are not interchangeable: precipitation estimates, terrestrial water-storage anomalies and groundwater depths measure different quantities. No verified downloadable official IWRI/MATRESA monitoring-well dataset was obtained. Existing demonstration measurements remain explicitly synthetic.

## Scientific guardrails

- Keep observed, estimated/reanalysis, modeled and synthetic labels with each output and export.
- A real climate grid query is not a monitoring station, groundwater depth record or aquifer-wide average.
- Preserve missing values and coverage; never convert fill values into zero precipitation.
- Do not infer recharge directly from precipitation without explicit assumptions. The scenario equation is educational, uncalibrated and not MODFLOW.
- Retrieved citations must resolve to actual uploaded page passages. A verified bibliographic title alone does not support an answer about the paper's results.
- Do not claim that the platform reproduces any referenced model or has institutional endorsement.
