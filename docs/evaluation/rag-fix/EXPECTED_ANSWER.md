# Source-grounded target — original publication

Question: **What machine learning and deep learning techniques were used to map the Al-Haouz-Mejjate aquifer geometry, and what were their results?**

Original: El Mezouary et al. (2024), Applied Water Science 14:102, DOI [10.1007/s13201-024-02162-x](https://link.springer.com/article/10.1007/s13201-024-02162-x), CC BY 4.0. The bundled original PDF SHA-256 is `1283bf99bd358c6a8ec7deda605722d864bb010ab9767e9f73816eca7b104dba`. Physical PDF pages are used below. Original text was read locally with pypdf; Tables 1 and 4 were also rendered from pages 10 and 18 for visual inspection. This target is evaluation evidence, never supplied as retrieved context or injected into the generation prompt.

## Expected coverage

- **Multivariate methods:** linear regression, decision/regression trees, tree ensembles (including boosted/bagged trees), support vector machines/regression, Gaussian process regression (GPR), and artificial neural networks (ANN). Source: pp. 7–10, especially Table 1 on p. 10. Mentioning XGBoost as a general example in the methods description is not evidence that a specifically named XGBoost implementation won this experiment.
- **Mapping/data:** combine borehole substrate information with geospatial predictors; trained models predict substrate at unsampled/synthetic points, followed by ordinary kriging for the mapped surface (p. 7). Synthetic predictions are not observed boreholes. DEM, piezometry and permeability are relevant predictors; feature ranking uses MRMR, FTest and RReliefF (pp. 7, 12).
- **GPR results:** validation RMSE **64.37 m**, MAE **49.77 m**, R² **0.84**; test RMSE **61.15 m**, MAE **43.59 m**, R² **0.89** (Table 1, p. 10; explicit prose p. 11). Authors favor GPR for consistency/generalization. Do not call GPR the minimum-test-RMSE model across Table 1.
- **Multivariate neural network comparison:** narrow ANN test RMSE **54.14 m**, MAE **39.09 m**, R² **0.91** (Table 1, p. 10). This is distinct from the bivariate model. Page 19 rounds this RMSE to 54.1 m. Other network configurations perform differently; do not generalize one row to every ANN.
- **Separate bivariate DL model:** customized MATLAB feedforward ANN modeling DEM-to-substrate relationships, Levenberg–Marquardt backpropagation, 168 paired observations and 70/15/15 split (p. 17). Table 4 (p. 18) gives test **RMSE 72 m**, **R² 0.8586**, with 25 test observations; prose pp. 18–19 reports R² as approximately **0.85**. Multivariate inputs outperform this specialized elevation-only model (pp. 19–20).
- **Limitations:** sparse/uneven borehole coverage and limited generalization, especially eastern basin; neural-network interpretability limits (p. 21). These are published reported model results, not independently reproduced HydroLens measurements.

## Source inconsistencies to preserve, not conceal

The conclusion p. 21 gives a broad GPR R² of 0.84 without clearly separating phases, whereas Table 1 and p. 11 give test 0.89. Page 11's model/linear-regression wording and p. 12's boosted-tree comparison do not consistently match the table. Page 17 mentions 300 training epochs, but pp. 18/Table 3 describe stopping at 10 and the best validation at 4. Avoid an unqualified epoch claim. The source labels some correlation plots R²; HydroLens should report the paper's labels, not independently certify that statistical interpretation. Prefer explicitly labeled table values with page citations.

## Verification rubric

Pass the exact question only when the answer (a) directly summarizes applied model families; (b) reports correctly labeled multivariate GPR performance; (c) distinguishes the separate bivariate ANN and its results; (d) contains no publication/author dump, unsupported method or invented number; (e) has unique citations whose IDs, physical pages and exact excerpts match indexed chunks. Record narrow ANN and limitations coverage separately. A citation-valid answer is not automatically an entailed or complete answer; compare every claim manually against this target.
