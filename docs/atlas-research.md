# ML Atlas: research notes

Best practices, common mistakes, measurements and exercise goals for the 60 topics of the planned `/lab/atlas/` page, researched from primary sources (every claim carries its URL). Not published; it is the ground the page is built on. Topics follow a third-party infographic series used only as a topic list; no wording or images are reused.

# Research A: foundations and classical ML (series 01-11, 16)

Sources are primary unless marked. Every source was fetched and read on 2026-12-08. The scikit-learn pages are the current stable docs (1.9.x).
"Infographic check" compares each catalogue entry with the sources. "Exercise" is a browser exercise that runs in TypeScript with seeded synthetic data and needs no model download.
Note for builders: every target in an exercise has to be tuned on its fixed seeded dataset before launch. If a target cannot be reached, or can be reached without the best practice, the exercise does not teach.

## 01 · AI vs Machine Learning vs Deep Learning

- **When to use the distinction:** when deciding whether a problem needs learning from data at all. A rule system or search is still AI under the NIST definition: "an engineered or machine-based system that can, for a given set of objectives, generate outputs such as predictions, recommendations, or decisions" (NIST AI RMF 1.0, §1, adapted from OECD and ISO/IEC 22989) https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.100-1.pdf
- **When not:** as a quality ranking. "Deep" describes the architecture, not the capability. A deep model is "a neural network containing more than one hidden layer" https://developers.google.com/machine-learning/glossary
- **Best practice:** use the OECD or NIST wording when a definition matters, for example in policy or procurement. The EU AI Act and the NIST RMF adopt or closely follow the OECD definition (OECD due diligence guidance; the definition was revised in Nov 2023 with an explanatory memo in Feb 2024) https://oecd.ai/en/wonk/ai-system-definition-update
- **Common mistakes:**
  - Calling any automation "AI/ML". In results this shows up as a learned model where a rule would do, with no training data behind it.
  - Treating "deep" as "better". On small tabular data this gives an over-parameterised model whose validation error is worse than a linear or tree baseline. This is a teaching inference, not a sourced number.
- **Facts with sources:**
  - "Formally, machine learning is a sub-field of artificial intelligence." https://developers.google.com/machine-learning/glossary
  - A deep model has more than one hidden layer (same URL).
- **Infographic check:** consistent with the sources. The nested sets match the glossary. "Not every AI system learns from data" matches NIST's output-based definition, which needs no learning.
- **Exercise:** the visitor drags 8 systems into nested sets AI ⊃ ML ⊃ DL (chess engine with search, A* route finder, rule-based tax calculator, spam filter with logistic regression, house-price regression, k-means segmentation, CNN digit reader, transformer chatbot). Two questions are shown for each system: "Are parameters fitted from data?" and "Is it a neural network with more than one hidden layer?". GOAL: 8/8 placed correctly. Each wrong placement shows which question decided it. The answer key is authored by hand, which is honest because no model is involved.
- **Tie-in:** passage 30: "Locates insulators and detects broken sheds, cracks, flashover and burn marks, and contamination, with a custom four-layer CNN." This is a deep-learning example for the innermost set.

## 02 · The Three Main Types of Machine Learning

- **When to use:**
  - Supervised: when labelled (x, y) pairs exist. It "can make predictions after seeing lots of data with the correct answers."
  - Unsupervised: when only inputs exist, to "identify meaningful patterns."
  - Reinforcement learning: when only a reward exists; RL "generates a policy that defines the best strategy for getting the most rewards."
  - Source for all three: https://developers.google.com/machine-learning/intro-to-ml/what-is-ml
- **When not:** do not force RL onto a problem that has logged labels. Supervised learning on those labels is simpler (an inference from the definitions above).
- **Best practice:** choose the setup from the signal that is actually available at training time, not from the goal. The same Google page lists **generative AI** as a further category beside the three.
- **Common mistakes:**
  - Using cluster IDs as if they were ground-truth classes. The "accuracy" then depends on an arbitrary label permutation.
  - Calling a model supervised when its labels are noisy proxies. Validation looks good, but production behaviour diverges.
- **Measured by:**
  - Supervised: held-out accuracy or error (see 03).
  - Unsupervised: internal indices such as silhouette, from −1 to 1, where "values near 0 indicate overlapping clusters" https://scikit-learn.org/stable/modules/generated/sklearn.metrics.silhouette_score.html
  - RL: cumulative reward per episode.
- **Infographic check:** not contradicted. "Three main types" is a simplification, because Google's intro also lists generative AI (URL above). An explainer should say "three classic setups".
- **Exercise:** a 2-D dataset of 3 blobs with a "signal" switch.
  - Labels: nearest-centroid classifier, with held-out accuracy shown.
  - No labels: k-means with silhouette shown.
  - Rewards: a 5×5 grid world where tabular Q-learning runs in the browser, showing reward per episode.
  - GOAL 1: label 6 described scenarios with the correct setup (6/6).
  - GOAL 2: tune ε so the Q-learning agent reaches the goal at the shortest path length (8 steps on a 5×5 grid without walls) in ≥ 90% of the last 20 episodes.

## 03 · How a Supervised Learning Dataset Works

- **When to use:** whenever rows can be paired with a known outcome. Glossary terms: a feature is "an input variable"; an example is "the values of one row of features and possibly a label" https://developers.google.com/machine-learning/glossary
- **When not:** when the label at prediction time would use information from the future. That is leakage, which "results in overly optimistic performance estimates" https://scikit-learn.org/stable/common_pitfalls.html
- **Best practices:**
  - Split before any preprocessing, and "never call `fit` on the test data". Use a Pipeline so the split is respected https://scikit-learn.org/stable/common_pitfalls.html
  - Keep the test set for the final check only: "The more often you use the same test set, the more likely the model closely fits the test set." (The page's sentence "Don't change hyperparameters or feature sets after each round of testing" is feedback on a wrong quiz answer, not advice.)
  - Remove test or validation rows that duplicate training rows.
  - Make the test set "representative of the dataset as a whole."
  - Source for the last three: https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets
  - Cross-validation: `cross_val_score` defaults to 5-fold, using StratifiedKFold for classifiers https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.cross_val_score.html
- **Common mistakes:**
  - Duplicates across the split. Test scores come out higher than real-world performance (Google URL above).
  - Selecting features on the full data. In scikit-learn's example with random features and random targets, leaked selection gives 0.76 accuracy against the 0.5 chance level https://scikit-learn.org/stable/common_pitfalls.html
  - Tuning on the test set. The reported score becomes optimistic.
- **Infographic check:** the wording "Training fits f so that f(x) ≈ y on unseen rows" is loose. Training fits on the training rows. Performance on unseen rows is what is checked afterwards on held-out data (Google URL above). This is not a factual contradiction.
- **Exercise:** 200 seeded synthetic houses with size, rooms, age and price, plus 20 planted near-duplicate rows. The visitor picks a test fraction, toggles "dedupe across split" and picks features. The page fits OLS by normal equations and shows train MAE against test MAE. GOAL: test fraction ≥ 20%, dedupe on, and test MAE within 15% of train MAE. With dedupe off, the test MAE looks better than the true holdout, so the trap is visible.
- **Tie-in:** passage 31: "Supervised model detecting automotive sensor defects; feature engineering, hyperparameter tuning and model selection to a 90% detection rate".

## 04 · Linear Regression: Finding the Best-Fit Line

- **When to use:** a roughly linear relation, where coefficients need to be interpretable and a fast baseline is wanted. `LinearRegression` minimises the residual sum of squares with no regularisation, defaults `fit_intercept=True`, `positive=False` https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LinearRegression.html
- **When not:**
  - With strongly correlated features, "the least-squares estimate becomes highly sensitive to random errors in the observed target, producing a large variance". Use Ridge instead, where a larger `alpha` gives more shrinkage https://scikit-learn.org/stable/modules/linear_model.html
  - With heavy outliers, "MSE moves the model more toward the outliers, while MAE doesn't" https://developers.google.com/machine-learning/crash-course/linear-regression/loss
- **Best practices:**
  - Start from OLS as a baseline. It is solved via SVD at cost O(n·p²) (sklearn linear_model URL).
  - Use Ridge when features are collinear.
  - Inspect the residuals.
  - Put preprocessing in a pipeline: in sklearn's pitfalls example, forgetting to transform the test set gave a test MSE of 62.80 against 0.90 when the scaler was applied https://scikit-learn.org/stable/common_pitfalls.html
- **Common mistakes:**
  - Reading training R² as generalisation. The score drops on holdout data.
  - Letting one outlier tilt the slope, which shows up as a fan of large residuals on one side.
  - Extrapolating beyond the x range.
- **Measured by:** held-out MSE or MAE, and R². The best R² is 1.0, a model that always predicts the mean scores 0.0, and R² "can be negative" https://scikit-learn.org/stable/modules/generated/sklearn.metrics.r2_score.html
- **Infographic check:**
  - The objective (1/n)Σ(y−ŷ)² has the same minimiser as RSS, so it is consistent.
  - "w = 0.78, b = 1.39, MSE = 1.13" cannot be verified without the data points (catalogue note).
- **Exercise:** the visitor drags the line handles and the points. MSE, MAE and R² update live, and a "snap to least squares" button is available.
  - GOAL 1: get the hand-fitted MSE within 5% of the OLS MSE.
  - GOAL 2: an outlier is added and the OLS slope jumps. Switch to the MAE fit (IRLS in TS), or remove the outlier with a residual > 3σ, until the slope is within 0.05 of the clean-data slope.
- **Tie-in:** passage 32: "Regression models predicting the cost of electricity losses in the power grid." Passage 33: "Forecast of solar panel output from weather data".

## 05 · Logistic Regression and the Sigmoid Function

- **When to use:** binary classification that needs probabilities and interpretable log-odds. The output of the linear part "is also called the log odds", and σ lies strictly between 0 and 1 https://developers.google.com/machine-learning/crash-course/logistic-regression/sigmoid-function
- **When not:** with clearly nonlinear boundaries and no engineered features. In that case use trees, kernels or feature crosses (an inference).
- **Best practices, sklearn defaults:**
  - `C=1.0`, `solver='lbfgs'`, `max_iter=100`, `l1_ratio=0.0` (pure L2), `class_weight=None`.
  - "regularization is applied by default".
  - 'sag'/'saga' converge fast only on features "with approximately the same scale".
  - Source: https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LogisticRegression.html
  - Train on Log Loss, not squared loss. Regularise, because without it "the asymptotic nature of logistic regression would keep driving loss towards 0" https://developers.google.com/machine-learning/crash-course/logistic-regression/loss-regularization
- **Common mistakes:**
  - Keeping 0.5 as the threshold when error costs differ or classes are imbalanced. This gives "undesirable results" https://developers.google.com/machine-learning/crash-course/classification/thresholding
  - Reading σ as a true probability without checking calibration. Logistic regression is well calibrated when it is "well specified" and C is tuned. Check this with a reliability diagram. The Brier score alone "is of limited use for assessing calibration" https://scikit-learn.org/stable/modules/calibration.html
  - Unscaled features with saga, which leads to slow convergence and ConvergenceWarnings (sklearn URL above).
- **Measured by:** log loss; precision and recall at the chosen threshold; a calibration curve.
- **Facts:** σ(1.2) = 1/(1+e^−1.2) = 0.768. The catalogue's 0.77 is correct.
- **Infographic check:** consistent with the sources. Its claims "threshold is a choice you can tune" and "≈ P(y=1|x) only if well calibrated" both match the Google and sklearn pages above.
- **Exercise:** 1-D seeded data from two overlapping classes. The visitor sets w, b (or presses "fit" for gradient descent on log loss) and a threshold slider. The page shows the confusion matrix and expected cost under the rule "a false negative costs 5× a false positive". GOAL: reach a threshold whose cost is within 5% of the minimum over all thresholds. The minimum will be well below 0.5, which is the point of the exercise.

## 06 · Decision Trees: How a Model Makes Splits

- **When to use:** mixed tabular data where interpretable rules are wanted. Trees "require little data preparation" and need no scaling https://scikit-learn.org/stable/modules/tree.html
- **When not:**
  - Use an ensemble instead of a single tree when stability matters, because "small variations in the data might result in a completely different tree" (same URL).
  - Avoid a single tree on imbalanced classes without rebalancing, because the result is "biased trees if some classes dominate" (same URL).
- **Best practices:**
  - The defaults are `criterion='gini'`, `max_depth=None`, `min_samples_split=2`, `min_samples_leaf=1`, `ccp_alpha=0.0`, which means no pruning https://scikit-learn.org/stable/modules/generated/sklearn.tree.DecisionTreeClassifier.html
  - sklearn tips: start with `max_depth=3`, try `min_samples_leaf=5`, and prune with `ccp_alpha` chosen via `cost_complexity_pruning_path` https://scikit-learn.org/stable/modules/tree.html
  - Set `random_state`, because features are permuted at each split and ties can vary between runs (DecisionTreeClassifier URL).
- **Common mistakes:**
  - Growing the tree fully on default settings. Training accuracy reaches ~100% while validation accuracy is much lower.
  - Trusting a single tree's structure, which changes completely after resampling.
  - Ignoring class imbalance, so leaves predict the majority class.
- **Measured by:** the gap between training and cross-validated accuracy, and validation accuracy as a function of depth or ccp_alpha.
- **Facts:** sklearn writes Gini as H = Σ p_k(1−p_k), which equals 1 − Σ p_k². A pure node has H = 0 (tree URL).
- **Infographic check:** consistent with the sources.
  - The counts are internally coherent: 210 + 390 = 600 monthly customers, plus 400 others.
  - The Gini formula is equivalent to sklearn's.
- **Exercise:** a seeded noisy 2-D dataset with 400 points. The visitor sets max_depth from 1 to 12 and min_samples_leaf from 1 to 30. A CART fit in TS shows the decision regions and the train and validation accuracy. GOAL: validation accuracy ≥ 88% with a train−validation gap ≤ 5 pp. The default full-depth tree fails the gap rule.

## 07 · Random Forests: Why Many Trees Work Together

- **When to use:** a strong default for tabular data. The two sources of randomness, bootstrap rows and random features per split, "decrease the variance", and averaging lets "some errors cancel out" https://scikit-learn.org/stable/modules/ensemble.html
- **When not:**
  - When a single readable rule set is required.
  - When calibrated probabilities near 0 or 1 matter, because RF probabilities cluster around ~0.2 and ~0.9 and the calibration curve is sigmoid-shaped https://scikit-learn.org/stable/modules/calibration.html
- **Best practices, defaults:** `n_estimators=100` (it was 10 before 0.22), `max_features='sqrt'`, `bootstrap=True`, `max_depth=None`, `oob_score=False` https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestClassifier.html
- **Best practices, user guide:**
  - Use `max_features=1.0` for regression and `"sqrt"` for classification.
  - Results "stop getting significantly better beyond a critical number of trees".
  - Cross-validate the tree-size parameters.
  - Turn on `oob_score=True` for a free generalisation estimate.
  - Source: https://scikit-learn.org/stable/modules/ensemble.html
- **Common mistakes:**
  - Trusting impurity (MDI) importances. They are "strongly biased" toward high-cardinality features and can rank features that are not predictive on unseen data. Use permutation importance on held-out data https://scikit-learn.org/stable/modules/permutation_importance.html
  - Expecting more trees to fix bias. Accuracy plateaus at the plateau of the ensemble's strength and correlation.
  - Using an integer seed inside CV and reading the result as robust. sklearn shows that fold scores depend on how randomness is passed https://scikit-learn.org/stable/common_pitfalls.html
- **Facts from Breiman 2001:**
  - The forest's generalisation error "converges a.s. to a limit as the number of trees in the forest becomes large", and it depends on tree strength and inter-tree correlation.
  - "about one-third of the instances are left out" of each bootstrap sample. This is where OOB estimates come from.
  - Source: https://www.stat.berkeley.edu/~breiman/randomforest2001.pdf
- **Infographic check:** "majority vote → class A" is Breiman's original scheme. scikit-learn instead "combines classifiers by averaging their probabilistic prediction, instead of letting each classifier vote for a single class" (ensemble URL). The explainer should mention both.
- **Exercise:** the visitor sets the number of trees (1 to 200) and max_features (1 or 2 of 2 features, plus 3 noise features). The page shows the forest boundary, OOB accuracy, and the spread of test accuracy over 10 reseeds. GOAL: forest test accuracy at least 5 pp above a single full-depth tree, with a reseed standard deviation ≤ 1 pp. The visitor then sees the curve flatten past roughly 100 trees.

## 08 · Support Vector Machines and the Maximum Margin

- **When to use:** small to medium datasets with a clear margin, including high-dimensional ones, with kernels for nonlinear boundaries.
- **When not:** large n. "The fit time scales at least quadratically with the number of samples and may be impractical beyond tens of thousands of samples". Use LinearSVC or SGDClassifier instead https://scikit-learn.org/stable/modules/generated/sklearn.svm.SVC.html
- **Best practices:**
  - Defaults: `C=1.0`, `kernel='rbf'`, `gamma='scale'` = 1/(n_features·X.var()), `class_weight=None` (SVC URL).
  - "it is highly recommended to scale your data", with the same scaling applied to the test set, for example `make_pipeline(StandardScaler(), SVC())`.
  - Decrease C for noisy data.
  - Grid-search C and gamma "spaced exponentially far apart".
  - Use `class_weight='balanced'` for unbalanced classes.
  - Source for the last four: https://scikit-learn.org/stable/modules/svm.html
  - `probability=True` is deprecated in 1.9. Use `CalibratedClassifierCV` instead (SVC URL).
- **Common mistakes:**
  - Training on unscaled features. One feature dominates the RBF distance and accuracy collapses.
  - Using a very large C on noisy data. The margin becomes narrow, many points become support vectors, and validation accuracy drops.
  - Tuning C and gamma on a linear grid, which misses the good region.
- **Measured by:** cross-validated accuracy over a log-spaced (C, gamma) grid. Watch the number of support vectors.
- **Facts from Cortes & Vapnik 1995:**
  - The optimal hyperplane is the unique one that minimises w·w subject to the margin constraints.
  - The margin is ρ = 2/|w₀| (eq. 13).
  - Only the support vectors determine the margin.
  - The expected test error is bounded by E[#SV] / #training vectors.
  - C trades rule complexity against training errors.
  - Source: https://homepages.math.uic.edu/~lreyzin/papers/cortes95.pdf
  - The decision function sums over the support vectors only (sklearn svm URL).
- **Infographic check:** consistent with the sources, including margin = 2/‖w‖ and that support vectors alone define the boundary.
- **Exercise:** seeded 2-D data with 5% label noise. The visitor uses a log-scale C slider (0.01 to 1000), a kernel switch (linear or RBF) and a gamma slider. SMO runs in TS on 200 points. The page shows the margin lines, the support-vector count and train and validation accuracy. GOAL: validation accuracy ≥ 92% with C ≤ 10. The largest C gives the best training accuracy but a lower validation accuracy.

## 09 · K-Nearest Neighbors: Prediction by Proximity

- **When to use:** small, low-dimensional data as a baseline that needs no training. KNN is "non-generalizing" and "simply 'remember[s]' all of its training data" https://scikit-learn.org/stable/modules/neighbors.html
- **When not:**
  - High dimensions, where it "becomes less effective due to the so-called 'curse of dimensionality'". KD-trees are fast only for D < 20 (same URL).
  - Very large n with latency limits.
- **Best practices:**
  - Defaults: `n_neighbors=5`, `weights='uniform'`, `p=2`, `metric='minkowski'`, which is Euclidean https://scikit-learn.org/stable/modules/generated/sklearn.neighbors.KNeighborsClassifier.html
  - Choose k by CV: "a larger k suppresses the effects of noise, but makes the classification boundaries less distinct".
  - Try `weights='distance'` (neighbors URL).
  - Always scale first.
- **Common mistakes:**
  - Not scaling. In sklearn's Wine example, "proline" (range about 0 to 1,000) dominates the distance and "hue" (about 1 to 10) is ignored, and the decision boundary changes completely once the data is standardised https://scikit-learn.org/stable/auto_examples/preprocessing/plot_scaling_importance.html
  - Using k = 1. The model memorises noise, with ~100% training accuracy and poor validation accuracy.
  - Ties. When neighbour k and k+1 are equidistant, the result depends on the training-data order (KNeighborsClassifier URL).
- **Measured by:** cross-validated accuracy against k. Plot the validation curve and pick the plateau.
- **Facts:** Cover & Hart 1967 show that, asymptotically, the 1-NN error rate is at most twice the Bayes error rate. This was checked via the IEEE record DOI 10.1109/TIT.1967.1053964 and a mirror of the paper; the abstract was not fetched cleanly from IEEE https://doi.org/10.1109/TIT.1967.1053964
- **Infographic check:** consistent with the sources (k = 5 matches the sklearn default). There is only the "1 votes" typo.
- **Exercise:** seeded 2-class data where feature A (range 0 to 1) separates the classes and feature B (range 0 to 1000) is noise. The visitor toggles scaling (none, standard, min-max), sets k from 1 to 25 and drags the query point. The page shows the neighbour circle, the vote and validation accuracy. GOAL: validation accuracy ≥ 90%. Unscaled data must top out below ~65% for every k, so scaling is required.

## 10 · K-Means Clustering Step by Step

- **When to use:** roughly convex, isotropic clusters of similar size. Inertia "assumes that clusters are convex and isotropic" and "responds poorly to elongated clusters" https://scikit-learn.org/stable/modules/clustering.html
- **When not:**
  - Varying sizes or densities, or outliers (Google lists these as k-means disadvantages, together with "k must be chosen manually" and "results depend on initial values") https://developers.google.com/machine-learning/clustering/kmeans/advantages-disadvantages
  - Very high dimensions without first reducing them with PCA (sklearn clustering URL).
- **Best practices, defaults:**
  - `init='k-means++'`, `n_init='auto'` (1 run with k-means++, 10 with random init; this default dates from 1.4), `max_iter=300`, `tol=1e-4`, `algorithm='lloyd'`, `n_clusters=8`.
  - Use MiniBatchKMeans when n_samples > 10k.
  - Source: https://scikit-learn.org/stable/modules/generated/sklearn.cluster.KMeans.html
- **Best practices, workflow:** scale the features first; set `random_state`; run several restarts when init is random.
- **Common mistakes:**
  - A single random initialisation. The run converges to a local minimum with visibly merged or split clusters and higher inertia.
  - Comparing inertia across different K. Inertia always falls as K grows, and it "is not a normalized metric".
  - Unscaled features. Clusters form along the feature with the largest units.
- **Measured by:** inertia (lower is better, for a fixed K only) and the silhouette score (−1 to 1, where a negative value means a sample is likely in the wrong cluster) https://scikit-learn.org/stable/modules/generated/sklearn.metrics.silhouette_score.html
- **Facts from Arthur & Vassilvitskii 2007:**
  - k-means++ seeding gives E[φ] ≤ 8(ln k + 2)·φ_OPT.
  - Exact k-means is NP-hard even for k = 2.
  - Lloyd's objective decreases monotonically, so the algorithm terminates.
  - Source: https://theory.stanford.edu/~sergei/papers/kMeansPP-soda.pdf
- **Infographic check:** consistent with the sources. "Repeat until nothing changes" is idealised. sklearn stops at `tol` or `max_iter`, and if it stops early, `labels_` and `cluster_centers_` may not be consistent (KMeans URL).
- **Exercise:** seeded data from 5 blobs, one of them elongated. The visitor uses step buttons, a K slider, an init choice (random or k-means++), the n_init setting and draggable starting centroids. The page shows inertia per iteration, the best of n_init runs and the silhouette for K = 2 to 8.
  - GOAL 1: reach an inertia within 1% of the best found over 50 k-means++ restarts. A single random init often misses this.
  - GOAL 2: pick the K with the maximum silhouette.

## 11 · PCA: Compressing Data into Fewer Dimensions

- **When to use:**
  - Decorrelating features, compressing data or visualising it.
  - Before k-means in high dimensions (sklearn clustering URL above).
  - Keeping enough components for a variance target, for example `PCA(n_components=0.95, svd_solver='full')` https://scikit-learn.org/stable/modules/generated/sklearn.decomposition.PCA.html
- **When not:** when the target signal lives in low-variance directions. sklearn warns that scaling can also "amplify noisy features" https://scikit-learn.org/stable/auto_examples/preprocessing/plot_scaling_importance.html
- **Best practices:**
  - Defaults: `n_components=None` (keep all), `whiten=False`, `svd_solver='auto'`.
  - The input is "centered but not scaled", so standardise first when units differ (PCA URL).
  - Jolliffe & Cadima also advise correlation (standardised) PCA when the variables have different units https://pmc.ncbi.nlm.nih.gov/articles/PMC4792409/
- **Common mistakes:**
  - PCA on unscaled mixed-unit data. In sklearn's Wine example, PCA without scaling followed by logistic regression scores **35.19%** test accuracy, against **96.30%** with StandardScaler before PCA (log-loss 1.18 against 0.074) (Wine example URL).
  - Fitting PCA on all the data before splitting, which leaks information (https://scikit-learn.org/stable/common_pitfalls.html).
  - Picking k by habit. A cut-off of 70% of total variance is "common, if subjective" (Jolliffe & Cadima URL).
- **Measured by:** `explained_variance_ratio_`, which sums to 1.0 when all components are kept, and its cumulative curve (PCA URL). Also downstream validation accuracy.
- **Facts:** PCA literature starts with Pearson (1901) and Hotelling (1933) (Jolliffe & Cadima URL). sklearn computes PCA via SVD of the centred data, which gives the same directions as the covariance eigenvectors (PCA URL).
- **Infographic check:** consistent with the sources. The steps leave out standardisation for mixed units; the explainer should add it.
- **Exercise:** two parts.
  - Part 1: the visitor rotates an axis on a stretched 2-D cloud and sees the projected variance. GOAL: within 2° of PC1, at ≥ 99% of its variance.
  - Part 2: 4-D synthetic data with one feature in the thousands (inspired by the Wine example, with the data generated in the browser). The visitor toggles the scaler, keeps the top PCs and fits a nearest-centroid classifier. GOAL: validation accuracy ≥ 90% on 2 PCs. This should be reachable only with standardisation.

## 16 · Feature Scaling: Standardization vs Min-Max Scaling

- **When to use:** for distance- or gradient-based models such as KNN, SVM (RBF), regularised linear models, PCA and k-means. Their objectives "assume that all features are centered around zero or have variance in the same order" https://scikit-learn.org/stable/modules/preprocessing.html
- **When not:** tree models do not need it (https://scikit-learn.org/stable/modules/tree.html).
- **Best practices:**
  - `StandardScaler` computes z = (x−u)/s with the population std (`ddof=0`) and is "sensitive to outliers" https://scikit-learn.org/stable/modules/generated/sklearn.preprocessing.StandardScaler.html
  - `MinMaxScaler` has `feature_range=(0, 1)` and `clip=False`, and it "doesn't reduce the effect of outliers" https://scikit-learn.org/stable/modules/generated/sklearn.preprocessing.MinMaxScaler.html
  - `RobustScaler` uses the median and IQR, with `quantile_range=(25, 75)` https://scikit-learn.org/stable/modules/generated/sklearn.preprocessing.RobustScaler.html
  - Google's guidance: min-max for few outliers and known bounds, z-score for roughly normal data, log scaling for power laws, and clipping for extremes (for example z clipped at ±3) https://developers.google.com/machine-learning/crash-course/numerical-data/normalization
  - Fit on the training data only, `transform` the test data, and use a Pipeline https://scikit-learn.org/stable/common_pitfalls.html
- **Common mistakes:**
  - Fitting the scaler on all the data, which leaks test statistics.
  - Not applying the training scaler to the test data. The test MSE was 62.80 against 0.90 in the sklearn pitfalls example (pitfalls URL).
  - Min-max with an outlier squeezes the inliers into a small band.
  - Unscaled inputs with gradient descent converge slowly and risk NaN (Google URL).
- **Facts:**
  - Scaling before PCA and logistic regression raises Wine test accuracy from 35.19% to 96.30% https://scikit-learn.org/stable/auto_examples/preprocessing/plot_scaling_importance.html
  - For [20, 30, 35, 45, 120]: median 35, Q1 30, Q3 45 (linear-interpolation quantiles, as in numpy), so the robust-scaled inliers span −1.00 to +0.67.
- **Infographic check:** consistent with the sources.
  - μ = 50 and σ = 35.9 match the population std, which is what StandardScaler uses.
  - "Trees rarely need it" and "Fit scalers on train only" match the sources.
- **Exercise:** the visitor drags the outlier from 50 to 1000 and picks a scaler (standard, min-max or robust). The page shows the scaled columns and a number line of the four inliers.
  - GOAL 1: with the outlier at ≥ 500, choose a scaler that keeps the inliers' scaled range ≥ 1.0. Only RobustScaler does this: at 120 the inlier ranges are 0.25 for min-max, ~0.70 for standard and 1.67 for robust.
  - GOAL 2: in a KNN pane, compare "fit on train" with "fit on all" and see the test-score difference. Expect a small difference; tell the visitor that leaked scaling is usually subtle, unlike leaked feature selection (0.76 against a 0.5 chance level, pitfalls URL).


# Research B: evaluation and optimization topics (12-15, 17-20, 54-56)

Sources are official docs (scikit-learn, PyTorch, Hugging Face, Google MLCC, Google tuning playbook, Anthropic, OpenAI, OWASP) and original papers (arXiv, PLOS ONE). No blogs were used. Lines marked "derivation" are arithmetic anyone can redo; they are not taken from a source. CV passage numbers are the `N |` prefixes in passages.txt.

## 12 · The Bias-Variance Trade-Off

- **When to use:** to explain why a model fails on new data and which fix fits (more capacity or less). **Not when:** the loss is not squared error; the clean "bias² + variance + noise" split is derived for squared error (the setup of [sk-bias-variance](https://scikit-learn.org/stable/auto_examples/ensemble/plot_bias_variance.html)). It is also not the full story for heavily over-parameterised models ([Belkin et al. 2019](https://arxiv.org/abs/1812.11118)).
- **Best practices:**
  - Treat bias and variance as properties of an estimator and its hyperparameters, and choose both so that each is low ([sk-learning-curve](https://scikit-learn.org/stable/modules/learning_curve.html)).
  - Diagnose with `validation_curve` (one hyperparameter) and `learning_curve` (training-set size), with `cv=5` ([sk-learning-curve](https://scikit-learn.org/stable/modules/learning_curve.html)).
  - Cut variance by averaging: bagging trees lowered variance from 0.0152 to 0.0092 while bias² moved only from 0.0003 to 0.0004 ([sk-bias-variance](https://scikit-learn.org/stable/auto_examples/ensemble/plot_bias_variance.html)).
  - More data reduces variance, but "you should only collect more training data if the true function is too complex to be approximated by an estimator with a lower variance" ([sk-learning-curve](https://scikit-learn.org/stable/modules/learning_curve.html)).
- **Common mistakes:**
  - Choosing complexity by training error. The most complex model always wins on train and loses on validation; in scikit-learn's demo, degree 15 has a CV MSE of 1.83e+08 ([sk-under-over](https://scikit-learn.org/stable/auto_examples/model_selection/plot_underfitting_overfitting.html)).
  - Collecting more data for a high-bias model. Train and validation scores plateau together at a low value ([sk-learning-curve](https://scikit-learn.org/stable/modules/learning_curve.html)).
  - Teaching the U-curve as universal. Past the interpolation point, test error can fall again ("double descent", [Belkin et al.](https://arxiv.org/abs/1812.11118)).
- **Measured by:** repeated resampling. Fit on many independent training sets, then compute bias² = (f(x) − mean prediction)², variance = variance of the predictions across sets, and noise = variance of the targets. scikit-learn uses 50 sets of 50 points and noise sd 0.1 ([sk-bias-variance](https://scikit-learn.org/stable/auto_examples/ensemble/plot_bias_variance.html)).
- **Facts with numbers:**
  - Tree: error 0.0255 = 0.0003 bias² + 0.0152 variance + 0.0098 noise.
  - Bagged trees: error 0.0196 = 0.0004 bias² + 0.0092 variance + 0.0098 noise ([sk-bias-variance](https://scikit-learn.org/stable/auto_examples/ensemble/plot_bias_variance.html)).
- **Infographic check:**
  - "Error = bias² + variance + noise" is correct for squared error.
  - The U-shape, which the card labels "conceptual", is the classical picture. [Belkin et al.](https://arxiv.org/abs/1812.11118) extend it. The card is not wrong, but it is incomplete for deep nets.
- **Exercise:**
  - *Setup:* the visitor sets the polynomial degree (1-15) and the training size n (20/50/200). The page draws 50 training sets from f(x) = cos(1.5πx) + N(0, 0.1²). It fits each set by least squares (QR on x scaled to [-1, 1]), overlays the curves and plots measured bias², variance and their sum against degree.
  - *GOAL:* at n = 50, pick the degree with the lowest measured total error (within 10 % of the minimum over all degrees). Then switch to n = 200 and find that the best degree is the same or higher. This teaches that the right complexity depends on the amount of data.
- **Tie-in:** passage 31 (Sensata, "feature engineering, hyperparameter tuning and model selection to a 90% detection rate").

## 13 · Overfitting and Underfitting

- **When to use:** whenever the training score and the validation score differ, or both are poor. **Not when:** the validation data comes from another distribution (drift); then the gap is a data problem, not a capacity problem ([MLCC overfitting](https://developers.google.com/machine-learning/crash-course/overfitting/overfitting)).
- **Best practices:**
  - Read train and validation curves together:
    - both low means underfitting;
    - train high and validation low means overfitting;
    - "A low training score and a high validation score is usually not possible" ([sk-learning-curve](https://scikit-learn.org/stable/modules/learning_curve.html)).
  - Use early stopping on a held-out split:
    - `MLPClassifier(early_stopping=True)` sets aside `validation_fraction=0.1` and stops after `n_iter_no_change=10` epochs without improvement (default `early_stopping=False`) ([sk-MLP](https://scikit-learn.org/stable/modules/generated/sklearn.neural_network.MLPClassifier.html)).
    - Hugging Face `Trainer` defaults to `eval_strategy="no"` and `load_best_model_at_end=False`, so turn both on to keep the best checkpoint ([HF Trainer](https://huggingface.co/docs/transformers/main_classes/trainer)).
  - Regularise. Search L2 `alpha` over `10.0 ** -np.arange(1, 7)` with GridSearchCV ([sk-MLP guide](https://scikit-learn.org/stable/modules/neural_networks_supervised.html)). `MLPClassifier` defaults to `alpha=0.0001` ([sk-MLP](https://scikit-learn.org/stable/modules/generated/sklearn.neural_network.MLPClassifier.html)).
- **Common mistakes:**
  - Judging by training loss alone. The overfit curve keeps falling on train while validation loss rises ([MLCC overfitting](https://developers.google.com/machine-learning/crash-course/overfitting/overfitting)).
  - A training set that does not represent real data. This is one of the two causes MLCC lists for overfitting ([MLCC overfitting](https://developers.google.com/machine-learning/crash-course/overfitting/overfitting)).
  - Leaving logistic regression unregularised. With many features the loss is driven toward 0, so use L2 or early stopping ([MLCC log loss](https://developers.google.com/machine-learning/crash-course/logistic-regression/loss-regularization)).
- **Measured by:** cross-validated MSE per degree. scikit-learn uses 10-fold CV, 30 samples, noise sd 0.1 and degrees 1/4/15 ([sk-under-over](https://scikit-learn.org/stable/auto_examples/model_selection/plot_underfitting_overfitting.html)).
- **Facts with numbers:** validation MSE is 0.408 (degree 1), 0.0432 (degree 4) and 1.83e+08 (degree 15) ([sk-under-over](https://scikit-learn.org/stable/auto_examples/model_selection/plot_underfitting_overfitting.html)).
- **Infographic check:** the card's underfit bar has validation MSE 0.26 below train MSE 0.31. scikit-learn calls low-train/high-validation "usually not possible" ([sk-learning-curve](https://scikit-learn.org/stable/modules/learning_curve.html)), so the explainer should not copy that pair. The fixes the card lists (capacity; more data, regularisation, early stopping) match the sources.
- **Exercise:**
  - *Setup:* the visitor sets the degree (1-15), n (15-200) and an L2 strength. The page shows train MSE vs 10-fold CV MSE bars and the fitted curve on the 30-point cosine setup.
  - *GOAL:* bring CV MSE ≤ 0.05 with a train-CV gap ≤ 0.03. Then hold degree 15 and reach the same target using only n and L2. This teaches that regularisation and more data fix overfitting without lowering the degree.
- **Tie-in:** passage 31 (hyperparameter tuning and model selection).

## 14 · Train, Validation, and Test Data

- **When to use:** in every supervised project before any tuning. **Not when:**
  - the data is small; use cross-validation, because three sets "drastically reduce the number of samples" ([sk-CV](https://scikit-learn.org/stable/modules/cross_validation.html));
  - the data is ordered by time or grouped; use `TimeSeriesSplit` or `GroupKFold` instead of a random split ([sk-CV](https://scikit-learn.org/stable/modules/cross_validation.html)).
- **Best practices:**
  - Split about 70/15/15. MLCC calls it "a much better split" than 80/20 and notes 15 % "may or may not be enough" for statistical significance ([MLCC splits](https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets)).
  - Know the scikit-learn defaults:
    - `train_test_split` defaults to `test_size=0.25` with `shuffle=True`; pass `stratify=y` for classification ([sk-tts](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.train_test_split.html));
    - `cross_val_score` defaults to 5-fold (3-fold before v0.22), uses StratifiedKFold for classifiers and does not shuffle ([sk-cvs](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.cross_val_score.html)).
  - Tune with nested CV when no separate test set exists ([sk-nested](https://scikit-learn.org/stable/auto_examples/model_selection/plot_nested_cross_validation_iris.html)).
- **Common mistakes:**
  - Tuning on the test set. Knowledge of the test set "leaks" in, and the metrics stop reporting generalization ([sk-CV](https://scikit-learn.org/stable/modules/cross_validation.html)).
  - Reusing the same test and validation sets. They "wear out" with repeated use, so refresh them with new data ([MLCC splits](https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets)).
  - Duplicates across splits. "The only fair test of a model is against new examples, not duplicates" ([MLCC splits](https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets)).
- **Measured by:** the gap between the score chosen during search and a fresh hold-out. On iris, non-nested CV beat nested CV by 0.0076 on average (sd 0.0078, 30 trials) ([sk-nested](https://scikit-learn.org/stable/auto_examples/model_selection/plot_nested_cross_validation_iris.html)).
- **Infographic check:** 70/15/15, the three roles and "small dataset? use k-fold" all match the sources. No contradiction.
- **Exercise:**
  - *Setup:* a synthetic 2-class dataset of 600 points, plus a hidden "future" set of 5,000. The visitor drags the split boundaries and runs a 40-setting k-NN/L2 search. They choose whether to select by validation or by test.
  - *Shown:* the reported score vs the score on the future set.
  - *GOAL:* make the reported score land within 0.02 of the future score. Selecting by test shows the optimism directly.
- **Tie-in:** passage 63 ("held-out test sets scored with precision, recall, F1").

## 15 · Data Leakage: The Hidden Machine Learning Mistake

- **When to use:** at every preprocessing, feature-selection or split decision. **Not when:** leakage is not a technique to "use"; there is no case where it is acceptable for an evaluation.
- **Best practices:**
  - Split first.
  - Never `fit` on test data. Call `fit_transform` on train and `transform` on test ([sk-pitfalls](https://scikit-learn.org/stable/common_pitfalls.html)).
  - Wrap the scaler, imputer, PCA and selector in a `Pipeline` so cross-validation and search refit them per fold ([sk-pitfalls](https://scikit-learn.org/stable/common_pitfalls.html)).
  - Use time- and group-aware splitters:
    - shuffling time-ordered news articles gives "an inflated validation score";
    - `GroupKFold` keeps a subject out of both sides at once ([sk-CV](https://scikit-learn.org/stable/modules/cross_validation.html)).
- **Common mistakes:**
  - Preprocessing (scaling, selection) fitted on all data before the split. This produces optimistic test scores ([sk-pitfalls](https://scikit-learn.org/stable/common_pitfalls.html)).
  - A random split of temporal data. The model sees samples near in time to the test samples ([sk-CV](https://scikit-learn.org/stable/modules/cross_validation.html)).
  - The same subject in both train and test. The model fails on new subjects ([sk-CV](https://scikit-learn.org/stable/modules/cross_validation.html)).
  - Duplicate examples across splits ([MLCC splits](https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets)).
- **Measured by:** the gap between the in-pipeline CV score and the score on truly later or new-group data, plus a random-label sanity check. Any score far above chance on random labels means a leak.
- **Facts with numbers:**
  - With 200 samples, 10,000 random features and random labels, `SelectKBest(k=25)` fitted before the split gives accuracy 0.76. Split first or use a Pipeline and it drops to 0.5; under `cross_val_score` it is 0.43 ± 0.05 ([sk-pitfalls](https://scikit-learn.org/stable/common_pitfalls.html)).
  - Leakage affected 329 papers across 17 fields, sorted into 8 leakage types ([Kapoor & Narayanan](https://arxiv.org/abs/2207.07048)).
- **Infographic check:** the three leak types (target, temporal, group) and "split first, fit the scaler on train" match the sources. No contradiction.
- **Exercise:**
  - *Setup:* rebuild scikit-learn's experiment in TypeScript: 200 × 10,000 Gaussian features, random labels, top-25 features by |correlation|, and a nearest-centroid or logistic classifier. The visitor toggles "select before split" vs "select inside each fold".
  - *GOAL:* the leaky order shows accuracy ≈ 0.75 on random labels. Fix the pipeline until accuracy sits in 0.5 ± 0.1 across 5 reseeds.
  - *Optional second tab:* a time split vs a random split on a drifting series.
- **Tie-in:** none supported.

## 17 · Gradient Descent: Moving Toward Lower Loss

- **When to use:** with differentiable losses and large data or many parameters. **Not when:** a closed form or a better solver exists for small problems:
  - for regression under ~10,000 samples scikit-learn suggests Ridge, Lasso or ElasticNet over SGD ([sk-SGD](https://scikit-learn.org/stable/modules/sgd.html));
  - `lbfgs` "can converge faster and perform better" on small datasets ([sk-MLP](https://scikit-learn.org/stable/modules/generated/sklearn.neural_network.MLPClassifier.html)).
- **Best practices:**
  - Scale the features first: SGD "is sensitive to feature scaling", so use `make_pipeline(StandardScaler(), SGDClassifier())` ([sk-SGD](https://scikit-learn.org/stable/modules/sgd.html)).
  - Shuffle the data (`shuffle=True` is the default) ([sk-SGD](https://scikit-learn.org/stable/modules/sgd.html)).
  - First guess for `max_iter = ceil(10**6 / n)` ([sk-SGD](https://scikit-learn.org/stable/modules/sgd.html)).
  - Know the PyTorch defaults:
    - `torch.optim.SGD`: lr = 0.001, momentum = 0, weight_decay = 0, nesterov = False ([PyTorch SGD](https://docs.pytorch.org/docs/2.15/generated/torch.optim.SGD.html));
    - `AdamW`: lr = 1e-3, betas = (0.9, 0.999), eps = 1e-8, weight_decay = 0.01 ([PyTorch AdamW](https://docs.pytorch.org/docs/2.15/generated/torch.optim.AdamW.html)).
  - Start with a well-established optimizer (SGD with Nesterov momentum, Adam, NAdam) ([tuning playbook](https://github.com/google-research/tuning_playbook)).
- **Common mistakes:**
  - Unscaled features. Progress is slow, or no single learning rate suits every weight; the loss crawls ([sk-SGD](https://scikit-learn.org/stable/modules/sgd.html)).
  - Stopping on a fixed step count instead of when the loss stops falling ([MLCC GD](https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent)).
  - Expecting a global minimum on non-convex losses. Only linear models are guaranteed a convex surface ([MLCC GD](https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent)).
- **Measured by:**
  - the loss curve, which converges when "additional iterations don't reduce loss more" ([MLCC GD](https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent));
  - on convex problems, the gap to the closed-form optimum.
- **Facts with numbers:** MLCC's 7-car example starts at w = 0, b = 0 with MSE 303.71 and lr 0.01. The loss falls 170.84 → 103.17 → 68.70 → 51.13 → 42.17 over the next five iterations ([MLCC GD](https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent)).
- **Infographic check:** the update rule and the worked values match a derivation. "Repeat until the loss stops improving" matches MLCC. No contradiction.
- **Exercise:**
  - *Setup:* linear regression on 200 synthetic points with two features on very different scales (e.g. 0-1 and 0-1000). The visitor sets η, steps or runs, and can toggle standardisation.
  - *Shown:* the 2-D contour path, the loss table and the closed-form optimum.
  - *GOAL:* reach loss within 1 % of the optimum in ≤ 100 steps. This is only achievable with standardised features.
- **Tie-in:** none supported.

## 18 · Learning Rate: Too Small, Too Large, or Just Right

- **When to use:** for every gradient-based training run; it is usually the first hyperparameter to tune. **Not when:** using closed-form solvers or L-BFGS without a learning rate.
- **Best practices:**
  - Use a non-constant schedule, preferably linear or cosine decay, but "start with a constant learning rate before adding fancy decay schedules" ([tuning playbook](https://github.com/google-research/tuning_playbook)).
  - Know the Hugging Face `Trainer` defaults: `learning_rate=5e-5`, `lr_scheduler_type="linear"`, `warmup_steps=0` (a float in [0, 1) is a ratio of steps), `max_grad_norm=1.0` ([HF Trainer](https://huggingface.co/docs/transformers/main_classes/trainer)).
  - When the batch size changes, retune the learning rate: changing the batch size "typically requires starting the tuning process all over again" ([tuning playbook](https://github.com/google-research/tuning_playbook)).
  - Linear scaling plus warmup trained ResNet-50 at batch 8,192 on 256 GPUs in about 1 hour at small-batch accuracy ([Goyal et al.](https://arxiv.org/abs/1706.02677)).
  - scikit-learn `SGDClassifier` defaults to `learning_rate='optimal'`, η = 1/(α(t₀ + t)), under which `eta0` has no effect. `'adaptive'` divides η by 5 on a plateau ([sk-SGD](https://scikit-learn.org/stable/modules/sgd.html)).
- **Common mistakes:**
  - Too small: "too many iterations to converge"; the loss curve is nearly flat.
  - Too large: "never converges"; the loss oscillates or rises ([MLCC hyperparameters](https://developers.google.com/machine-learning/crash-course/linear-regression/hyperparameters)).
  - Copying a learning rate across batch sizes or models. "The ideal learning rate is problem-dependent" ([MLCC hyperparameters](https://developers.google.com/machine-learning/crash-course/linear-regression/hyperparameters)).
- **Measured by:** the training-loss curve and the validation metric over a log-spaced η sweep.
- **Facts with numbers:**
  - Derivation: on L = θ², θ ← (1 − 2η)θ, so the iteration converges iff 0 < η < 1, and η = 0.5 reaches the minimum in one step.
  - Derivation: for L = ½λθ², the stable range is η < 2/λ, so the steepest direction sets the limit.
  - MLCC example: a gradient of 2.5 with η = 0.01 moves the parameter by 0.025 ([MLCC hyperparameters](https://developers.google.com/machine-learning/crash-course/linear-regression/hyperparameters)).
- **Infographic check:** the factors 0.94 / 0.40 / −1.10 are correct. "Just right" at 0.3 is fine, though 0.5 is optimal for this exact curve (a teaching note, not an error).
- **Exercise:**
  - *Setup:* the visitor sets η (log slider) and toggles warmup and cosine decay on an ill-conditioned quadratic L = ½(θ₁² + 25θ₂²).
  - *Shown:* the path, the loss curve and the stability limit 2/25 = 0.08 (derivation).
  - *GOAL:* reach L < 1e-3 in ≤ 150 steps. A constant η just under 0.08 zig-zags; adding decay meets the target, which teaches tuning plus a schedule.
- **Tie-in:** none supported.

## 19 · Batch vs Stochastic vs Mini-Batch Gradient Descent

- **When to use:** mini-batch is the deep-learning default. **Not when:**
  - the dataset fits in memory and is small; full-batch or L-BFGS is simpler, and `MLPClassifier`'s `lbfgs` uses no minibatches ([sk-MLP](https://scikit-learn.org/stable/modules/generated/sklearn.neural_network.MLPClassifier.html));
  - you are tuning batch size for accuracy; do not ([tuning playbook](https://github.com/google-research/tuning_playbook)).
- **Best practices:**
  - Treat batch size as a speed/hardware knob. It "should _not be_ treated as a tunable hyperparameter for validation set performance", and the ideal is often "the largest batch size supported by the available hardware" ([tuning playbook](https://github.com/google-research/tuning_playbook)).
  - Know the defaults:
    - `MLPClassifier`: `batch_size='auto'` = min(200, n_samples) ([sk-MLP](https://scikit-learn.org/stable/modules/generated/sklearn.neural_network.MLPClassifier.html));
    - HF `per_device_train_batch_size=8`, where global batch = per-device × devices ([HF Trainer](https://huggingface.co/docs/transformers/main_classes/trainer)).
  - Average the loss, not the sum, so that batch size and learning rate can be tuned separately ([MLCC log loss](https://developers.google.com/machine-learning/crash-course/logistic-regression/loss-regularization)).
  - Retune the learning rate when the batch size changes ([tuning playbook](https://github.com/google-research/tuning_playbook)).
- **Common mistakes:**
  - Very large batches without retuning. Keskar et al. report a "generalization gap" with sharp minima ([Keskar et al.](https://arxiv.org/abs/1609.04836)).
  - Pure SGD with a constant rate. It is "very noisy" throughout the loss curve ([MLCC hyperparameters](https://developers.google.com/machine-learning/crash-course/linear-regression/hyperparameters)).
  - Comparing runs by epochs instead of by updates or wall-clock. Full-batch makes only 1 update per epoch.
- **Measured by:** the loss vs examples processed and vs wall-clock, and the final validation metric at equal compute.
- **Facts with numbers:** with 1,000 examples and 20 epochs, full-batch makes 20 updates, SGD 20,000 and batch 100 makes 200 ([MLCC hyperparameters](https://developers.google.com/machine-learning/crash-course/linear-regression/hyperparameters)).
- **Infographic check:**
  - "B = 32-512" matches the range Keskar et al. cite as typical ([Keskar et al.](https://arxiv.org/abs/1609.04836)).
  - The Google tuning playbook adds that larger is fine when retuned.
  - "Can escape shallow spots" is consistent with Keskar's small-batch noise and flat-minima argument.
- **Exercise:**
  - *Setup:* logistic regression on 2,000 synthetic 2-D points. The visitor sets B ∈ {1, 8, 32, 128, 2000} and η under a fixed budget of 5 epochs.
  - *Shown:* the contour path, updates/epoch = ⌈N/B⌉ and validation log-loss vs examples seen.
  - *GOAL:* reach validation log-loss ≤ target (calibrate at build, e.g. ≤ 1.1 × the optimum) within budget. Full batch runs out of updates; B = 1 stays noisy.
- **Tie-in:** passage 9 (GPU training, "maximizing GPU utilization"); use it only for the hardware angle.

## 20 · Loss Functions: Measuring Prediction Error

- **When to use:**
  - MSE when large errors should cost more;
  - MAE or Huber when outliers should not dominate ([MLCC loss](https://developers.google.com/machine-learning/crash-course/linear-regression/loss));
  - log loss for probabilities ([MLCC log loss](https://developers.google.com/machine-learning/crash-course/logistic-regression/loss-regularization)).
- **Not when:** squared loss on a sigmoid output; MLCC explains why log loss replaces it ([MLCC log loss](https://developers.google.com/machine-learning/crash-course/logistic-regression/loss-regularization)).
- **Best practices:**
  - Feed raw logits, not probabilities:
    - `CrossEntropyLoss` expects "unnormalized logits"; defaults are reduction 'mean', label_smoothing 0.0, ignore_index −100 ([PyTorch CE](https://docs.pytorch.org/docs/2.15/generated/torch.nn.CrossEntropyLoss.html));
    - `BCEWithLogitsLoss` "is more numerically stable than using a plain Sigmoid followed by a BCELoss" ([PyTorch BCEWithLogits](https://docs.pytorch.org/docs/2.15/generated/torch.nn.BCEWithLogitsLoss.html)).
  - For imbalance, set `pos_weight` to negatives/positives, e.g. 300/100 = 3 ([PyTorch BCEWithLogits](https://docs.pytorch.org/docs/2.15/generated/torch.nn.BCEWithLogitsLoss.html)).
  - For robust regression, use `HuberRegressor(epsilon=1.35)` (default); a smaller epsilon is more robust ([sk-Huber](https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.HuberRegressor.html)).
- **Common mistakes:**
  - Softmax before `CrossEntropyLoss`, i.e. a double softmax. Gradients flatten and training slows.
  - MSE on data with outliers. The fit is pulled toward the outliers ([MLCC loss](https://developers.google.com/machine-learning/crash-course/linear-regression/loss)).
  - Optimising one loss while reporting a mismatched metric. Pick the loss for the business cost ([MLCC loss](https://developers.google.com/machine-learning/crash-course/linear-regression/loss)).
- **Measured by:** the held-out value of the same loss. For probabilities, use a strictly consistent score (log loss, Brier) ([sk-metrics](https://scikit-learn.org/stable/modules/model_evaluation.html)).
- **Facts with numbers:**
  - Ten points with 4 errors of 1 give MSE 0.4.
  - Two errors of 2 give MSE 0.8, so squaring makes the larger errors cost 4× each ([MLCC loss](https://developers.google.com/machine-learning/crash-course/linear-regression/loss)).
  - Derivation: BCE for y = 1, p = 0.9 is −ln 0.9 = 0.105; for p = 0.1 it is 2.303.
- **Infographic check:** all values are correct. "MSE suits regression" is incomplete; the sources recommend MAE or Huber when outliers are noise.
- **Exercise:**
  - *Setup:* 30 points on a line. The visitor drags one outlier and picks MSE / MAE / Huber. The page refits the line (closed form for MSE, IRLS for MAE and Huber in TS) and shows slope, intercept and loss.
  - *GOAL:* with the outlier 20 units off, keep the fitted slope within 5 % of the true slope. Only MAE or Huber passes.
  - *Second tab:* drag p for BCE vs MSE on a probability.
- **Tie-in:** none supported.

## 54 · Evaluating LLMs: Accuracy Is Not the Only Metric

- **When to use:** before choosing a model or prompt, and on every change ("Evaluation is a continuous process", [OpenAI evals](https://developers.openai.com/api/docs/guides/evaluation-best-practices)). **Not when:** generic benchmarks are the only evidence; OpenAI lists "overly generic metrics" (perplexity, BLEU) and "vibe-based" evaluation as anti-patterns ([OpenAI evals](https://developers.openai.com/api/docs/guides/evaluation-best-practices)).
- **Best practices:**
  - Build task-specific eval sets that mirror the real distribution and include edge cases ([Anthropic tests](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)).
  - Make success criteria measurable, e.g. "<0.1 % of outputs out of 10,000 trials flagged for toxicity" ([Anthropic tests](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)).
  - Automate grading in order: code-based (exact match, string match), then LLM-graded, then human. "More questions with slightly lower signal automated grading" beats fewer hand-graded ones ([Anthropic tests](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)).
  - Grade with a different model than the one generating ([Anthropic tests](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)).
  - Scale an LLM judge only after it agrees with human labels, and control for its biases ([OpenAI evals](https://developers.openai.com/api/docs/guides/evaluation-best-practices)).
  - Cover several metric families: HELM uses 7 (accuracy, calibration, robustness, fairness, bias, toxicity, efficiency) ([HELM](https://arxiv.org/abs/2211.09110)).
  - Include security failure modes from the OWASP LLM Top 10 2025, e.g. LLM01 Prompt Injection and LLM09 Misinformation ([OWASP](https://genai.owasp.org/llm-top-10/)).
- **Common mistakes:**
  - An unvalidated LLM judge: position, verbosity and self-enhancement bias skew rankings ([Zheng et al.](https://arxiv.org/abs/2306.05685)).
  - Eval data that does not match production traffic ([OpenAI evals](https://developers.openai.com/api/docs/guides/evaluation-best-practices)).
  - A single headline score hiding cost and latency trade-offs ([HELM](https://arxiv.org/abs/2211.09110)).
- **Measured by:**
  - exact match or pass@k for checkable tasks;
  - judge-human agreement for rubric tasks;
  - p95 latency and cost per request from telemetry.
- **Facts with numbers:**
  - GPT-4 as judge reaches over 80 % agreement with humans, the same level as human-human agreement ([Zheng et al.](https://arxiv.org/abs/2306.05685)).
  - Codex solves 28.8 % of HumanEval with 1 sample and 70.2 % with 100 samples per problem, which shows why pass@k depends on k ([Chen et al.](https://arxiv.org/abs/2107.03374)).
  - Before HELM, models were evaluated on 17.9 % of core scenarios on average; HELM raises this to 96.0 % ([HELM](https://arxiv.org/abs/2211.09110)).
- **Infographic check:** the multi-metric framing matches HELM, OpenAI and Anthropic. No contradiction. The bars are illustrative, not data.
- **Exercise:** this is a SIMULATION and must be labelled as such. No live model runs.
  - *Setup:* a fixed, pre-written set of 40 question/answer pairs from two "models", with human pass/fail labels and recorded latency and cost.
  - *Visitor:* (a) builds a grader from rules (exact match, normalised match, required-keyword, length cap); (b) sets the metric weights.
  - *Computed:* grader-vs-human agreement and Cohen's κ, then the weighted winner.
  - *GOAL:* reach ≥ 90 % agreement with the human labels before the weighted scoreboard unlocks. This teaches "validate the grader first".
- **Tie-in:** passage 63 ("Human-in-the-loop review, LLM-as-a-judge, held-out test sets ..."), 65 (writer and separate reviewer model, deterministic validators), 66 (golden dataset, eval harness).

## 55 · Precision, Recall, and F1 Score

- **When to use:** for imbalanced classification, or when the costs of false positives and false negatives differ. F1 is "preferable to accuracy for class-imbalanced data" ([MLCC metrics](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall)). **Not when:**
  - true negatives matter, since F1 ignores TN (F1 = 2TP/(2TP + FP + FN));
  - the costs are known and unequal; tune the threshold to the cost instead.
- **Best practices:**
  - Choose the threshold for the use case. The 0.5 default is "most certainly not ideal for most use cases" ([sk-threshold](https://scikit-learn.org/stable/modules/classification_threshold.html)).
  - `TunedThresholdClassifierCV` defaults to balanced accuracy with 5-fold stratified CV ([sk-threshold](https://scikit-learn.org/stable/modules/classification_threshold.html)).
  - Do not tune the threshold on the training data ([sk-threshold](https://scikit-learn.org/stable/modules/classification_threshold.html)).
  - For multiclass, set `average` deliberately ([sk-metrics](https://scikit-learn.org/stable/modules/model_evaluation.html)):
    - `macro` weights classes equally;
    - `weighted` weights by support;
    - `micro` weights each sample-class pair.
  - Set `zero_division` deliberately ([sk-metrics](https://scikit-learn.org/stable/modules/model_evaluation.html)).
- **Common mistakes:**
  - Reporting accuracy on rare positives. With 1 % positives, all-negative scores 99 % ([MLCC metrics](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall)).
  - Optimising recall alone. The model flags everything and precision collapses; the two trade off as the threshold moves ([MLCC metrics](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall)).
  - Using the wrong `pos_label` in a scorer ([sk-threshold](https://scikit-learn.org/stable/modules/classification_threshold.html)).
- **Measured by:** the confusion matrix on a held-out set; P, R and F1 per class; a precision-recall curve over thresholds.
- **Facts with numbers:** in MLCC's example (5 TP, 2 FN), recall = 5/7 ≈ 0.714. When P and R are far apart, F1 is close to the worse of the two ([MLCC metrics](https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall)).
- **Infographic check:** 0.80 / 0.67 / 0.73 / 0.85 are correct (derivation: F1 = 80/110 = 0.727). No contradiction.
- **Exercise:**
  - *Setup:* 1,000 fixed scores with 5 % positives. The visitor drags the threshold and sees the live confusion matrix, P, R, F1 and accuracy, plus an "always negative" baseline (accuracy 0.95).
  - *GOAL:* reach recall ≥ 0.90 with precision ≥ 0.50 (calibrate the scores at build so the target is feasible but narrow). Accuracy barely moves, which teaches why it misleads.
- **Tie-in:** passages 6 / 71 (Pontech, "Evaluated models with precision, recall, F1, mAP, IoU and confusion matrices") and 63.

## 56 · ROC Curve and AUC

- **When to use:** to compare rankers independently of the threshold when classes are roughly balanced. **Not when:** data is imbalanced; prefer precision-recall curves ([MLCC ROC](https://developers.google.com/machine-learning/crash-course/classification/roc-and-auc)). ROC "can be deceptive" there, and the PR baseline is P/(P + N) ([Saito & Rehmsmeier](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0118432)).
- **Best practices:**
  - Pass the positive-class probability, `predict_proba(X)[:, 1]` ([sk-metrics](https://scikit-learn.org/stable/modules/model_evaluation.html)).
  - Use `max_fpr` when only the low-FPR region matters ([sk-metrics](https://scikit-learn.org/stable/modules/model_evaluation.html)).
  - For multiclass, choose `multi_class='ovr'` or `'ovo'` ([sk-metrics](https://scikit-learn.org/stable/modules/model_evaluation.html)).
  - Use `average_precision_score` rather than the trapezoidal `auc` on a PR curve; linear interpolation is "overly-optimistic" ([sk-metrics](https://scikit-learn.org/stable/modules/model_evaluation.html)).
  - Pick the operating point by cost: low FPR when false positives are costly, high TPR when misses are ([MLCC ROC](https://developers.google.com/machine-learning/crash-course/classification/roc-and-auc)).
- **Common mistakes:**
  - Calling a high AUC "good" on rare positives while precision is low ([Saito & Rehmsmeier](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0118432)).
  - Passing hard labels instead of scores. The ROC collapses to a single point.
  - Treating AUC as calibration. AUC only measures ranking; use log loss or Brier for probabilities ([sk-metrics](https://scikit-learn.org/stable/modules/model_evaluation.html)).
- **Measured by:**
  - `roc_auc_score`, which equals the Mann-Whitney probability;
  - TPR at a fixed FPR;
  - PR-AUC for imbalanced data.
- **Facts with numbers:**
  - AUC = the probability that a random positive outranks a random negative; 1.0 is perfect, 0.5 is random, and < 0.5 is worse than chance ([MLCC ROC](https://developers.google.com/machine-learning/crash-course/classification/roc-and-auc)).
  - Derivation: for N(d, 1) vs N(0, 1), AUC = Φ(d/√2). d = 1.6 gives 0.871, and AUC ≥ 0.90 needs d ≥ 1.81.
- **Infographic check:** the card prints AUC 0.85 for N(1.6, 1) vs N(0, 1); the population value is 0.87 (derivation). That is fine only if labelled a sample estimate. Its PR caveat matches the sources.
- **Exercise:**
  - *Setup:* the visitor sets the separation d, the prevalence (50 % → 1 %) and the threshold.
  - *Computed:* ROC (exact from the normal CDF, plus a sampled version), AUC by Mann-Whitney, and average precision.
  - *GOAL 1:* set d so AUC ≥ 0.90.
  - *GOAL 2:* drop the prevalence to 1 % and observe that AUC is unchanged while AP falls sharply (compute the exact value at build). Then find the threshold with FPR ≤ 0.05 and report its precision.
- **Tie-in:** none supported (no passage mentions ROC/AUC).


# Research C: topics 21-31 (neural networks and computer vision)

Sources are primary unless marked. URL keys used below:
- [MLCC-BP] https://developers.google.com/machine-learning/crash-course/neural-networks/backpropagation
- [MLCC-ACT] https://developers.google.com/machine-learning/crash-course/neural-networks/activation-functions
- [MLCC-NODE] https://developers.google.com/machine-learning/crash-course/neural-networks/nodes-hidden-layers
- [MLCC-REG] https://developers.google.com/machine-learning/crash-course/overfitting/regularization
- [PT-INIT] https://docs.pytorch.org/docs/2.15/nn.init.html
- [PT-BN] https://docs.pytorch.org/docs/2.15/generated/torch.nn.BatchNorm2d.html
- [PT-DROP] https://docs.pytorch.org/docs/2.15/generated/torch.nn.Dropout.html
- [PT-CONV] https://docs.pytorch.org/docs/2.15/generated/torch.nn.Conv2d.html
- [PT-POOL] https://docs.pytorch.org/docs/2.15/generated/torch.nn.MaxPool2d.html
- [PT-CLIP] https://docs.pytorch.org/docs/2.15/generated/torch.nn.utils.clip_grad_norm_.html
- [PT-GC] https://docs.pytorch.org/docs/2.15/generated/torch.autograd.gradcheck.gradcheck.html
- [PT-MOD] https://docs.pytorch.org/docs/2.15/generated/torch.nn.Module.html
- [CS231N] https://cs231n.github.io/neural-networks-3/ (Stanford course notes; university course, not a blog)

## 21 · Backpropagation

**When to use / not**
- It is how every gradient-trained network gets its gradients. In practice you call autograd and do not write backprop by hand ([PT-GC]).
- Write backprop by hand only for a custom op, and then always check it against finite differences ([PT-GC], [CS231N]).

**Best practices**
- Check gradients with the centred difference (f(x+h) − f(x−h))/2h and h ≈ 1e-5. This is second-order accurate; the one-sided form has O(h) error ([CS231N]).
- Do the check in double precision. In PyTorch `gradcheck` defaults are eps=1e-6, atol=1e-5, rtol=1e-3, and "the default values are designed for input of double precision" ([PT-GC]).
- Watch the update-to-weight ratio (lr·grad / |w|). About 1e-3 is a rough healthy value ([CS231N]).

**Common mistakes**
- Single-precision gradient checks: relative error as high as 1e-2 even when the gradient is correct. The notes report 1e-2 falling to 1e-8 after switching to double ([CS231N]).
- h too small: round-off dominates and the check fails for no real bug ([CS231N]).
- Checking across a kink (ReLU at 0): a spurious mismatch, so 1e-4 can be acceptable there ([CS231N]).

**Measured / validated by**: relative error between the analytic and numeric gradient. Above 1e-2 is probably wrong; 1e-7 or less passes comfortably ([CS231N]).

**Facts with numbers**: update rule w ← w − η·∂L/∂w, with gradients from the chain rule, one backward pass ([MLCC-BP]). The thresholds above are from [CS231N]. The infographic entry is consistent with these sources.

**Exercise**: a fixed 2-2-1 tanh net with editable inputs and weights. The visitor steps the forward pass, then the backward pass, with gradients written on each edge, and sets the finite-difference step h on a log slider from 1e-1 to 1e-12. Shown: analytic gradient, numeric gradient and relative error per weight. JS numbers are float64, matching the double-precision advice. GOAL: find an h range where every weight's relative error is ≤ 1e-7, and observe that the error grows at both ends (truncation at large h, round-off at tiny h).

**Tie-in**: none in passages.txt supports hand-written backprop.

## 22 · Activation Functions: ReLU, Sigmoid, Tanh

**When to use / not**
- Use ReLU as the default for hidden layers: MLCC says "we still recommend starting with ReLU", and that ReLU is cheaper and less prone to vanishing gradients ([MLCC-ACT]).
- Use sigmoid for an output that must be a probability in (0, 1), not in deep hidden stacks. With random initialisation the logistic sigmoid is "unsuited for deep networks" because it saturates the top hidden layer (Glorot & Bengio 2010, https://proceedings.mlr.press/v9/glorot10a.html).
- Never use "no activation": "Linear operations performed on linear operations are still linear" ([MLCC-ACT]).

**Best practices**
- Pair the initialisation with the activation. `calculate_gain`: ReLU √2, tanh 5/3, sigmoid 1, linear 1 ([PT-INIT]).
- For ReLU, use He/Kaiming init: `kaiming_normal_` defaults are mode='fan_in', nonlinearity='leaky_relu', a=0, std = gain/√fan_mode ([PT-INIT]). He et al. derive it for rectifiers (https://arxiv.org/abs/1502.01852).
- If units die, switch to LeakyReLU: in PyTorch negative_slope defaults to 0.01, f(x) = max(0,x) + 0.01·min(0,x) (https://docs.pytorch.org/docs/2.15/generated/torch.nn.LeakyReLU.html).
- For classification, feed raw logits to the loss. `CrossEntropyLoss` expects "unnormalized logits" and applies LogSoftmax internally (https://docs.pytorch.org/docs/2.15/generated/torch.nn.CrossEntropyLoss.html).

**Common mistakes**
- Dead ReLUs: the unit outputs 0 and stops learning. Fixes: a lower learning rate, or LeakyReLU ([MLCC-BP]).
- Sigmoid or tanh in deep hidden layers: training plateaus from saturation (Glorot 2010, URL above).
- Applying softmax before CrossEntropyLoss: softmax gets applied twice and gradients shrink (follows from [CrossEntropyLoss doc above]).

**Measured / validated by**: the fraction of ReLU units that output 0 on a whole batch; the validation loss curve; per-layer gradient norms (see 25).

**Facts with numbers**:
- Ranges: sigmoid (0,1), tanh (−1,1), ReLU max(0,x) ([MLCC-ACT]).
- Maximum slopes: sigmoid σ'(0) = 0.25, tanh'(0) = 1 (calculus, no source needed).
- The entry's claim that layers "collapse into one linear map" matches [MLCC-ACT] and [MLCC-NODE].

**Exercise**: a concentric-circles 2D dataset (two rings, seeded) and a 2-8-8-1 MLP trained in TypeScript. The visitor picks the activation (none, sigmoid, tanh, ReLU) and the learning rate. Shown: the live decision boundary, accuracy, and the share of dead ReLUs. GOAL: reach ≥ 95% test accuracy within 1,000 steps. "None" cannot get much past chance, because its boundary is a straight line.

**Tie-in**: none.

## 23 · What a Neuron Computes

**When to use / not**
- Use it to explain the building block of every dense layer: a weighted sum of the inputs plus a bias, then an activation ([MLCC-NODE]).
- Do not present one neuron as able to solve non-linearly-separable problems: a neuron on its own is a linear model followed by a squashing function ([MLCC-NODE]).

**Best practices**
- Keep the bias. In PyTorch, layers have bias=True by default ([PT-CONV]; nn.Linear is the same).
- Initialise the weights small and random with fan-in scaling, as in Xavier: std = gain·√(2/(fan_in+fan_out)) ([PT-INIT]).
- Scale the inputs before training. Large raw inputs push z into the saturated zone of sigmoid or tanh (Glorot 2010, https://proceedings.mlr.press/v9/glorot10a.html).

**Common mistakes**
- Dropping the bias: the decision line is forced through the origin, so an AND/OR split becomes impossible.
- Unscaled inputs: z is huge, sigmoid outputs exactly 0 or 1, and the gradient is about 0.
- Reading the sigmoid output as a calibrated probability without checking calibration.

**Measured / validated by**: for one neuron, its accuracy on the toy points and its log loss.

**Facts with numbers**: the entry's example (z = −0.25, ReLU 0, σ(−0.25) = 0.4378) recomputes correctly. Definition source: [MLCC-NODE]. No contradiction found.

**Exercise**: four labelled 2D points: the AND truth table, then OR, then XOR. Sliders set w1, w2 and b. Shown: z, the sigmoid output per point, the decision line and the log loss. GOAL: classify AND 4/4 with log loss < 0.2, then OR. Then try XOR and see that no slider setting reaches 4/4, which leads into 24.

**Tie-in**: none.

## 24 · Why Deep Networks Use Many Layers

**When to use / not**
- Use depth when the target is compositional (images, speech, text). There are functions that a network with Θ(k³) layers and Θ(1) nodes per layer computes, while any network with O(k) layers needs Ω(2^k) nodes (Telgarsky 2016, https://arxiv.org/abs/1602.04485).
- For small tabular problems, a shallow model is often enough. Depth adds training difficulty: "Deeper neural networks are more difficult to train" (He et al. 2015, https://arxiv.org/abs/1512.03385).

**Best practices**
- Past roughly 20 layers, use residual connections. ResNets trained to 152 layers, "8x deeper than VGG nets but still having lower complexity", with 3.57% ImageNet test error, first in ILSVRC 2015 (https://arxiv.org/abs/1512.03385).
- Combine He initialisation ([PT-INIT]) and normalisation (topic 26) with depth.
- Compare architectures at an equal parameter or compute budget, on validation data.

**Common mistakes**
- Stacking plain layers without residuals or normalisation: training error gets worse as depth grows ([He 2015 above]).
- Adding depth to a tiny dataset: the network overfits, so the train/val gap widens.
- Over-reading layer visualisations. The entry itself warns that real features are untidy; the visualisation work by Zeiler & Fergus (https://arxiv.org/abs/1311.2901) is the source of the edges-to-parts picture.

**Measured / validated by**: validation accuracy as depth varies at a fixed parameter count; the training loss curve, to check it can be optimised at all.

**Facts with numbers**: Telgarsky's Θ(k³)-layer vs Ω(2^k)-node separation; ResNet-152 and its 3.57% error (URLs above). The entry is consistent with these sources.

**Exercise**: a two-spirals dataset (seeded) and a parameter budget of 300 weights. The visitor chooses 1 wide hidden layer or 2-4 narrow ones, and the activation. The page trains in TypeScript (full batch, Adam, 2,000 steps, a few seconds). Shown: the parameter count, test accuracy, and the regions each layer has learned. GOAL: reach ≥ 90% test accuracy within ≤ 300 parameters. Calibrate on the fixed seed so that one layer cannot reach the target and a deeper net can. *Weakness*: results depend on the seed, so fix the seed and show a "rerun 5 seeds" median.

**Tie-in**: none direct. Passage 30 (a custom four-layer CNN) fits better under 28.

## 25 · Vanishing and Exploding Gradients

**When to use / not**
- This is a diagnosis to check whenever a deep or recurrent network trains slowly, stalls, or gives a NaN loss ([MLCC-BP]).
- Not every stall is gradient trouble: rule out learning rate and data bugs first ([CS231N]).

**Best practices**
- Use ReLU-family activations: "The ReLU activation function can help prevent vanishing gradients" ([MLCC-BP]).
- Use variance-preserving initialisation: Xavier for tanh, He for ReLU; `mode='fan_in'` "preserves the magnitude of the variance of the weights in the forward pass" ([PT-INIT]).
- For exploding gradients, use batch norm or a lower learning rate ([MLCC-BP]), and gradient-norm clipping (Pascanu et al. 2013, https://arxiv.org/abs/1211.5063). In PyTorch: `clip_grad_norm_(params, max_norm, norm_type=2.0, error_if_nonfinite=False)`, which returns the total norm ([PT-CLIP]).
- Add residual connections for very deep nets (https://arxiv.org/abs/1512.03385).

**Common mistakes**
- Sigmoid with naive init in deep stacks: the early layers barely move (Glorot 2010, https://proceedings.mlr.press/v9/glorot10a.html).
- Clipping hides a real bug or a learning rate that is too high. Log the pre-clip norm that `clip_grad_norm_` returns ([PT-CLIP]).
- Uniform init without the gain: activations shrink or grow layer by layer.

**Measured / validated by**: per-layer gradient norms each step, and the ratio of the first layer's norm to the last; the update/weight ratio of about 1e-3 ([CS231N]); non-finite loss alarms (`error_if_nonfinite=True`) ([PT-CLIP]).

**Facts with numbers**:
- 0.25⁹ ≈ 3.8e-6 and 1.5⁹ ≈ 38.4 (checked arithmetic).
- Gains: ReLU √2, tanh 5/3 ([PT-INIT]).

**Contradiction / nuance**: the entry's "×0.25 per layer" counts only the sigmoid's slope. The real per-layer factor is the Jacobian, which includes the weights. That is why initialisation can partly offset the effect ([PT-INIT], Glorot 2010). State it as an upper bound for the activation-slope part only.

**Exercise**: a real random MLP of width 64 and depth 2-50, with one actual forward and backward pass in TypeScript. The visitor sets depth, activation, init (naive N(0,1)·s, Xavier, He) and a residual on/off toggle. Shown: a log-scale bar chart of gradient norm per layer. GOAL: at depth 30, keep the ratio of first-layer to last-layer gradient norm within [0.1, 10]. ReLU + He, or residual connections, achieve it; sigmoid + naive init does not.

**Tie-in**: none.

## 26 · Batch Normalization

**When to use / not**
- Use it in CNNs trained with moderate batches. Ioffe & Szegedy report "the same accuracy with 14 times fewer training steps" (https://arxiv.org/abs/1502.03167).
- Avoid it with tiny batches: "BN's error increases rapidly when the batch size becomes smaller". At batch size 2 on ResNet-50, GroupNorm has 10.6% lower error (https://arxiv.org/abs/1803.08494).

**Best practices**
- PyTorch defaults: eps=1e-5, momentum=0.1, affine=True, track_running_stats=True ([PT-BN]).
- Call `model.eval()` for inference. Dropout and BatchNorm change behaviour under eval ([PT-MOD]), and in eval BN uses its running estimates ([PT-BN]).
- Running stats are an exponential moving average: new = (1−momentum)·old + momentum·batch value ([PT-BN]).

**Common mistakes**
- Evaluating in train mode: predictions depend on the other samples in the batch, and accuracy fluctuates with batch composition ([PT-BN]).
- Too few warm-up steps before eval: the running mean and variance are still near their initial 0 and 1, so eval accuracy is far below train accuracy.
- Dropout before BN causes a "variance shift" between train and test (Li et al. 2018, https://arxiv.org/abs/1801.05134).

**Measured / validated by**: the train-mode vs eval-mode accuracy gap on the same data; the drift of the running stats; a batch-size sweep.

**Facts with numbers**:
- Training normalises with the biased variance (`correction=0`), but `running_var` stores the unbiased one ([PT-BN]). For the entry's batch 2, 4, 6, 8: the normalising σ² is 5 (matches the entry), but the stored running variance uses 20/3 ≈ 6.67.
- Normalised values: ±1.342, ±0.447.

**Contradiction / nuance**: the original motivation was "internal covariate shift". Santurkar et al. find "distributional stability of layer inputs has little to do with the success of BatchNorm"; it smooths the optimisation landscape instead (https://arxiv.org/abs/1805.11604). The entry does not claim covariate shift, so avoid adding it.

**Exercise**: a stream of batches drawn from a fixed distribution (μ=5, σ=2). The visitor sets batch size, momentum and the train/eval toggle, and presses "step". Shown: the batch μ and σ², the running mean and variance, and one fixed test input's normalised output under train vs eval mode. GOAL: get the running mean within 1% of its converged value, then show the test input's output is identical across 10 different batches in eval mode. With momentum 0.1 that takes at least 44 steps, since 0.9ⁿ ≤ 0.01 gives n ≥ 44 (arithmetic from [PT-BN]'s update rule).

**Tie-in**: none.

## 27 · Dropout

**When to use / not**
- Use it as a regulariser for large fully connected layers that overfit. It "significantly reduces overfitting" (Srivastava et al. 2014, https://jmlr.org/papers/v15/srivastava14a.html).
- Leave it off when the model underfits. At a rate of 1.0, "the model learns nothing" ([MLCC-BP]).

**Best practices**
- PyTorch's `nn.Dropout` defaults to p=0.5 (p = the drop probability). It scales the kept units by 1/(1−p) in training and is the identity in eval ([PT-DROP]).
- The paper's own settings: hidden units kept with probability 0.5 and inputs with 0.8 (that is, 20% input dropout) (https://jmlr.org/papers/volume15/srivastava14a/srivastava14a.pdf). Choose the rate on a validation set (same source).
- Always call `model.eval()` at inference ([PT-MOD]).

**Common mistakes**
- p convention flipped: in the paper p is the *retain* probability, in PyTorch it is the *drop* probability. Copying "p=0.8" from the paper into PyTorch drops 80% of units, and the model underfits.
- Forgetting eval(): inference is noisy and nondeterministic, and validation scores are worse.
- Dropout before BatchNorm causes the variance shift (https://arxiv.org/abs/1801.05134).

**Measured / validated by**: the gap between train and validation loss/accuracy across p; early stopping when the validation loss starts to rise ([MLCC-REG]).

**Facts with numbers**: the PyTorch default p=0.5 with 1/(1−p) scaling ([PT-DROP]); the paper's keep rates of 0.5 for hidden units and 0.8 for inputs (paper PDF above).

**Nuance**: the entry uses p as the drop rate, which matches PyTorch but is the reverse of the original paper. Label which convention the explainer uses.

**Exercise**: 40 noisy 2D training points, 400 validation points, and a 2-64-64-2 MLP trained in TypeScript. The visitor sets the drop rate p on a slider from 0 to 0.9, and a "next step" button shows a fresh mask. Shown: train and validation loss curves and the boundary. GOAL: reach validation accuracy ≥ the calibrated target (e.g. 88% on the seed) with a train/validation accuracy gap ≤ 5 points. p=0 overfits and p=0.9 underfits.

**Tie-in**: none.

## 28 · CNN Convolution

**When to use / not**
- Use it for grid data with local patterns (images, spectrograms), where weight sharing reduces parameters.
- Avoid it for tabular data that has no spatial order.

**Best practices**
- `Conv2d` defaults: stride=1, padding=0, dilation=1, bias=True, padding_mode='zeros' ([PT-CONV]).
- Output size: H_out = ⌊(H_in + 2p − d(k−1) − 1)/s + 1⌋ ([PT-CONV]). For the derivations, see Dumoulin & Visin (https://arxiv.org/abs/1603.07285).
- `padding='same'` keeps the size but "doesn't support any stride values other than 1" ([PT-CONV]). For 3×3 at stride 1, padding=1 does the same thing.

**Common mistakes**
- Forgetting the padding: the map shrinks by k−1 per layer, so deep stacks run out of pixels.
- Mismatched shapes from wrong output arithmetic: a runtime shape error at the first Linear layer.
- Calling it "convolution" and flipping the kernel by hand. PyTorch computes the "valid 2D cross-correlation" (no flip) ([PT-CONV]).

**Measured / validated by**: unit tests on output shapes; inspecting feature maps on known edge images; downstream task accuracy.

**Facts with numbers**: the entry's example (5×5 input, 3×3 kernel, stride 1, no padding gives 3×3) matches the formula ([PT-CONV]).

**Nuance**: frameworks implement cross-correlation, which is the same as convolution up to a kernel flip; the learned weights absorb the flip.

**Exercise**: an 8×8 paintable grid and an editable 3×3 kernel, with stride and padding controls. Shown: the window products, the feature map, and the output size computed by the [PT-CONV] formula. GOAL, two parts: (a) design a kernel whose map is ≥ 3 on every horizontal edge of the test image and exactly 0 on its vertical edges; (b) pick a padding so the output stays 8×8 at stride 1 (answer: p=1).

**Tie-in**: passage 30, "a custom four-layer CNN" for insulator defect detection. Passage 50 also lists CNNs.

## 29 · Pooling

**When to use / not**
- Use it to downsample feature maps cheaply. It has no learned weights; stride defaults to kernel_size ([PT-POOL]).
- It is not required: "max-pooling can simply be replaced by a convolutional layer with increased stride" without losing accuracy on several benchmarks (Springenberg et al., https://arxiv.org/abs/1412.6806).

**Best practices**
- In PyTorch: `MaxPool2d(kernel_size=2)` gives stride 2, padding 0, ceil_mode=False, and the output follows the same floor formula as conv ([PT-POOL]).
- If shift robustness matters, low-pass filter (blur) before downsampling (Zhang 2019, https://arxiv.org/abs/1904.11486).

**Common mistakes**
- Assuming pooling makes a CNN shift-invariant. "Small input shifts or translations can cause drastic changes in the output", because max-pooling, strided convolution and average pooling "ignore the sampling theorem" ([Zhang 2019]).
- Odd input sizes with floor mode: the last row/column is silently dropped ([PT-POOL] formula).
- Pooling too early or too often: small objects vanish, and recall drops on small objects in detection.

**Measured / validated by**: output consistency under 1-pixel shifts (the check in Zhang 2019); task accuracy; small-object AP in detection (see 30).

**Facts with numbers**: the entry's 4×4 example (max 6 8 / 7 9; average 3 3.5 / 3.5 3.5) recomputes correctly. Note that 2×2/stride 2 keeps 1 value in 4.

**Contradiction**: the entry says pooling makes a network "more shift-tolerant". This holds only for shifts that stay inside a pooling window; Zhang 2019 shows standard pooling breaks shift invariance. Phrase it as "tolerant to small shifts within a window, not shift-invariant".

**Exercise**: a 16×16 input pattern and a "shift by 1 px" button. The visitor chooses max pool, average pool, strided sampling, or blur+max (BlurPool). Shown: the pooled maps before and after the shift and their L1 difference as %. GOAL: find the downsampler whose output changes ≤ 10% under every 1-pixel shift. Blur+max passes; plain max does not, for some phases.

**Tie-in**: none.

## 30 · Classification vs Detection vs Segmentation

**When to use / not**
- Classification: one label per image. Detection: boxes + labels + scores, with torchvision returning `boxes` FloatTensor[N,4] in [x1,y1,x2,y2], `labels` and `scores` (https://docs.pytorch.org/vision/stable/models/generated/torchvision.models.detection.fasterrcnn_resnet50_fpn.html).
- Semantic segmentation means "assign a class label to each pixel"; instance segmentation means "detect and segment each object instance" (Kirillov et al., https://arxiv.org/abs/1801.00868).
- Do not choose segmentation when boxes answer the question: per-pixel labels cost far more to annotate.

**Best practices**
- Evaluate detection with COCO AP averaged over IoU thresholds 0.50:0.05:0.95, with maxDets [1, 10, 100] and area bins small < 32², medium 32²-96², large > 96² (https://github.com/cocodataset/cocoapi/blob/master/PythonAPI/pycocotools/cocoeval.py).
- Detection models in torchvision take inputs as [C,H,W] scaled to 0-1 (Faster R-CNN doc above).
- Report the per-size APs: aggregate AP hides small-object failures (cocoeval area bins above).

**Common mistakes**
- Reporting AP50 only: the boxes are loose, and the strict 0.75 IoU threshold reveals poor localisation.
- Pixel accuracy for segmentation: dominated by the background; use per-class IoU / mean IoU instead.
- Mixing box formats ([x1,y1,x2,y2] vs [x,y,w,h]): IoU goes to near 0 even though the model is right.

**Measured / validated by**: top-1 accuracy (classification); AP/mAP over IoU thresholds (detection); mIoU, or PQ for panoptic segmentation (https://arxiv.org/abs/1801.00868).

**Facts with numbers**: the COCO IoU sweep of 10 thresholds from 0.50 to 0.95, and the area bins (cocoeval). The entry's scores are labelled illustrative; there is no contradiction.

**Exercise**: one scene with ground-truth boxes and masks. Detection mode: the visitor drags boxes, and the page computes the IoU of each box and the AP at 0.5 and 0.75. Segmentation mode: the visitor paints pixels, and the page shows pixel accuracy and mIoU side by side. GOAL: get IoU ≥ 0.75 on all three objects (the strict COCO threshold), then paint a mask with mIoU ≥ 0.7. A mask of "all background" scores high pixel accuracy but low mIoU.

**Tie-in**: passage 6/71 ("Evaluated models with precision, recall, F1, mAP, IoU and confusion matrices") and passage 7 (built classification, detection and OCR models).

## 31 · How an Image Becomes a Tensor

**When to use / not**
- This is the preprocessing step for any vision model. The exact transform must match the one used to train the weights: "Using the correct preprocessing method is critical" (https://docs.pytorch.org/vision/stable/models.html).
- Do not hand-roll a normalisation when the weights ship their own `weights.transforms()` (same page).

**Best practices**
- `ToTensor` converts an H×W×C uint8 image in [0,255] to a C×H×W float tensor in [0.0,1.0] (https://docs.pytorch.org/vision/stable/generated/torchvision.transforms.ToTensor.html).
- ResNet-50 IMAGENET1K_V2 preprocessing: resize 232, centre crop 224, rescale to [0,1], then normalise with mean [0.485, 0.456, 0.406] and std [0.229, 0.224, 0.225] (https://docs.pytorch.org/vision/stable/models/generated/torchvision.models.resnet50.html).
- The default layout is NCHW. channels_last can be faster: "over 22%" with AMP on NVIDIA Tensor Cores (https://docs.pytorch.org/tutorials/intermediate/memory_format_tutorial.html).

**Common mistakes**
- HWC vs CHW confusion: a shape error, or a silently scrambled image.
- Skipping /255 or the mean/std, or applying them twice: pretrained accuracy collapses.
- In the browser, canvas `ImageData` is RGBA, 4 values per pixel (length = 4·W·H). Forgetting to drop alpha gives 4 channels (https://developer.mozilla.org/en-US/docs/Web/API/ImageData/data).

**Measured / validated by**: assert the tensor's shape, dtype and range; check that the per-channel mean and std after normalisation are near 0 and 1 on a sample.

**Facts with numbers**: 224·224·3 = 150,528 values; the ImageNet mean/std above; strides of a contiguous 10×3×32×32 tensor (3072, 1024, 32, 1) (memory-format tutorial). The entry's numbers are consistent with these sources.

**Exercise**: the visitor picks or uploads a small image, which is decoded locally with canvas `getImageData`. The visitor reorders HWC→CHW, toggles /255 and ImageNet normalisation, and hovers pixels. Shown: shape, dtype, the RGBA→RGB step, the per-channel mean/std, and a re-render from the tensor. GOAL: produce a (1, 3, 224, 224) tensor whose re-rendered image matches the original. A wrong channel order visibly swaps the colours.

**Tie-in**: passage 29, a model that "recognizes digits on electricity meters through glare and low light, and works offline". Passage 39 lists "preprocessing and augmentation".


# Research D: topics 32-41, 46-49 (best practices for interactive explainers)

Sources are primary (papers, official library docs, Google MLCC, NIST/OWASP, vendor docs) unless marked.
Abbreviations used below: **MLCC** = Google Machine Learning Crash Course. **Vaswani 2017** = "Attention Is All You Need", https://arxiv.org/abs/1706.03762 (HTML: https://arxiv.org/html/1706.03762v7).

## 32 · Word Embeddings: Representing Meaning as Vectors

- **When to use:** to turn discrete items (words, products, users) into dense vectors whose distances mean something, for search, recommendation or as model input (https://developers.google.com/machine-learning/crash-course/embeddings/embedding-space).
- **When not:** don't use static (one-vector-per-word) embeddings when word sense depends on context. MLCC's example is that *orange* stays nearer to colours than to *juice*. Use contextual embeddings from BERT-style or transformer models instead (https://developers.google.com/machine-learning/crash-course/embeddings/obtaining-embeddings).
- **Best practices:**
  - Pick the similarity measure on purpose. Cosine ignores vector length. Dot product rewards large norms, so frequent or popular items dominate. On normalised vectors, cosine, dot product and squared Euclidean distance give the same ranking (https://developers.google.com/machine-learning/recommendation/overview/candidate-generation).
  - word2vec recipe: subsample frequent words and use negative sampling (https://arxiv.org/abs/1310.4546).
  - Typical sizes: d is often 256, 512 or 1024 (MLCC embedding-space page). word2vec used 300 dimensions for its large runs (https://ar5iv.labs.arxiv.org/html/1301.3781).
- **Common mistakes:**
  - Comparing raw dot products of unnormalised vectors: popular items rank first whatever the query.
  - Reading individual dimensions as named features. MLCC says learned dimensions are "unlikely to be as intuitive or understandable" as the illustrative ones.
  - Running analogy arithmetic without excluding the input words. The nearest vector to king − man + woman is then often *king* itself. Mikolov's evaluation excludes the question words and counts only exact matches (ar5iv 1301.3781).
  - Mixing vectors from two different embedding models in one index: the distances are meaningless.
- **How it is measured:**
  - Intrinsic: the word2vec analogy set, with 8,869 semantic and 10,675 syntactic questions, scored by exact-match accuracy of the cosine-nearest word (ar5iv 1301.3781).
  - Extrinsic: recall@k or accuracy of the downstream task.
- **Facts with numbers:**
  - word2vec learned "high quality word vectors from a 1.6 billion words data set" in under a day (https://arxiv.org/abs/1301.3781).
  - vec(King) − vec(Man) + vec(Woman) is closest to vec(Queen) (ar5iv 1301.3781).
- **Infographic check:** consistent. Its "hundreds to thousands of dimensions" matches MLCC, and "analogies hold only approximately" matches the exact-match scoring above. Its cosine values are illustrative.
- **Exercise:**
  - The visitor edits or drags about 12 word vectors in 2-D (or picks from a bundled 50-dimensional toy table of a few hundred words, a few kB of JSON, no model download).
  - The page computes cosine similarity, dot product and nearest neighbours, with a switch "exclude input words" for analogies.
  - GOAL: make king − man + woman return *queen* as rank 1, with input words excluded, and make the top-3 neighbours under dot product and under cosine identical by normalising the vectors. This teaches the choice of similarity measure and normalisation.
- **Tie-in:** passage 42, "knowledge ingestion, chunking, embeddings, hybrid search (BM25 + vectors)…"; passage 41 (pgvector, FAISS, Weaviate, OpenSearch).

## 33 · Tokenization: How Text Becomes Model Input

- **When to use:** always, before a neural language model. Subword schemes (BPE, Unigram, WordPiece) keep common words whole and split rare ones (https://huggingface.co/docs/transformers/tokenizer_summary).
- **When not:**
  - Word-level vocabularies blow up and map unseen words to `<unk>`.
  - Character-level sequences get much longer and performance suffers (same page).
- **Best practices:**
  - Always use the tokenizer that ships with the model. Vocabularies differ: GPT-2 uses byte-level BPE with 50,257 tokens (256 bytes + 50,000 merges + 1 special token). The original GPT used 40,478 tokens (same page).
  - Byte-level BPE (256 byte values as the base) means no `<unk>` token is ever needed (same page).
  - Count tokens with the model's own encoding, for example tiktoken's `encoding_for_model`, not with word counts (https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them).
- **Common mistakes:**
  - Estimating cost or context from word counts: budgets overflow and prompts get cut off.
  - Assuming English ratios hold for other languages. The same text can take "up to 15 times" more tokens in some languages, so cost, latency and context room differ (https://arxiv.org/abs/2305.15425).
  - Pairing a model with the wrong tokenizer: the IDs map to the wrong embeddings and the output is garbage.
- **How it is measured:** tokens per character or per word (fertility) for a target-language corpus; the `<unk>` rate; cost per request from real token counts.
- **Facts with numbers:**
  - In English, about 1 token ≈ 4 characters ≈ ¾ of a word, so 100 tokens ≈ 75 words. These are estimates (OpenAI help page above).
  - A BPE vocabulary size = base vocabulary + number of merges (HF tokenizer summary).
- **Infographic check:** consistent. "4 words + 1 period → 8 tokens" and the IDs are labelled illustrative. "␣ marks a leading space" matches SentencePiece's "▁" convention (HF page).
- **Exercise:**
  - The visitor types text. A toy BPE trainer runs in TypeScript on a bundled corpus of a few kB, and a merges slider (0-2,000) sets the vocabulary size.
  - The page shows coloured tokens, IDs, the token count and chars/token, for English and a second-language sample.
  - GOAL: pick the merge count that gets English chars/token ≥ 3.5 while no word in the test sentence needs more than 3 tokens, then switch to the second-language sample and see the token count for the same meaning rise. This teaches counting with the real tokenizer, per language.
- **Tie-in:** passage 26, "Provider-agnostic LLM layer … with token and cost tracking and a monthly budget per tenant"; passage 64, "token budgeting".

## 34 · Attention: How a Model Weighs Context

- **When to use:** when an output must depend on any other position in a sequence, with constant path length between positions.
- **When not:** very long sequences, where cost grows as O(N²) in context length (MLCC: https://developers.google.com/machine-learning/crash-course/llm/transformers).
- **Best practices:**
  - Use the fused kernel. In PyTorch `nn.MultiheadAttention`, `need_weights=False` enables the optimised `scaled_dot_product_attention` path (https://docs.pytorch.org/docs/2.15/generated/torch.nn.MultiheadAttention.html).
  - Mask padding with `key_padding_mask`. In a boolean mask, True means "ignore" (same page).
  - Attention dropout defaults to 0.0 in PyTorch (same page). The original Transformer used P_drop = 0.1 on its sub-layers (Vaswani 2017).
- **Common mistakes:**
  - Forgetting the padding mask: padded positions receive weight and batched results differ from unbatched ones.
  - Inverting the boolean convention (True = blocked in PyTorch): the model attends only to padding.
  - Reading attention weights as an explanation of the model. The weights are averaged over heads by default (`average_attn_weights=True`), so a heat map can hide what individual heads do.
- **How it is validated:**
  - Unit checks: each row of weights sums to 1, and masked entries are exactly 0.
  - Model level: task metric (BLEU for translation in Vaswani 2017).
- **Facts with numbers:** the Transformer reached 28.4 BLEU on WMT14 English-German and 41.8 on English-French, after 3.5 days on 8 GPUs (https://arxiv.org/abs/1706.03762).
- **Infographic check:** consistent (weights sum to 1.00).
- **Exercise:**
  - The visitor clicks a query word and edits its raw scores. The page computes softmax weights and the weighted sum of 2-D value vectors (drawn as arrows).
  - A "pad to length 10" toggle adds [PAD] tokens.
  - GOAL: with padding on, get the output vector back to exactly the unpadded result (difference < 1e-6) by enabling the key-padding mask. This teaches that padding must be masked.
- **Tie-in:** none supported.

## 35 · Self-Attention: Query, Key, and Value

- **When to use:** the core layer of every Transformer block. Q, K and V are learned projections of the same input.
- **When not:** don't hand-roll it in production. Use the library kernel (PyTorch SDPA, link in topic 34).
- **Best practices:**
  - Scale by 1/√d_k. If the components of q and k have mean 0 and variance 1, then q·k has variance d_k. Large dot products push softmax "into regions where it has extremely small gradients" (Vaswani 2017, §3.2.1).
  - Decoders need the causal mask: position i may depend only on positions before it (Vaswani 2017, §3.2.3).
  - In PyTorch, `is_causal` is only a hint about `attn_mask`, and "Providing incorrect hints can result in incorrect execution" (PyTorch MHA page).
- **Common mistakes:**
  - Dropping the √d_k scaling: softmax saturates to near one-hot rows, gradients vanish and training stalls.
  - Omitting the causal mask in a decoder: training loss looks great because the model sees the answer, and generation then fails.
  - Transposing the wrong axis (QᵀK instead of QKᵀ): shapes may still fit for square cases and silently give wrong weights.
- **How it is validated:**
  - Shape tests (n×d → n×n → n×d_v).
  - Rows sum to 1, and the upper triangle is 0 under the causal mask.
  - Leak test: changing a future token must not change earlier outputs.
- **Facts with numbers:** original base model d_k = d_v = 64 (Vaswani 2017, §3.2.2). Dot-product variance = d_k under unit-variance inputs (§3.2.1 footnote).
- **Infographic check:** "every token attends to every token" holds only without a mask. In decoders, a token attends only to itself and earlier tokens (Vaswani 2017, §3.2.3). The card mentions the mask itself, so this is a wording nuance.
- **Exercise:**
  - The page samples random unit-variance Q and K for 8 tokens at d_k = 4, 16, 64 or 256. Toggles for the √d_k scaling and the causal mask.
  - It shows the n×n heat map, the mean row entropy and the maximum weight, plus a "change token 6" button that highlights which outputs changed.
  - GOAL 1: at d_k = 64, keep the mean row entropy ≥ 1.0 nat. This is only reachable with scaling; calibrate the exact target in code. GOAL 2: make the "change token 6" test alter zero outputs at positions 1-5.
- **Tie-in:** none supported.

## 36 · Multi-Head Attention: Learning Different Relationships

- **When to use:** in nearly every Transformer layer. Several heads attend to different representation subspaces at once, and the cost is "similar to that of single-head attention with full dimensionality" (Vaswani 2017, §3.2.2).
- **When not:** too many heads hurt, so h is a tuned hyperparameter, not "more is better" (Vaswani 2017, Table 3 row A).
- **Best practices:**
  - `embed_dim` is split across `num_heads` (head_dim = embed_dim // num_heads), so choose values that divide evenly (PyTorch MHA page).
  - `batch_first` defaults to False, which means (seq, batch, feature) input layout (same page).
- **Common mistakes:**
  - `embed_dim` not divisible by `num_heads`: a construction error, or silent truncation in hand-written code.
  - Wrong `batch_first` layout: batch and sequence axes are swapped, so tokens attend across examples. Usually no error is raised.
  - Over-interpreting single heads. Heads may specialise, but averaged weights (the default `average_attn_weights=True`) blur them.
- **How it is validated:** ablations on the task metric. With one head, BLEU is 0.9 worse than the best setting (24.9 vs 25.8), and quality "also drops off with too many heads" (Vaswani 2017, Table 3).
- **Facts with numbers:**
  - Base model: d_model = 512, h = 8, d_k = d_v = 64, N = 6 layers, d_ff = 2048, about 65 M parameters. The big model has about 213 M (Vaswani 2017, §3, Table 3).
- **Infographic check:** consistent (512 / 8 heads / 64 dims).
- **Exercise:**
  - A hand-built toy sentence with two relations: adjective→noun and pronoun→antecedent. Q/K vectors are crafted so that each relation lives in its own 2-D subspace of a 4-D model.
  - The visitor sets h ∈ {1, 2, 4} and sees head_dim, each head's heat map and the weight placed on each correct target.
  - GOAL: reach ≥ 0.8 weight on both correct targets at once. With h = 1 the single softmax has to split its weight, so the goal needs h ≥ 2. This teaches that heads let attention follow several relations in parallel.
- **Tie-in:** none supported.

## 37 · Positional Encoding: Giving Transformers Order

- **When to use:** whenever token order matters. Attention without position information is permutation-equivariant.
- **When not:** for set-like inputs, where order is irrelevant. Also, decoder-only models with a causal mask can work without explicit encodings ("NoPE"), reported to generalise to longer lengths better than ALiBi, Rotary or absolute encodings on the tasks studied (https://arxiv.org/abs/2305.19466).
- **Best practices:**
  - The sinusoidal version uses PE(pos, 2i) = sin(pos/10000^{2i/d_model}), with cos on odd dimensions. Its wavelengths run from 2π to 10000·2π (Vaswani 2017, §3.5).
  - Learned position embeddings gave "nearly identical results" (Vaswani 2017, Table 3 row E).
  - RoPE "encodes the absolute position with a rotation matrix" and adds relative-position dependence inside attention, with dependency decaying over distance (https://arxiv.org/abs/2104.09864).
- **Common mistakes:**
  - Learned absolute positions used beyond the trained maximum length: there is no embedding for those positions, so it errors or degrades.
  - Adding PE at a scale that swamps token embeddings, or the reverse: order or content is lost.
  - Forgetting position ids after padding, packing or a KV cache, so tokens get the wrong positions.
- **How it is validated:**
  - Permutation test: without PE, shuffled inputs give permuted but otherwise identical outputs.
  - Length-generalisation test: train at length L, evaluate at 2L.
- **Facts with numbers:** sinusoid wavelengths form a geometric progression from 2π to 10000·2π (Vaswani 2017, §3.5).
- **Infographic check:**
  - Formula and alternatives are consistent.
  - "Attention alone can't tell" is true for unmasked self-attention. Causal decoders get some implicit order from the mask (arXiv 2305.19466), so the claim should be scoped to encoders/unmasked attention.
- **Exercise:**
  - Fixed random 8-D embeddings for "dog", "bites", "man", one attention layer, and a PE toggle with a scale slider.
  - The page shows the pooled output vector for "dog bites man" and "man bites dog", and their cosine distance.
  - GOAL: turn PE on and tune its scale so the two sentences' pooled outputs differ by cosine distance ≥ 0.1, while each word's nearest neighbour is still itself. This teaches that order must be injected, at a sensible scale.
- **Tie-in:** none supported.

## 38 · The Transformer Encoder-Decoder Architecture

- **When to use:** encoder-decoder (T5, BART) for "generating new sentences depending on a given input", such as translation and summarisation. Encoder-only (BERT) for understanding tasks: classification, NER, extractive QA (https://huggingface.co/learn/llm-course/chapter1/6).
- **When not:** for open-ended generation, use decoder-only (GPT), which is "best suited for tasks involving text generation" (same page).
- **Best practices:**
  - Original base recipe: N = 6 encoder and 6 decoder layers; Adam with β1 0.9, β2 0.98, ε 1e-9; 4,000 warm-up steps; label smoothing 0.1; dropout 0.1. Decoding used beam size 4 with length penalty α = 0.6 (Vaswani 2017, §5-6).
  - Decoder self-attention is masked. Cross-attention takes queries from the decoder and keys and values from the encoder output (Vaswani 2017, §3.2.3).
- **Common mistakes:**
  - Missing the causal mask: teacher-forced training looks perfect and inference collapses.
  - Train/inference mismatch: training with teacher forcing and never checking free-running output.
  - Picking the wrong family for the task, e.g. using an encoder-only model to generate text.
- **How it is measured:** BLEU for translation (28.4 EN-DE in Vaswani 2017); ROUGE for summarisation; held-out free-running decoding, not teacher-forced loss alone.
- **Facts with numbers:** see best practices. Training took 3.5 days on 8 GPUs (arXiv abstract).
- **Infographic check:** consistent (BERT encoder-only, GPT decoder-only, T5 encoder-decoder all match the HF course).
- **Exercise:**
  - The visitor fills in three mask grids for a 3-token source and a 3-token target: encoder self-attention, decoder self-attention, cross-attention. Then they step through a toy translation that uses a lookup table, labelled as a simulation.
  - A "leak detector" checks whether changing a later target token changes an earlier decoder output.
  - GOAL: all three masks correct, with 0 leaks and the full source visible to cross-attention at every step. This teaches which attention sees what.
- **Tie-in:** none supported.

## 39 · How an LLM Predicts the Next Token

- **When to use:** autoregressive generation. MLCC calls LLMs "essentially autocomplete mechanisms" that predict one token at a time (https://developers.google.com/machine-learning/crash-course/llm/transformers).
- **When not:** greedy decoding for long open-ended text, where it "begins to repeat itself" (https://huggingface.co/docs/transformers/generation_strategies).
- **Best practices:**
  - Hugging Face's default is greedy search with at most 20 new tokens unless configured. Set `max_new_tokens` explicitly (same page).
  - Sampling needs `do_sample=True`. Beam search (`num_beams` > 1) suits input-grounded tasks (same page).
  - Likelihood-maximising decoding produces text that is "bland and strangely repetitive" (https://arxiv.org/abs/1904.09751).
- **Common mistakes:**
  - Leaving the default length limit, so output is truncated mid-sentence.
  - Greedy decoding on long outputs, giving loops and repeated phrases.
  - Treating the top probability as calibrated confidence in the fact.
- **How it is measured:** perplexity or held-out next-token loss for the model; for decoding, repetition rate / distinct-n, task accuracy and human preference.
- **Facts with numbers:** p(x_t | x_<t) = softmax(logits) over the full vocabulary. GPT-2's vocabulary has 50,257 entries (HF tokenizer summary).
- **Infographic check:** the catalogue already notes that the five probabilities sum to 1 only because the softmax is over five logits. A real model spreads mass over the whole vocabulary. Otherwise consistent.
- **Exercise:** honest simulation, labelled "toy n-gram model, not a neural LLM".
  - A trigram model is trained client-side on a bundled public-domain text of about 50 kB. It shows next-token probabilities for the current context.
  - The visitor chooses greedy or sampling and generates 60 tokens.
  - GOAL: get distinct-2 ≥ 0.8 (unique bigrams / all bigrams) over 60 tokens without dropping the average log-probability below a calibrated floor. Greedy fails by looping. This teaches why greedy repeats and sampling is the default for open text.
- **Tie-in:** none supported.

## 40 · Temperature and Top-p: Controlling Text Generation

- **When to use:**
  - Lower temperature or top-p for analytical, extractive or deterministic tasks.
  - Sampling with a nucleus for open-ended text. Nucleus sampling cuts "the less reliable tail" while keeping diversity (https://arxiv.org/abs/1904.09751).
- **When not:**
  - Newer Claude models reject non-default temperature, top_p or top_k with a 400 error.
  - API version 2026-10-21 rejects these fields even at default values; use prompting instead (https://platform.claude.com/docs/en/api/migration-2026-10-21).
  - Temperature 0 never guaranteed identical outputs (search summary of Anthropic's migration guide, https://platform.claude.com/docs/en/about-claude/models/migration-guide; not re-read verbatim).
- **Best practices:**
  - Hugging Face defaults when a model doesn't set them: temperature 1.0, top_k 50, top_p 1.0 (https://huggingface.co/docs/transformers/main_classes/text_generation).
  - min_p "typical values are in the 0.01-0.2 range", comparable to top_p 0.99-0.8 (same page).
  - Tune one knob at a time. Older Anthropic guidance said to alter temperature or top_p, not both; Haiku 4.5 rejects both in one request (search summary of the Anthropic migration guide; verify before quoting).
- **Common mistakes:**
  - Raising temperature for "creativity" on factual tasks: errors rise and the facts don't change.
  - Setting temperature and top-p at once: the effects compound and are hard to reason about. Some APIs error.
  - Expecting T = 0 to give reproducible output.
- **How it is measured:** for a fixed prompt, the spread of N samples (distinct-n, self-BLEU) against task accuracy or human ratings.
- **Facts with numbers:** p_i = e^{z_i/T}/Σ e^{z_j/T}. T → 0 approaches greedy; T = 1 leaves the trained distribution unchanged. HF defaults are listed above.
- **Infographic check:**
  - The formula and the nucleus definition match HF's top_p description ("smallest set … that add up to top_p or higher").
  - The bar values can't be checked without its logits.
  - The key idea ("changes randomness, not knowledge") is consistent.
- **Exercise:**
  - Two prompts with fixed toy logits: one factual (a single correct token) and one creative (many plausible tokens). Sliders for T and top-p, with a lock so only one can move at a time.
  - The page shows the reshaped bars, the nucleus and its cumulative mass, and 20 samples.
  - GOAL: factual prompt gives the correct token in ≥ 19 of 20 samples, and the creative prompt keeps ≥ 4 distinct tokens in 20 samples, using one setting per prompt. This teaches matching sampling to the task.
- **Tie-in:** none supported (passage 26 covers a provider layer, not sampling).

## 41 · Hallucinations in Large Language Models

- **When to worry:**
  - Any factual output that a person will act on.
  - NIST AI 600-1 names "confabulation": confidently stated false content, also called hallucination (https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf; definition seen via search summary).
  - OWASP LLM09:2025 "Misinformation" lists hallucination plus overreliance as the risk (https://genai.owasp.org/llmrisk/llm092025-misinformation/).
- **When less critical:** brainstorming or fiction, where there is no factual claim.
- **Best practices:**
  - Anthropic: allow "I don't know"; for long documents (> 20k tokens) extract direct quotes first; make the model cite a supporting quote for each claim and retract claims it cannot support; best-of-N consistency checks; restrict the model to the supplied documents (https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations).
  - OWASP: RAG grounding, cross-verification and human oversight, automatic validation, risk communication.
- **Common mistakes:**
  - Scoring evals on accuracy only, which rewards guessing. o4-mini has 24% accuracy but 75% errors and 1% abstention; gpt-5-thinking-mini has 22% accuracy, 26% errors and 52% abstention on SimpleQA (https://openai.com/index/why-language-models-hallucinate/).
  - Trusting fluent output without checks. OWASP's scenario: coding assistants hallucinate package names, and attackers publish malicious packages under those names.
  - Assuming RAG removes hallucination. Anthropic notes the techniques reduce it but "don't eliminate them entirely".
- **How it is measured:** error rate, abstention rate and accuracy reported separately; claim-level support rate against sources; human review for high-stakes outputs.
- **Facts with numbers:**
  - The SimpleQA figures above.
  - The Eiffel Tower structure was completed on 31 March 1889 (https://www.toureiffel.paris/en/news/130-years/1889-2019-130-years-amazement; official site, read via search summary).
- **Infographic check:** consistent (1889 is correct). The "why" list should add what OpenAI's research names as a driver: evaluations that reward guessing over abstaining.
- **Exercise:** simulation with synthetic data, labelled as such.
  - A mock model answers 20 questions, each with a confidence and a hidden correctness, generated so that confidence is roughly calibrated.
  - The visitor sets an abstain threshold and a scoring rule: accuracy-only, or +1 correct / 0 abstain / −3 wrong.
  - GOAL: under the penalised rule, reach score ≥ +8 with error rate ≤ 10%, and notice that the accuracy-only rule prefers threshold 0. This teaches abstaining and scoring errors apart from accuracy.
  - Optional add-on: the keep/fix/flag claim game against bundled source snippets.
- **Tie-in:**
  - Passage 65: "a writer model and a separate reviewer model … deterministic validators, claim checks and a fail-clos(ed)…".
  - Passage 63: "Human-in-the-loop review, LLM-as-a-judge, held-out test sets…".

## 46 · LoRA: Efficient Fine-Tuning with Low-Rank Updates

- **When to use:** to adapt a large frozen model to a task or style on limited GPU memory, or to keep many small swappable adapters. LoRA cuts trainable parameters "by 10,000 times" and GPU memory "by 3 times" against full fine-tuning of GPT-3 175B (https://arxiv.org/abs/2106.09685).
- **When not:** when the task needs new knowledge at scale, or a full change of behaviour that low rank cannot capture. Compare against full fine-tuning on a validation set.
- **Best practices:**
  - PEFT `LoraConfig` defaults: r = 8, lora_alpha = 8, lora_dropout = 0.0, bias = "none", init_lora_weights = True. The default init sets B to zero, so the adapter starts as a no-op (https://huggingface.co/docs/peft/package_reference/lora).
  - Scale is alpha/r. With `use_rslora=True` it becomes alpha/√r, which "stabilizes the adapters" at higher r (same page).
  - `target_modules="all-linear"` gives QLoRA-style coverage (https://huggingface.co/docs/peft/developer_guides/lora).
  - In the paper, with a fixed 18M-parameter budget, adapting both W_q and W_v did best, and r as low as 1 was enough on the tasks studied (https://ar5iv.labs.arxiv.org/html/2106.09685).
- **Common mistakes:**
  - `merge_and_unload()` is not in place; failing to keep the returned model leaves it unmerged.
  - A new classifier head missing from `modules_to_save` is not trained or saved.
  - Unmerged adapters are "silently not applied" when merging only some active adapters (all from the PEFT LoRA guide).
  - Changing r without understanding alpha/r: the effective learning rate shifts.
- **How it is validated:** task metric on held-out data against the base model and full fine-tuning; trainable-parameter percentage via `print_trainable_parameters`; latency after merging.
- **Facts with numbers:**
  - GPT-3 175B with r = 4 on Q and V: checkpoint drops from about 350 GB to about 35 MB, and training is about 25% faster (ar5iv 2106.09685).
  - Merging gives "no additional inference latency" (abstract).
- **Infographic check:** consistent. 4096² = 16,777,216; 2 × 4096 × 8 = 65,536 = 0.39% (recomputed). B = 0 at init and the merge claim both match.
- **Exercise:**
  - A target update matrix (a 64×64 image-like pattern, or a synthetic low-rank matrix plus noise).
  - The visitor sets r. The page computes the best rank-r approximation by power-iteration SVD in TypeScript, and shows reconstruction error and trainable-parameter percentage (2dr/d²).
  - GOAL: find the smallest r with relative error ≤ 5% and parameters ≤ 15% of a full update. Then switch to a full-rank random target and see that no small r reaches it. This teaches that LoRA works when the needed update is low-rank.
- **Tie-in:**
  - Passage 4: "technical lead of a generative AI image platform: Stable Diffusion, LoRA fine-tuning, GPU inference".
  - Passage 24: "Custom LoRA model training…".
  - Passage 51: "LoRA fine-tuning".

## 47 · Diffusion Models: From Noise to an Image

- **When to use:** high-fidelity image, audio or video generation, and conditional generation (text-to-image). DDPM reached FID 3.17 and Inception Score 9.46 on unconditional CIFAR-10 (https://arxiv.org/abs/2006.11239).
- **When not:** when latency must be one forward pass. Sampling is iterative, so use fewer-step samplers or other model families.
- **Best practices:**
  - diffusers `DDPMScheduler` defaults: num_train_timesteps = 1000, beta_start = 0.0001, beta_end = 0.02, beta_schedule = "linear", prediction_type = "epsilon", clip_sample = True (https://huggingface.co/docs/diffusers/api/schedulers/ddpm).
  - DDIM keeps the same training and samples "10 × to 50 × faster" (https://arxiv.org/abs/2010.02502).
  - Stable Diffusion pipeline defaults: num_inference_steps = 50 and guidance_scale = 7.5. Higher guidance follows the prompt more closely "at the expense of lower image quality"; guidance is on when > 1 (https://huggingface.co/docs/diffusers/api/pipelines/stable_diffusion/text2img).
- **Common mistakes:**
  - Guidance scale too high: oversaturated, artefacted images.
  - Too few steps with a sampler not designed for them: blurry or noisy output.
  - Mismatched scheduler config (prediction_type, timestep spacing) against the trained model: washed-out or broken images.
  - The default noise schedule limits very bright or dark images; `rescale_betas_zero_snr` addresses this (DDPM scheduler page).
- **How it is measured:** FID (lower is better) and Inception Score; CLIP score for prompt adherence; human preference.
- **Facts with numbers:**
  - x_t = √ᾱ_t·x_0 + √(1−ᾱ_t)·ε.
  - Recomputed from the default linear schedule: ᾱ_100 ≈ 0.897, ᾱ_300 ≈ 0.396, ᾱ_600 ≈ 0.026, ᾱ_1000 ≈ 4.0e-5. Signal and noise variance are equal (ᾱ = 0.5) near t ≈ 260.
  - Stable Diffusion v1: 860M UNet plus a 123M frozen CLIP ViT-L/14 text encoder (diffusers page).
- **Infographic check:** consistent (formula, forward process fixed, loss on ε).
- **Exercise:**
  - The forward process is exact client-side: a 64×64 image, a t slider and a schedule picker (linear vs cosine).
  - The page shows x_t, ᾱ_t and SNR = ᾱ/(1−ᾱ) on a log axis.
  - Reverse uses an *oracle* denoiser that knows x_0 and only illustrates the sampling loop, labelled as a simulation, not a trained network.
  - GOAL: find the t where SNR = 1 for each schedule (linear ≈ 260), and pick the schedule whose image stays recognisable (SSIM ≥ 0.5 vs x_0) for more of the trajectory. This teaches that the noise schedule controls where the model spends its steps.
- **Tie-in:**
  - Passage 4: "Stable Diffusion, LoRA fine-tuning, GPU inference".
  - Passage 23: "A platform where artists try multiple models and generate images".

## 48 · GANs: Generator vs Discriminator

- **When to use:** fast single-pass generation in a narrow domain, and some super-resolution or image-to-image work. The original formulation is "a minimax two-player game"; at the unique optimum, G recovers the data distribution and D = 1/2 everywhere (https://arxiv.org/abs/1406.2661).
- **When not:** when diverse coverage of the data and stable training matter more than speed. Diffusion reports better sample quality on many benchmarks (see 47).
- **Best practices:** the PyTorch DCGAN tutorial (https://docs.pytorch.org/tutorials/beginner/dcgan_faces_tutorial.html) uses:
  - Adam with lr = 0.0002, β1 = 0.5; batch size 128; nz = 100.
  - Weights initialised from N(0, 0.02).
  - BCELoss, with separate real and fake mini-batches for D.
  - The non-saturating generator loss: maximise log D(G(z)), because log(1 − D(G(z))) gives weak early gradients.
  - TTUR, separate learning rates for G and D, with convergence analysed in https://arxiv.org/abs/1706.08500.
- **Common mistakes:**
  - Mode collapse: the generator covers few modes, seen as samples that all look alike. The tutorial warns that bad hyperparameters cause it "with little explanation".
  - D overpowering G: D(G(z)) → 0 and generator gradients vanish.
  - Judging progress by the losses alone: GAN losses don't decrease monotonically, so track sample metrics.
- **How it is measured:** FID, which "captures the similarity of generated images to real ones better than the Inception Score" (arXiv 1706.08500); visual inspection of fixed-noise sample grids over training.
- **Facts with numbers:** the hyperparameters above; the equilibrium D = 1/2.
- **Infographic check:** consistent. "Not guaranteed to converge" matches the tutorial's note that convergence theory "is still being actively researched".
- **Exercise:**
  - A 1-D GAN trained live in TypeScript. Real data is a mixture of 2 Gaussians; G is an affine or tiny MLP map of z; D is a logistic regression on polynomial features. There are learning-rate sliders for G and D and a loss switch (saturating vs non-saturating).
  - The page shows histograms, the D curve and per-mode coverage.
  - GOAL: reach both modes, each holding 35-65% of generated samples, with D ≈ 0.5 ± 0.1 on real data, for 200 consecutive steps. The saturating loss and lr_D ≫ lr_G should visibly fail. This teaches the non-saturating loss and balanced learning rates.
- **Tie-in:** none supported.

## 49 · Multimodal AI: Connecting Text, Images, and Audio

- **When to use:** cross-modal retrieval, zero-shot image classification, captioning, visual QA and speech input. CLIP learns from "400 million (image, text) pairs". It matches ResNet-50's ImageNet accuracy zero-shot, without using its 1.28 M training images, across "over 30" datasets (https://arxiv.org/abs/2103.00020).
- **When not:** fine-grained or specialised domains far from web data, where a supervised model on in-domain labels usually wins. Validate before trusting zero-shot.
- **Best practices** (CLIP paper, https://ar5iv.labs.arxiv.org/html/2103.00020):
  - Train with a symmetric contrastive loss over N×N pairs (N positives, N² − N negatives) with a large batch (32,768 in the paper).
  - Use a learned temperature initialised at 0.07 and clipped so logits scale by at most 100.
  - Prompt template "A photo of a {label}." gave +1.3% on ImageNet; ensembling 80 prompts gave +3.5% more.
  - Normalise embeddings before cosine similarity (see topic 32 source).
- **Common mistakes:**
  - Using bare class names as text prompts: lower zero-shot accuracy (1.3% in CLIP).
  - Small contrastive batches: few negatives and weaker embeddings.
  - Comparing embeddings from different models or unnormalised vectors: the similarity scores are meaningless.
- **How it is measured:** zero-shot top-1 accuracy; image↔text retrieval recall@k; contrastive loss on held-out pairs.
- **Facts with numbers:** the numbers above. Stable Diffusion conditions on a frozen CLIP ViT-L/14 text encoder (diffusers text2img page).
- **Infographic check:** consistent.
- **Exercise:**
  - A bundled set of about 12 image–caption pairs with precomputed small embeddings: a few kB, no model download. They can be hand-designed 8-D feature vectors, labelled as a toy.
  - The visitor shuffles pairings and changes temperature τ and batch size N. The page computes the N×N similarity matrix, the symmetric InfoNCE loss and retrieval recall@1.
  - GOAL: reach image→text recall@1 ≥ 90% by choosing τ (try 0.07) and adding prompt templates, then watch the loss rise when pairs are shuffled. This teaches the contrastive objective and temperature.
- **Tie-in:** weak. Passage 25 says users manage the warehouse "by chatting with or speakin(g)…" (speech input), which is only a loose fit. Better omitted.


# Research E: RAG, agents, MLOps, responsible AI (42-45, 50-53, 57-60, poster)

Sources were fetched in Dec 2026. Every claim carries its URL. The infographic wording is not reused.
Source keys used below:
[LEWIS] https://arxiv.org/abs/2005.11401 · [CR] https://www.anthropic.com/news/contextual-retrieval ·
[OAI-RET] https://developers.openai.com/api/docs/guides/retrieval · [PGV] https://github.com/pgvector/pgvector ·
[HNSW] https://arxiv.org/abs/1603.09320 · [MLCC-EMB] https://developers.google.com/machine-learning/crash-course/embeddings/embedding-space ·
[BEA] https://www.anthropic.com/engineering/building-effective-agents · [REACT] https://arxiv.org/abs/2210.03629 ·
[A-TOOLS] https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview · [OAI-FC] https://developers.openai.com/api/docs/guides/function-calling ·
[A-MEM] https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool · [CTX] https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents ·
[LITM] https://arxiv.org/abs/2307.03172 · [GCP-MLOPS] https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning ·
[DEBT] https://papers.nips.cc/paper_files/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html ·
[VTX] https://docs.cloud.google.com/vertex-ai/docs/model-monitoring/overview · [KS] https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ks_2samp.html ·
[NIST] https://www.nist.gov/itl/ai-risk-management-framework · [NIST-CH] https://airc.nist.gov/airmf-resources/airmf/3-sec-characteristics/ ·
[KMR] https://arxiv.org/abs/1609.05807 · [MC] https://arxiv.org/abs/1810.03993 · [MLCC-FAIR] https://developers.google.com/machine-learning/crash-course/fairness/evaluating-for-bias ·
[OWASP] https://genai.owasp.org/llm-top-10/ · [TM-R] https://lightning.ai/docs/torchmetrics/stable/retrieval/recall.html ·
[NUC] https://arxiv.org/abs/1904.09751

## 42 · RAG: Retrieval-Augmented Generation
- **Use when** answers must come from a corpus that changes, is private, or must be cited [LEWIS]. **Skip it when** the whole knowledge base fits in the prompt. Anthropic puts that line at under 200,000 tokens, about 500 pages [CR].
- **Best practices**
  - Retrieve with embeddings plus BM25, then rerank. Anthropic's reranking starts from the top 150 chunks and keeps the top 20 [CR].
  - Of the top-k values Anthropic tried (5, 10 and 20), 20 worked best [CR].
  - OpenAI file search returns at most 10 results by default, up to 50 (`max_num_results`) [OAI-RET].
  - Prompt caching cuts latency by more than 2x and cost by up to 90% [CR].
- **Common mistakes**
  - Judging the system only by answers, without measuring retrieval. Retrieval failures show up as fluent but unsupported answers. Anthropic measures them as 1 − recall@20 [CR].
  - Vector-only search that misses exact identifiers such as error codes. Hybrid search exists to catch them [CR].
  - Too small a k, so the chunk that holds the answer never reaches the model.
- **Measuring**
  - Retrieval: recall@k on a labelled question set [CR], [TM-R].
  - Generation: a held-out eval set scored before and after each change.
- **Facts with numbers** (one benchmark, top-20 failure rate) [CR]:
  - contextual embeddings cut the failure rate by 35% (5.7% → 3.7%);
  - adding contextual BM25 cut it by 49% (→ 2.9%);
  - adding reranking cut it by 67% (→ 1.9%).
  - RAG set the state of the art on three open-domain QA tasks [LEWIS].
- **Infographic check**
  - The claim that knowledge can be updated without retraining matches the motivation in [LEWIS]. No contradiction.
- **Exercise**
  - Setup: 12 short docs and 8 questions, each with its gold doc marked. Retrieval is TF-IDF cosine computed in the browser (an honest stand-in for neural embeddings, labelled as such).
  - The visitor sets k (1-10), toggles "add keyword (BM25) score" and edits a doc.
  - Shown: recall@k across all questions, plus the assembled prompt for the selected question.
  - GOAL: reach recall@k = 100% with the smallest k, and turn on hybrid search for the question that contains an exact product code.
- **CV tie-in**
  - Passage 3: "sole engineer of an AI math-exercise generator: RAG, hybrid search (FAISS, Weaviate)".
  - Passage 42: "hybrid search (BM25 + vectors) with reciprocal rank fusion".

## 43 · Vector Databases and Semantic Search
- **Use when** queries are paraphrases rather than keyword matches. **Add** keyword search when exact tokens matter [CR]. **Below** about 1M vectors, exact search is simple: pgvector does exact nearest-neighbour search by default, "which provides perfect recall" [PGV].
- **Best practices**, pgvector settings [PGV]:
  - HNSW `m` = 16 by default, `ef_construction` = 64 and `hnsw.ef_search` = 40. Raise `ef_search` to buy recall.
  - IVFFlat: create the index after the table has data. Start with `lists` = rows/1000 up to 1M rows and sqrt(rows) above that. Start with `probes` = sqrt(lists).
  - Use the same distance at index and query time. `<=>` is cosine distance.
- **Common mistakes**
  - Adding an approximate index and assuming nothing changes. It "trade[s] some recall for speed", so results can differ from exact search [PGV]. It shows as missing neighbours.
  - Building IVFFlat on an empty table, which gives poor centroids [PGV].
  - Mixing embedding models, or the distance metric, between indexing and querying. Rankings become meaningless.
- **Measuring**
  - ANN recall@k against exact search, on the same queries, versus latency [PGV], [HNSW].
- **Facts with numbers**
  - HNSW search scales logarithmically [HNSW].
  - pgvector can index `vector` up to 2,000 dimensions and `halfvec` up to 4,000 [PGV].
  - Word embeddings often have d = 256, 512 or 1024 [MLCC-EMB].
- **Infographic check**
  - "Hundreds of dimensions" is a slight understatement. Real models reach about 1,000 or more [MLCC-EMB].
  - The toy similarities (0.99 and so on) are labelled 2-D. No contradiction.
- **Exercise**
  - Setup: 200 random unit vectors in 16-D. Exact search versus a client-side IVF: k-means into `lists` clusters, then search only `probes` clusters.
  - The visitor changes `lists` and `probes`.
  - Shown: recall@10 against exact search, and the number of distances computed (the cost).
  - GOAL: recall@10 ≥ 95% while computing at most 30% of the exact distances (the pgvector sqrt(lists) heuristic is a good start).
- **CV tie-in**
  - Passage 41: "Vector databases | pgvector, FAISS, Weaviate, OpenSearch".

## 44 · Chunking Strategies for RAG Systems
- **Use when** documents exceed what one retrieval unit should hold. Small, whole documents (FAQs) can stay unchunked.
- **Best practices**
  - OpenAI's defaults: `max_chunk_size_tokens` = 800 (range 100-4096) and `chunk_overlap_tokens` = 400, never more than half the chunk size [OAI-RET].
  - Anthropic's cost model assumes 800-token chunks [CR].
  - Prepend a short chunk-specific context (50-100 tokens) so that a chunk read alone still makes sense [CR]. The one-time cost is $1.02 per million document tokens with prompt caching [CR].
- **Common mistakes**
  - Chunks that lose their subject, for example a chunk saying "revenue grew 3%" without naming the company [CR]. These chunks retrieve wrongly.
  - Overlap set too high, which duplicates text, inflates the index and fills the top-k with near-copies.
  - Tuning chunk size by eye instead of on questions.
- **Measuring**
  - recall@k (or 1 − recall@20) on real questions, for each chunking config [CR].
- **Facts with numbers**
  - The OpenAI defaults (800/400) and limits above [OAI-RET].
  - 35% fewer retrieval failures with contextualised chunks [CR].
- **Infographic check**
  - "e.g. 500 tokens" is an example, not a documented default. 800 is the documented OpenAI default [OAI-RET].
- **Exercise**
  - Setup: a ~1,500-word sample policy with 10 questions, each with a gold answer span.
  - The visitor sets chunk size, overlap and strategy (fixed, fixed + overlap, or by heading). Retrieval is TF-IDF in the browser.
  - Shown: recall@3 (a chunk that contains the whole gold span counts as a hit) and the duplicated-token %.
  - GOAL: recall@3 ≥ 90% with duplication ≤ 20%. Section-aligned chunks or moderate overlap get there; huge overlap does not.
- **CV tie-in**
  - Passage 42: "knowledge ingestion, chunking, embeddings, hybrid search".

## 45 · Fine-Tuning vs RAG
- **Fine-tune for** consistent formats, classification, nuanced translation and instruction-following fixes, or to get a smaller, cheaper model [https://developers.openai.com/api/docs/guides/supervised-fine-tuning], [https://developers.openai.com/api/docs/guides/model-optimization].
- **Use RAG for** injecting facts. RAG beat unsupervised fine-tuning for both existing and new knowledge [https://arxiv.org/abs/2312.05934].
- **Best practices**
  - Build evals first and fine-tune only after that [https://developers.openai.com/api/docs/guides/supervised-fine-tuning].
  - The minimum is 10 examples. Start with 50 well-crafted ones. If 50 have no effect, rethink the task before adding data [same URL].
  - LoRA cut trainable parameters about 10,000x and GPU memory about 3x versus full GPT-3 175B fine-tuning, with no added inference latency [https://arxiv.org/abs/2106.09685].
- **Common mistakes**
  - Fine-tuning to teach new facts. New-knowledge examples are learned slowly, and once learned, hallucination rises roughly linearly [https://arxiv.org/abs/2405.05904].
  - No held-out control set, so gains cannot be shown [supervised-fine-tuning URL].
  - Treating the two as exclusive, although they combine.
- **Measuring**
  - The same held-out eval set for the baseline prompt, RAG, the fine-tuned model and both together [https://developers.openai.com/api/docs/guides/model-optimization].
- **Facts with numbers**: 10 / 50 examples, 10,000x / 3x, as above.
- **Note on sources**
  - OpenAI says its fine-tuning platform is winding down. Training jobs are possible until 15 Dec 2026 for eligible existing customers only [supervised-fine-tuning URL].
- **Infographic check**
  - "RAG for private facts" is broadly right. OpenAI also lists training on proprietary data as a fine-tuning benefit, because it avoids sending that data in every prompt [model-optimization URL].
- **Exercise**
  - Setup: 8 scenario cards. The visitor picks FT, RAG or both for each.
  - Shown: a score against sourced rationales.
  - GOAL: ≥ 7/8 correct, including the "daily price updates → RAG" and "fixed JSON format → FT" cards. This is a rule quiz, not a simulation.
- **CV tie-in**
  - Passage 4: "Stable Diffusion, LoRA fine-tuning".
  - Passage 3: "RAG, hybrid search".

## 50 · AI Agents: Observe, Plan, Act, and Reflect
- **Use agents for** open-ended tasks where the number of steps cannot be predicted. **Otherwise** use the simplest solution: a single call or a fixed workflow [BEA].
- **Best practices** [BEA]:
  - Get "ground truth" from the environment at each step.
  - Add stopping conditions, such as a maximum number of iterations.
  - Test in sandboxes, with guardrails.
  - Anthropic's SDK examples use `max_iterations: 10` on the tool runner [A-MEM].
- **Common mistakes**
  - Using an agent where a workflow would do, which adds cost and latency [BEA].
  - No step cap. Loops run on, and errors compound [BEA].
  - Acting without checking tool results. ReAct exists to counter hallucination and error propagation [REACT].
- **Measuring**
  - Task success rate on a fixed task set, plus steps and cost per task. ReAct reports success rate on ALFWorld and WebShop [REACT].
- **Facts with numbers**
  - ReAct beat imitation-learning and RL baselines by 34 points (ALFWorld) and 10 points (WebShop) of absolute success rate, using one or two in-context examples [REACT].
- **Infographic check**
  - It labels the loop as one ReAct-style pattern. That is consistent with [REACT] and [BEA].
- **Exercise**
  - Setup: a scripted agent on a grid or inventory task (deterministic, no model). Each step has a set probability of a wrong action that only a "check result" step can catch.
  - The visitor sets the step budget and toggles reflect/check and approval for write actions.
  - Shown: the success rate over 500 simulated runs and the average steps.
  - GOAL: success ≥ 90% with a budget of ≤ 12 steps. This needs checks on: without them, errors compound. Labelled a simulation.
- **CV tie-in**
  - Passage 40: "multi-agent workflows (supervisor with sub-agents, plan-and-execute)".

## 51 · Tool Calling: How an AI System Uses External Functions
- **Use when** the model needs live data or side effects. **Not needed when** the answer is stable knowledge or creative text; Claude answers those directly by default [A-TOOLS].
- **Best practices**
  - With client tools, the model returns `stop_reason: "tool_use"` and a `tool_use` block. Your code runs the operation and sends a `tool_result` back [A-TOOLS].
  - Use `strict: true` for schema conformance [A-TOOLS], [OAI-FC]. In OpenAI strict mode, `additionalProperties: false` and all fields are required [OAI-FC].
  - Aim for fewer than 20 functions available at the start of a turn [OAI-FC].
  - Use enums to prevent invalid states [OAI-FC].
  - Design tools so that mistakes are hard to make, such as requiring absolute paths [BEA].
- **Common mistakes**
  - Trusting arguments. Without a location, a model may guess one, for example "New York, NY" [A-TOOLS]. Schema-valid does not mean authorised.
  - Granting excessive agency: OWASP lists this as LLM06:2025 [OWASP].
  - Vague tool descriptions, which cause wrong tool choices [BEA].
- **Measuring**
  - Tool-selection accuracy and the argument-validation failure rate on a test set.
  - Tool tokens count as input. The tool-use system prompt costs 286 tokens on Claude Opus 5.5 (auto) [A-TOOLS].
- **Infographic check**
  - "App validates arguments and permissions" matches the docs: client tools run in your application [A-TOOLS].
- **Exercise**
  - Setup: a fixed JSON tool call. The visitor edits it in a JSON box, and a TS validator (a JSON Schema subset, plus an allowlist and permission rule) runs.
  - Shown: accept or reject, with the reason. A deck of 10 proposed calls (bad city type, extra field, `delete_user` from a guest role, and so on).
  - GOAL: write validator rules that reject all 6 bad calls while accepting all 4 good ones.
- **CV tie-in**
  - Passage 46: "typed tools (Zod)".
  - Passage 48: "human approval for write actions".

## 52 · Planning in AI Agents: Task Decomposition
- **Use when** subtasks can't be fixed in advance, as with orchestrator-workers, where "subtasks aren't pre-defined" [BEA]. **Use a fixed** prompt-chaining workflow when they can be [BEA].
- **Best practices**
  - Plan first, then execute: Plan-and-Solve devises a plan of subtasks before carrying them out, targeting missing-step errors [https://arxiv.org/abs/2305.04091].
  - Give each step a check against environment feedback [BEA].
  - Run independent subtasks in parallel (the "sectioning" pattern) [BEA].
- **Common mistakes**
  - Missing steps. This is the error Plan-and-Solve targets [https://arxiv.org/abs/2305.04091].
  - Subtasks without a verifiable done-check, so failures propagate downstream.
  - Serialising independent work, which lengthens the critical path.
- **Measuring**
  - End-task accuracy. Plan-and-Solve "consistently outperforms Zero-shot-CoT" on 10 datasets [https://arxiv.org/abs/2305.04091].
  - In a product: the rate at which plans fail checks, and the number of re-plans.
- **Infographic check**: no contradiction.
- **Exercise**
  - Setup: a DAG of 7 tasks with durations, computed in TS (topological order, critical path).
  - The visitor drags dependency edges, marks tasks as parallel, and can fail a check on any node.
  - Shown: blocked descendants and the critical-path length.
  - GOAL: remove the unnecessary edges so that the critical path is ≤ 60% of the serial total without breaking any true dependency. A validity check compares against the hidden true DAG.
- **CV tie-in**
  - Passage 40: "plan-and-execute".

## 53 · AI Agent Memory: Working Memory vs Long-Term Memory
- **Use long-term memory when** a task spans sessions. **Skip it for** single-session tasks; just curate the context [A-MEM], [CTX].
- **Best practices**
  - Just-in-time retrieval: keep references and load content on demand [CTX].
  - Compaction near the context limit [CTX].
  - Clear tool results [CTX].
  - Have sub-agents return 1,000-2,000-token summaries [CTX].
  - For the memory tool [A-MEM]:
    - restrict paths to `/memories`;
    - cap file size;
    - delete files not accessed in a long time;
    - strip sensitive data before writing.
- **Common mistakes**
  - Stuffing everything into the context. Recall drops as the context grows ("context rot") [CTX]. Facts in the middle of a long context are used worst [LITM].
  - Memory with no expiry or size limits, which leaves stale or contradictory facts [A-MEM].
  - Unvalidated memory paths: `/memories/../../secrets.env` is a traversal risk [A-MEM].
- **Measuring**
  - Accuracy on later-session questions, with and without memory retrieval.
  - Accuracy by the position of the evidence in the context [LITM].
- **Facts with numbers**
  - n tokens create n² pairwise attention relationships [CTX].
  - `view` truncates text files over 16,000 characters [A-MEM].
- **Infographic check**
  - Its call for write rules, expiry and privacy matches [A-MEM]. No contradiction.
- **Exercise**
  - Setup: a scripted chat of 30 messages and a token budget bar. The visitor sets the window size and ticks "save to memory" on messages.
  - Shown: which of 5 later questions are answerable from the window plus the retrieved memory.
  - GOAL: answer 5/5 with the window ≤ 25% of the chat, saving ≤ 6 items. This teaches selective writes.
- **CV tie-in**
  - Passage 64: "context window management, token budgeting, short- and long-term conversation memory".

## 57 · MLOps: From Notebook to Production
- **Invest** when models are retrained or redeployed repeatedly. Level 0 (manual, notebook-driven, infrequent releases, no CI/CD) may be acceptable for rarely changed models [GCP-MLOPS].
- **Best practices** [GCP-MLOPS]:
  - Automated data validation. Schema skew stops the pipeline; value skew triggers retraining.
  - Model validation against the current model, across data segments.
  - Record pipeline metadata for lineage and rollback.
  - CI tests for feature logic, artefacts, convergence and NaNs.
  - Use canary or A/B online validation before serving all traffic.
- **Common mistakes**
  - Treating the model as the system. ML code is "a small fraction" of a real ML system [GCP-MLOPS].
  - Separate training and serving code, causing training-serving skew [GCP-MLOPS].
  - Hidden feedback loops, undeclared consumers and configuration debt [DEBT].
- **Measuring**
  - Deployment gates on predictive targets, load tests for latency and throughput, and live monitoring of model quality [GCP-MLOPS].
- **Facts**
  - Retraining triggers: on demand, on a schedule, on new data, on performance degradation, and on significant distribution change [GCP-MLOPS].
- **Infographic check**: consistent with [GCP-MLOPS].
- **Exercise**
  - Setup: a rollout simulator in TS. A "bad model" with a hidden 15% error-rate increase is pushed to 100,000 users. The visitor toggles a pre-deploy test gate (catches it with probability p) and a canary (x% of traffic for t minutes, with an alert on an error-rate threshold).
  - Shown: users affected before rollback.
  - GOAL: keep affected users ≤ 1% (≤ 1,000) with a canary of ≤ 10%.
- **CV tie-in**
  - Passage 69: "GitHub Actions CI/CD that rolls back on a failed health check".
  - Passage 39: "dataset versioning".

## 58 · Model Drift: When Production Data Changes
- **Monitor inputs** when labels arrive late: Vertex calls this inference drift, for use when training data is unavailable [VTX]. **Monitor quality** when labels exist. Input drift alone does not prove the accuracy is worse.
- **Best practices**
  - Vertex AI uses L-infinity distance for categorical features and Jensen-Shannon divergence for numeric ones, with a default alert threshold of 0.3 [VTX].
  - Two-sample KS: the statistic is the maximum absolute gap between empirical CDFs. It assumes continuous data, and `method='auto'` gives an exact p-value when both samples are under 10,000 [KS].
  - Retrain on detected distribution change [GCP-MLOPS].
- **Common mistakes**
  - Alerting on KS p-values with huge samples. Any tiny shift becomes "significant", which creates alert fatigue. This is a general statistics point; prefer effect-size thresholds such as the 0.3 distance [VTX].
  - Treating the PSI 0.1/0.25 cut-offs as standards. They trace to Lewis (1994) and are contested rules of thumb (https://arxiv.org/abs/2303.01227, https://arxiv.org/abs/2307.11878). No primary standard exists.
  - Watching only P(x). Concept drift can leave the inputs unchanged.
- **Definitions**
  - Concept drift is the change of the input-target relation over time (Gama et al. 2014, ACM CSUR, https://doi.org/10.1145/2523813).
  - Žliobaitė separates change in p(X|c) ("virtual") from change in p(c|X) ("real") (https://arxiv.org/abs/1010.4784).
- **Infographic check**
  - "Data drift = P(x)" versus "concept drift = P(y|x)" matches the real/virtual split. Note that the literature itself blurs it (Žliobaitė, above).
- **Exercise**
  - Setup: two sliders. One shifts the production mean of x and computes KS D, PSI and JS on 10-bin histograms. The other rotates the true boundary and measures the old model's accuracy on fresh labelled samples.
  - GOAL: set an alert rule that fires on both scenarios ("shift only" and "rotate only") with 0 false alarms on 20 no-drift resamples. It forces the visitor to watch both inputs and labelled quality.
- **CV tie-in**: none. No passage covers drift monitoring.

## 59 · Responsible AI: Fairness, Privacy, and Transparency
- **Applies to** any system that affects people. NIST AI RMF 1.0 (26 Jan 2023) is voluntary [NIST]. Fairness metrics are not plug-and-play: choose one per context [KMR].
- **Best practices**
  - Evaluate per subgroup. Aggregate metrics can mask poor minority performance [MLCC-FAIR].
  - Publish model cards: per-group evaluation, intended use, evaluation procedure [MC].
  - Treat the NIST characteristics as balanced trade-offs [NIST-CH]: valid and reliable; safe; secure and resilient; accountable and transparent; explainable and interpretable; privacy-enhanced; fair with harmful bias managed.
- **Common mistakes**
  - Reporting one aggregate accuracy, which hides group gaps [MLCC-FAIR].
  - Promising to satisfy all fairness criteria at once. Except in special cases, the three risk-score conditions cannot hold together [KMR].
  - Treating responsible AI as a launch checkbox instead of a lifecycle practice [NIST].
- **Measuring**
  - Per-group TPR, FPR and precision.
  - Demographic parity and equality of opportunity [MLCC-FAIR].
- **Facts**
  - NIST lists 7 trustworthiness characteristics. "Valid & Reliable is a necessary condition"; accountable and transparent "relates to all other characteristics" [NIST-CH].
  - The four RMF functions are Govern, Map, Measure and Manage [NIST].
- **Infographic check**: no contradiction. "Metrics can conflict" is supported by [KMR].
- **Exercise**
  - Setup: two groups with different base rates and score distributions (Gaussian, computed in TS), with one shared threshold or one threshold per group.
  - Shown: per-group TPR, FPR and PPV.
  - GOAL: get the TPR gap ≤ 2 points (equal opportunity), then observe that the PPV gap stays > 5 points while base rates differ. The visitor learns that the trade-off must be chosen [KMR].
- **CV tie-in**
  - Passage 48: "human approval for write actions, admin approval workflow, role-based permissions, tenant isolation".
  - (Passage 62 covers privacy, but its file text is truncated at "PII red", so do not quote beyond that.)

## 60 · AI Safety: Reliability, Robustness, and Human Oversight
- **Applies to** any deployed LLM or agent. Defences are layered because no single control is reliable, and prompt injection is LLM01:2025 [OWASP].
- **Best practices**
  - Map controls to the OWASP 2025 list [OWASP]:
    - LLM01 Prompt Injection;
    - LLM02 Sensitive Information Disclosure;
    - LLM05 Improper Output Handling;
    - LLM06 Excessive Agency;
    - LLM07 System Prompt Leakage;
    - LLM10 Unbounded Consumption.
  - Test in sandboxes with guardrails [BEA].
  - Use the NIST GenAI profile (NIST-AI-600-1, 26 Jul 2024) for risk categories [NIST].
- **Common mistakes**
  - Relying on one filter. One bypass means the attack is through.
  - Granting tools write access without approval (LLM06) [OWASP].
  - Not logging or rate-limiting, which allows unbounded consumption (LLM10) [OWASP].
- **Measuring**
  - Red-team attack success rate per layer and end to end.
  - The false-block rate on benign traffic.
  - Escalation volume to humans.
- **Infographic check**
  - The "stack defences" message agrees with OWASP's catalogue. Its failure-mode chips are generic and not contradicted.
- **Exercise**
  - Setup: a Swiss-cheese simulator in TS. 1,000 attacks and 1,000 benign requests. Each layer has a catch rate and a false-block rate, and layers are assumed independent (state this: real layers correlate, so this is an optimistic simulation).
  - GOAL: ≤ 5 attacks get through end to end while ≤ 3% of benign requests are blocked, and human review load stays ≤ 50.
- **CV tie-in**
  - Passage 47: "prompt-injection defense (detection, content tagging and delimitation), input sanitization, role-hijacking prevention, system-prompt leak pr[otection]".
  - Passage 62: "Input security: sanitization, prompt-injection detection, role-hijacking prevention, system-prompt leak protection."

## Poster · 5 RAG Concepts Every AI Engineer Should Know
- **Use** recall@k to tune retrieval and precision@k to keep prompts lean. **Don't** treat top-p as a retrieval knob.
- **Best practices**
  - Recall is "the fraction of relevant documents retrieved among all the relevant documents"; `top_k` turns it into recall@k [TM-R].
  - Decide how to count queries with no relevant docs. TorchMetrics counts them as 0.0 by default (`empty_target_action='neg'`) [TM-R].
  - Count cost from all tokens, including tool definitions and the tool-use system prompt [A-TOOLS].
  - A larger k raises recall but also cost; Anthropic chose k = 20 [CR].
- **Common mistakes**
  - Optimising precision@k alone. The answer chunk gets dropped and recall falls.
  - Averaging recall over queries that have no relevant docs without choosing a convention [TM-R].
  - Ignoring cost growth with k: each extra chunk is input tokens [A-TOOLS].
- **Facts**
  - The poster's arithmetic is correct: 2 of 4 relevant chunks = 50% recall; 2 relevant out of 5 retrieved = 40% precision.
  - Nucleus (top-p) sampling draws from the smallest set of tokens holding most of the probability mass and truncates the unreliable tail [NUC].
- **Poster check**
  - Top-p is a decoding parameter [NUC], not a retrieval concept, so its place among RAG concepts is misfiled.
- **Exercise**
  - Setup: a k slider over a ranked list of 20 chunks with 4 marked relevant.
  - Shown: recall@k, precision@k and $/query = (k × chunk tokens + question + output) × the visitor-entered price.
  - GOAL: recall@k = 100% at the lowest cost, then add a "rerank" toggle that moves relevant chunks up and reach the same recall with k ≤ 6.
- **CV tie-in**
  - Passage 43: "held-out test sets (precision, recall, F1".
  - Passage 26: "token and cost tracking and a monthly budget per tenant".


