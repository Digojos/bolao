import { useEffect, useMemo, useState, type FormEvent } from "react";
import axios, { AxiosError } from "axios";
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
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

function api(token?: string) {
  return axios.create({
    baseURL: API_URL,
    headers: token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : undefined,
  });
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
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [blankMatches, setBlankMatches] = useState<string[]>([]);

  async function loadData() {
    const [matchesRes, predictionsRes] = await Promise.all([
      api(token).get("/matches"),
      api(token).get("/predictions"),
    ]);

    const matchRows = matchesRes.data.matches as Match[];
    const predictionRows = predictionsRes.data.predictions as Array<{
      matchId: number;
      homeGuess: number;
      awayGuess: number;
    }>;

    const initialValues: Record<number, PredictionFormValue> = {};
    for (const match of matchRows) {
      initialValues[match.id] = { homeGuess: "", awayGuess: "" };
    }
    for (const pred of predictionRows) {
      initialValues[pred.matchId] = {
        homeGuess: String(pred.homeGuess),
        awayGuess: String(pred.awayGuess),
      };
    }

    setMatches(matchRows);
    setValues(initialValues);
  }

  useEffect(() => {
    loadData().catch(() => setMessage("Falha ao carregar jogos e palpites."));
  }, []);

  const sorted = useMemo(
    () => [...matches].sort((a, b) => new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime()),
    [matches],
  );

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
      .map((m) => `${m.homeTeam} x ${m.awayTeam} - Palpite em branco`);

    if (blankList.length > 0) {
      setMessage("Existem partidas com palpite em branco.");
      setBlankMatches(blankList);
      return;
    }

    const payload = matches.map((m) => ({
      matchId: m.id,
      homeGuess: Number(values[m.id].homeGuess),
      awayGuess: Number(values[m.id].awayGuess),
    }));

    try {
      const response = await api(token).post("/predictions/bulk", { predictions: payload });
      setMessage(`Palpites salvos: ${response.data.updated}. Ignorados: ${response.data.skipped}.`);
      setBlankMatches([]);
      await loadData();
    } catch {
      setMessage("Falha ao salvar palpites.");
      setBlankMatches([]);
    }
  }

  async function importFile() {
    if (!file) {
      setMessage("Selecione um arquivo XLSX.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await api(token).post("/predictions/import", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setMessage(
        `Importado. Total: ${response.data.total}. Atualizados: ${response.data.updated}. Ignorados: ${response.data.skipped}.`,
      );
      setBlankMatches([]);
      await loadData();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const data = (error as AxiosError<ApiErrorResponse>).response?.data;
        if (data?.blankMatches?.length) {
          setMessage(data.message ?? "Existem partidas com palpite em branco na planilha.");
          setBlankMatches(data.blankMatches);
          return;
        }
      }

      setMessage("Falha na importacao da planilha.");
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
      <section className="card">
        <h2>Palpites por formulario</h2>
        <p className="section-copy">Preencha os palpites e salve no final.</p>
        {sorted.map((match) => (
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
        <button onClick={savePredictions}>Salvar palpites</button>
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

      {message && <div className="message">{message}</div>}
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
          <Link to="/ranking">Ranking</Link>
          <Link to="/admin/resultados">Resultados</Link>
        </nav>
        <div className="account">
          <span className="account-name">{user.name}</span>
          <button onClick={onLogout}>Sair</button>
        </div>
      </header>
      <Routes>
        <Route path="/palpites" element={<PredictionsPage token={token} />} />
        <Route path="/ranking" element={<RankingPage token={token} />} />
        <Route path="/admin/resultados" element={<AdminResultsPage token={token} user={user} />} />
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
