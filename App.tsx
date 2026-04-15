import * as React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from './components/common/Button';
import { Card } from './components/common/Card';
import { Input } from './components/common/Input';
import { Select } from './components/common/Select';
import {
  calculateAhuComparison,
  calculateDirectPurchaseSummary,
  calculateFcuComparison,
  calculateSensitivityMatrix,
  calculateSubscriptionSummary,
} from './ecoflowCalculations';
import { initialDatabase, seededAssumptions } from './ecoflowSeed';
import {
  loadWorkspaceDatabase,
  resetWorkspaceDatabase,
  saveWorkspaceDatabase,
} from './services/appDatabaseService';
import {
  AppDatabase,
  CommercialAssumptions,
  DirectPurchaseTargetMetric,
  MarketAssumptions,
  PageId,
  ProjectRecord,
  ProjectStatus,
  RouteName,
  ScenarioCategory,
  ScenarioRecord,
  SkuCategory,
  SkuRecord,
  SubscriptionTargetMetric,
} from './ecoflowTypes';

const DB_KEY = 'nafas-ecoflow-app-db-v1';
const UI_KEY = 'nafas-ecoflow-app-ui-v1';

const pageMeta: Array<{ id: PageId; label: string; eyebrow: string }> = [
  { id: 'home', label: 'Home', eyebrow: 'Overview' },
  { id: 'projects', label: 'Projects', eyebrow: 'Workspaces' },
  { id: 'subscription', label: 'Subscription Dashboard', eyebrow: 'Pricing' },
  { id: 'directPurchase', label: 'Direct Purchase', eyebrow: 'Pricing' },
  { id: 'fcuComparison', label: 'FCU Comparison', eyebrow: 'Comparison' },
  { id: 'ahuComparison', label: 'AHU Comparison', eyebrow: 'Comparison' },
  { id: 'sensitivity', label: 'Sensitivity Analysis', eyebrow: 'Strategy' },
  { id: 'skuData', label: 'SKU Data', eyebrow: 'Catalog' },
  { id: 'assumptions', label: 'Assumptions', eyebrow: 'Model' },
];

const statusOptions: ProjectStatus[] = ['Draft', 'Shared Internally', 'Final'];
const routeOptions: RouteName[] = ['Indonesia', 'MENA Direct', 'MENA via Jakarta'];
const scenarioCategoryOptions: ScenarioCategory[] = ['FCU', 'AHU'];
const skuCategoryOptions: Array<SkuCategory | 'All'> = ['All', 'FCU', 'AHU', 'Board', 'Pre-filter', 'Accessory'];
const subscriptionTargetOptions: SubscriptionTargetMetric[] = ['Gross Margin %', 'Payback (months)'];
const directTargetOptions: DirectPurchaseTargetMetric[] = ['Gross Margin %', 'Markup %'];

const defaultEditorName = 'Sales Team';

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const decimal = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
});

const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
const formatMoney = (value: number) => currency.format(Number.isFinite(value) ? value : 0);
const formatNumber = (value: number) => decimal.format(Number.isFinite(value) ? value : 0);
const createId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

const blankMarketAssumptions = (): MarketAssumptions => ({
  energyCostPerKwh: 0,
  annualActiveHours: 0,
  fanPowerWatts: 1000,
  carbonFactorKgPerKwh: 0,
  hepaMervChangesPerYear: 2,
  hepaMervCostPerChange: 0,
  f7ChangesPerYear: 3,
  f7CostPerChange: 0,
  g4ChangesPerYear: 4,
  g4CostPerChange: 0,
  laborVisitsPerYear: 12,
  laborHoursPerVisit: 2,
  laborRatePerHour: 0,
  filterDisposalPerUnitYear: 0,
  dysonFilterChangesPerYear: 2,
  dysonFilterCostPerChange: 50,
  dysonPurchasePricePerUnit: 0,
  dysonAssetLifeYears: 5,
  dysonPortablePowerWatts: 40,
});

const cloneDatabase = (database: AppDatabase): AppDatabase => structuredClone(database);

const loadDatabase = (): AppDatabase => {
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (!raw) return cloneDatabase(initialDatabase);
    return { ...cloneDatabase(initialDatabase), ...JSON.parse(raw) };
  } catch {
    return cloneDatabase(initialDatabase);
  }
};

const loadUi = () => {
  try {
    return JSON.parse(window.localStorage.getItem(UI_KEY) ?? '{}') as {
      activePage?: PageId;
      activeProjectId?: string;
      activeScenarioId?: string;
      editorName?: string;
    };
  } catch {
    return {};
  }
};

const getInitialScenario = (database: AppDatabase) => database.projects[0]?.scenarios[0];

const StatCard: React.FC<{ label: string; value: string; helper?: string }> = ({ label, value, helper }) => (
  <Card className="h-full">
    <div className="space-y-2">
      <div className="text-xs uppercase tracking-[0.18em] text-[color:var(--theme-text-secondary)]">{label}</div>
      <div className="text-2xl font-semibold text-[color:var(--theme-text-headline)]">{value}</div>
      {helper ? <p className="text-sm text-[color:var(--theme-text-secondary)]">{helper}</p> : null}
    </div>
  </Card>
);

const SectionHeader: React.FC<{ title: string; description?: string; action?: React.ReactNode }> = ({
  title,
  description,
  action,
}) => (
  <div className="flex flex-col gap-3 border-b border-[color:var(--theme-border-primary)] pb-4 md:flex-row md:items-end md:justify-between">
    <div>
      <h2 className="text-xl font-semibold text-[color:var(--theme-text-headline)]">{title}</h2>
      {description ? <p className="mt-1 text-sm text-[color:var(--theme-text-secondary)]">{description}</p> : null}
    </div>
    {action}
  </div>
);

const TextAreaField: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}> = ({ label, value, onChange, rows = 3 }) => (
  <div className="w-full">
    <label className="mb-1.5 block text-sm font-medium text-[color:var(--theme-text-secondary)]">{label}</label>
    <textarea
      rows={rows}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="w-full rounded-lg border border-[color:var(--theme-border-primary)] bg-white px-3 py-2 text-sm shadow-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[color:var(--theme-border-input-focus)]"
    />
  </div>
);

const Badge: React.FC<{ children: React.ReactNode; tone?: 'neutral' | 'success' | 'warning' }> = ({
  children,
  tone = 'neutral',
}) => {
  const tones = {
    neutral: 'bg-slate-100 text-slate-700',
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>{children}</span>;
};

const EmptyState: React.FC<{ title: string; body: string; action?: React.ReactNode }> = ({ title, body, action }) => (
  <Card>
    <div className="space-y-3 py-4 text-center">
      <h3 className="text-lg font-semibold text-[color:var(--theme-text-headline)]">{title}</h3>
      <p className="mx-auto max-w-xl text-sm text-[color:var(--theme-text-secondary)]">{body}</p>
      {action}
    </div>
  </Card>
);

const App: React.FC = () => {
  const initialUi = React.useMemo(loadUi, []);
  const [database, setDatabase] = React.useState<AppDatabase>(() => cloneDatabase(initialDatabase));
  const [activePage, setActivePage] = React.useState<PageId>(initialUi.activePage ?? 'home');
  const [activeProjectId, setActiveProjectId] = React.useState<string>(
    initialUi.activeProjectId ?? initialDatabase.projects[0]?.id ?? '',
  );
  const [activeScenarioId, setActiveScenarioId] = React.useState<string>(
    initialUi.activeScenarioId ?? getInitialScenario(initialDatabase)?.id ?? '',
  );
  const [editorName, setEditorName] = React.useState<string>(initialUi.editorName ?? defaultEditorName);
  const [newProjectName, setNewProjectName] = React.useState('New Project');
  const [newProjectClient, setNewProjectClient] = React.useState('');
  const [newScenarioName, setNewScenarioName] = React.useState('New Scenario');
  const [newScenarioPricingMode, setNewScenarioPricingMode] = React.useState<'subscription' | 'directPurchase'>('subscription');
  const [newScenarioCategory, setNewScenarioCategory] = React.useState<ScenarioCategory>('FCU');
  const [newSkuId, setNewSkuId] = React.useState(database.skus[0]?.id ?? '');
  const [newSkuQty, setNewSkuQty] = React.useState(1);
  const [skuSearch, setSkuSearch] = React.useState('');
  const [skuFilter, setSkuFilter] = React.useState<SkuCategory | 'All'>('All');
  const [selectedSkuId, setSelectedSkuId] = React.useState<string>(database.skus[0]?.id ?? '');
  const [newMarketName, setNewMarketName] = React.useState('');
  const [compareScenarioAId, setCompareScenarioAId] = React.useState('');
  const [compareScenarioBId, setCompareScenarioBId] = React.useState('');
  const [dbReady, setDbReady] = React.useState(false);
  const [dbStatus, setDbStatus] = React.useState('Loading local workspace database...');
  const importInputRef = React.useRef<HTMLInputElement | null>(null);

  const skuMap = React.useMemo(() => new Map(database.skus.map((sku) => [sku.id, sku])), [database.skus]);
  const activeProject = React.useMemo(
    () => database.projects.find((project) => project.id === activeProjectId) ?? database.projects[0],
    [database.projects, activeProjectId],
  );
  const activeScenario = React.useMemo(
    () => activeProject?.scenarios.find((scenario) => scenario.id === activeScenarioId) ?? activeProject?.scenarios[0],
    [activeProject, activeScenarioId],
  );
  const selectedSku = React.useMemo(
    () => database.skus.find((sku) => sku.id === selectedSkuId) ?? database.skus[0],
    [database.skus, selectedSkuId],
  );

  React.useEffect(() => {
    let isMounted = true;

    loadWorkspaceDatabase(cloneDatabase(initialDatabase), DB_KEY)
      .then((storedDatabase) => {
        if (!isMounted) return;
        setDatabase(storedDatabase);
        setDbStatus('Workspace database is ready for offline use.');
        setDbReady(true);
      })
      .catch(() => {
        if (!isMounted) return;
        const fallback = loadDatabase();
        setDatabase(fallback);
        setDbStatus('Workspace database failed to load, so the app fell back to local seed data.');
        setDbReady(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  React.useEffect(() => {
    if (!dbReady) return;
    saveWorkspaceDatabase(database).catch(() => {
      setDbStatus('Unable to save the local workspace database. Recent changes may not persist.');
    });
  }, [database, dbReady]);

  React.useEffect(() => {
    window.localStorage.setItem(
      UI_KEY,
      JSON.stringify({
        activePage,
        activeProjectId: activeProject?.id,
        activeScenarioId: activeScenario?.id,
        editorName,
      }),
    );
  }, [activePage, activeProject?.id, activeScenario?.id, editorName]);

  React.useEffect(() => {
    if (!activeProject && database.projects[0]) setActiveProjectId(database.projects[0].id);
    if (activeProject && !activeScenario && activeProject.scenarios[0]) setActiveScenarioId(activeProject.scenarios[0].id);
  }, [database.projects, activeProject, activeScenario]);

  React.useEffect(() => {
    if (!dbReady) return;
    if (!database.projects.length) return;

    const projectExists = database.projects.some((project) => project.id === activeProjectId);
    const nextProject = projectExists ? activeProjectId : database.projects[0].id;
    if (!projectExists) {
      setActiveProjectId(nextProject);
    }

    const project = database.projects.find((item) => item.id === nextProject) ?? database.projects[0];
    if (!project) return;
    const scenarioExists = project.scenarios.some((scenario) => scenario.id === activeScenarioId);
    if (!scenarioExists && project.scenarios[0]) {
      setActiveScenarioId(project.scenarios[0].id);
    }
  }, [database.projects, activeProjectId, activeScenarioId, dbReady]);

  React.useEffect(() => {
    if (!compareScenarioAId && activeProject?.scenarios[0]) setCompareScenarioAId(activeProject.scenarios[0].id);
    if (!compareScenarioBId && activeProject?.scenarios[1]) setCompareScenarioBId(activeProject.scenarios[1].id);
  }, [activeProject, compareScenarioAId, compareScenarioBId]);

  const commitDatabase = React.useCallback((updater: (draft: AppDatabase) => void) => {
    setDatabase((previous) => {
      const draft = cloneDatabase(previous);
      updater(draft);
      return draft;
    });
  }, []);

  const updateProject = React.useCallback(
    (projectId: string, updater: (project: ProjectRecord) => void) => {
      commitDatabase((draft) => {
        const project = draft.projects.find((item) => item.id === projectId);
        if (!project) return;
        updater(project);
        project.updatedAt = new Date().toISOString();
      });
    },
    [commitDatabase],
  );

  const updateScenario = React.useCallback(
    (scenarioId: string, action: string, updater: (scenario: ScenarioRecord) => void) => {
      commitDatabase((draft) => {
        draft.projects.forEach((project) => {
          const scenario = project.scenarios.find((item) => item.id === scenarioId);
          if (!scenario) return;
          updater(scenario);
          scenario.updatedAt = new Date().toISOString();
          scenario.changeLog.unshift({
            id: createId('log'),
            editorName: editorName.trim() || defaultEditorName,
            timestamp: new Date().toISOString(),
            action,
          });
          project.updatedAt = new Date().toISOString();
        });
      });
    },
    [commitDatabase, editorName],
  );

  const subscriptionSummary = React.useMemo(
    () => (activeScenario ? calculateSubscriptionSummary(activeScenario, skuMap) : null),
    [activeScenario, skuMap],
  );
  const directPurchaseSummary = React.useMemo(
    () => (activeScenario ? calculateDirectPurchaseSummary(activeScenario, skuMap) : null),
    [activeScenario, skuMap],
  );
  const fcuComparison = React.useMemo(
    () => (activeScenario && subscriptionSummary ? calculateFcuComparison(activeScenario, subscriptionSummary) : null),
    [activeScenario, subscriptionSummary],
  );
  const ahuComparison = React.useMemo(
    () => (activeScenario && subscriptionSummary ? calculateAhuComparison(activeScenario, subscriptionSummary) : null),
    [activeScenario, subscriptionSummary],
  );
  const sensitivity = React.useMemo(
    () => (activeScenario ? calculateSensitivityMatrix(activeScenario, skuMap) : null),
    [activeScenario, skuMap],
  );

  const flattenedScenarios = React.useMemo(
    () =>
      database.projects.flatMap((project) =>
        project.scenarios.map((scenario) => ({
          projectId: project.id,
          projectName: project.name,
          ...scenario,
        })),
      ),
    [database.projects],
  );

  const compareScenarioA = flattenedScenarios.find((scenario) => scenario.id === compareScenarioAId);
  const compareScenarioB = flattenedScenarios.find((scenario) => scenario.id === compareScenarioBId);
  const compareSummaryA =
    compareScenarioA?.pricingMode === 'directPurchase'
      ? calculateDirectPurchaseSummary(compareScenarioA, skuMap)
      : compareScenarioA
        ? calculateSubscriptionSummary(compareScenarioA, skuMap)
        : null;
  const compareSummaryB =
    compareScenarioB?.pricingMode === 'directPurchase'
      ? calculateDirectPurchaseSummary(compareScenarioB, skuMap)
      : compareScenarioB
        ? calculateSubscriptionSummary(compareScenarioB, skuMap)
        : null;

  const createProject = () => {
    const projectId = createId('project');
    const scenarioId = createId('scenario');
    const project: ProjectRecord = {
      id: projectId,
      name: newProjectName || 'New Project',
      clientName: newProjectClient,
      site: '',
      buildingType: '',
      salesOwner: editorName || defaultEditorName,
      status: 'Draft',
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      scenarios: [
        {
          id: scenarioId,
          name: 'Subscription Dashboard',
          category: 'FCU',
          pricingMode: 'subscription',
          market: 'Indonesia',
          route: 'Indonesia',
          subscriptionMonths: 24,
          subscriptionTargetMetric: 'Gross Margin %',
          subscriptionTargetValue: 0.55,
          directPurchaseTargetMetric: 'Gross Margin %',
          directPurchaseTargetValue: 0.45,
          comparisonBaselineAHU: 'MERV13',
          comparisonBaselineFCU: 'Dyson / Portable Purifier',
          comparisonInputs: {
            totalQuantity: 0,
            ecoflowQuantity: 0,
            baselineQuantity: 0,
            totalFilterCount: 0,
            annualSubscriptionPriceOverride: null,
          },
          lineItems: [],
          assumptions: {
            commercial: structuredClone(seededAssumptions.routeDefaults.Indonesia),
            market: structuredClone(seededAssumptions.marketDefaults.Indonesia),
          },
          notes: '',
          updatedAt: new Date().toISOString(),
          changeLog: [
            {
              id: createId('log'),
              editorName: editorName || defaultEditorName,
              timestamp: new Date().toISOString(),
              action: 'Created project and initial scenario.',
            },
          ],
        },
      ],
    };

    commitDatabase((draft) => {
      draft.projects.unshift(project);
    });
    setActiveProjectId(projectId);
    setActiveScenarioId(scenarioId);
    setActivePage('projects');
  };

  const createScenario = () => {
    if (!activeProject) return;
    const scenarioId = createId('scenario');
    updateProject(activeProject.id, (project) => {
      project.scenarios.unshift({
        id: scenarioId,
        name: newScenarioName,
        category: newScenarioCategory,
        pricingMode: newScenarioPricingMode,
        market: 'Indonesia',
        route: 'Indonesia',
        subscriptionMonths: 24,
        subscriptionTargetMetric: 'Gross Margin %',
        subscriptionTargetValue: 0.55,
        directPurchaseTargetMetric: 'Gross Margin %',
        directPurchaseTargetValue: 0.45,
        comparisonBaselineAHU: 'MERV13',
        comparisonBaselineFCU: 'Dyson / Portable Purifier',
        comparisonInputs: {
          totalQuantity: 0,
          ecoflowQuantity: 0,
          baselineQuantity: 0,
          totalFilterCount: 0,
          annualSubscriptionPriceOverride: null,
        },
        lineItems: [],
        assumptions: {
          commercial: structuredClone(seededAssumptions.routeDefaults.Indonesia),
          market: structuredClone(seededAssumptions.marketDefaults.Indonesia),
        },
        notes: '',
        updatedAt: new Date().toISOString(),
        changeLog: [
          {
            id: createId('log'),
            editorName: editorName || defaultEditorName,
            timestamp: new Date().toISOString(),
            action: 'Scenario created.',
          },
        ],
      });
    });
    setActiveScenarioId(scenarioId);
  };

  const duplicateScenario = (scenario: ScenarioRecord) => {
    if (!activeProject) return;
    const duplicateId = createId('scenario');
    updateProject(activeProject.id, (project) => {
      project.scenarios.unshift({
        ...structuredClone(scenario),
        id: duplicateId,
        name: `${scenario.name} Copy`,
        updatedAt: new Date().toISOString(),
        changeLog: [
          {
            id: createId('log'),
            editorName: editorName || defaultEditorName,
            timestamp: new Date().toISOString(),
            action: `Duplicated from ${scenario.name}.`,
          },
          ...scenario.changeLog,
        ],
      });
    });
    setActiveScenarioId(duplicateId);
  };

  const addLineItem = () => {
    if (!activeScenario || !newSkuId || newSkuQty <= 0) return;
    updateScenario(activeScenario.id, `Added ${newSkuQty} x ${newSkuId}.`, (scenario) => {
      const existing = scenario.lineItems.find((line) => line.skuId === newSkuId);
      if (existing) {
        existing.quantity += newSkuQty;
      } else {
        scenario.lineItems.push({
          id: createId('line'),
          skuId: newSkuId,
          quantity: newSkuQty,
        });
      }
    });
    setNewSkuQty(1);
  };

  const removeLineItem = (lineId: string) => {
    if (!activeScenario) return;
    updateScenario(activeScenario.id, 'Removed line item.', (scenario) => {
      scenario.lineItems = scenario.lineItems.filter((line) => line.id !== lineId);
    });
  };

  const updateScenarioField = <K extends keyof ScenarioRecord>(field: K, value: ScenarioRecord[K]) => {
    if (!activeScenario) return;
    updateScenario(activeScenario.id, `Updated ${String(field)}.`, (scenario) => {
      scenario[field] = value;
      if (field === 'route') {
        scenario.assumptions.commercial = structuredClone(database.assumptions.routeDefaults[value as RouteName]);
      }
      if (field === 'market' && database.assumptions.marketDefaults[value as string]) {
        scenario.assumptions.market = structuredClone(database.assumptions.marketDefaults[value as string]);
      }
    });
  };

  const updateCommercialAssumption = <K extends keyof CommercialAssumptions>(field: K, value: number) => {
    if (!activeScenario) return;
    updateScenario(activeScenario.id, `Adjusted quote commercial assumption: ${String(field)}.`, (scenario) => {
      scenario.assumptions.commercial[field] = value;
    });
  };

  const updateMarketAssumption = <K extends keyof MarketAssumptions>(field: K, value: number) => {
    if (!activeScenario) return;
    updateScenario(activeScenario.id, `Adjusted quote market assumption: ${String(field)}.`, (scenario) => {
      scenario.assumptions.market[field] = value;
    });
  };

  const upsertSku = () => {
    if (!selectedSku) return;
    commitDatabase((draft) => {
      const index = draft.skus.findIndex((sku) => sku.id === selectedSku.id);
      if (index >= 0) draft.skus[index] = selectedSku;
    });
  };

  const createSkuRecord = () => {
    const freshSku: SkuRecord = {
      id: createId('SKU'),
      description: 'New SKU',
      category: 'Accessory',
      unitPriceUSD: 0,
      remarks: '',
      cbmPerUnit: 0,
      shipping: {
        chinaToJakarta: 0,
        chinaToDohaDirect: 0,
        viaJakarta: 0,
        freightBasis: '',
      },
      active: true,
    };
    commitDatabase((draft) => {
      draft.skus.unshift(freshSku);
    });
    setSelectedSkuId(freshSku.id);
  };

  const createMarket = () => {
    if (!newMarketName.trim()) return;
    commitDatabase((draft) => {
      draft.assumptions.marketDefaults[newMarketName.trim()] = blankMarketAssumptions();
    });
    setNewMarketName('');
  };

  const updateGlobalRouteAssumption = <K extends keyof CommercialAssumptions>(
    route: RouteName,
    field: K,
    value: number,
  ) => {
    commitDatabase((draft) => {
      draft.assumptions.routeDefaults[route][field] = value;
    });
  };

  const updateGlobalMarketAssumption = <K extends keyof MarketAssumptions>(
    marketName: string,
    field: K,
    value: number,
  ) => {
    commitDatabase((draft) => {
      draft.assumptions.marketDefaults[marketName][field] = value;
    });
  };

  const exportWorkspace = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      database,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nafas-ecoflow-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.URL.revokeObjectURL(url);
    setDbStatus('Workspace exported. You can import this file on another laptop.');
  };

  const handleImportWorkspace = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { database?: AppDatabase } | AppDatabase;
      const nextDatabase = 'database' in parsed && parsed.database ? parsed.database : (parsed as AppDatabase);
      if (!nextDatabase.projects || !nextDatabase.skus || !nextDatabase.assumptions) {
        throw new Error('Invalid workspace file.');
      }

      setDatabase(nextDatabase);
      setActiveProjectId(nextDatabase.projects[0]?.id ?? '');
      setActiveScenarioId(nextDatabase.projects[0]?.scenarios[0]?.id ?? '');
      setDbStatus(`Workspace imported from ${file.name}.`);
    } catch {
      setDbStatus('Import failed. Please use a workspace backup exported by this app.');
    } finally {
      event.target.value = '';
    }
  };

  const restoreWorkbookSeed = async () => {
    const restored = cloneDatabase(initialDatabase);
    setDatabase(restored);
    setActiveProjectId(restored.projects[0]?.id ?? '');
    setActiveScenarioId(restored.projects[0]?.scenarios[0]?.id ?? '');
    await resetWorkspaceDatabase(restored);
    setDbStatus('Workspace reset to the workbook-seeded baseline.');
  };

  const filteredSkus = React.useMemo(
    () =>
      database.skus.filter((sku) => {
        const matchesCategory = skuFilter === 'All' || sku.category === skuFilter;
        const haystack = `${sku.id} ${sku.description} ${sku.remarks}`.toLowerCase();
        const matchesSearch = haystack.includes(skuSearch.toLowerCase());
        return matchesCategory && matchesSearch;
      }),
    [database.skus, skuFilter, skuSearch],
  );

  const overviewChartData = React.useMemo(
    () =>
      flattenedScenarios.map((scenario) => {
        const totalValue =
          scenario.pricingMode === 'subscription'
            ? calculateSubscriptionSummary(scenario, skuMap).totalDealValue
            : calculateDirectPurchaseSummary(scenario, skuMap).totalRevenue;
        return {
          name: scenario.name,
          totalValue,
          mode: scenario.pricingMode === 'subscription' ? 'Subscription' : 'Direct Purchase',
        };
      }),
    [flattenedScenarios, skuMap],
  );

  const confidencePanel = React.useMemo(() => {
    if (!activeScenario || !subscriptionSummary) return [];
    const routeText = `${activeScenario.market} / ${activeScenario.route}`;
    const biggestCosts = Object.entries(subscriptionSummary.breakdown)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([label]) => label.replace(/([A-Z])/g, ' $1'));
    const comparison = activeScenario.category === 'AHU' ? ahuComparison : fcuComparison;

    return [
      `Quote logic is anchored to exact workbook naming and uses quote-level assumptions for ${routeText}.`,
      `The largest subscription cost drivers in this scenario are ${biggestCosts.join(', ')}.`,
      comparison
        ? `EcoFlow currently shows ${formatMoney(comparison.annualCostSaving)} annual savings and ${formatNumber(
            comparison.annualCarbonSaving,
          )} kg CO2 reduction vs the selected baseline.`
        : 'Select a baseline to generate the cost and ESG positioning message for sales.',
    ];
  }, [activeScenario, ahuComparison, fcuComparison, subscriptionSummary]);

  const renderHome = () => (
    <div className="space-y-8">
      <SectionHeader
        title="Home"
        description="Business overview with technical and ESG-backed comparison signals for the current workbook model."
        action={<Input label="Editor Name" value={editorName} onChange={(event) => setEditorName(event.target.value)} />}
      />

      <div className="grid gap-4 lg:grid-cols-4">
        <StatCard label="Projects" value={String(database.projects.length)} helper="Organized by project, not by flat quote list." />
        <StatCard label="SKU Count" value={String(database.skus.length)} helper="Editable catalog seeded from the workbook." />
        <StatCard
          label="Active Scenario"
          value={activeScenario?.name ?? 'None'}
          helper={activeScenario ? `${activeScenario.pricingMode} / ${activeScenario.category}` : 'Create a project to begin.'}
        />
        <StatCard
          label="Latest Contract Value"
          value={
            activeScenario?.pricingMode === 'directPurchase'
              ? formatMoney(directPurchaseSummary?.totalRevenue ?? 0)
              : formatMoney(subscriptionSummary?.totalDealValue ?? 0)
          }
          helper="Live output for the currently selected scenario."
        />
      </div>

      <Card title="Workspace Database" description="Offline-capable local database with simple backup transfer while cloud sync is still out of scope.">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="text-sm text-[color:var(--theme-text-secondary)]">{dbStatus}</div>
            <div className="text-xs uppercase tracking-[0.18em] text-[color:var(--theme-text-secondary)]">
              {dbReady ? 'IndexedDB Ready' : 'Preparing Database'}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={exportWorkspace} disabled={!dbReady}>
              Export Workspace
            </Button>
            <Button variant="secondary" onClick={() => importInputRef.current?.click()} disabled={!dbReady}>
              Import Workspace
            </Button>
            <Button variant="secondary" onClick={() => void restoreWorkbookSeed()} disabled={!dbReady}>
              Restore Seed
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.6fr,1fr]">
        <Card title="Recent Scenarios" description="Fast access to saved scenarios across all projects.">
          <div className="space-y-3">
            {flattenedScenarios.slice(0, 5).map((scenario) => (
              <button
                key={scenario.id}
                type="button"
                onClick={() => {
                  setActiveProjectId(scenario.projectId);
                  setActiveScenarioId(scenario.id);
                  setActivePage(scenario.pricingMode === 'subscription' ? 'subscription' : 'directPurchase');
                }}
                className="flex w-full items-center justify-between rounded-xl border border-[color:var(--theme-border-primary)] px-4 py-3 text-left transition hover:border-[color:var(--theme-primary-accent)] hover:bg-slate-50"
              >
                <div>
                  <div className="font-medium text-[color:var(--theme-text-headline)]">{scenario.name}</div>
                  <div className="text-sm text-[color:var(--theme-text-secondary)]">
                    {scenario.projectName} • {scenario.market} • {scenario.route}
                  </div>
                </div>
                <Badge tone={scenario.pricingMode === 'subscription' ? 'success' : 'warning'}>
                  {scenario.pricingMode === 'subscription' ? 'Subscription' : 'Direct Purchase'}
                </Badge>
              </button>
            ))}
          </div>
        </Card>

        <Card title="Confidence Panel" description="Talking points to help sales position value with confidence.">
          <div className="space-y-3">
            {confidencePanel.map((item) => (
              <div key={item} className="rounded-xl bg-[color:var(--theme-bg-card-secondary)] px-4 py-3 text-sm">
                {item}
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr,1fr]">
        <Card title="Scenario Value Landscape" description="Current contract values across saved scenarios.">
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overviewChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(value) => `$${Math.round(value / 1000)}k`} />
                <Tooltip formatter={(value: number) => formatMoney(value)} />
                <Bar dataKey="totalValue" radius={[8, 8, 0, 0]}>
                  {overviewChartData.map((item) => (
                    <Cell key={item.name} fill={item.mode === 'Subscription' ? '#0f766e' : '#1d4ed8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Recent Comparison Snapshot" description="Quick read on annual cost and carbon delta.">
          {activeScenario?.category === 'AHU' && ahuComparison ? (
            <div className="space-y-4">
              <StatCard label="Annual Saving" value={formatMoney(ahuComparison.annualCostSaving)} />
              <StatCard label="Annual CO2 Saving" value={`${formatNumber(ahuComparison.annualCarbonSaving)} kg`} />
            </div>
          ) : activeScenario?.category === 'FCU' && fcuComparison ? (
            <div className="space-y-4">
              <StatCard label="Annual Saving" value={formatMoney(fcuComparison.annualCostSaving)} />
              <StatCard label="Annual CO2 Saving" value={`${formatNumber(fcuComparison.annualCarbonSaving)} kg`} />
            </div>
          ) : (
            <p className="text-sm text-[color:var(--theme-text-secondary)]">Select an FCU or AHU subscription scenario to see comparison outcomes here.</p>
          )}
        </Card>
      </div>
    </div>
  );

  const renderProjects = () => (
    <div className="space-y-8">
      <SectionHeader title="Projects" description="Projects hold customer context, scenario history, and side-by-side comparisons." />

      <div className="grid gap-6 xl:grid-cols-[1.1fr,1.9fr]">
        <Card title="Create Project" description="Start a new workspace for a client or site.">
          <div className="space-y-4">
            <Input label="Project Name" value={newProjectName} onChange={(event) => setNewProjectName(event.target.value)} />
            <Input label="Client Name" value={newProjectClient} onChange={(event) => setNewProjectClient(event.target.value)} />
            <Button onClick={createProject}>Create Project</Button>
          </div>
        </Card>

        <Card title="Create Scenario" description="Keep FCU and AHU scenarios separate to reduce confusion.">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Scenario Name" value={newScenarioName} onChange={(event) => setNewScenarioName(event.target.value)} />
            <Select
              label="Pricing Mode"
              value={newScenarioPricingMode}
              onChange={(event) => setNewScenarioPricingMode(event.target.value as 'subscription' | 'directPurchase')}
              options={[
                { value: 'subscription', label: 'Subscription' },
                { value: 'directPurchase', label: 'Direct Purchase' },
              ]}
            />
            <Select
              label="Category"
              value={newScenarioCategory}
              onChange={(event) => setNewScenarioCategory(event.target.value as ScenarioCategory)}
              options={scenarioCategoryOptions.map((item) => ({ value: item, label: item }))}
            />
            <div className="flex items-end">
              <Button onClick={createScenario} disabled={!activeProject}>
                Add Scenario to Active Project
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {database.projects.map((project) => (
        <Card key={project.id} title={project.name} description={`${project.clientName || 'No client'} • ${project.status}`}>
          <div className="grid gap-6 xl:grid-cols-[1fr,1.4fr]">
            <div className="space-y-4">
              <Input label="Project Name" value={project.name} onChange={(event) => updateProject(project.id, (draft) => { draft.name = event.target.value; })} />
              <Input label="Client Name" value={project.clientName} onChange={(event) => updateProject(project.id, (draft) => { draft.clientName = event.target.value; })} />
              <Input label="Site" value={project.site} onChange={(event) => updateProject(project.id, (draft) => { draft.site = event.target.value; })} />
              <Input label="Building Type" value={project.buildingType} onChange={(event) => updateProject(project.id, (draft) => { draft.buildingType = event.target.value; })} />
              <Input label="Sales Owner" value={project.salesOwner} onChange={(event) => updateProject(project.id, (draft) => { draft.salesOwner = event.target.value; })} />
              <Select
                label="Status"
                value={project.status}
                onChange={(event) => updateProject(project.id, (draft) => { draft.status = event.target.value as ProjectStatus; })}
                options={statusOptions.map((status) => ({ value: status, label: status }))}
              />
              <TextAreaField label="Notes" value={project.notes} onChange={(value) => updateProject(project.id, (draft) => { draft.notes = value; })} />
            </div>

            <div className="space-y-4">
              {project.scenarios.map((scenario) => {
                const summary =
                  scenario.pricingMode === 'subscription'
                    ? calculateSubscriptionSummary(scenario, skuMap)
                    : calculateDirectPurchaseSummary(scenario, skuMap);
                const topLine =
                  scenario.pricingMode === 'subscription'
                    ? formatMoney((summary as ReturnType<typeof calculateSubscriptionSummary>).totalDealValue)
                    : formatMoney((summary as ReturnType<typeof calculateDirectPurchaseSummary>).totalRevenue);

                return (
                  <div key={scenario.id} className="rounded-2xl border border-[color:var(--theme-border-primary)] p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-[color:var(--theme-text-headline)]">{scenario.name}</h3>
                        <p className="text-sm text-[color:var(--theme-text-secondary)]">
                          {scenario.category} • {scenario.pricingMode} • {scenario.market} • {scenario.route}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" onClick={() => { setActiveProjectId(project.id); setActiveScenarioId(scenario.id); }}>
                          Open
                        </Button>
                        <Button variant="secondary" onClick={() => duplicateScenario(scenario)}>
                          Duplicate
                        </Button>
                        <Badge tone="neutral">{topLine}</Badge>
                      </div>
                    </div>
                    <div className="mt-4 grid gap-3 md:grid-cols-3">
                      <StatCard label="Units" value={String(summary.totalUnits)} />
                      <StatCard label={scenario.pricingMode === 'subscription' ? 'Contract Value' : 'Revenue'} value={topLine} />
                      <StatCard
                        label="Last Updated"
                        value={new Date(scenario.updatedAt).toLocaleDateString('en-US')}
                        helper={`${scenario.changeLog[0]?.editorName ?? defaultEditorName} made the latest change`}
                      />
                    </div>
                    <div className="mt-4 rounded-xl bg-[color:var(--theme-bg-card-secondary)] px-4 py-3 text-sm text-[color:var(--theme-text-secondary)]">
                      Change Log: {scenario.changeLog[0]?.action ?? 'No changes yet.'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      ))}

      {flattenedScenarios.length > 1 ? (
        <Card title="Side-by-Side Scenario Compare" description="Quick comparison for saved scenarios inside the same app state.">
          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label="Scenario A"
              value={compareScenarioAId}
              onChange={(event) => setCompareScenarioAId(event.target.value)}
              options={flattenedScenarios.map((scenario) => ({ value: scenario.id, label: `${scenario.projectName} — ${scenario.name}` }))}
            />
            <Select
              label="Scenario B"
              value={compareScenarioBId}
              onChange={(event) => setCompareScenarioBId(event.target.value)}
              options={flattenedScenarios.map((scenario) => ({ value: scenario.id, label: `${scenario.projectName} — ${scenario.name}` }))}
            />
          </div>

          {compareScenarioA && compareScenarioB && compareSummaryA && compareSummaryB ? (
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              {[{ scenario: compareScenarioA, summary: compareSummaryA }, { scenario: compareScenarioB, summary: compareSummaryB }].map(({ scenario, summary }) => {
                const commercialValue =
                  scenario.pricingMode === 'subscription'
                    ? (summary as ReturnType<typeof calculateSubscriptionSummary>).totalDealValue
                    : (summary as ReturnType<typeof calculateDirectPurchaseSummary>).totalRevenue;
                return (
                  <div key={scenario.id} className="rounded-2xl border border-[color:var(--theme-border-primary)] p-4">
                    <div className="mb-3 text-lg font-semibold text-[color:var(--theme-text-headline)]">{scenario.name}</div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <StatCard label="Pricing Mode" value={scenario.pricingMode === 'subscription' ? 'Subscription' : 'Direct Purchase'} />
                      <StatCard label="Commercial Value" value={formatMoney(commercialValue)} />
                      <StatCard label="Units" value={String(summary.totalUnits)} />
                      <StatCard label="Market / Route" value={`${scenario.market} / ${scenario.route}`} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </Card>
      ) : null}
    </div>
  );

  const renderScenarioToolbar = (mode: 'subscription' | 'directPurchase') => {
    const modeScenarios = activeProject?.scenarios.filter((scenario) => scenario.pricingMode === mode) ?? [];
    if (!modeScenarios.length) {
      return (
        <EmptyState
          title={`No ${mode === 'subscription' ? 'Subscription' : 'Direct Purchase'} Scenarios Yet`}
          body="Create a new scenario from the Projects page so this workspace has the right pricing track."
          action={<Button onClick={() => setActivePage('projects')}>Go to Projects</Button>}
        />
      );
    }

    if (!activeScenario || activeScenario.pricingMode !== mode) {
      return (
        <Card>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[color:var(--theme-text-headline)]">Switch Scenario</h3>
              <p className="text-sm text-[color:var(--theme-text-secondary)]">
                This page shows {mode === 'subscription' ? 'subscription' : 'direct purchase'} logic only.
              </p>
            </div>
            <Select
              value={modeScenarios[0].id}
              onChange={(event) => setActiveScenarioId(event.target.value)}
              options={modeScenarios.map((scenario) => ({ value: scenario.id, label: scenario.name }))}
            />
          </div>
        </Card>
      );
    }

    return null;
  };

  const renderLineItemManager = () => (
    <Card title="SKU Selection" description="Manual SKU picking with grouped catalog logic, similar to the workbook.">
      <div className="grid gap-4 xl:grid-cols-[1fr,140px,auto]">
        <Select
          label="SKU ID"
          value={newSkuId}
          onChange={(event) => setNewSkuId(event.target.value)}
          options={database.skus
            .filter((sku) => (activeScenario?.category === 'FCU' ? sku.category !== 'AHU' : sku.category !== 'FCU'))
            .map((sku) => ({ value: sku.id, label: `${sku.id} — ${sku.description}` }))}
        />
        <Input label="Qty" type="number" min={1} value={newSkuQty} onChange={(event) => setNewSkuQty(Number(event.target.value))} />
        <div className="flex items-end">
          <Button onClick={addLineItem}>Add SKU</Button>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[color:var(--theme-border-primary)] text-[color:var(--theme-text-secondary)]">
            <tr>
              <th className="py-3 pr-4 font-medium">SKU</th>
              <th className="py-3 pr-4 font-medium">Category</th>
              <th className="py-3 pr-4 font-medium">Qty</th>
              <th className="py-3 pr-4 font-medium">Description</th>
              <th className="py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {activeScenario?.lineItems.map((line) => {
              const sku = skuMap.get(line.skuId);
              if (!sku) return null;
              return (
                <tr key={line.id} className="border-b border-[color:var(--theme-border-primary)]">
                  <td className="py-3 pr-4 font-medium text-[color:var(--theme-text-headline)]">{line.skuId}</td>
                  <td className="py-3 pr-4">{sku.category}</td>
                  <td className="py-3 pr-4">{line.quantity}</td>
                  <td className="py-3 pr-4 text-[color:var(--theme-text-secondary)]">{sku.description}</td>
                  <td className="py-3 text-right">
                    <Button variant="danger" onClick={() => removeLineItem(line.id)}>
                      Remove
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );

  const renderSubscription = () => {
    const message = renderScenarioToolbar('subscription');
    if (message) return message;
    if (!activeScenario || !subscriptionSummary) return null;

    const breakdownChart = Object.entries(subscriptionSummary.breakdown).map(([label, value]) => ({ label, value }));

    return (
      <div className="space-y-8">
        <SectionHeader
          title="Subscription Dashboard"
          description="Workbook-style subscription pricing with both Gross Margin % and Payback target logic."
          action={<Badge tone="success">{activeScenario.category}</Badge>}
        />

        <div className="grid gap-6 xl:grid-cols-[1.1fr,1.6fr]">
          <div className="space-y-6">
            <Card title="Scenario Controls" description="This is the main pricing workspace for the sales team.">
              <div className="grid gap-4 md:grid-cols-2">
                <Input label="Scenario Name" value={activeScenario.name} onChange={(event) => updateScenarioField('name', event.target.value)} />
                <Select label="Category" value={activeScenario.category} onChange={(event) => updateScenarioField('category', event.target.value as ScenarioCategory)} options={scenarioCategoryOptions.map((item) => ({ value: item, label: item }))} />
                <Select label="Market" value={activeScenario.market} onChange={(event) => updateScenarioField('market', event.target.value)} options={Object.keys(database.assumptions.marketDefaults).map((market) => ({ value: market, label: market }))} />
                <Select label="Route" value={activeScenario.route} onChange={(event) => updateScenarioField('route', event.target.value as RouteName)} options={routeOptions.map((route) => ({ value: route, label: route }))} />
                <Input label="Subscription Months" type="number" min={12} value={activeScenario.subscriptionMonths} onChange={(event) => updateScenarioField('subscriptionMonths', Number(event.target.value))} />
                <Select label="Target Metric" value={activeScenario.subscriptionTargetMetric} onChange={(event) => updateScenarioField('subscriptionTargetMetric', event.target.value as SubscriptionTargetMetric)} options={subscriptionTargetOptions.map((item) => ({ value: item, label: item }))} />
                <Input label={activeScenario.subscriptionTargetMetric} type="number" step="0.01" value={activeScenario.subscriptionTargetValue} onChange={(event) => updateScenarioField('subscriptionTargetValue', Number(event.target.value))} />
                <TextAreaField label="Notes" value={activeScenario.notes} onChange={(value) => updateScenarioField('notes', value)} rows={4} />
              </div>
            </Card>

            {renderLineItemManager()}

            <Card title="Formula Breakdown" description="The logic is intentionally visible so sales can explain the math with confidence.">
              <div className="space-y-3">
                {subscriptionSummary.formulas.map((formula) => (
                  <div key={formula} className="rounded-xl bg-[color:var(--theme-bg-card-secondary)] px-4 py-3 text-sm">{formula}</div>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Total Units" value={String(subscriptionSummary.totalUnits)} />
              <StatCard label="Monthly Subscription" value={formatMoney(subscriptionSummary.totalMonthlySubscription)} />
              <StatCard label="Contract Value" value={formatMoney(subscriptionSummary.totalDealValue)} />
              <StatCard label="Weighted GM" value={percent(subscriptionSummary.weightedGrossMarginPct)} />
            </div>

            <Card title="Commercial Output" description="This is the main summary block to lift into proposal preparation.">
              <div className="grid gap-6 xl:grid-cols-[1fr,1.1fr]">
                <div className="grid gap-3 md:grid-cols-2">
                  <StatCard label="Weighted Landed Cost / Unit" value={formatMoney(subscriptionSummary.weightedLandedCostPerUnit)} />
                  <StatCard label="Weighted Sell Price / Unit" value={formatMoney(subscriptionSummary.weightedSellPricePerUnit)} />
                  <StatCard label="Weighted Monthly Sub / Unit" value={formatMoney(subscriptionSummary.weightedMonthlySubscriptionPerUnit)} />
                  <StatCard label="Weighted Payback" value={`${formatNumber(subscriptionSummary.weightedPaybackMonths)} mo`} />
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={breakdownChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="label" stroke="#6b7280" fontSize={11} />
                      <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(value) => `$${Math.round(value / 1000)}k`} />
                      <Tooltip formatter={(value: number) => formatMoney(value)} />
                      <Bar dataKey="value" fill="#0f766e" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Card>

            <Card title="Line Item Detail" description="Per-SKU pricing logic from the workbook translated into app form.">
              <div className="overflow-x-auto">
                <table className="min-w-[1100px] text-left text-sm">
                  <thead className="border-b border-[color:var(--theme-border-primary)] text-[color:var(--theme-text-secondary)]">
                    <tr>{['SKU', 'Qty', 'Unit Price', 'Landed / Unit', 'Sell / Unit', 'Monthly / Unit', 'GM', 'Payback', 'Deal Value'].map((header) => <th key={header} className="py-3 pr-4 font-medium">{header}</th>)}</tr>
                  </thead>
                  <tbody>
                    {subscriptionSummary.lineItems.map((line) => (
                      <tr key={line.lineId} className="border-b border-[color:var(--theme-border-primary)]">
                        <td className="py-3 pr-4 font-medium text-[color:var(--theme-text-headline)]">{line.skuId}</td>
                        <td className="py-3 pr-4">{line.quantity}</td>
                        <td className="py-3 pr-4">{formatMoney(line.unitPriceUSD)}</td>
                        <td className="py-3 pr-4">{formatMoney(line.landedCostPerUnit)}</td>
                        <td className="py-3 pr-4">{formatMoney(line.sellPricePerUnit)}</td>
                        <td className="py-3 pr-4">{formatMoney(line.monthlySubscriptionPerUnit)}</td>
                        <td className="py-3 pr-4">{percent(line.grossMarginPct)}</td>
                        <td className="py-3 pr-4">{formatNumber(line.paybackMonths)} mo</td>
                        <td className="py-3 pr-4">{formatMoney(line.totalDealValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card title="Quote-Level Assumptions" description="All assumptions are editable per quote and only affect this scenario.">
              <div className="space-y-6">
                <div>
                  <div className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-[color:var(--theme-text-secondary)]">Commercial</div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {([
                      ['warehousingCostPerUnitMonth', 'Warehousing Cost / Unit / Month'],
                      ['importTaxRate', 'Import / Taxation Rate'],
                      ['laborCostPerUnitInstallDeinstall', 'Labor Cost / Unit Install + De-install'],
                      ['installationDeinstallationPer50Units', 'Installation & De-installation / 50 Units'],
                      ['annualMaintenanceCostPerUnit', 'Annual Maintenance Cost / Unit'],
                      ['costOfFundsPerAnnum', 'Cost of Funds % per annum'],
                      ['assetUsefulLifeYears', 'Asset Useful Life (years)'],
                      ['residualValuePctOfCogs', 'Residual Value % of COGS'],
                    ] as Array<[keyof CommercialAssumptions, string]>).map(([field, label]) => (
                      <Input key={field} label={label} type="number" step="0.01" value={activeScenario.assumptions.commercial[field]} onChange={(event) => updateCommercialAssumption(field, Number(event.target.value))} />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-[color:var(--theme-text-secondary)]">Market</div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {([
                      ['energyCostPerKwh', 'Energy Cost / kWh'],
                      ['annualActiveHours', 'Annual Active Hours'],
                      ['fanPowerWatts', 'Fan Power (W)'],
                      ['carbonFactorKgPerKwh', 'Carbon Factor (kg CO2 / kWh)'],
                      ['laborRatePerHour', 'Labor Rate / Hour'],
                      ['filterDisposalPerUnitYear', 'Filter Disposal / Unit / Year'],
                    ] as Array<[keyof MarketAssumptions, string]>).map(([field, label]) => (
                      <Input key={field} label={label} type="number" step="0.01" value={activeScenario.assumptions.market[field]} onChange={(event) => updateMarketAssumption(field, Number(event.target.value))} />
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  };

  const renderDirectPurchase = () => {
    const message = renderScenarioToolbar('directPurchase');
    if (message) return message;
    if (!activeScenario || !directPurchaseSummary) return null;

    return (
      <div className="space-y-8">
        <SectionHeader title="Direct Purchase" description="Upfront pricing with workbook naming and both GM % and Markup % modes." />
        <div className="grid gap-6 xl:grid-cols-[1.05fr,1.5fr]">
          <div className="space-y-6">
            <Card title="Scenario Controls">
              <div className="grid gap-4 md:grid-cols-2">
                <Input label="Scenario Name" value={activeScenario.name} onChange={(event) => updateScenarioField('name', event.target.value)} />
                <Select label="Market" value={activeScenario.market} onChange={(event) => updateScenarioField('market', event.target.value)} options={Object.keys(database.assumptions.marketDefaults).map((market) => ({ value: market, label: market }))} />
                <Select label="Route" value={activeScenario.route} onChange={(event) => updateScenarioField('route', event.target.value as RouteName)} options={routeOptions.map((route) => ({ value: route, label: route }))} />
                <Select label="Pricing Driver" value={activeScenario.directPurchaseTargetMetric} onChange={(event) => updateScenarioField('directPurchaseTargetMetric', event.target.value as DirectPurchaseTargetMetric)} options={directTargetOptions.map((item) => ({ value: item, label: item }))} />
                <Input label={activeScenario.directPurchaseTargetMetric} type="number" step="0.01" value={activeScenario.directPurchaseTargetValue} onChange={(event) => updateScenarioField('directPurchaseTargetValue', Number(event.target.value))} />
              </div>
            </Card>

            {renderLineItemManager()}

            <Card title="Formula Breakdown">
              <div className="space-y-3">
                {directPurchaseSummary.formulas.map((formula) => (
                  <div key={formula} className="rounded-xl bg-[color:var(--theme-bg-card-secondary)] px-4 py-3 text-sm">{formula}</div>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Total Units" value={String(directPurchaseSummary.totalUnits)} />
              <StatCard label="Revenue" value={formatMoney(directPurchaseSummary.totalRevenue)} />
              <StatCard label="Gross Profit" value={formatMoney(directPurchaseSummary.totalGrossProfit)} />
              <StatCard label="Weighted GM" value={percent(directPurchaseSummary.weightedGrossMarginPct)} />
            </div>

            <Card title="Line Item Detail">
              <div className="overflow-x-auto">
                <table className="min-w-[900px] text-left text-sm">
                  <thead className="border-b border-[color:var(--theme-border-primary)] text-[color:var(--theme-text-secondary)]">
                    <tr>{['SKU', 'Qty', 'Landed / Unit', 'Sell / Unit', 'GM', 'Markup', 'Revenue', 'Gross Profit'].map((header) => <th key={header} className="py-3 pr-4 font-medium">{header}</th>)}</tr>
                  </thead>
                  <tbody>
                    {directPurchaseSummary.lineItems.map((line) => (
                      <tr key={line.lineId} className="border-b border-[color:var(--theme-border-primary)]">
                        <td className="py-3 pr-4 font-medium text-[color:var(--theme-text-headline)]">{line.skuId}</td>
                        <td className="py-3 pr-4">{line.quantity}</td>
                        <td className="py-3 pr-4">{formatMoney(line.landedCostPerUnit)}</td>
                        <td className="py-3 pr-4">{formatMoney(line.sellPricePerUnit)}</td>
                        <td className="py-3 pr-4">{percent(line.grossMarginPct)}</td>
                        <td className="py-3 pr-4">{percent(line.markupPct)}</td>
                        <td className="py-3 pr-4">{formatMoney(line.totalRevenue)}</td>
                        <td className="py-3 pr-4">{formatMoney(line.totalGrossProfit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  };

  const renderComparisonPage = (kind: 'FCU' | 'AHU') => {
    if (!activeScenario || !subscriptionSummary) return null;
    const comparison = kind === 'FCU' ? fcuComparison : ahuComparison;

    if (activeScenario.category !== kind) {
      return (
        <EmptyState
          title={`${kind} Comparison Needs a ${kind} Scenario`}
          body={`The comparison pages are separated on purpose. Open a saved ${kind} scenario or duplicate the current one from Projects.`}
          action={<Button onClick={() => setActivePage('projects')}>Go to Projects</Button>}
        />
      );
    }

    if (!comparison) return null;

    const chartData = [
      { name: 'Annual Cost', baseline: comparison.baselineAnnualCost, ecoflow: comparison.ecoflowAnnualCost },
      { name: '5-Year Cost', baseline: comparison.baselineFiveYearCost, ecoflow: comparison.ecoflowFiveYearCost },
      { name: 'Annual CO2', baseline: comparison.baselineAnnualCarbon, ecoflow: comparison.ecoflowAnnualCarbon },
      { name: '5-Year CO2', baseline: comparison.baselineFiveYearCarbon, ecoflow: comparison.ecoflowFiveYearCarbon },
    ];

    return (
      <div className="space-y-8">
        <SectionHeader title={kind === 'FCU' ? 'FCU Comparison' : 'AHU Comparison'} description="Separate comparison templates keep the story simpler for sales and easier to validate." />

        <Card
          title="Comparison Controls"
          description="These workbook-style quantities are editable because the original comparison sheets use manual quantities and filter counts."
        >
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {kind === 'FCU' ? (
              <Select
                label="FCU Baseline"
                value={activeScenario.comparisonBaselineFCU}
                onChange={(event) => updateScenarioField('comparisonBaselineFCU', event.target.value as ScenarioRecord['comparisonBaselineFCU'])}
                options={[
                  { value: 'Dyson / Portable Purifier', label: 'Dyson / Portable Purifier' },
                  { value: 'Existing Filters', label: 'Existing Filters' },
                ]}
              />
            ) : (
              <Select
                label="AHU Baseline"
                value={activeScenario.comparisonBaselineAHU}
                onChange={(event) => updateScenarioField('comparisonBaselineAHU', event.target.value as ScenarioRecord['comparisonBaselineAHU'])}
                options={[
                  { value: 'HEPA', label: 'HEPA' },
                  { value: 'MERV13', label: 'MERV13' },
                  { value: 'MERV15', label: 'MERV15' },
                ]}
              />
            )}

            <Input
              label="Total Quantity"
              type="number"
              min={0}
              value={activeScenario.comparisonInputs.totalQuantity}
              helperText="Set to 0 to let the app derive it from current line items."
              onChange={(event) =>
                updateScenario(activeScenario.id, 'Updated comparison total quantity.', (scenario) => {
                  scenario.comparisonInputs.totalQuantity = Number(event.target.value);
                })
              }
            />
            <Input
              label="EcoFlow Quantity"
              type="number"
              min={0}
              value={activeScenario.comparisonInputs.ecoflowQuantity}
              helperText="Used by FCU and AHU energy / subscription comparisons."
              onChange={(event) =>
                updateScenario(activeScenario.id, 'Updated comparison EcoFlow quantity.', (scenario) => {
                  scenario.comparisonInputs.ecoflowQuantity = Number(event.target.value);
                })
              }
            />
            <Input
              label={kind === 'FCU' ? 'Baseline Quantity' : 'Total Filter Count'}
              type="number"
              min={0}
              value={kind === 'FCU' ? activeScenario.comparisonInputs.baselineQuantity : activeScenario.comparisonInputs.totalFilterCount}
              helperText={
                kind === 'FCU'
                  ? 'Portable purifier / existing baseline quantity.'
                  : 'Workbook-style multiplier used for total CO2.'
              }
              onChange={(event) =>
                updateScenario(
                  activeScenario.id,
                  kind === 'FCU' ? 'Updated comparison baseline quantity.' : 'Updated total filter count.',
                  (scenario) => {
                    if (kind === 'FCU') {
                      scenario.comparisonInputs.baselineQuantity = Number(event.target.value);
                    } else {
                      scenario.comparisonInputs.totalFilterCount = Number(event.target.value);
                    }
                  },
                )
              }
            />
            {kind === 'FCU' ? (
              <Input
                label="Annual Subscription Price Override"
                type="number"
                min={0}
                value={activeScenario.comparisonInputs.annualSubscriptionPriceOverride ?? 0}
                helperText="Set to 0 to fall back to the current scenario subscription total."
                onChange={(event) =>
                  updateScenario(activeScenario.id, 'Updated annual subscription price override.', (scenario) => {
                    const nextValue = Number(event.target.value);
                    scenario.comparisonInputs.annualSubscriptionPriceOverride = nextValue > 0 ? nextValue : null;
                  })
                }
              />
            ) : null}
          </div>
        </Card>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Baseline Annual Cost" value={formatMoney(comparison.baselineAnnualCost)} />
          <StatCard label="EcoFlow Annual Cost" value={formatMoney(comparison.ecoflowAnnualCost)} />
          <StatCard label="Annual Cost Saving" value={formatMoney(comparison.annualCostSaving)} helper={percent(comparison.annualCostSavingPct)} />
          <StatCard label="Annual CO2 Saving" value={`${formatNumber(comparison.annualCarbonSaving)} kg`} helper={percent(comparison.annualCarbonSavingPct)} />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.3fr,1fr]">
          <Card title="Comparison Output" description="Annual and 5-year value, cost, and ESG position.">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
                  <YAxis stroke="#6b7280" fontSize={12} />
                  <Tooltip formatter={(value: number) => formatMoney(value)} />
                  <Bar dataKey="baseline" fill="#64748b" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="ecoflow" fill="#0f766e" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Driver Breakdown" description="Explain why EcoFlow wins or where the assumptions need review.">
            <div className="space-y-3">
              <div className="rounded-xl bg-[color:var(--theme-bg-card-secondary)] px-4 py-3 text-sm">Baseline energy: {formatMoney(comparison.breakdown.baselineEnergy)}</div>
              <div className="rounded-xl bg-[color:var(--theme-bg-card-secondary)] px-4 py-3 text-sm">Baseline filters: {formatMoney(comparison.breakdown.baselineFilters)}</div>
              <div className="rounded-xl bg-[color:var(--theme-bg-card-secondary)] px-4 py-3 text-sm">Baseline labor: {formatMoney(comparison.breakdown.baselineLabor)}</div>
              <div className="rounded-xl bg-[color:var(--theme-bg-card-secondary)] px-4 py-3 text-sm">Baseline capital: {formatMoney(comparison.breakdown.baselineCapital)}</div>
              <div className="rounded-xl bg-[color:var(--theme-bg-card-secondary)] px-4 py-3 text-sm">EcoFlow subscription: {formatMoney(comparison.breakdown.ecoflowSubscription)}</div>
            </div>
          </Card>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="Warnings & Flags" description="Weak assumptions are surfaced instead of hidden.">
            <div className="space-y-3">
              {comparison.warnings.map((warning) => (
                <div key={warning} className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{warning}</div>
              ))}
            </div>
          </Card>

          <Card title="Formula Breakdown">
            <div className="space-y-3">
              {comparison.formulas.map((formula) => (
                <div key={formula} className="rounded-xl bg-[color:var(--theme-bg-card-secondary)] px-4 py-3 text-sm">{formula}</div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const renderSensitivity = () => {
    if (!activeScenario || !sensitivity) return null;

    return (
      <div className="space-y-8">
        <SectionHeader title="Sensitivity Analysis" description="Workbook-style tables with live quote assumptions, plus a small visual read for faster pricing discussions." />

        <div className="grid gap-6 xl:grid-cols-[1.25fr,1fr]">
          <Card title="Monthly Subscription by Gross Margin %" description="Columns keep the workbook contract-month view while rows show GM sensitivity.">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-[color:var(--theme-border-primary)] text-[color:var(--theme-text-secondary)]">
                  <tr><th className="py-3 pr-4 font-medium">GM %</th>{sensitivity.contractMonths.map((months) => <th key={months} className="py-3 pr-4 font-medium">{months} Months</th>)}</tr>
                </thead>
                <tbody>
                  {sensitivity.monthlyByGrossMargin.map((row) => (
                    <tr key={row.gm} className="border-b border-[color:var(--theme-border-primary)]">
                      <td className="py-3 pr-4 font-medium">{percent(row.gm)}</td>
                      {row.values.map((value, index) => <td key={`${row.gm}-${sensitivity.contractMonths[index]}`} className="py-3 pr-4">{formatMoney(value)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="GM Trend by Contract Length">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={sensitivity.gmValues.map((gm, index) => ({
                    gm: `${Math.round(gm * 100)}%`,
                    ...Object.fromEntries(
                      sensitivity.contractMonths.map((months, monthsIndex) => [`${months}m`, sensitivity.monthlyByGrossMargin[index].values[monthsIndex]]),
                    ),
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="gm" stroke="#6b7280" fontSize={12} />
                  <YAxis stroke="#6b7280" fontSize={12} />
                  <Tooltip formatter={(value: number) => formatMoney(value)} />
                  {sensitivity.contractMonths.map((months, index) => (
                    <Line key={months} type="monotone" dataKey={`${months}m`} stroke={['#0f766e', '#0ea5e9', '#9333ea', '#f97316'][index]} strokeWidth={3} dot={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <Card title="Monthly Subscription by Payback Target" description="This keeps the workbook payback view but uses quote-edited assumptions live.">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-[color:var(--theme-border-primary)] text-[color:var(--theme-text-secondary)]">
                <tr><th className="py-3 pr-4 font-medium">Payback Target</th>{sensitivity.contractMonths.map((months) => <th key={months} className="py-3 pr-4 font-medium">{months} Months</th>)}</tr>
              </thead>
              <tbody>
                {sensitivity.monthlyByPayback.map((row) => (
                  <tr key={row.payback} className="border-b border-[color:var(--theme-border-primary)]">
                    <td className="py-3 pr-4 font-medium">{row.payback} months</td>
                    {row.values.map((value, index) => <td key={`${row.payback}-${sensitivity.contractMonths[index]}`} className="py-3 pr-4">{formatMoney(value)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  };

  const renderSkuData = () => {
    if (!selectedSku) return null;

    return (
      <div className="space-y-8">
        <SectionHeader title="SKU Data" description="Catalog-first editing with exact workbook fields: SKU ID, Product Description, Remarks, CBM, Shipping, and Freight Basis." action={<Button onClick={createSkuRecord}>Add SKU</Button>} />

        <div className="grid gap-6 xl:grid-cols-[1.25fr,1fr]">
          <Card title="Catalog" description="Grouped by category with inline search for faster sales support.">
            <div className="grid gap-4 md:grid-cols-2">
              <Input label="Search" value={skuSearch} onChange={(event) => setSkuSearch(event.target.value)} />
              <Select label="Category" value={skuFilter} onChange={(event) => setSkuFilter(event.target.value as SkuCategory | 'All')} options={skuCategoryOptions.map((item) => ({ value: item, label: item }))} />
            </div>
            <div className="mt-6 max-h-[680px] overflow-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="sticky top-0 border-b border-[color:var(--theme-border-primary)] bg-white text-[color:var(--theme-text-secondary)]">
                  <tr><th className="py-3 pr-4 font-medium">SKU ID</th><th className="py-3 pr-4 font-medium">Category</th><th className="py-3 pr-4 font-medium">Unit Price</th><th className="py-3 pr-4 font-medium">Status</th></tr>
                </thead>
                <tbody>
                  {filteredSkus.map((sku) => (
                    <tr key={sku.id} className={`cursor-pointer border-b border-[color:var(--theme-border-primary)] ${selectedSkuId === sku.id ? 'bg-slate-50' : ''}`} onClick={() => setSelectedSkuId(sku.id)}>
                      <td className="py-3 pr-4 font-medium text-[color:var(--theme-text-headline)]">{sku.id}</td>
                      <td className="py-3 pr-4">{sku.category}</td>
                      <td className="py-3 pr-4">{formatMoney(sku.unitPriceUSD)}</td>
                      <td className="py-3 pr-4">{sku.active ? 'Active' : 'Archived'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="SKU Editor" description="Proper catalog editing for additions, price updates, and shipping changes.">
            <div className="space-y-4">
              <Input
                label="SKU ID"
                value={selectedSku.id}
                onChange={(event) => {
                  const nextId = event.target.value;
                  commitDatabase((draft) => {
                    const sku = draft.skus.find((item) => item.id === selectedSku.id);
                    if (sku) sku.id = nextId;
                  });
                  setSelectedSkuId(nextId);
                }}
              />
              <Select label="Category" value={selectedSku.category} onChange={(event) => commitDatabase((draft) => { const sku = draft.skus.find((item) => item.id === selectedSku.id); if (sku) sku.category = event.target.value as SkuCategory; })} options={(['FCU', 'AHU', 'Board', 'Pre-filter', 'Accessory'] as SkuCategory[]).map((item) => ({ value: item, label: item }))} />
              <TextAreaField label="Product Description" value={selectedSku.description} onChange={(value) => commitDatabase((draft) => { const sku = draft.skus.find((item) => item.id === selectedSku.id); if (sku) sku.description = value; })} />
              <Input label="Unit Price (USD)" type="number" step="0.01" value={selectedSku.unitPriceUSD} onChange={(event) => commitDatabase((draft) => { const sku = draft.skus.find((item) => item.id === selectedSku.id); if (sku) sku.unitPriceUSD = Number(event.target.value); })} />
              <Input label="Remarks" value={selectedSku.remarks} onChange={(event) => commitDatabase((draft) => { const sku = draft.skus.find((item) => item.id === selectedSku.id); if (sku) sku.remarks = event.target.value; })} />
              <Input label="CBM / Unit" type="number" step="0.0001" value={selectedSku.cbmPerUnit} onChange={(event) => commitDatabase((draft) => { const sku = draft.skus.find((item) => item.id === selectedSku.id); if (sku) sku.cbmPerUnit = Number(event.target.value); })} />
              <Input label="Ship China -> Jakarta" type="number" step="0.001" value={selectedSku.shipping.chinaToJakarta} onChange={(event) => commitDatabase((draft) => { const sku = draft.skus.find((item) => item.id === selectedSku.id); if (sku) sku.shipping.chinaToJakarta = Number(event.target.value); })} />
              <Input label="Ship China -> Doha Direct" type="number" step="0.001" value={selectedSku.shipping.chinaToDohaDirect} onChange={(event) => commitDatabase((draft) => { const sku = draft.skus.find((item) => item.id === selectedSku.id); if (sku) sku.shipping.chinaToDohaDirect = Number(event.target.value); })} />
              <Input label="Ship via Jakarta" type="number" step="0.001" value={selectedSku.shipping.viaJakarta} onChange={(event) => commitDatabase((draft) => { const sku = draft.skus.find((item) => item.id === selectedSku.id); if (sku) sku.shipping.viaJakarta = Number(event.target.value); })} />
              <Input label="Freight Basis" value={selectedSku.shipping.freightBasis} onChange={(event) => commitDatabase((draft) => { const sku = draft.skus.find((item) => item.id === selectedSku.id); if (sku) sku.shipping.freightBasis = event.target.value; })} />
              <div className="flex items-center justify-between rounded-xl border border-[color:var(--theme-border-primary)] px-4 py-3">
                <div>
                  <div className="font-medium text-[color:var(--theme-text-headline)]">Catalog Status</div>
                  <div className="text-sm text-[color:var(--theme-text-secondary)]">Archive instead of deleting so historical quotes stay safe.</div>
                </div>
                <Button variant="secondary" onClick={() => commitDatabase((draft) => { const sku = draft.skus.find((item) => item.id === selectedSku.id); if (sku) sku.active = !sku.active; })}>
                  {selectedSku.active ? 'Archive' : 'Restore'}
                </Button>
              </div>
              <Button onClick={upsertSku}>Save SKU</Button>
            </div>
          </Card>
        </div>
      </div>
    );
  };

  const renderAssumptions = () => (
    <div className="space-y-8">
      <SectionHeader title="Assumptions" description="Split by commercial, shipping, maintenance, energy, carbon, labor, and filter baseline just like the workbook wants." />

      <div className="grid gap-6 xl:grid-cols-[1.2fr,1fr]">
        <Card title="Route Defaults" description="Country defaults, then route overrides, then quote-level edits.">
          <div className="space-y-8">
            {routeOptions.map((route) => (
              <div key={route} className="space-y-4 rounded-2xl border border-[color:var(--theme-border-primary)] p-4">
                <div className="text-lg font-semibold text-[color:var(--theme-text-headline)]">{route}</div>
                <div className="grid gap-4 md:grid-cols-2">
                  {([
                    ['warehousingCostPerUnitMonth', 'Warehousing / Unit / Month'],
                    ['importTaxRate', 'Import / Taxation Rate'],
                    ['laborCostPerUnitInstallDeinstall', 'Labor Cost / Unit Install + De-install'],
                    ['installationDeinstallationPer50Units', 'Install & De-install / 50 Units'],
                    ['annualMaintenanceCostPerUnit', 'Annual Maintenance Cost / Unit'],
                    ['costOfFundsPerAnnum', 'Cost of Funds / annum'],
                    ['assetUsefulLifeYears', 'Asset Useful Life (years)'],
                    ['residualValuePctOfCogs', 'Residual Value % of COGS'],
                  ] as Array<[keyof CommercialAssumptions, string]>).map(([field, label]) => (
                    <Input key={`${route}-${field}`} label={label} type="number" step="0.01" value={database.assumptions.routeDefaults[route][field]} onChange={(event) => updateGlobalRouteAssumption(route, field, Number(event.target.value))} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Market Defaults" description="Users can edit all defaults and add custom markets later.">
          <div className="space-y-6">
            <div className="rounded-2xl border border-dashed border-[color:var(--theme-border-primary)] p-4">
              <div className="grid gap-4 md:grid-cols-[1fr,auto]">
                <Input label="Custom Market Name" value={newMarketName} onChange={(event) => setNewMarketName(event.target.value)} />
                <div className="flex items-end"><Button onClick={createMarket}>Add Blank Market</Button></div>
              </div>
            </div>

            {Object.entries(database.assumptions.marketDefaults).map(([marketName, market]) => (
              <div key={marketName} className="space-y-4 rounded-2xl border border-[color:var(--theme-border-primary)] p-4">
                <div className="text-lg font-semibold text-[color:var(--theme-text-headline)]">{marketName}</div>
                <div className="grid gap-4 md:grid-cols-2">
                  {([
                    ['energyCostPerKwh', 'Energy Cost / kWh'],
                    ['annualActiveHours', 'Annual Active Hours'],
                    ['fanPowerWatts', 'Fan Power (W)'],
                    ['carbonFactorKgPerKwh', 'Carbon Factor'],
                    ['hepaMervCostPerChange', 'HEPA / MERV Cost / Change'],
                    ['f7CostPerChange', 'F7 Cost / Change'],
                    ['g4CostPerChange', 'G4 Cost / Change'],
                    ['laborRatePerHour', 'Labor Rate / Hour'],
                    ['filterDisposalPerUnitYear', 'Disposal / Unit / Year'],
                    ['dysonPurchasePricePerUnit', 'Dyson Purchase Price / Unit'],
                  ] as Array<[keyof MarketAssumptions, string]>).map(([field, label]) => (
                    <Input key={`${marketName}-${field}`} label={label} type="number" step="0.01" value={market[field]} onChange={(event) => updateGlobalMarketAssumption(marketName, field, Number(event.target.value))} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );

  const pageContent = (() => {
    switch (activePage) {
      case 'home': return renderHome();
      case 'projects': return renderProjects();
      case 'subscription': return renderSubscription();
      case 'directPurchase': return renderDirectPurchase();
      case 'fcuComparison': return renderComparisonPage('FCU');
      case 'ahuComparison': return renderComparisonPage('AHU');
      case 'sensitivity': return renderSensitivity();
      case 'skuData': return renderSkuData();
      case 'assumptions': return renderAssumptions();
      default: return null;
    }
  })();

  return (
    <div className="min-h-screen bg-[color:var(--theme-bg-main)] text-[color:var(--theme-text-primary)]">
      <input
        ref={importInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleImportWorkspace}
      />
      <div className="mx-auto grid min-h-screen max-w-[1680px] grid-cols-1 gap-0 xl:grid-cols-[280px,1fr]">
        <aside className="border-b border-[color:var(--theme-border-primary)] bg-[color:var(--theme-bg-sidebar)] px-6 py-8 xl:border-b-0 xl:border-r">
          <div className="space-y-8">
            <div>
              <div className="text-xs uppercase tracking-[0.22em] text-[color:var(--theme-text-secondary)]">NAFAS Pricing & Strategy Hub</div>
              <h1 className="mt-3 text-2xl font-semibold text-[color:var(--theme-text-headline)]">EcoFlow Sales App</h1>
              <p className="mt-2 text-sm text-[color:var(--theme-text-secondary)]">Lightweight, local-first pricing workspace seeded from the active workbook.</p>
            </div>

            <div className="rounded-2xl border border-[color:var(--theme-border-primary)] bg-white p-4">
              <div className="text-xs uppercase tracking-[0.18em] text-[color:var(--theme-text-secondary)]">Active Project</div>
              <div className="mt-2 font-semibold text-[color:var(--theme-text-headline)]">{activeProject?.name ?? 'No project'}</div>
              <div className="mt-1 text-sm text-[color:var(--theme-text-secondary)]">{activeScenario?.name ?? 'No scenario selected'}</div>
            </div>

            <nav className="space-y-2">
              {pageMeta.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => setActivePage(page.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left transition ${activePage === page.id ? 'bg-[color:var(--theme-sidebar-active)] text-[color:var(--theme-text-headline)] shadow-sm' : 'text-[color:var(--theme-text-secondary)] hover:bg-white'}`}
                >
                  <div>
                    <div className="text-xs uppercase tracking-[0.18em]">{page.eyebrow}</div>
                    <div className="mt-1 text-sm font-medium">{page.label}</div>
                  </div>
                </button>
              ))}
            </nav>
          </div>
        </aside>

        <main className="px-5 py-6 md:px-8 md:py-8 xl:px-10">{pageContent}</main>
      </div>
    </div>
  );
};

export default App;
