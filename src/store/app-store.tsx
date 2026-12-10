import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS, generateDemoTransactions } from "@/lib/finance/seed";
import { loadState, saveState } from "@/lib/finance/storage";
import { formatAmount } from "@/lib/finance/format";
import { createRecipientRule, normalizeRecipientName } from "@/lib/finance/categorization";
import {
  FALLBACK_CATEGORY_ID,
  type Category,
  type Language,
  type PersistedState,
  type Settings,
  type Transaction,
  type TransactionInput,
  type RecipientCategoryRule,
} from "@/lib/finance/types";

type Action =
  | { type: "hydrate"; state: PersistedState }
  | { type: "addTx"; tx: Transaction }
  | { type: "updateTx"; id: string; input: TransactionInput }
  | { type: "deleteTx"; id: string }
  | { type: "addCat"; cat: Category }
  | { type: "updateCat"; cat: Category }
  | { type: "deleteCat"; id: string }
  | { type: "addRule"; rule: RecipientCategoryRule }
  | { type: "updateRule"; rule: RecipientCategoryRule }
  | { type: "deleteRule"; id: string }
  | { type: "toggleRule"; id: string }
  | { type: "settings"; patch: Partial<Settings> }
  | { type: "resetDemo" }
  | { type: "clearAll" };

const initialState = (): PersistedState => ({
  version: 2,
  transactions: generateDemoTransactions(),
  categories: DEFAULT_CATEGORIES,
  settings: DEFAULT_SETTINGS,
  recipientRules: [],
});

function reducer(s: PersistedState, a: Action): PersistedState {
  switch (a.type) {
    case "hydrate":
      return a.state;
    case "addTx":
      return { ...s, transactions: [a.tx, ...s.transactions] };
    case "updateTx":
      return {
        ...s,
        transactions: s.transactions.map((t) => (t.id === a.id ? { ...t, ...a.input } : t)),
      };
    case "deleteTx":
      return { ...s, transactions: s.transactions.filter((t) => t.id !== a.id) };
    case "addCat":
      return { ...s, categories: [...s.categories, a.cat] };
    case "updateCat":
      return { ...s, categories: s.categories.map((c) => (c.id === a.cat.id ? a.cat : c)) };
    case "deleteCat":
      return {
        ...s,
        categories: s.categories.filter((c) => c.id !== a.id),
        transactions: s.transactions.map((t) =>
          t.categoryId === a.id ? { ...t, categoryId: FALLBACK_CATEGORY_ID } : t,
        ),
      };
    case "addRule":
      return { ...s, recipientRules: [...s.recipientRules, a.rule] };
    case "updateRule":
      return {
        ...s,
        recipientRules: s.recipientRules.map((r) => (r.id === a.rule.id ? a.rule : r)),
      };
    case "deleteRule":
      return { ...s, recipientRules: s.recipientRules.filter((r) => r.id !== a.id) };
    case "toggleRule":
      return {
        ...s,
        recipientRules: s.recipientRules.map((r) =>
          r.id === a.id ? { ...r, isActive: !r.isActive, updatedAt: new Date().toISOString() } : r,
        ),
      };
    case "settings":
      return { ...s, settings: { ...s.settings, ...a.patch } };
    case "resetDemo":
      return { ...initialState(), settings: { ...s.settings, demoMode: true } };
    case "clearAll":
      return { ...s, transactions: [], settings: { ...s.settings, demoMode: false } };
  }
}

export type AddMode = "manual" | "receipt";

interface AppContextValue {
  ready: boolean;
  persistError: boolean;
  transactions: Transaction[];
  categories: Category[];
  settings: Settings;
  recipientRules: RecipientCategoryRule[];
  lang: Language;
  t: (ar: string, en: string) => string;
  money: (n: number) => string;
  categoryById: (id: string) => Category;
  categoryName: (c: Category) => string;
  addTransaction: (input: TransactionInput) => void;
  updateTransaction: (id: string, input: TransactionInput) => void;
  deleteTransaction: (id: string) => void;
  addCategory: (c: Omit<Category, "id" | "builtIn">) => void;
  updateCategory: (c: Category) => void;
  deleteCategory: (id: string) => void;
  addRecipientRule: (
    displayRecipientName: string,
    categoryId: string,
  ) => RecipientCategoryRule | undefined;
  updateRecipientRule: (rule: RecipientCategoryRule) => void;
  deleteRecipientRule: (id: string) => void;
  toggleRecipientRule: (id: string) => void;
  updateSettings: (p: Partial<Settings>) => void;
  resetDemo: () => void;
  clearAll: () => void;
  // UI-level dialogs
  addDialog: { open: boolean; mode: AddMode; editId?: string | undefined };
  openAdd: (mode?: AddMode, editId?: string) => void;
  closeAdd: () => void;
  detailId: string | null;
  openDetail: (id: string | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : String(Date.now() + Math.random());

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [ready, setReady] = useState(false);
  const [persistError, setPersistError] = useState(false);
  const [addDialog, setAddDialog] = useState<AppContextValue["addDialog"]>({
    open: false,
    mode: "manual",
  });
  const [detailId, setDetailId] = useState<string | null>(null);

  useEffect(() => {
    const stored = loadState();
    if (stored) dispatch({ type: "hydrate", state: stored });
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) setPersistError(!saveState(state));
  }, [state, ready]);

  const { settings } = state;
  useEffect(() => {
    const root = document.documentElement;
    root.lang = settings.language;
    root.dir = settings.language === "ar" ? "rtl" : "ltr";
    const apply = () => {
      const dark =
        settings.theme === "dark" ||
        (settings.theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      root.classList.toggle("dark", dark);
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings.language, settings.theme]);

  const lang = settings.language;
  const t = useCallback((a: string, e: string) => (lang === "ar" ? a : e), [lang]);
  const money = useCallback(
    (n: number) => formatAmount(n, lang, settings.hideAmounts),
    [lang, settings.hideAmounts],
  );

  const value = useMemo<AppContextValue>(() => {
    const fallback =
      state.categories.find((c) => c.id === FALLBACK_CATEGORY_ID) ?? DEFAULT_CATEGORIES[8];
    return {
      ready,
      persistError,
      transactions: [...state.transactions].sort((a, b) =>
        a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date),
      ),
      categories: state.categories,
      settings,
      recipientRules: state.recipientRules,
      lang,
      t,
      money,
      categoryById: (id) => state.categories.find((c) => c.id === id) ?? fallback!,
      categoryName: (c) => (lang === "ar" ? c.nameAr : c.nameEn || c.nameAr),
      addTransaction: (input) =>
        dispatch({
          type: "addTx",
          tx: { ...input, id: uid(), isDemo: false, createdAt: new Date().toISOString() },
        }),
      updateTransaction: (id, input) => dispatch({ type: "updateTx", id, input }),
      deleteTransaction: (id) => dispatch({ type: "deleteTx", id }),
      addCategory: (c) => dispatch({ type: "addCat", cat: { ...c, id: uid(), builtIn: false } }),
      updateCategory: (cat) => dispatch({ type: "updateCat", cat }),
      deleteCategory: (id) => dispatch({ type: "deleteCat", id }),
      addRecipientRule: (displayRecipientName, categoryId) => {
        const normalized = normalizeRecipientName(displayRecipientName);
        if (!normalized || !categoryId) return undefined;
        const existing = state.recipientRules.find((r) => r.normalizedRecipientName === normalized);
        if (existing) {
          const rule = {
            ...existing,
            displayRecipientName: displayRecipientName.trim(),
            categoryId,
            isActive: true,
            updatedAt: new Date().toISOString(),
          };
          dispatch({ type: "updateRule", rule });
          return rule;
        }
        const rule = createRecipientRule(displayRecipientName, categoryId);
        dispatch({ type: "addRule", rule });
        return rule;
      },
      updateRecipientRule: (rule) =>
        dispatch({
          type: "updateRule",
          rule: {
            ...rule,
            normalizedRecipientName: normalizeRecipientName(rule.displayRecipientName),
            updatedAt: new Date().toISOString(),
          },
        }),
      deleteRecipientRule: (id) => dispatch({ type: "deleteRule", id }),
      toggleRecipientRule: (id) => dispatch({ type: "toggleRule", id }),
      updateSettings: (patch) => dispatch({ type: "settings", patch }),
      resetDemo: () => dispatch({ type: "resetDemo" }),
      clearAll: () => dispatch({ type: "clearAll" }),
      addDialog,
      openAdd: (mode = "manual", editId) => setAddDialog({ open: true, mode, editId }),
      closeAdd: () => setAddDialog((d) => ({ ...d, open: false })),
      detailId,
      openDetail: setDetailId,
    };
  }, [state, ready, persistError, settings, lang, t, money, addDialog, detailId]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
