/**
 * Mock project used by the project screen. Shapes mirror what the app needs, so this
 * file can be swapped for API data without touching the components.
 */

export type Output =
  | { kind: 'text'; text: string }
  | { kind: 'table'; columns: string[]; rows: (string | number)[][] }
  | { kind: 'bars'; title: string; items: { label: string; value: number }[]; format: 'pct' | 'num' }
  | { kind: 'metrics'; items: { label: string; value: string }[] }
  | { kind: 'matrix'; labels: string[]; values: number[][]; caption: string }

export type Cell = { id: string; n: number; code: string; duration: string; outputs: Output[] }
export type Section = { heading: string; text?: string; cells: Cell[] }
export type Stage = { id: string; short: string; title: string; text: string; duration: string; sections: Section[] }

export type Artifact = { id: string; name: string; note: string; size: string; kind: 'bundle' | 'model' }

export type LogLine = { t: string; level: 'info' | 'ok' | 'warn'; text: string }

export type ThreadItem =
  | { id: string; kind: 'user'; text: string; time: string }
  | { id: string; kind: 'agent'; text: string; list?: string[]; time?: string }
  | { id: string; kind: 'event'; stage: number; title: string; detail: string; time: string }
  | { id: string; kind: 'approval'; stage: number; question: string; options: { label: string; score: string }[]; chosen: number }
  | { id: string; kind: 'bundle'; time: string }
  | { id: string; kind: 'divider'; label: string }
  | { id: string; kind: 'typing' }

const RAW = '/app/storage/datasets/6b19e91ebf32dac906eaea0f/raw/breast_cancer_diagnosis.csv'

const COLUMNS =
  "['mean radius', 'mean texture', 'mean perimeter', 'mean area', 'mean smoothness', 'mean compactness', 'mean concavity', 'mean concave points', 'mean symmetry', 'mean fractal dimension', 'radius error', 'texture error', 'perimeter error', 'area error', 'smoothness error', 'compactness error', 'concavity error', 'concave points error', 'symmetry error', 'fractal dimension error', 'worst radius', 'worst texture', 'worst perimeter', 'worst area', 'worst smoothness', 'worst compactness', 'worst concavity', 'worst concave points', 'worst symmetry', 'worst fractal dimension', 'diagnosis']"

let n = 0
const cell = (code: string, duration: string, outputs: Output[]): Cell => {
  n += 1
  return { id: `c${n}`, n, code: code.trim(), duration, outputs }
}

export const PROJECT = {
  name: 'RunPod CPU prod check 2',
  compute: 'RunPod CPU',
  task: 'Predict whether a tumor is malignant or benign',
  finished: '4 min ago',
  total: '3m 04s',
}

export const STAGES: Stage[] = [
  {
    id: 'collection',
    short: 'Collection',
    title: 'Data Collection',
    text: 'Confirms the dataset you uploaded is present and readable.',
    duration: '3s',
    sections: [
      {
        heading: 'Checking the upload',
        cells: [
          cell(
            `
from pathlib import Path

RAW = Path("/app/storage/datasets/6b19e91ebf32dac906eaea0f/raw")
for f in sorted(RAW.glob("*.csv")):
    print(f"{f.name}  {f.stat().st_size / 1024:.1f} KB")
`,
            '0.08s',
            [{ kind: 'text', text: 'breast_cancer_diagnosis.csv  122.3 KB' }],
          ),
        ],
      },
    ],
  },
  {
    id: 'preprocessing',
    short: 'Preprocessing',
    title: 'Data Preprocessing',
    text: 'This section handles data cleaning, transformation, and preparation for modeling.',
    duration: '21s',
    sections: [
      {
        heading: 'Loading Dataset',
        cells: [
          cell(
            `
import pandas as pd
try:
    df = pd.read_csv("${RAW}")
except UnicodeDecodeError:
    df = pd.read_csv("${RAW}", encoding="latin-1")
print(f"Dataset loaded: {df.shape[0]} rows, {df.shape[1]} columns")
print(f"Columns: {list(df.columns)}")
`,
            '0.42s',
            [{ kind: 'text', text: `Dataset loaded: 569 rows, 31 columns\nColumns: ${COLUMNS}` }],
          ),
        ],
      },
      {
        heading: 'Data Profiling',
        text: 'Analyzing data quality, distributions, and potential issues.',
        cells: [
          cell(
            `
profile = pd.DataFrame({
    "dtype": df.dtypes.astype(str),
    "missing": df.isna().sum(),
    "unique": df.nunique(),
})
print(df["diagnosis"].value_counts())
profile.head(6)
`,
            '0.11s',
            [
              { kind: 'text', text: 'diagnosis\nB    357\nM    212\nName: count, dtype: int64' },
              {
                kind: 'table',
                columns: ['column', 'dtype', 'missing', 'unique'],
                rows: [
                  ['mean radius', 'float64', 0, 456],
                  ['mean texture', 'float64', 0, 479],
                  ['mean perimeter', 'float64', 0, 522],
                  ['mean area', 'float64', 0, 539],
                  ['mean smoothness', 'float64', 0, 474],
                  ['mean compactness', 'float64', 0, 537],
                ],
              },
            ],
          ),
        ],
      },
      {
        heading: 'Cleaning',
        text: 'Encodes the target and checks for duplicates and gaps.',
        cells: [
          cell(
            `
df = df.drop_duplicates()
df["target"] = (df.pop("diagnosis") == "M").astype(int)
missing = int(df.isna().sum().sum())
print(f"Duplicates removed: 0, missing values: {missing}")
print(f"Malignant share: {df['target'].mean():.1%}")
`,
            '0.03s',
            [{ kind: 'text', text: 'Duplicates removed: 0, missing values: 0\nMalignant share: 37.3%' }],
          ),
        ],
      },
      {
        heading: 'Train and test split',
        cells: [
          cell(
            `
from sklearn.model_selection import train_test_split

X, y = df.drop(columns="target"), df["target"]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=42
)
print(X_train.shape, X_test.shape)
`,
            '0.06s',
            [{ kind: 'text', text: '(455, 30) (114, 30)' }],
          ),
        ],
      },
    ],
  },
  {
    id: 'selection',
    short: 'Model',
    title: 'Model Selection',
    text: 'Compares candidate models with 5-fold cross-validation, then asks you to approve one.',
    duration: '48s',
    sections: [
      {
        heading: 'Comparing candidates',
        cells: [
          cell(
            `
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

candidates = {
    "Logistic regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000)),
    "Random forest": RandomForestClassifier(n_estimators=300, random_state=42),
    "Gradient boosting": GradientBoostingClassifier(random_state=42),
}
scores = {name: cross_val_score(m, X_train, y_train, cv=5).mean() for name, m in candidates.items()}
`,
            '41.7s',
            [
              {
                kind: 'bars',
                title: 'Mean CV accuracy',
                format: 'pct',
                items: [
                  { label: 'Gradient boosting', value: 0.968 },
                  { label: 'Logistic regression', value: 0.962 },
                  { label: 'Random forest', value: 0.956 },
                ],
              },
            ],
          ),
        ],
      },
      {
        heading: 'Approved choice',
        text: 'You approved gradient boosting.',
        cells: [
          cell(
            `
best = max(scores, key=scores.get)
print(f"Selected: {best} ({scores[best]:.3f})")
`,
            '0.01s',
            [{ kind: 'text', text: 'Selected: Gradient boosting (0.968)' }],
          ),
        ],
      },
    ],
  },
  {
    id: 'training',
    short: 'Training',
    title: 'Model Training',
    text: 'Fits the approved model on RunPod CPU and records the loss as it goes.',
    duration: '1m 12s',
    sections: [
      {
        heading: 'Fitting the model',
        cells: [
          cell(
            `
import time

model = GradientBoostingClassifier(
    n_estimators=200, learning_rate=0.05, max_depth=3, random_state=42
)
start = time.perf_counter()
model.fit(X_train, y_train)
print(f"Trained {model.n_estimators_} trees in {time.perf_counter() - start:.2f}s")
`,
            '1.91s',
            [{ kind: 'text', text: 'Trained 200 trees in 1.84s' }],
          ),
        ],
      },
      {
        heading: 'Training loss',
        cells: [
          cell(
            `
loss = model.train_score_
print(f"Deviance: {loss[0]:.3f} -> {loss[-1]:.3f}")
`,
            '0.01s',
            [{ kind: 'text', text: 'Deviance: 1.198 -> 0.041' }],
          ),
        ],
      },
    ],
  },
  {
    id: 'evaluation',
    short: 'Evaluation',
    title: 'Evaluation',
    text: 'Scores the model on the 114 held-out rows it never saw during training.',
    duration: '14s',
    sections: [
      {
        heading: 'Held-out metrics',
        cells: [
          cell(
            `
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score, roc_auc_score

pred = model.predict(X_test)
proba = model.predict_proba(X_test)[:, 1]
metrics = {
    "accuracy": accuracy_score(y_test, pred),
    "precision": precision_score(y_test, pred),
    "recall": recall_score(y_test, pred),
    "f1": f1_score(y_test, pred),
    "roc_auc": roc_auc_score(y_test, proba),
}
`,
            '0.05s',
            [
              {
                kind: 'metrics',
                items: [
                  { label: 'Accuracy', value: '0.974' },
                  { label: 'Precision', value: '0.976' },
                  { label: 'Recall', value: '0.952' },
                  { label: 'F1', value: '0.964' },
                  { label: 'ROC AUC', value: '0.995' },
                ],
              },
            ],
          ),
        ],
      },
      {
        heading: 'Confusion matrix',
        cells: [
          cell(
            `
from sklearn.metrics import confusion_matrix

confusion_matrix(y_test, pred)
`,
            '0.01s',
            [
              {
                kind: 'matrix',
                labels: ['Benign', 'Malignant'],
                values: [
                  [70, 1],
                  [2, 41],
                ],
                caption: 'Rows are actual, columns are predicted',
              },
            ],
          ),
        ],
      },
      {
        heading: 'What drives predictions',
        cells: [
          cell(
            `
importance = pd.Series(model.feature_importances_, index=X.columns)
importance.nlargest(6)
`,
            '0.01s',
            [
              {
                kind: 'bars',
                title: 'Feature importance',
                format: 'num',
                items: [
                  { label: 'worst concave points', value: 0.284 },
                  { label: 'worst perimeter', value: 0.192 },
                  { label: 'mean concave points', value: 0.137 },
                  { label: 'worst radius', value: 0.088 },
                  { label: 'worst texture', value: 0.061 },
                  { label: 'worst area', value: 0.047 },
                ],
              },
            ],
          ),
        ],
      },
    ],
  },
  {
    id: 'export',
    short: 'Export',
    title: 'Export',
    text: 'Packages the model with the exact steps it needs, then tests it on sample rows.',
    duration: '26s',
    sections: [
      {
        heading: 'Writing the bundle',
        cells: [
          cell(
            `
import joblib, shutil

out = Path("/app/storage/exports/bundle")
out.mkdir(parents=True, exist_ok=True)
joblib.dump(model, out / "model.joblib")
write_preprocess(out / "preprocess.py", columns=list(X.columns))
write_inference(out / "inference.py")
write_requirements(out / "requirements.txt")
shutil.make_archive("export_bundle", "zip", out)
`,
            '0.38s',
            [
              {
                kind: 'text',
                text: 'model.joblib            2.8 KB\npreprocess.py           3.1 KB\ninference.py            2.4 KB\nrequirements.txt        0.1 KB\nsample_input.csv        1.9 KB\n+ 7 more files\nexport_bundle.zip     305.1 KB',
              },
            ],
          ),
        ],
      },
      {
        heading: 'Smoke test',
        text: 'Runs inference.py on raw rows shaped like your original dataset.',
        cells: [
          cell(
            `
from inference import predict

sample = pd.read_csv(out / "sample_input.csv")
predict(sample).head()
`,
            '0.27s',
            [
              {
                kind: 'table',
                columns: ['', 'prediction', 'probability'],
                rows: [
                  [0, 'malignant', '0.991'],
                  [1, 'benign', '0.012'],
                  [2, 'benign', '0.004'],
                  [3, 'malignant', '0.968'],
                  [4, 'benign', '0.027'],
                ],
              },
            ],
          ),
        ],
      },
    ],
  },
]

export const CELL_COUNT = STAGES.reduce((sum, s) => sum + s.sections.reduce((a, sec) => a + sec.cells.length, 0), 0)

export const DATASET = { name: 'breast_cancer_diagnosis.csv', meta: '569 rows, 31 columns', size: '122.3 KB' }

export const ARTIFACTS: Artifact[] = [
  { id: 'bundle', name: 'export_bundle.zip', note: 'Export bundle', size: '305.1 KB', kind: 'bundle' },
  { id: 'model', name: 'model.joblib', note: 'Trained model', size: '2.8 KB', kind: 'model' },
]

export const BUNDLE = {
  name: 'export_bundle.zip',
  files: 12,
  size: '305.1 KB',
  contents: ['model.joblib', 'preprocess.py', 'inference.py', 'requirements.txt'],
  checks: ['inference.py accepts raw rows like your original dataset', 'Tested: it ran on sample_input.csv before packaging'],
}

export const STAGE_EVENTS = [
  { title: 'Data collection done', detail: 'Found breast_cancer_diagnosis.csv, 122.3 KB' },
  { title: 'Preprocessing done', detail: '569 rows, 30 features, no missing values' },
  { title: 'Model selection done', detail: 'Gradient boosting, 0.968 CV accuracy' },
  { title: 'Training done', detail: '200 trees in 1.84s on RunPod CPU' },
  { title: 'Evaluation done', detail: 'Accuracy 0.974, ROC AUC 0.995 on 114 held-out rows' },
  { title: 'Export done', detail: '12 files packaged and tested' },
]

export const THREAD: ThreadItem[] = [
  {
    id: 't1',
    kind: 'user',
    time: '10:42',
    text: 'Predict whether a tumor is malignant or benign from breast_cancer_diagnosis.csv. Run it on RunPod CPU.',
  },
  {
    id: 't2',
    kind: 'agent',
    text: "Here's the plan. I'll pause and ask you before picking the model.",
    list: STAGES.map((s) => s.title),
  },
  { id: 't3', kind: 'event', stage: 0, time: '10:42', ...STAGE_EVENTS[0] },
  { id: 't4', kind: 'event', stage: 1, time: '10:42', ...STAGE_EVENTS[1] },
  {
    id: 't5',
    kind: 'approval',
    stage: 2,
    question: 'Which model should I train?',
    options: [
      { label: 'Gradient boosting', score: '0.968' },
      { label: 'Logistic regression', score: '0.962' },
      { label: 'Random forest', score: '0.956' },
    ],
    chosen: 0,
  },
  { id: 't6', kind: 'event', stage: 3, time: '10:44', ...STAGE_EVENTS[3] },
  { id: 't7', kind: 'event', stage: 4, time: '10:44', ...STAGE_EVENTS[4] },
  { id: 't8', kind: 'event', stage: 5, time: '10:45', ...STAGE_EVENTS[5] },
  { id: 't9', kind: 'bundle', time: '10:45' },
]

export const LOGS: LogLine[] = [
  { t: '10:42:03', level: 'info', text: 'Requesting RunPod CPU pod' },
  { t: '10:42:09', level: 'ok', text: 'Pod ready, kernel started' },
  { t: '10:42:10', level: 'info', text: 'Stage 1/6 data collection' },
  { t: '10:42:13', level: 'ok', text: 'Found breast_cancer_diagnosis.csv (122.3 KB)' },
  { t: '10:42:13', level: 'info', text: 'Stage 2/6 preprocessing' },
  { t: '10:42:34', level: 'ok', text: '569 rows loaded, 0 missing values' },
  { t: '10:42:34', level: 'info', text: 'Stage 3/6 model selection, 5-fold CV on 3 candidates' },
  { t: '10:43:16', level: 'warn', text: 'Waiting for your approval' },
  { t: '10:43:22', level: 'ok', text: 'Approved: Gradient boosting' },
  { t: '10:43:22', level: 'info', text: 'Stage 4/6 training' },
  { t: '10:44:34', level: 'ok', text: '200 trees fitted in 1.84s' },
  { t: '10:44:34', level: 'info', text: 'Stage 5/6 evaluation' },
  { t: '10:44:48', level: 'ok', text: 'Accuracy 0.974 on 114 held-out rows' },
  { t: '10:44:48', level: 'info', text: 'Stage 6/6 export' },
  { t: '10:45:14', level: 'ok', text: 'export_bundle.zip written (305.1 KB), smoke test passed' },
  { t: '10:45:14', level: 'ok', text: 'Pipeline complete' },
]

export const SUGGESTIONS = [
  {
    label: 'Explain the results',
    reply:
      'The model gets 111 of 114 held-out rows right. It missed 2 malignant cases and flagged 1 benign one, so recall on malignant is 95.2%. The strongest signals are worst concave points and worst perimeter.',
  },
  {
    label: 'Try to improve accuracy',
    reply:
      'I can tune learning rate and tree depth with a 5-fold search. It runs as a new round, and this one stays saved so you can compare. Want me to start it?',
  },
  {
    label: "What's in the bundle?",
    reply:
      '12 files: model.joblib, preprocess.py, inference.py, requirements.txt, a sample_input.csv for testing, plus metrics and a README. inference.py takes raw rows shaped like your original CSV.',
  },
]

export const DEFAULT_REPLY = "Got it. I'll draft that as a new step and ask before running anything."
