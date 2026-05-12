import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import axios, { AxiosError } from "axios";
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useSearchParams } from "react-router-dom";
import "./App.css";

type Role = "ADMIN" | "PLAYER";

type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

type Match = {
  id: number;
  phase: string;
  order: number;
  groupName: string | null;
  homeTeam: string;
  awayTeam: string;
  kickoffAt: string;
  homeScore: number | null;
  awayScore: number | null;
};

type RankingRow = {
  rank: number;
  name: string;
  totalPoints: number;
  exactHits: number;
  outcomeHits: number;
};

type PredictionFormValue = {
  homeGuess: string;
  awayGuess: string;
};

type PredictionRow = {
  matchId: number;
  homeGuess: number;
  awayGuess: number;
};

type SimulationStandingRow = {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  goalDifference: number;
  position: number;
  qualified: boolean;
};

type SimulationGroupRow = {
  groupName: string;
  standings: SimulationStandingRow[];
};

type SimulationBracketMatch = {
  matchId: number | null;
  gameNumber: number;
  homeTeam: string;
  awayTeam: string;
  homeSource: string;
  awaySource: string;
  venue: string;
  dateLabel: string;
};

type SimulationBracketSection = {
  label: string;
  matches: SimulationBracketMatch[];
};

type SimulationKnockout = {
  firstPhase: SimulationBracketSection;
  secondPhase: SimulationBracketSection[];
};

type SimulationResponse = {
  groups: SimulationGroupRow[];
  knockout: SimulationKnockout;
  missingMatches: string[];
};

type SimulationTab = "FIRST_PHASE" | "SECOND_PHASE";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3333";
const storageKey = "world-cup-pool-auth";

type ApiValidationIssue = {
  path?: string[];
  code?: string;
  minimum?: number;
  message?: string;
};

type ApiErrorResponse = {
  message?: string;
  issues?: ApiValidationIssue[];
  blankMatches?: string[];
};

function buildInitialPredictionValues(matchRows: Match[], predictionRows: PredictionRow[]) {
  const initialValues: Record<number, PredictionFormValue> = {};

  for (const match of matchRows) {
    initialValues[match.id] = { homeGuess: "", awayGuess: "" };
  }

  for (const prediction of predictionRows) {
    initialValues[prediction.matchId] = {
      homeGuess: String(prediction.homeGuess),
      awayGuess: String(prediction.awayGuess),
    };
  }

  return initialValues;
}

function buildPredictionPayload(matches: Match[], values: Record<number, PredictionFormValue>) {
  return matches
    .filter((match) => {
      const current = values[match.id];
      return Boolean(current && current.homeGuess !== "" && current.awayGuess !== "");
    })
    .map((match) => ({
      matchId: match.id,
      homeGuess: Number(values[match.id].homeGuess),
      awayGuess: Number(values[match.id].awayGuess),
    }));
}

function api(token?: string) {
  const instance = axios.create({
    baseURL: API_URL,
    headers: token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : undefined,
  });

  if (token) {
    instance.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          clearAuth();
          window.location.href = "/login";
        }
        return Promise.reject(error);
      },
    );
  }

  return instance;
}

function getStoredAuth(): { token: string; user: User } | null {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as { token: string; user: User };
  } catch {
    localStorage.removeItem(storageKey);
    return null;
  }
}

function saveAuth(auth: { token: string; user: User }) {
  localStorage.setItem(storageKey, JSON.stringify(auth));
}

function clearAuth() {
  localStorage.removeItem(storageKey);
}

function translateFieldName(field?: string) {
  if (field === "password") return "Senha";
  if (field === "confirmPassword") return "Confirmacao de senha";
  if (field === "email") return "Email";
  if (field === "name") return "Nome";
  return "Campo";
}

function getApiErrorMessage(error: unknown, fallbackMessage: string) {
  if (!axios.isAxiosError(error)) {
    return fallbackMessage;
  }

  const axiosError = error as AxiosError<ApiErrorResponse>;
  const data = axiosError.response?.data;

  if (!data) {
    return fallbackMessage;
  }

  if (Array.isArray(data.issues) && data.issues.length > 0) {
    const details = data.issues.map((issue) => {
      const field = issue.path?.[0];

      if (issue.code === "too_small" && issue.minimum) {
        return `${translateFieldName(field)} deve ter pelo menos ${issue.minimum} caracteres.`;
      }

      return issue.message ?? `${translateFieldName(field)} invalido.`;
    });

    return details.join(" ");
  }

  return data.message ?? fallbackMessage;
}

type ToastChange = { match: string; before: string; after: string };

type ToastData = {
  kind: "success" | "error";
  title: string;
  message?: string;
  changes?: ToastChange[];
};

function Toast({ data, onClose }: { data: ToastData; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, data.kind === "success" ? 10000 : 8000);
    return () => clearTimeout(timer);
  }, [data, onClose]);

  return (
    <div className={`toast toast-${data.kind}`} role="alert">
      <div className="toast-header">
        <span className="toast-title">{data.title}</span>
        <button className="toast-close" onClick={onClose} aria-label="Fechar">
          ✕
        </button>
      </div>
      {data.message && <p className="toast-message">{data.message}</p>}
      {data.changes && data.changes.length > 0 && (
        <ul className="toast-changes">
          {data.changes.map((c) => (
            <li key={c.match}>
              <span className="toast-match">{c.match}</span>
              <span className="toast-score-diff">
                <span className="toast-score-before">{c.before}</span>
                <span className="toast-arrow">→</span>
                <span className="toast-score-after">{c.after}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LoginPage({ onAuthenticated }: { onAuthenticated: (token: string, user: User) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setError("");

    try {
      const response = await api().post("/auth/login", { email, password });
      onAuthenticated(response.data.token, response.data.user);
      navigate("/palpites");
    } catch (error) {
      setError(getApiErrorMessage(error, "Nao foi possivel fazer login. Verifique os dados."));
    }
  }

  return (
    <main className="auth-page">
      <div className="card auth-card">
        <h1>Bolao da Copa</h1>
        <p className="section-copy">Entre com seu email e senha.</p>
        <form onSubmit={handleLogin} className="grid-form">
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Senha
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {error && <div className="error">{error}</div>}
          <button type="submit">Entrar</button>
        </form>
        <p>
          Nao tem conta? <Link to="/registrar">Criar cadastro</Link>
        </p>
        <p>
          <Link to="/esqueci-senha" className="text-link">
            Esqueceu a senha?
          </Link>
        </p>
      </div>
    </main>
  );
}

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");

    try {
      const response = await api().post("/auth/password-reset/request", { email });
      setMessage(response.data.message ?? "Se o email existir, enviaremos instrucoes para redefinir sua senha.");
    } catch (error) {
      setError(getApiErrorMessage(error, "Nao foi possivel solicitar o reset de senha."));
    }
  }

  return (
    <main className="auth-page">
      <div className="card auth-card">
        <h1>Esqueceu a senha?</h1>
        <p className="section-copy">Informe seu email para receber as instrucoes de redefinicao.</p>
        <form onSubmit={handleSubmit} className="grid-form">
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          {error && <div className="error">{error}</div>}
          {message && <div className="message">{message}</div>}
          <button type="submit">Enviar instrucoes</button>
        </form>
        <p>
          <Link to="/login" className="text-link">
            Voltar para login
          </Link>
        </p>
      </div>
    </main>
  );
}

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!token) {
      setError("Token de reset ausente. Solicite um novo link de redefinicao.");
      return;
    }

    try {
      const response = await api().post("/auth/password-reset/confirm", {
        token,
        password,
        confirmPassword,
      });

      setMessage(response.data.message ?? "Senha redefinida com sucesso.");
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setError(getApiErrorMessage(error, "Nao foi possivel redefinir a senha."));
    }
  }

  return (
    <main className="auth-page">
      <div className="card auth-card">
        <h1>Redefinir senha</h1>
        <p className="section-copy">Digite sua nova senha para concluir o reset.</p>
        <form onSubmit={handleSubmit} className="grid-form">
          <label>
            Nova senha
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <label>
            Confirmacao de senha
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </label>
          {error && <div className="error">{error}</div>}
          {message && <div className="message">{message}</div>}
          <button type="submit">Atualizar senha</button>
        </form>
        <p>
          <Link to="/login" className="text-link">
            Voltar para login
          </Link>
        </p>
      </div>
    </main>
  );
}

function RegisterPage({ onAuthenticated }: { onAuthenticated: (token: string, user: User) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleRegister(event: FormEvent) {
    event.preventDefault();
    setError("");

    try {
      const response = await api().post("/auth/register", {
        name,
        email,
        password,
        confirmPassword,
      });

      onAuthenticated(response.data.token, response.data.user);
      navigate("/palpites");
    } catch (error) {
      setError(getApiErrorMessage(error, "Nao foi possivel registrar. Verifique os dados."));
    }
  }

  return (
    <main className="auth-page">
      <div className="card auth-card">
        <h1>Cadastro</h1>
        <p className="section-copy">Crie seu acesso para enviar palpites.</p>
        <form onSubmit={handleRegister} className="grid-form">
          <label>
            Nome
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Senha
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <label>
            Confirmacao de senha
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </label>
          {error && <div className="error">{error}</div>}
          <button type="submit">Registrar</button>
        </form>
        <p>
          Ja tem conta? <Link to="/login">Voltar para login</Link>
        </p>
      </div>
    </main>
  );
}

function PredictionsPage({ token }: { token: string }) {
  const [matches, setMatches] = useState<Match[]>([]);
  const [values, setValues] = useState<Record<number, PredictionFormValue>>({});
  const savedValuesRef = useRef<Record<number, PredictionFormValue>>({});
  const [activeTab, setActiveTab] = useState<SimulationTab>("FIRST_PHASE");
  const [file, setFile] = useState<File | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [isSavingPredictions, setIsSavingPredictions] = useState(false);
  const [blankMatches, setBlankMatches] = useState<string[]>([]);

  async function loadData() {
    const [matchesRes, predictionsRes] = await Promise.all([
      api(token).get("/matches"),
      api(token).get("/predictions"),
    ]);

    const matchRows = matchesRes.data.matches as Match[];
    const predictionRows = predictionsRes.data.predictions as PredictionRow[];
    const initialValues = buildInitialPredictionValues(matchRows, predictionRows);

    savedValuesRef.current = { ...initialValues };
    setMatches(matchRows);
    setValues(initialValues);
  }

  useEffect(() => {
    loadData().catch(() =>
      setToast({ kind: "error", title: "Erro ao carregar", message: "Nao foi possivel carregar os palpites. Entre em contato com o administrador." })
    );
  }, []);

  const sorted = useMemo(
    () => [...matches].sort((a, b) => new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime()),
    [matches],
  );

  const firstPhaseMatches = useMemo(
    () => sorted.filter((match) => match.phase === "GROUP"),
    [sorted],
  );

  const secondPhaseMatches = useMemo(
    () => sorted.filter((match) => match.phase !== "GROUP"),
    [sorted],
  );

  const visibleMatches = activeTab === "FIRST_PHASE" ? firstPhaseMatches : secondPhaseMatches;

  const secondPhaseReferences = useMemo(() => {
    if (activeTab !== "SECOND_PHASE") {
      return [] as Match[];
    }

    const citedNumbers = new Set<number>();
    const matchRefs = secondPhaseMatches;
    const pattern = /jogo\s+(\d+)/gi;

    for (const match of matchRefs) {
      const text = `${match.homeTeam} ${match.awayTeam}`;
      let found = pattern.exec(text);
      while (found) {
        const value = Number(found[1]);
        if (!Number.isNaN(value)) {
          citedNumbers.add(value);
        }
        found = pattern.exec(text);
      }
      pattern.lastIndex = 0;
    }

    return sorted.filter((match) => citedNumbers.has(match.order)).sort((a, b) => a.order - b.order);
  }, [activeTab, secondPhaseMatches, sorted]);

  function updateField(matchId: number, field: "homeGuess" | "awayGuess", value: string) {
    setValues((current) => ({
      ...current,
      [matchId]: {
        ...(current[matchId] ?? { homeGuess: "", awayGuess: "" }),
        [field]: value,
      },
    }));
  }

  async function savePredictions() {
    const blankList = sorted
      .filter((m) => values[m.id]?.homeGuess === "" || values[m.id]?.awayGuess === "")
      .map((m) => `${m.homeTeam} x ${m.awayTeam}`);

    if (blankList.length > 0) {
      setToast({
        kind: "error",
        title: "Palpites em branco",
        message: "Preencha todos os palpites antes de salvar.",
        changes: blankList.map((m) => ({ match: m, before: "", after: "sem palpite" })),
      });
      setBlankMatches(blankList.map((m) => `${m} - Palpite em branco`));
      return;
    }

    const payload = buildPredictionPayload(matches, values);

    try {
      setIsSavingPredictions(true);
      const snapshotBefore = { ...savedValuesRef.current };
      await api(token).post("/predictions/bulk", { predictions: payload });

      const changes: ToastChange[] = matches
        .filter((m) => {
          const before = snapshotBefore[m.id];
          const after = values[m.id];
          return before && after && (before.homeGuess !== after.homeGuess || before.awayGuess !== after.awayGuess);
        })
        .map((m) => ({
          match: `${m.homeTeam} x ${m.awayTeam}`,
          before: snapshotBefore[m.id]
            ? `${snapshotBefore[m.id].homeGuess} x ${snapshotBefore[m.id].awayGuess}`
            : "—",
          after: `${values[m.id].homeGuess} x ${values[m.id].awayGuess}`,
        }));

      setToast(
        changes.length > 0
          ? { kind: "success", title: `${changes.length} palpite(s) alterado(s)`, changes }
          : { kind: "success", title: "Palpites salvos", message: "Nenhuma alteracao detectada." },
      );
      setBlankMatches([]);
      await loadData();
    } catch (error) {
      const apiMessage = axios.isAxiosError(error)
        ? (error as AxiosError<{ message?: string }>).response?.data?.message
        : undefined;
      const is400 = axios.isAxiosError(error) && (error as AxiosError).response?.status === 400;

      setToast({
        kind: "error",
        title: "Nao foi possivel salvar",
        message: is400 && apiMessage
          ? apiMessage
          : "Nao foi possivel salvar os palpites. Entre em contato com o administrador.",
      });
      setBlankMatches([]);
    } finally {
      setIsSavingPredictions(false);
    }
  }

  async function importFile() {
    if (!file) {
      setToast({ kind: "error", title: "Arquivo nao selecionado", message: "Selecione um arquivo XLSX antes de importar." });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await api(token).post("/predictions/import", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setToast({
        kind: "success",
        title: "Planilha importada",
        message: `Total: ${response.data.total}. Atualizados: ${response.data.updated}. Ignorados: ${response.data.skipped}.`,
      });
      setBlankMatches([]);
      await loadData();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const data = (error as AxiosError<ApiErrorResponse>).response?.data;
        if (data?.blankMatches?.length) {
          setToast({
            kind: "error",
            title: "Palpites em branco na planilha",
            message: data.message ?? "Existem partidas com palpite em branco.",
            changes: data.blankMatches.map((m: string) => ({ match: m.replace(" - Palpite em branco", ""), before: "", after: "sem palpite" })),
          });
          setBlankMatches(data.blankMatches);
          return;
        }
        const apiMessage = data?.message;
        const is400 = (error as AxiosError).response?.status === 400;
        setToast({
          kind: "error",
          title: "Nao foi possivel importar",
          message: is400 && apiMessage
            ? apiMessage
            : "Nao foi possivel importar a planilha. Entre em contato com o administrador.",
        });
        return;
      }
      setToast({ kind: "error", title: "Nao foi possivel importar", message: "Nao foi possivel importar a planilha. Entre em contato com o administrador." });
      setBlankMatches([]);
    }
  }

  async function downloadXlsxTemplate() {
    const response = await api(token).get("/predictions/template/xlsx", { responseType: "blob" });
    const objectUrl = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "template-palpites.xlsx";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(objectUrl);
  }

  return (
    <div className="page page-grid">
      {toast && <Toast data={toast} onClose={() => setToast(null)} />}
      <section className="card">
        <h2>Palpites por formulario</h2>
        <p className="section-copy">Preencha os palpites e salve no final.</p>

        <div className="simulation-tabs" role="tablist" aria-label="Fases dos palpites">
          <button
            className={`phase-tab ${activeTab === "FIRST_PHASE" ? "phase-tab-active" : ""}`}
            onClick={() => setActiveTab("FIRST_PHASE")}
            role="tab"
            aria-selected={activeTab === "FIRST_PHASE"}
          >
            1a Fase
          </button>
          <button
            className={`phase-tab ${activeTab === "SECOND_PHASE" ? "phase-tab-active" : ""}`}
            onClick={() => setActiveTab("SECOND_PHASE")}
            role="tab"
            aria-selected={activeTab === "SECOND_PHASE"}
          >
            2a Fase
          </button>
        </div>

        {visibleMatches.map((match) => (
          <div className="prediction-row" key={match.id}>
            <span className="pred-team pred-home">{match.homeTeam}</span>
            <input
              type="number"
              min={0}
              value={values[match.id]?.homeGuess ?? ""}
              onChange={(e) => updateField(match.id, "homeGuess", e.target.value)}
            />
            <span className="pred-vs">x</span>
            <input
              type="number"
              min={0}
              value={values[match.id]?.awayGuess ?? ""}
              onChange={(e) => updateField(match.id, "awayGuess", e.target.value)}
            />
            <span className="pred-team pred-away">{match.awayTeam}</span>
            <small>
              Jogo {match.order} • {new Date(match.kickoffAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
            </small>
          </div>
        ))}

        {activeTab === "SECOND_PHASE" && secondPhaseReferences.length > 0 && (
          <div className="message" style={{ marginTop: 12 }}>
            <strong>Referencias dos jogos citados:</strong>
            <ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>
              {secondPhaseReferences.map((match) => (
                <li key={`ref-${match.id}`}>
                  Jogo {match.order}: {match.homeTeam} x {match.awayTeam}
                </li>
              ))}
            </ul>
          </div>
        )}
        <button onClick={savePredictions} disabled={isSavingPredictions}>
          {isSavingPredictions ? "Salvando..." : "Salvar palpites"}
        </button>
      </section>

      <section className="card">
        <h2>Palpites por planilha</h2>
        <p className="section-copy">Baixe o modelo, preencha os placares e importe de volta.</p>
        <div className="toolbar">
          <button onClick={downloadXlsxTemplate}>Baixar modelo XLSX</button>
        </div>
        <div className="toolbar">
          <input type="file" accept=".xlsx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <button onClick={importFile}>Importar XLSX</button>
        </div>
      </section>

      {blankMatches.length > 0 && (
        <section className="card validation-list-card">
          <h3>Partidas com palpite em branco</h3>
          <ul className="validation-list">
            {blankMatches.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function SimulationPage({ token }: { token: string }) {
  const [matches, setMatches] = useState<Match[]>([]);
  const [values, setValues] = useState<Record<number, PredictionFormValue>>({});
  const savedValuesRef = useRef<Record<number, PredictionFormValue>>({});
  const [toast, setToast] = useState<ToastData | null>(null);
  const [simulation, setSimulation] = useState<SimulationResponse | null>(null);
  const [isSavingPredictions, setIsSavingPredictions] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [blankMatches, setBlankMatches] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<SimulationTab>("FIRST_PHASE");

  async function loadData() {
    const [matchesRes, predictionsRes] = await Promise.all([
      api(token).get("/matches"),
      api(token).get("/predictions"),
    ]);

    const matchRows = matchesRes.data.matches as Match[];
    const predictionRows = predictionsRes.data.predictions as PredictionRow[];
    const initialValues = buildInitialPredictionValues(matchRows, predictionRows);

    savedValuesRef.current = { ...initialValues };
    setMatches(matchRows);
    setValues(initialValues);
  }

  useEffect(() => {
    loadData().catch(() =>
      setToast({ kind: "error", title: "Erro ao carregar", message: "Nao foi possivel carregar a simulacao. Entre em contato com o administrador." }),
    );
  }, []);

  useEffect(() => {
    if (matches.length === 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      api(token)
        .post("/matches/simulation", { predictions: buildPredictionPayload(matches, values) })
        .then((response) => {
          setSimulation(response.data as SimulationResponse);
          setBlankMatches([]);
        })
        .catch((error) => {
          if (axios.isAxiosError(error)) {
            const data = (error as AxiosError<ApiErrorResponse>).response?.data;
            if (data?.blankMatches?.length) {
              setSimulation(null);
              setBlankMatches(data.blankMatches);
              return;
            }
          }

          setSimulation(null);
        })
        .finally(() => setIsSimulating(false));
      setIsSimulating(true);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [matches, token, values]);

  function updateField(matchId: number, field: "homeGuess" | "awayGuess", value: string) {
    setValues((current) => ({
      ...current,
      [matchId]: {
        ...(current[matchId] ?? { homeGuess: "", awayGuess: "" }),
        [field]: value,
      },
    }));
  }

  async function savePredictions() {
    const payload = buildPredictionPayload(matches, values);

    if (payload.length === 0) {
      setToast({
        kind: "error",
        title: "Sem palpites para salvar",
        message: "Preencha ao menos um jogo antes de salvar.",
      });
      return;
    }

    try {
      setIsSavingPredictions(true);
      const snapshotBefore = { ...savedValuesRef.current };
      await api(token).post("/predictions/bulk", { predictions: payload });

      const changes: ToastChange[] = matches
        .filter((m) => {
          const before = snapshotBefore[m.id];
          const after = values[m.id];
          if (!after || after.homeGuess === "" || after.awayGuess === "") {
            return false;
          }
          return !before || before.homeGuess !== after.homeGuess || before.awayGuess !== after.awayGuess;
        })
        .map((m) => ({
          match: `${m.homeTeam} x ${m.awayTeam}`,
          before: snapshotBefore[m.id] ? `${snapshotBefore[m.id].homeGuess} x ${snapshotBefore[m.id].awayGuess}` : "—",
          after: `${values[m.id].homeGuess} x ${values[m.id].awayGuess}`,
        }));

      setToast(
        changes.length > 0
          ? { kind: "success", title: `${changes.length} palpite(s) alterado(s)`, changes }
          : { kind: "success", title: "Palpites salvos", message: "Nenhuma alteracao detectada." },
      );
      setBlankMatches([]);
      await loadData();
    } catch (error) {
      const apiMessage = axios.isAxiosError(error)
        ? (error as AxiosError<{ message?: string }>).response?.data?.message
        : undefined;
      const is400 = axios.isAxiosError(error) && (error as AxiosError).response?.status === 400;

      setToast({
        kind: "error",
        title: "Nao foi possivel salvar",
        message: is400 && apiMessage
          ? apiMessage
          : "Nao foi possivel salvar os palpites. Entre em contato com o administrador.",
      });
      setBlankMatches([]);
    } finally {
      setIsSavingPredictions(false);
    }
  }

  const groupedMatches = useMemo(() => {
    const byGroup = new Map<string, Match[]>();
    for (const match of matches) {
      if (match.phase !== "GROUP") {
        continue;
      }
      const groupName = match.groupName ?? "Outros";
      const items = byGroup.get(groupName) ?? [];
      items.push(match);
      byGroup.set(groupName, items);
    }
    return [...byGroup.entries()].sort(([groupA], [groupB]) => groupA.localeCompare(groupB, "pt-BR"));
  }, [matches]);

  const knockoutMatches = useMemo(() => {
    return matches
      .filter((match) => match.phase !== "GROUP")
      .sort((a, b) => a.order - b.order);
  }, [matches]);

  const firstPhasePredictionMatches = useMemo(
    () => knockoutMatches.filter((match) => match.order >= 73 && match.order <= 88),
    [knockoutMatches],
  );

  const secondPhasePredictionMatches = useMemo(() => knockoutMatches, [knockoutMatches]);

  const displayByGame = useMemo(() => {
    const byGame = new Map<number, SimulationBracketMatch>();

    if (!simulation) {
      return byGame;
    }

    for (const match of simulation.knockout.firstPhase.matches) {
      byGame.set(match.gameNumber, match);
    }

    for (const round of simulation.knockout.secondPhase) {
      for (const match of round.matches) {
        byGame.set(match.gameNumber, match);
      }
    }

    return byGame;
  }, [simulation]);

  const visibleKnockoutMatches = activeTab === "FIRST_PHASE" ? firstPhasePredictionMatches : secondPhasePredictionMatches;

  const visibleKnockoutRounds =
    activeTab === "SECOND_PHASE" && simulation
      ? [simulation.knockout.firstPhase, ...simulation.knockout.secondPhase]
      : [];

  return (
    <div className="page simulation-page">
      {toast && <Toast data={toast} onClose={() => setToast(null)} />}

      <section className="card">
        <h2>Simulador do mata-mata</h2>
        <p className="section-copy">
          Ajuste os palpites da fase de grupos e do mata-mata para ver o chaveamento completo por fase.
        </p>
        <div className="toolbar">
          <button onClick={savePredictions} disabled={isSavingPredictions}>
            {isSavingPredictions ? "Salvando..." : "Confirmar palpites"}
          </button>
          <span className="simulation-status">{isSimulating ? "Atualizando simulacao..." : "Simulacao atualizada"}</span>
        </div>
        {blankMatches.length > 0 && (
          <div className="error simulation-warning">
            Preencha todos os palpites da fase de grupos para liberar o chaveamento.
          </div>
        )}
      </section>

      <div className="simulation-tabs" role="tablist" aria-label="Fases do mata-mata">
        <button
          className={`phase-tab ${activeTab === "FIRST_PHASE" ? "phase-tab-active" : ""}`}
          onClick={() => setActiveTab("FIRST_PHASE")}
          role="tab"
          aria-selected={activeTab === "FIRST_PHASE"}
        >
          1a Fase
        </button>
        <button
          className={`phase-tab ${activeTab === "SECOND_PHASE" ? "phase-tab-active" : ""}`}
          onClick={() => setActiveTab("SECOND_PHASE")}
          role="tab"
          aria-selected={activeTab === "SECOND_PHASE"}
        >
          2a Fase
        </button>
      </div>

      <section className="simulation-grid">
        {activeTab === "FIRST_PHASE" ? (
          <>
            <div className="card">
              <h3>Confrontos da fase de grupos</h3>
              {groupedMatches.map(([groupName, items]) => (
                <div className="group-block" key={groupName}>
                  <h4>Grupo {groupName}</h4>
                  {items.map((match) => (
                    <div className="prediction-row" key={match.id}>
                      <span className="pred-team pred-home">{match.homeTeam}</span>
                      <input
                        type="number"
                        min={0}
                        value={values[match.id]?.homeGuess ?? ""}
                        onChange={(e) => updateField(match.id, "homeGuess", e.target.value)}
                      />
                      <span className="pred-vs">x</span>
                      <input
                        type="number"
                        min={0}
                        value={values[match.id]?.awayGuess ?? ""}
                        onChange={(e) => updateField(match.id, "awayGuess", e.target.value)}
                      />
                      <span className="pred-team pred-away">{match.awayTeam}</span>
                      <small>{new Date(match.kickoffAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</small>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="card">
              <h3>Tabelas da fase de grupos</h3>
              {simulation ? (
                <div className="simulation-results">
                  {simulation.groups.map((group) => (
                    <section className="simulation-group-card" key={group.groupName}>
                      <h4>Grupo {group.groupName}</h4>
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Time</th>
                              <th>Pts</th>
                              <th>SG</th>
                            </tr>
                          </thead>
                          <tbody>
                            {group.standings.map((row) => (
                              <tr key={`${group.groupName}-${row.team}`} className={row.qualified ? "qualified-row" : undefined}>
                                <td>{row.position}</td>
                                <td>{row.team}</td>
                                <td>{row.points}</td>
                                <td>{row.goalDifference >= 0 ? `+${row.goalDifference}` : row.goalDifference}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <div className="message">
                  {blankMatches.length > 0
                    ? "Complete todos os palpites da fase de grupos para visualizar as tabelas."
                    : "Aguardando simulacao..."}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="card">
              <div className="knockout-prediction-list">
                <h3>Palpites da 2a fase (jogos 73-104)</h3>
                {visibleKnockoutMatches.length > 0 ? (
                  visibleKnockoutMatches.map((match) => {
                    const display = displayByGame.get(match.order);
                    const homeTeam = display?.homeTeam ?? match.homeTeam;
                    const awayTeam = display?.awayTeam ?? match.awayTeam;

                    return (
                      <div className="prediction-row" key={match.id}>
                        <span className="pred-team pred-home">{homeTeam}</span>
                        <input
                          type="number"
                          min={0}
                          value={values[match.id]?.homeGuess ?? ""}
                          onChange={(e) => updateField(match.id, "homeGuess", e.target.value)}
                        />
                        <span className="pred-vs">x</span>
                        <input
                          type="number"
                          min={0}
                          value={values[match.id]?.awayGuess ?? ""}
                          onChange={(e) => updateField(match.id, "awayGuess", e.target.value)}
                        />
                        <span className="pred-team pred-away">{awayTeam}</span>
                        <small>
                          Jogo {match.order} • {new Date(match.kickoffAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
                        </small>
                      </div>
                    );
                  })
                ) : (
                  <div className="message">Nenhum jogo desta fase disponivel no cadastro de partidas.</div>
                )}
              </div>
            </div>

            <div className="card">
              <h3>Chaveamento completo do mata-mata</h3>
              {simulation ? (
                <div className="simulation-results">
                  <div className="bracket-grid">
                    {visibleKnockoutRounds.map((section) => (
                      <section className="bracket-section" key={section.label}>
                        <h4>{section.label}</h4>
                        <div className="bracket-section-list">
                          {section.matches.map((match) => (
                            <article className="bracket-match" key={`${section.label}-${match.gameNumber}`}>
                              <small>
                                Jogo {match.gameNumber} • {match.dateLabel}
                              </small>
                              <strong>
                                {match.homeTeam} x {match.awayTeam}
                              </strong>
                              <small>
                                {match.homeSource} x {match.awaySource}
                              </small>
                              <small>{match.venue}</small>
                            </article>
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="message">
                  {blankMatches.length > 0
                    ? "Complete todos os palpites da fase de grupos para visualizar o chaveamento."
                    : "Aguardando simulacao..."}
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function ProfilePage({ token }: { token: string }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleChangePassword(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");

    try {
      const response = await api(token).put("/auth/password", {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setMessage(response.data.message ?? "Senha alterada com sucesso.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setError(getApiErrorMessage(error, "Nao foi possivel alterar a senha."));
    }
  }

  return (
    <section className="card page" style={{ maxWidth: 520 }}>
      <h2>Minha conta</h2>
      <p className="section-copy">Altere sua senha abaixo.</p>
      <form onSubmit={handleChangePassword} className="grid-form">
        <label>
          Senha atual
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </label>
        <label>
          Nova senha
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
        </label>
        <label>
          Confirmacao de senha
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </label>
        {error && <div className="error">{error}</div>}
        {message && <div className="message">{message}</div>}
        <button type="submit">Alterar senha</button>
      </form>
    </section>
  );
}

function RankingPage({ token }: { token: string }) {
  const [rows, setRows] = useState<RankingRow[]>([]);

  useEffect(() => {
    api(token)
      .get("/ranking")
      .then((response) => setRows(response.data.ranking))
      .catch(() => setRows([]));
  }, [token]);

  return (
    <section className="card page">
      <h2>Ranking</h2>
      <div className="table-wrap">
        <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Jogador</th>
            <th>Pontos</th>
            <th>Placares exatos</th>
            <th>Acerto resultado</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.rank + row.name}>
              <td>{row.rank}</td>
              <td>{row.name}</td>
              <td>{row.totalPoints}</td>
              <td>{row.exactHits}</td>
              <td>{row.outcomeHits}</td>
            </tr>
          ))}
        </tbody>
        </table>
      </div>
    </section>
  );
}

function AdminResultsPage({ token, user }: { token: string; user: User }) {
  const [matches, setMatches] = useState<Match[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api(token)
      .get("/matches")
      .then((response) => setMatches(response.data.matches))
      .catch(() => setMatches([]));
  }, [token]);

  async function saveResult(matchId: number, homeScore: number, awayScore: number) {
    try {
      await api(token).put(`/matches/${matchId}/result`, { homeScore, awayScore });
      setMessage("Resultado salvo com sucesso.");
    } catch {
      setMessage("Nao foi possivel salvar o resultado.");
    }
  }

  if (user.role !== "ADMIN") {
    return <section className="card page">Apenas administradores podem acessar esta tela.</section>;
  }

  return (
    <section className="card page">
      <h2>Resultados reais (Admin)</h2>
      <p className="section-copy">Atualize os placares oficiais para recalcular a pontuacao do bolao.</p>
      {matches.map((match) => (
        <AdminResultRow key={match.id} match={match} onSave={saveResult} />
      ))}
      {message && <div className="message">{message}</div>}
    </section>
  );
}

function AdminResultRow({
  match,
  onSave,
}: {
  match: Match;
  onSave: (matchId: number, homeScore: number, awayScore: number) => Promise<void>;
}) {
  const [home, setHome] = useState<string>(match.homeScore === null ? "" : String(match.homeScore));
  const [away, setAway] = useState<string>(match.awayScore === null ? "" : String(match.awayScore));

  return (
    <div className="match-row">
      <span>
        {match.homeTeam} x {match.awayTeam}
      </span>
      <input type="number" min={0} value={home} onChange={(e) => setHome(e.target.value)} />
      <input type="number" min={0} value={away} onChange={(e) => setAway(e.target.value)} />
      <button onClick={() => onSave(match.id, Number(home), Number(away))}>Salvar resultado</button>
    </div>
  );
}

function PrivateLayout({ token, user, onLogout }: { token: string; user: User; onLogout: () => void }) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <strong className="brand-mark">Bolao Copa</strong>
          <span className="brand-tag">Palpites, placares e ranking em clima de Mundial</span>
        </div>
        <nav className="main-nav">
          <Link to="/palpites">Palpites</Link>
          <Link to="/simulacao-mata-mata">Simulacao</Link>
          <Link to="/ranking">Ranking</Link>
          <Link to="/admin/resultados">Resultados</Link>
          <Link to="/minha-conta">Minha conta</Link>
        </nav>
        <div className="account">
          <span className="account-name">{user.name}</span>
          <button onClick={onLogout}>Sair</button>
        </div>
      </header>
      <Routes>
        <Route path="/palpites" element={<PredictionsPage token={token} />} />
        <Route path="/simulacao-mata-mata" element={<SimulationPage token={token} />} />
        <Route path="/ranking" element={<RankingPage token={token} />} />
        <Route path="/admin/resultados" element={<AdminResultsPage token={token} user={user} />} />
        <Route path="/minha-conta" element={<ProfilePage token={token} />} />
        <Route path="*" element={<Navigate to="/palpites" replace />} />
      </Routes>
    </div>
  );
}

function AppRoutes() {
  const stored = getStoredAuth();
  const [token, setToken] = useState<string | null>(stored?.token ?? null);
  const [user, setUser] = useState<User | null>(stored?.user ?? null);

  function onAuthenticated(nextToken: string, nextUser: User) {
    saveAuth({ token: nextToken, user: nextUser });
    setToken(nextToken);
    setUser(nextUser);
  }

  function onLogout() {
    clearAuth();
    setToken(null);
    setUser(null);
  }

  if (!token || !user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage onAuthenticated={onAuthenticated} />} />
        <Route path="/registrar" element={<RegisterPage onAuthenticated={onAuthenticated} />} />
        <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
        <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return <PrivateLayout token={token} user={user} onLogout={onLogout} />;
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
