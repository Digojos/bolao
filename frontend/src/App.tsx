import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import axios, { AxiosError } from "axios";
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useNavigate, useSearchParams } from "react-router-dom";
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
  homeYellowCards: number | null;
  awayYellowCards: number | null;
  homeRedCards: number | null;
  awayRedCards: number | null;
};

type RankingRow = {
  userId: string;
  rank: number;
  name: string;
  totalPoints: number;
  exactHits: number;
  outcomeHits: number;
};

type RankingResponse = {
  ranking: RankingRow[];
  lastUpdatedAt: string | null;
};

type ScoreBreakdownRound = {
  roundKey: string;
  points: number;
  exactHits: number;
  outcomeHits: number;
};

type ScoreBreakdownMatch = {
  matchId: number;
  gameNumber: number;
  roundKey: string;
  phase: string;
  groupName: string | null;
  homeTeam: string;
  awayTeam: string;
  homeGuess: number;
  awayGuess: number;
  homeScore: number;
  awayScore: number;
  points: number;
  kickoffAt: string;
};

type ScoreBreakdownResponse = {
  user: {
    userId: string;
    name: string;
    email: string;
    totalPoints: number;
    exactHits: number;
    outcomeHits: number;
  };
  rounds: ScoreBreakdownRound[];
  matches: ScoreBreakdownMatch[];
};

type PredictionFormValue = {
  homeGuess: string;
  awayGuess: string;
  winnerPick?: "HOME" | "AWAY" | "";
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
type KnockoutViewMode = "LIST" | "VISUAL";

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
    initialValues[match.id] = { homeGuess: "", awayGuess: "", winnerPick: "" };
  }

  for (const prediction of predictionRows) {
    initialValues[prediction.matchId] = {
      homeGuess: String(prediction.homeGuess),
      awayGuess: String(prediction.awayGuess),
      winnerPick: "",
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

function buildSimulationPredictionPayload(matches: Match[], values: Record<number, PredictionFormValue>) {
  return matches
    .filter((match) => {
      const current = values[match.id];
      return Boolean(current && current.homeGuess !== "" && current.awayGuess !== "");
    })
    .map((match) => {
      const current = values[match.id];
      const homeGuess = Number(current.homeGuess);
      const awayGuess = Number(current.awayGuess);
      const payload: {
        matchId: number;
        homeGuess: number;
        awayGuess: number;
        winnerPick?: "HOME" | "AWAY";
      } = {
        matchId: match.id,
        homeGuess,
        awayGuess,
      };

      if (match.phase !== "GROUP" && homeGuess === awayGuess && (current.winnerPick === "HOME" || current.winnerPick === "AWAY")) {
        payload.winnerPick = current.winnerPick;
      }

      return payload;
    });
}

function normalizeTeamName(team: string) {
  return team
    .normalize("NFD")
    .replace(/[^\w\s.-]/g, "")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const teamFlagByNormalizedName = new Map<string, string>([
  [normalizeTeamName("França"), "fr"],
  [normalizeTeamName("Espanha"), "es"],
  [normalizeTeamName("Argentina"), "ar"],
  [normalizeTeamName("Inglaterra"), "gb"],
  [normalizeTeamName("Portugal"), "pt"],
  [normalizeTeamName("Brasil"), "br"],
  [normalizeTeamName("Holanda"), "nl"],
  [normalizeTeamName("Marrocos"), "ma"],
  [normalizeTeamName("Bélgica"), "be"],
  [normalizeTeamName("Alemanha"), "de"],
  [normalizeTeamName("Croácia"), "hr"],
  [normalizeTeamName("Colômbia"), "co"],
  [normalizeTeamName("Senegal"), "sn"],
  [normalizeTeamName("México"), "mx"],
  [normalizeTeamName("Estados Unidos"), "us"],
  [normalizeTeamName("Uruguai"), "uy"],
  [normalizeTeamName("Japão"), "jp"],
  [normalizeTeamName("Suíça"), "ch"],
  [normalizeTeamName("Irã"), "ir"],
  [normalizeTeamName("Turquia"), "tr"],
  [normalizeTeamName("Equador"), "ec"],
  [normalizeTeamName("Áustria"), "at"],
  [normalizeTeamName("República da Coreia"), "kr"],
  [normalizeTeamName("Austrália"), "au"],
  [normalizeTeamName("Argélia"), "dz"],
  [normalizeTeamName("Egito"), "eg"],
  [normalizeTeamName("Canadá"), "ca"],
  [normalizeTeamName("Noruega"), "no"],
  [normalizeTeamName("Panamá"), "pa"],
  [normalizeTeamName("Costa do Marfim"), "ci"],
  [normalizeTeamName("Suécia"), "se"],
  [normalizeTeamName("Paraguai"), "py"],
  [normalizeTeamName("República Tcheca"), "cz"],
  [normalizeTeamName("Escócia"), "gb"],
  [normalizeTeamName("Tunísia"), "tn"],
  [normalizeTeamName("Rep. Democrática do Congo"), "cd"],
  [normalizeTeamName("Uzbequistão"), "uz"],
  [normalizeTeamName("Catar"), "qa"],
  [normalizeTeamName("Iraque"), "iq"],
  [normalizeTeamName("África do Sul"), "za"],
  [normalizeTeamName("Arábia Saudita"), "sa"],
  [normalizeTeamName("Jordânia"), "jo"],
  [normalizeTeamName("Bósnia e Herzegovina"), "ba"],
  [normalizeTeamName("Cabo Verde"), "cv"],
  [normalizeTeamName("Gana"), "gh"],
  [normalizeTeamName("Curaçau"), "cw"],
  [normalizeTeamName("Haiti"), "ht"],
  [normalizeTeamName("Nova Zelândia"), "nz"],
]);

const teamFlagAliases = new Map<string, string>([
  ["republica da coreia", normalizeTeamName("República da Coreia")],
  ["republica tcheca", normalizeTeamName("República Tcheca")],
  ["rep. democratica do congo", normalizeTeamName("Rep. Democrática do Congo")],
  ["bosnia e herzegovina", normalizeTeamName("Bósnia e Herzegovina")],
  ["curacau", normalizeTeamName("Curaçau")],
]);

function getTeamFlagCode(team: string) {
  const normalized = normalizeTeamName(team);
  const aliased = teamFlagAliases.get(normalized) ?? normalized;
  return teamFlagByNormalizedName.get(aliased) ?? null;
}

function TeamLabel({ name }: { name: string }) {
  const flagCode = getTeamFlagCode(name);

  return (
    <span className="team-label" title={name}>
      {flagCode ? (
        <img
          className="team-flag"
          src={`https://flagcdn.com/w20/${flagCode}.png`}
          srcSet={`https://flagcdn.com/w40/${flagCode}.png 2x`}
          alt={`Bandeira de ${name}`}
          loading="lazy"
        />
      ) : (
        <span className="team-flag-placeholder" aria-hidden="true" />
      )}
      <span className="team-name-text">{name}</span>
    </span>
  );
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

function formatDateTime(value?: string | null) {
  if (!value) {
    return "—";
  }

  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function formatRoundLabel(roundKey: string) {
  if (roundKey.startsWith("GROUP_")) {
    return `Grupo ${roundKey.replace("GROUP_", "")}`;
  }

  const labels: Record<string, string> = {
    GROUP: "Fase de grupos",
    ROUND_OF_16: "Rodada de 16",
    QUARTER_FINAL: "Oitavas de Final",
    SEMI_FINAL: "Semifinal",
    THIRD_PLACE: "Disputa do 3o lugar",
    FINAL: "Final",
  };

  return labels[roundKey] ?? roundKey;
}

function formatBreakdownStage(match: ScoreBreakdownMatch): string {
  if (match.phase === "GROUP") {
    return match.groupName ? `Grupo ${match.groupName}` : "Fase de grupos";
  }

  if (match.gameNumber >= 73 && match.gameNumber <= 88) return "2a Fase (16-avos)";
  if (match.gameNumber >= 89 && match.gameNumber <= 96) return "Oitavas de final";
  if (match.gameNumber >= 97 && match.gameNumber <= 100) return "Quartas de final";
  if (match.gameNumber >= 101 && match.gameNumber <= 102) return "Semifinal";
  if (match.gameNumber === 103) return "Disputa do 3o lugar";
  if (match.gameNumber === 104) return "Final";

  return formatRoundLabel(match.phase);
}

function formatMatchDate(kickoffAt: string): string {
  return new Date(kickoffAt).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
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

function getTooltipText(match: ScoreBreakdownMatch): string {
  const guess = `${match.homeGuess}×${match.awayGuess}`;
  const result = `${match.homeScore}×${match.awayScore}`;
  const base = `Palpite: ${guess} — Resultado: ${result}`;
  if (match.points === 5) return `${base} — Placar exato!`;
  if (match.points === 2) return `${base} — Resultado correto, placar diferente`;
  return `${base} — Palpite errado`;
}

function ScoreBreakdownContent({ data, token }: { data: ScoreBreakdownResponse; token?: string }) {
  const [filterPhase, setFilterPhase] = useState<"" | "GROUP" | "KNOCKOUT">("");
  const [filterGroup, setFilterGroup] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [tooltipMatchId, setTooltipMatchId] = useState<number | null>(null);
  const [officialTeamsByGame, setOfficialTeamsByGame] = useState<Record<number, { homeTeam: string; awayTeam: string }>>({});

  useEffect(() => {
    if (tooltipMatchId === null) return;
    function handleOutsideClick() {
      setTooltipMatchId(null);
    }
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, [tooltipMatchId]);

  useEffect(() => {
    if (!token || !data.matches.some((match) => match.phase !== "GROUP")) {
      setOfficialTeamsByGame({});
      return;
    }

    let cancelled = false;

    api(token)
      .get("/matches/official-simulation")
      .then((response) => {
        if (cancelled) return;
        const simulation = response.data as SimulationResponse;
        const rows = [simulation.knockout.firstPhase, ...simulation.knockout.secondPhase]
          .flatMap((round) => round.matches);
        const byGame: Record<number, { homeTeam: string; awayTeam: string }> = {};
        for (const row of rows) {
          byGame[row.gameNumber] = { homeTeam: row.homeTeam, awayTeam: row.awayTeam };
        }
        setOfficialTeamsByGame(byGame);
      })
      .catch(() => {
        if (!cancelled) {
          setOfficialTeamsByGame({});
        }
      });

    return () => {
      cancelled = true;
    };
  }, [data.matches, token]);

  const availableGroups = useMemo(() => {
    const groups = data.matches
      .filter((m) => m.phase === "GROUP")
      .map((m) => m.groupName)
      .filter((g): g is string => g !== null);
    return Array.from(new Set(groups)).sort();
  }, [data.matches]);

  const filteredMatches = useMemo(() => {
    return data.matches.filter((match) => {
      if (filterPhase === "GROUP" && match.phase !== "GROUP") return false;
      if (filterPhase === "KNOCKOUT" && match.phase === "GROUP") return false;
      if (filterPhase === "GROUP" && filterGroup && match.groupName !== filterGroup) return false;
      if (filterDateFrom) {
        const kickoff = new Date(match.kickoffAt);
        const from = new Date(`${filterDateFrom}T00:00:00`);
        if (kickoff < from) return false;
      }
      if (filterDateTo) {
        const kickoff = new Date(match.kickoffAt);
        const to = new Date(`${filterDateTo}T23:59:59`);
        if (kickoff > to) return false;
      }
      return true;
    });
  }, [data.matches, filterPhase, filterGroup, filterDateFrom, filterDateTo]);

  const hasFilters = filterPhase !== "" || filterGroup !== "" || filterDateFrom !== "" || filterDateTo !== "";

  function clearFilters() {
    setFilterPhase("");
    setFilterGroup("");
    setFilterDateFrom("");
    setFilterDateTo("");
  }

  return (
    <div className="score-breakdown">
      <div className="score-breakdown-summary">
        <div className="score-summary-card">
          <span>Total</span>
          <strong>{data.user.totalPoints} pts</strong>
        </div>
        <div className="score-summary-card">
          <span>Placares exatos</span>
          <strong>{data.user.exactHits}</strong>
        </div>
        <div className="score-summary-card">
          <span>Acertos de resultado</span>
          <strong>{data.user.outcomeHits}</strong>
        </div>
      </div>

      <div className="score-rules-box">
        <span className="score-rule score-rule-5">⭐ 5 pts — placar exato</span>
        <span className="score-rule score-rule-2">✓ 2 pts — resultado correto</span>
        <span className="score-rule score-rule-0">✗ 0 pts — errou</span>
      </div>

      <div className="score-breakdown-matches">
        <div className="filter-bar">
          <label className="filter-item">
            <span>Fase</span>
            <select
              value={filterPhase}
              onChange={(e) => {
                setFilterPhase(e.target.value as "" | "GROUP" | "KNOCKOUT");
                setFilterGroup("");
              }}
            >
              <option value="">Todas</option>
              <option value="GROUP">1ª Fase (Grupos)</option>
              <option value="KNOCKOUT">2ª Fase (Mata-mata)</option>
            </select>
          </label>

          {filterPhase === "GROUP" && (
            <label className="filter-item">
              <span>Grupo</span>
              <select value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)}>
                <option value="">Todos</option>
                {availableGroups.map((g) => (
                  <option key={g} value={g}>Grupo {g}</option>
                ))}
              </select>
            </label>
          )}

          <label className="filter-item">
            <span>De</span>
            <input type="date" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} />
          </label>

          <label className="filter-item">
            <span>Até</span>
            <input type="date" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} />
          </label>

          {hasFilters && (
            <button type="button" className="btn-clear-filters" onClick={clearFilters}>
              Limpar
            </button>
          )}
        </div>

        <div className="score-matches-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Fase</th>
                <th>Confronto</th>
                <th>Palpite</th>
                <th>Resultado</th>
                <th>Pontos</th>
              </tr>
            </thead>
            <tbody>
              {filteredMatches.length === 0 && (
                <tr>
                  <td colSpan={6} className="td-empty">Nenhum jogo encontrado com esses filtros</td>
                </tr>
              )}
              {filteredMatches.map((match) => (
                <tr key={`${data.user.userId}-${match.matchId}`}>
                  <td className="td-date">{formatMatchDate(match.kickoffAt)}</td>
                  <td>{formatBreakdownStage(match)}</td>
                  <td className="td-matchup"><TeamLabel name={officialTeamsByGame[match.gameNumber]?.homeTeam ?? match.homeTeam} /> <span className="vs-sep">×</span> <TeamLabel name={officialTeamsByGame[match.gameNumber]?.awayTeam ?? match.awayTeam} /></td>
                  <td>{match.homeGuess} x {match.awayGuess}</td>
                  <td>{match.homeScore} x {match.awayScore}</td>
                  <td className="td-points">
                    <button
                      type="button"
                      className={`points-pill points-pill-${match.points}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setTooltipMatchId(tooltipMatchId === match.matchId ? null : match.matchId);
                      }}
                      aria-label="Ver detalhes da pontuação"
                    >
                      {match.points} pts
                    </button>
                    {tooltipMatchId === match.matchId && (
                      <div className="score-tooltip" role="tooltip">
                        {getTooltipText(match)}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ScoreBreakdownModal({
  data,
  loading,
  error,
  token,
  onClose,
}: {
  data: ScoreBreakdownResponse | null;
  loading: boolean;
  error: string;
  token?: string;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="modal-card" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div>
            <h2>Detalhamento da pontuacao</h2>
            {data && <p className="section-copy modal-copy">{data.user.name}</p>}
          </div>
          <button className="toast-close" onClick={onClose} aria-label="Fechar detalhamento">✕</button>
        </div>

        {loading && <div className="message">Carregando detalhamento...</div>}
        {!loading && error && <div className="error">{error}</div>}
        {!loading && !error && data && <ScoreBreakdownContent data={data} token={token} />}
      </div>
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

// ─── Bracket visual constants ────────────────────────────────────────────────
const BW = 162;   // card width
const BH = 76;   // card height (2 × 38px slots)
const BGAP = 36;  // horizontal gap between stages
const BSLOT = BH + 20; // vertical slot per match (card + spacing)
const BPTOP = 40; // padding-top (label area)

function bCenterY(roundIndex: number, matchIndex: number): number {
  return BPTOP + Math.pow(2, roundIndex) * (matchIndex + 0.5) * BSLOT;
}

// Bracket espelhado: esquerda (L→R) + direita (R→L) + final no centro
function BracketVisual({ rounds }: { rounds: SimulationBracketSection[] }) {
  if (rounds.length === 0) return null;

  // Rodadas com >= 2 partidas ficam nas laterais; rodadas com 1 ficam no centro
  const sideRounds = rounds.filter((r) => r.matches.length >= 2);
  const centerRounds = rounds.filter((r) => r.matches.length < 2);

  const leftRounds  = sideRounds.map((r) => ({ label: r.label, matches: r.matches.slice(0, Math.ceil(r.matches.length / 2)) }));
  const rightRounds = sideRounds.map((r) => ({ label: r.label, matches: r.matches.slice(Math.ceil(r.matches.length / 2)) }));

  const numSide = leftRounds.length;     // colunas por lado
  const numCenter = Math.max(centerRounds.length, 1);
  const totalCols = 2 * numSide + numCenter;

  const firstCount = leftRounds[0]?.matches.length ?? 1; // partidas na coluna mais externa (ex: 8)
  const totalH = BPTOP + firstCount * BSLOT + 20;
  const totalW = totalCols * (BW + BGAP) - BGAP;

  function colX(col: number) { return col * (BW + BGAP); }

  // Centro Y do bracket — alinhado com a semifi nal (último round lateral, match 0)
  const centerY = BPTOP + (firstCount / 2) * BSLOT;

  const paths: string[] = [];

  // ── Conectores lado esquerdo (cada round conecta ao próximo internamente)
  for (let r = 0; r < numSide - 1; r++) {
    for (let m = 0; m < leftRounds[r].matches.length; m++) {
      const x1 = colX(r) + BW;
      const y1 = bCenterY(r, m);
      const mx = x1 + BGAP / 2;
      const x2 = colX(r + 1);
      const y2 = bCenterY(r + 1, Math.floor(m / 2));
      paths.push(`M ${x1} ${y1} H ${mx} V ${y2} H ${x2}`);
    }
  }
  // Semi esquerda → final
  if (numSide > 0) {
    const x1 = colX(numSide - 1) + BW;
    const y1 = bCenterY(numSide - 1, 0);
    const mx = x1 + BGAP / 2;
    paths.push(`M ${x1} ${y1} H ${mx} V ${centerY} H ${colX(numSide)}`);
  }

  // ── Conectores lado direito (espelho: conectam indo para dentro/esquerda)
  for (let r = 0; r < numSide - 1; r++) {
    const col  = totalCols - 1 - r;
    const colNext = totalCols - 2 - r;
    for (let m = 0; m < rightRounds[r].matches.length; m++) {
      const x1 = colX(col);
      const y1 = bCenterY(r, m);
      const mx = x1 - BGAP / 2;
      const x2 = colX(colNext) + BW;
      const y2 = bCenterY(r + 1, Math.floor(m / 2));
      paths.push(`M ${x1} ${y1} H ${mx} V ${y2} H ${x2}`);
    }
  }
  // Semi direita → final
  if (numSide > 0) {
    const col = totalCols - numSide;
    const x1 = colX(col);
    const y1 = bCenterY(numSide - 1, 0);
    const mx = x1 - BGAP / 2;
    paths.push(`M ${x1} ${y1} H ${mx} V ${centerY} H ${colX(numSide) + BW}`);
  }

  return (
    <div className="knockout-visual-wrap">
      <div style={{ position: "relative", width: totalW, height: totalH }}>
        {/* SVG: linhas conectoras */}
        <svg style={{ position: "absolute", inset: 0, width: totalW, height: totalH, pointerEvents: "none", overflow: "visible" }}>
          {paths.map((d, i) => (
            <path key={i} d={d} stroke="rgba(8,52,32,0.3)" strokeWidth="2" fill="none" strokeLinecap="square" />
          ))}
        </svg>

        {/* Labels — esquerda */}
        {leftRounds.map((round, ri) => (
          <div key={`ll-${ri}`} className="bracket-stage-label" style={{ position: "absolute", left: colX(ri), top: 0, width: BW }}>{round.label}</div>
        ))}
        {/* Labels — direita */}
        {rightRounds.map((round, ri) => (
          <div key={`rl-${ri}`} className="bracket-stage-label" style={{ position: "absolute", left: colX(totalCols - 1 - ri), top: 0, width: BW }}>{round.label}</div>
        ))}
        {/* Labels — centro */}
        {centerRounds.map((round, ri) => (
          <div key={`cl-${ri}`} className="bracket-stage-label" style={{ position: "absolute", left: colX(numSide + ri), top: 0, width: BW }}>{round.label}</div>
        ))}

        {/* Cards — esquerda */}
        {leftRounds.map((round, ri) =>
          round.matches.map((match, mi) => (
            <div key={`l-${ri}-${mi}`} className="bracket-match-container" style={{ position: "absolute", left: colX(ri), top: bCenterY(ri, mi) - BH / 2, width: BW }}>
              <div className="bracket-team"><TeamLabel name={match.homeTeam} /></div>
              <div className="bracket-divider" />
              <div className="bracket-team"><TeamLabel name={match.awayTeam} /></div>
            </div>
          ))
        )}
        {/* Cards — direita */}
        {rightRounds.map((round, ri) =>
          round.matches.map((match, mi) => (
            <div key={`r-${ri}-${mi}`} className="bracket-match-container" style={{ position: "absolute", left: colX(totalCols - 1 - ri), top: bCenterY(ri, mi) - BH / 2, width: BW }}>
              <div className="bracket-team"><TeamLabel name={match.homeTeam} /></div>
              <div className="bracket-divider" />
              <div className="bracket-team"><TeamLabel name={match.awayTeam} /></div>
            </div>
          ))
        )}
        {/* Cards — centro (final, 3° lugar) */}
        {centerRounds.map((round, ri) =>
          round.matches.map((match, mi) => (
            <div key={`c-${ri}-${mi}`} className="bracket-match-container bracket-match-final" style={{ position: "absolute", left: colX(numSide + ri), top: centerY - BH / 2, width: BW }}>
              <div className="bracket-team"><TeamLabel name={match.homeTeam} /></div>
              <div className="bracket-divider" />
              <div className="bracket-team"><TeamLabel name={match.awayTeam} /></div>
            </div>
          ))
        )}
      </div>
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
  const [showGroupTables, setShowGroupTables] = useState(true);
  const [knockoutViewMode, setKnockoutViewMode] = useState<KnockoutViewMode>("LIST");
  const [isBracketFullscreen, setIsBracketFullscreen] = useState(false);
  const bracketFullscreenRef = useRef<HTMLDivElement | null>(null);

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
        .post("/matches/simulation", { predictions: buildSimulationPredictionPayload(matches, values) })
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
    setValues((current) => {
      const next = {
        ...(current[matchId] ?? { homeGuess: "", awayGuess: "", winnerPick: "" }),
        [field]: value,
      };

      const hasBoth = next.homeGuess !== "" && next.awayGuess !== "";
      if (hasBoth && Number(next.homeGuess) !== Number(next.awayGuess)) {
        next.winnerPick = "";
      }

      return {
        ...current,
        [matchId]: next,
      };
    });
  }

  function updateWinnerPick(matchId: number, value: "HOME" | "AWAY" | "") {
    setValues((current) => ({
      ...current,
      [matchId]: {
        ...(current[matchId] ?? { homeGuess: "", awayGuess: "", winnerPick: "" }),
        winnerPick: value,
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

  const visualBracketColumns = useMemo(() => {
    if (!simulation) return { bracketRounds: [] };
    // Ordena por número de partidas desc para garantir 16→8→4→2→1 (preserva ambas as rodadas com 1 partida)
    const allRounds = [simulation.knockout.firstPhase, ...simulation.knockout.secondPhase];
    return { bracketRounds: [...allRounds].sort((a, b) => b.matches.length - a.matches.length) };
  }, [simulation]);

  useEffect(() => {
    const syncFullscreenState = () => {
      const bracketEl = bracketFullscreenRef.current;
      const fullscreenEl = document.fullscreenElement;
      setIsBracketFullscreen(Boolean(bracketEl && fullscreenEl && (fullscreenEl === bracketEl || bracketEl.contains(fullscreenEl))));
    };

    document.addEventListener("fullscreenchange", syncFullscreenState);
    syncFullscreenState();

    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreenState);
    };
  }, []);

  async function toggleBracketFullscreen() {
    const bracketEl = bracketFullscreenRef.current;
    if (!bracketEl) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }

      await bracketEl.requestFullscreen();
    } catch {
      setToast({ kind: "error", title: "Tela cheia indisponivel", message: "Nao foi possivel ativar a visualizacao em tela cheia neste navegador." });
    }
  }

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

      {activeTab === "FIRST_PHASE" && (
        <div className="toolbar simulation-tools">
          <button onClick={() => setShowGroupTables((current) => !current)}>
            {showGroupTables ? "Ocultar tabelas da fase de grupos" : "Exibir tabelas da fase de grupos"}
          </button>
        </div>
      )}

      {activeTab === "SECOND_PHASE" && (
        <div className="simulation-tabs simulation-tools" role="tablist" aria-label="Modo de visualizacao do mata-mata">
          <button
            className={`phase-tab ${knockoutViewMode === "LIST" ? "phase-tab-active" : ""}`}
            onClick={() => setKnockoutViewMode("LIST")}
            role="tab"
            aria-selected={knockoutViewMode === "LIST"}
          >
            Lista
          </button>
          <button
            className={`phase-tab ${knockoutViewMode === "VISUAL" ? "phase-tab-active" : ""}`}
            onClick={() => setKnockoutViewMode("VISUAL")}
            role="tab"
            aria-selected={knockoutViewMode === "VISUAL"}
          >
            Chave visual
          </button>
        </div>
      )}

      <section className={`simulation-grid ${activeTab === "FIRST_PHASE" && !showGroupTables ? "simulation-grid-focus" : ""}`}>
        {activeTab === "FIRST_PHASE" ? (
          <>
            <div className="card">
              <h3>Confrontos da fase de grupos</h3>
              {groupedMatches.map(([groupName, items]) => (
                <div className="group-block" key={groupName}>
                  <h4>Grupo {groupName}</h4>
                  {items.map((match) => (
                    <div
                      className={`prediction-row simulation-group-row ${showGroupTables ? "simulation-group-row-compact" : "simulation-group-row-expanded"}`}
                      key={match.id}
                    >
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
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {showGroupTables && (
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
            )}
          </>
        ) : (
          <>
            {knockoutViewMode === "LIST" && (
              <div className="card">
                <div className="knockout-prediction-list">
                  <h3>Palpites da 2a fase (jogos 73-104)</h3>
                  {visibleKnockoutMatches.length > 0 ? (
                    visibleKnockoutMatches.map((match) => {
                      const display = displayByGame.get(match.order);
                      const homeTeam = display?.homeTeam ?? match.homeTeam;
                      const awayTeam = display?.awayTeam ?? match.awayTeam;
                      const current = values[match.id];
                      const hasBothScores = current?.homeGuess !== "" && current?.awayGuess !== "";
                      const isTie = hasBothScores && Number(current.homeGuess) === Number(current.awayGuess);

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
                            value={current?.awayGuess ?? ""}
                            onChange={(e) => updateField(match.id, "awayGuess", e.target.value)}
                          />
                          <span className="pred-team pred-away">{awayTeam}</span>
                          {isTie && (
                            <select
                              className="tie-break-select"
                              value={current?.winnerPick ?? ""}
                              onChange={(e) => updateWinnerPick(match.id, e.target.value as "HOME" | "AWAY" | "")}
                            >
                              <option value="">Quem avanca?</option>
                              <option value="HOME">{homeTeam}</option>
                              <option value="AWAY">{awayTeam}</option>
                            </select>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="message">Nenhum jogo desta fase disponivel no cadastro de partidas.</div>
                  )}
                </div>
              </div>
            )}

            {knockoutViewMode === "LIST" && (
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
                                <strong>
                                  <TeamLabel name={match.homeTeam} />
                                  <span className="team-vs">x</span>
                                  <TeamLabel name={match.awayTeam} />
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
            )}
          </>
        )}
      </section>

      {/* Bracket visual — fora do section-grid para ter largura total */}
      {activeTab === "SECOND_PHASE" && knockoutViewMode === "VISUAL" && (
        <div ref={bracketFullscreenRef} className={`card card-bracket-visual ${isBracketFullscreen ? "card-bracket-fullscreen" : ""}`}>
          <div className="bracket-visual-header">
            <h3>Chaveamento completo do mata-mata</h3>
            <button type="button" onClick={toggleBracketFullscreen}>
              {isBracketFullscreen ? "Sair da tela cheia" : "Tela cheia"}
            </button>
          </div>
          {simulation ? (
            <BracketVisual rounds={visualBracketColumns.bracketRounds} />
          ) : (
            <div className="message">
              {blankMatches.length > 0
                ? "Complete todos os palpites da fase de grupos para visualizar o chaveamento."
                : "Aguardando simulacao..."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ProfilePage({ token, user }: { token: string; user: User }) {
  const [activeProfileSection, setActiveProfileSection] = useState<"RESET" | "SCORE">("RESET");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [scoreDetails, setScoreDetails] = useState<ScoreBreakdownResponse | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(true);
  const [detailsError, setDetailsError] = useState("");

  useEffect(() => {
    setIsLoadingDetails(true);
    setDetailsError("");

    api(token)
      .get(`/ranking/${user.id}/details`)
      .then((response) => setScoreDetails(response.data as ScoreBreakdownResponse))
      .catch((loadError) => setDetailsError(getApiErrorMessage(loadError, "Nao foi possivel carregar seu detalhamento de pontos.")))
      .finally(() => setIsLoadingDetails(false));
  }, [token, user.id]);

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
    <div className="page">
      <section className="card profile-card">
        <h2>Minha conta</h2>
        <div className="profile-menu-tabs" role="tablist" aria-label="Opcoes da minha conta">
          <button
            type="button"
            role="tab"
            aria-selected={activeProfileSection === "RESET"}
            className={activeProfileSection === "RESET" ? "is-active" : ""}
            onClick={() => setActiveProfileSection("RESET")}
          >
            Reset senha
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeProfileSection === "SCORE"}
            className={activeProfileSection === "SCORE" ? "is-active" : ""}
            onClick={() => setActiveProfileSection("SCORE")}
          >
            Minha pontuacao
          </button>
        </div>

        {activeProfileSection === "RESET" && (
          <div className="profile-section-pane">
            <p className="section-copy">Altere sua senha abaixo.</p>
            <form onSubmit={handleChangePassword} className="grid-form profile-reset-form">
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
          </div>
        )}

        {activeProfileSection === "SCORE" && (
          <div className="profile-section-pane">
            <h3>Minha pontuacao</h3>
            {isLoadingDetails && <div className="message">Carregando detalhamento...</div>}
            {!isLoadingDetails && detailsError && <div className="error">{detailsError}</div>}
            {!isLoadingDetails && !detailsError && scoreDetails && <ScoreBreakdownContent data={scoreDetails} token={token} />}
          </div>
        )}
      </section>
    </div>
  );
}

function RankingPage({ token }: { token: string }) {
  const [rows, setRows] = useState<RankingRow[]>([]);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedDetails, setSelectedDetails] = useState<ScoreBreakdownResponse | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  useEffect(() => {
    api(token)
      .get("/ranking")
      .then((response) => {
        const data = response.data as RankingResponse;
        setRows(data.ranking);
        setLastUpdatedAt(data.lastUpdatedAt);
      })
      .catch(() => {
        setRows([]);
        setLastUpdatedAt(null);
      });
  }, [token]);

  useEffect(() => {
    if (!selectedUserId) {
      return;
    }

    setIsLoadingDetails(true);
    setDetailsError("");
    setSelectedDetails(null);

    api(token)
      .get(`/ranking/${selectedUserId}/details`)
      .then((response) => setSelectedDetails(response.data as ScoreBreakdownResponse))
      .catch((error) => setDetailsError(getApiErrorMessage(error, "Nao foi possivel carregar o detalhamento deste usuario.")))
      .finally(() => setIsLoadingDetails(false));
  }, [selectedUserId, token]);

  return (
    <section className="card page">
      <h2>Ranking</h2>
      <p className="section-copy">Ultima atualizacao em: {formatDateTime(lastUpdatedAt)}</p>
      <div className="table-wrap">
        <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Jogador</th>
            <th>Pontos</th>
            <th>Placares exatos</th>
            <th>Acerto resultado</th>
            <th>Detalhes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.userId}>
              <td>{row.rank}</td>
              <td>{row.name}</td>
              <td>{row.totalPoints}</td>
              <td>{row.exactHits}</td>
              <td>{row.outcomeHits}</td>
              <td>
                <button type="button" onClick={() => setSelectedUserId(row.userId)}>Ver detalhes</button>
              </td>
            </tr>
          ))}
        </tbody>
        </table>
      </div>
      {selectedUserId && (
        <ScoreBreakdownModal
          data={selectedDetails}
          loading={isLoadingDetails}
          error={detailsError}
          token={token}
          onClose={() => {
            setSelectedUserId(null);
            setSelectedDetails(null);
            setDetailsError("");
          }}
        />
      )}
    </section>
  );
}

function AdminResultsPage({ token, user }: { token: string; user: User }) {
  const [matches, setMatches] = useState<Match[]>([]);
  const [officialSimulation, setOfficialSimulation] = useState<SimulationResponse | null>(null);
  const [activeTab, setActiveTab] = useState<SimulationTab>("FIRST_PHASE");
  const [drafts, setDrafts] = useState<Record<number, {
    home: string;
    away: string;
    homeYellow: string;
    awayYellow: string;
    homeRed: string;
    awayRed: string;
  }>>({});
  const savedDraftsRef = useRef<Record<number, {
    home: string;
    away: string;
    homeYellow: string;
    awayYellow: string;
    homeRed: string;
    awayRed: string;
  }>>({});
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState<ToastData | null>(null);

  function toDraft(match: Match) {
    return {
      home: match.homeScore === null ? "" : String(match.homeScore),
      away: match.awayScore === null ? "" : String(match.awayScore),
      homeYellow: match.homeYellowCards === null ? "" : String(match.homeYellowCards),
      awayYellow: match.awayYellowCards === null ? "" : String(match.awayYellowCards),
      homeRed: match.homeRedCards === null ? "" : String(match.homeRedCards),
      awayRed: match.awayRedCards === null ? "" : String(match.awayRedCards),
    };
  }

  async function refreshOfficialSimulation() {
    const response = await api(token).get("/matches/official-simulation");
    setOfficialSimulation(response.data as SimulationResponse);
  }

  useEffect(() => {
    Promise.all([
      api(token).get("/matches"),
      api(token).get("/matches/official-simulation"),
    ])
      .then(([matchesResponse, simulationResponse]) => {
        const matchRows = matchesResponse.data.matches as Match[];
        const nextDrafts = Object.fromEntries(matchRows.map((match) => [match.id, toDraft(match)]));

        setMatches(matchRows);
        setDrafts(nextDrafts);
        savedDraftsRef.current = nextDrafts;
        setOfficialSimulation(simulationResponse.data as SimulationResponse);
      })
      .catch(() => {
        setMatches([]);
        setOfficialSimulation(null);
      });
  }, [token]);

  const visibleMatches = useMemo(() => {
    if (activeTab === "FIRST_PHASE") {
      return matches.filter((match) => match.phase === "GROUP");
    }
    return matches.filter((match) => match.phase !== "GROUP");
  }, [activeTab, matches]);

  const officialKnockoutTeamsByOrder = useMemo(() => {
    const map = new Map<number, { homeTeam: string; awayTeam: string }>();
    if (!officialSimulation) {
      return map;
    }

    const allRounds = [officialSimulation.knockout.firstPhase, ...officialSimulation.knockout.secondPhase];
    for (const round of allRounds) {
      for (const match of round.matches) {
        map.set(match.gameNumber, {
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
        });
      }
    }

    return map;
  }, [officialSimulation]);

  const isFirstPhaseCompleted = useMemo(
    () => matches.filter((match) => match.phase === "GROUP").every((match) => match.homeScore !== null && match.awayScore !== null),
    [matches],
  );

  const isSecondPhaseLocked = activeTab === "SECOND_PHASE" && !isFirstPhaseCompleted;

  async function saveResult(
    matchId: number,
    draft: {
      home: string;
      away: string;
      homeYellow: string;
      awayYellow: string;
      homeRed: string;
      awayRed: string;
    },
    options?: { refreshSimulation?: boolean; showSuccessToast?: boolean; showErrorToast?: boolean },
  ) {
    const parseOptionalNumber = (value: string) => (value.trim() === "" ? null : Number(value));
    const targetMatch = matches.find((match) => match.id === matchId);
    if (targetMatch?.phase !== "GROUP" && !isFirstPhaseCompleted) {
      const lockMessage = "A 2a fase so pode receber resultados depois que todos os jogos da 1a fase estiverem finalizados.";
      setMessage(lockMessage);
      setToast({ kind: "error", title: "Nao foi possivel salvar", message: lockMessage });
      return false;
    }

    if (draft.home.trim() === "" || draft.away.trim() === "") {
      const validationMessage = "Preencha gols de casa e visitante antes de salvar.";
      setMessage(validationMessage);
      setToast({ kind: "error", title: "Dados incompletos", message: validationMessage });
      return false;
    }

    const payload = {
      homeScore: Number(draft.home),
      awayScore: Number(draft.away),
      homeYellowCards: parseOptionalNumber(draft.homeYellow),
      awayYellowCards: parseOptionalNumber(draft.awayYellow),
      homeRedCards: parseOptionalNumber(draft.homeRed),
      awayRedCards: parseOptionalNumber(draft.awayRed),
    };

    try {
      const response = await api(token).put(`/matches/${matchId}/result`, payload);
      const savedMatch = response.data.match as Match;
      setMatches((current) => current.map((match) => (match.id === matchId ? savedMatch : match)));
      savedDraftsRef.current = {
        ...savedDraftsRef.current,
        [matchId]: draft,
      };
      if (options?.refreshSimulation ?? true) {
        await refreshOfficialSimulation();
      }
      const successMessage = `${targetMatch?.homeTeam ?? "Time da casa"} x ${targetMatch?.awayTeam ?? "Time visitante"}`;
      setMessage("Resultado salvo com sucesso.");
      if (options?.showSuccessToast ?? true) {
        setToast({ kind: "success", title: "Resultado salvo", message: successMessage });
      }
      return true;
    } catch (error) {
      console.error("Erro ao salvar resultado:", error);
      const errorMessage = getApiErrorMessage(error, "Nao foi possivel salvar o resultado.");
      setMessage(errorMessage);
      if (options?.showErrorToast ?? true) {
        setToast({ kind: "error", title: "Falha ao salvar", message: errorMessage });
      }
      return false;
    }
  }

  async function saveAllVisibleResults() {
    if (isSecondPhaseLocked) {
      const lockMessage = "A 2a fase so pode receber resultados depois que todos os jogos da 1a fase estiverem finalizados.";
      setMessage(lockMessage);
      setToast({ kind: "error", title: "2a fase bloqueada", message: lockMessage });
      return;
    }

    const changedMatches = visibleMatches.filter((match) => {
      const current = drafts[match.id];
      const saved = savedDraftsRef.current[match.id];
      if (!current || !saved) {
        return false;
      }

      return (
        current.home !== saved.home ||
        current.away !== saved.away ||
        current.homeYellow !== saved.homeYellow ||
        current.awayYellow !== saved.awayYellow ||
        current.homeRed !== saved.homeRed ||
        current.awayRed !== saved.awayRed
      );
    });

    if (changedMatches.length === 0) {
      setMessage("Nenhuma alteracao pendente nesta aba.");
      setToast({ kind: "success", title: "Nada para salvar", message: "Nenhuma alteracao pendente nesta aba." });
      return;
    }

    const invalid = changedMatches.find((match) => {
      const draft = drafts[match.id];
      return !draft || draft.home.trim() === "" || draft.away.trim() === "";
    });

    if (invalid) {
      const validationMessage = "Existem linhas alteradas sem placar completo. Preencha gols de casa e visitante para salvar tudo.";
      setMessage(validationMessage);
      setToast({ kind: "error", title: "Dados incompletos", message: validationMessage });
      return;
    }

    try {
      const results = await Promise.all(
        changedMatches.map((match) =>
          saveResult(match.id, drafts[match.id]!, {
            refreshSimulation: false,
            showSuccessToast: false,
            showErrorToast: false,
          }),
        ),
      );
      const successCount = results.filter(Boolean).length;
      const failedCount = changedMatches.length - successCount;
      if (successCount === 0) {
        const allFailedMessage = "Nao foi possivel salvar os resultados desta aba.";
        setMessage(allFailedMessage);
        setToast({ kind: "error", title: "Falha no salvamento em lote", message: allFailedMessage });
        return;
      }

      await refreshOfficialSimulation();
      setMessage(`${successCount} resultado(s) salvo(s) com sucesso.`);
      if (failedCount > 0) {
        setToast({
          kind: "error",
          title: "Salvamento parcial",
          message: `${successCount} resultado(s) salvo(s) e ${failedCount} falha(s).`,
        });
      } else {
        setToast({
          kind: "success",
          title: "Salvamento concluido",
          message: `${successCount} resultado(s) salvo(s) com sucesso.`,
        });
      }
    } catch {
      console.error("Erro inesperado no salvamento em lote.");
      const batchErrorMessage = "Nao foi possivel salvar todos os resultados desta aba.";
      setMessage(batchErrorMessage);
      setToast({ kind: "error", title: "Falha no salvamento em lote", message: batchErrorMessage });
    }
  }

  if (user.role !== "ADMIN") {
    return <section className="card page">Apenas administradores podem acessar esta tela.</section>;
  }

  return (
    <section className="card page">
      {toast && <Toast data={toast} onClose={() => setToast(null)} />}
      <h2>Resultados reais (Admin)</h2>
      <p className="section-copy">Atualize os placares oficiais para recalcular a pontuacao do bolao.</p>
      <div className="simulation-tabs" role="tablist" aria-label="Fases dos resultados reais">
        <button
          className={`phase-tab ${activeTab === "FIRST_PHASE" ? "phase-tab-active" : ""}`}
          onClick={() => setActiveTab("FIRST_PHASE")}
          role="tab"
          aria-selected={activeTab === "FIRST_PHASE"}
        >
          1a Fase (Grupos)
        </button>
        <button
          className={`phase-tab ${activeTab === "SECOND_PHASE" ? "phase-tab-active" : ""}`}
          onClick={() => setActiveTab("SECOND_PHASE")}
          role="tab"
          aria-selected={activeTab === "SECOND_PHASE"}
        >
          2a Fase (Mata-mata)
        </button>
      </div>
      <p className="section-copy admin-results-hint">
        Referencia: o time a esquerda no confronto e o time da casa. O time a direita e o visitante.
      </p>
      {isSecondPhaseLocked && (
        <div className="message">
          A 2a fase esta bloqueada ate que todos os jogos da 1a fase tenham placar final salvo.
        </div>
      )}
      <div className="toolbar">
        <button onClick={saveAllVisibleResults} disabled={isSecondPhaseLocked}>Salvar tudo da aba</button>
      </div>
      <div className="admin-results-grid">
        <div className="match-row match-row-header" role="row" aria-label="Cabecalho de colunas dos resultados">
          <span>Partida (esquerda = casa)</span>
          <span>G casa</span>
          <span>G fora</span>
          <span className="results-col-label"><span className="card-chip card-chip-yellow" aria-hidden="true" />Am casa</span>
          <span className="results-col-label"><span className="card-chip card-chip-yellow" aria-hidden="true" />Am fora</span>
          <span className="results-col-label"><span className="card-chip card-chip-red" aria-hidden="true" />V casa</span>
          <span className="results-col-label"><span className="card-chip card-chip-red" aria-hidden="true" />V fora</span>
          <span>Acao</span>
        </div>
        {visibleMatches.map((match) => {
          const display = activeTab === "SECOND_PHASE" ? officialKnockoutTeamsByOrder.get(match.order) : undefined;
          return (
            <AdminResultRow
              key={match.id}
              match={match}
              draft={drafts[match.id]}
              onDraftChange={(nextDraft) =>
                setDrafts((current) => ({
                  ...current,
                  [match.id]: nextDraft,
                }))
              }
              displayHomeTeam={display?.homeTeam}
              displayAwayTeam={display?.awayTeam}
              disabled={isSecondPhaseLocked}
              onSave={() => saveResult(match.id, drafts[match.id] ?? toDraft(match))}
            />
          );
        })}
      </div>
      {message && <div className="message">{message}</div>}
    </section>
  );
}

function AdminResultRow({
  match,
  draft,
  onDraftChange,
  displayHomeTeam,
  displayAwayTeam,
  disabled,
  onSave,
}: {
  match: Match;
  draft?: {
    home: string;
    away: string;
    homeYellow: string;
    awayYellow: string;
    homeRed: string;
    awayRed: string;
  };
  onDraftChange: (nextDraft: {
    home: string;
    away: string;
    homeYellow: string;
    awayYellow: string;
    homeRed: string;
    awayRed: string;
  }) => void;
  displayHomeTeam?: string;
  displayAwayTeam?: string;
  disabled?: boolean;
  onSave: () => Promise<boolean | undefined>;
}) {
  const values = draft ?? {
    home: match.homeScore === null ? "" : String(match.homeScore),
    away: match.awayScore === null ? "" : String(match.awayScore),
    homeYellow: match.homeYellowCards === null ? "" : String(match.homeYellowCards),
    awayYellow: match.awayYellowCards === null ? "" : String(match.awayYellowCards),
    homeRed: match.homeRedCards === null ? "" : String(match.homeRedCards),
    awayRed: match.awayRedCards === null ? "" : String(match.awayRedCards),
  };

  return (
    <div className="match-row">
      <span className="match-row-teams">
        {displayHomeTeam ?? match.homeTeam} x {displayAwayTeam ?? match.awayTeam}
      </span>
      <input
        type="number"
        min={0}
        aria-label="Gols da casa"
        value={values.home}
        disabled={disabled}
        onChange={(e) => onDraftChange({ ...values, home: e.target.value })}
      />
      <input
        type="number"
        min={0}
        aria-label="Gols do visitante"
        value={values.away}
        disabled={disabled}
        onChange={(e) => onDraftChange({ ...values, away: e.target.value })}
      />
      <input
        type="number"
        min={0}
        aria-label="Cartoes amarelos da casa"
        value={values.homeYellow}
        disabled={disabled}
        onChange={(e) => onDraftChange({ ...values, homeYellow: e.target.value })}
        title="Cartoes amarelos (time da casa)"
      />
      <input
        type="number"
        min={0}
        aria-label="Cartoes amarelos do visitante"
        value={values.awayYellow}
        disabled={disabled}
        onChange={(e) => onDraftChange({ ...values, awayYellow: e.target.value })}
        title="Cartoes amarelos (time visitante)"
      />
      <input
        type="number"
        min={0}
        aria-label="Cartoes vermelhos da casa"
        value={values.homeRed}
        disabled={disabled}
        onChange={(e) => onDraftChange({ ...values, homeRed: e.target.value })}
        title="Cartoes vermelhos (time da casa)"
      />
      <input
        type="number"
        min={0}
        aria-label="Cartoes vermelhos do visitante"
        value={values.awayRed}
        disabled={disabled}
        onChange={(e) => onDraftChange({ ...values, awayRed: e.target.value })}
        title="Cartoes vermelhos (time visitante)"
      />
      <button onClick={onSave} disabled={disabled}>
        Salvar resultado
      </button>
    </div>
  );
}

function PrivateLayout({ token, user, onLogout }: { token: string; user: User; onLogout: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [menuOpen]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <strong className="brand-mark">Bolao Copa</strong>
          <span className="brand-tag">Palpites, placares e ranking em clima de Mundial</span>
        </div>

        <div className="account" ref={menuRef}>
          <span className="account-name">{user.name}</span>

          <button
            type="button"
            className="menu-toggle"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className="menu-bars" aria-hidden="true" />
            Menu
          </button>

          {menuOpen && (
            <nav className="menu-dropdown" role="menu" aria-label="Menu principal">
              <NavLink to="/palpites" onClick={() => setMenuOpen(false)} role="menuitem">
                Palpites
              </NavLink>
              <NavLink to="/simulacao-mata-mata" onClick={() => setMenuOpen(false)} role="menuitem">
                Simulacao
              </NavLink>
              <NavLink to="/ranking" onClick={() => setMenuOpen(false)} role="menuitem">
                Ranking
              </NavLink>
              {user.role === "ADMIN" && (
                <NavLink to="/admin/resultados" onClick={() => setMenuOpen(false)} role="menuitem">
                  Resultados
                </NavLink>
              )}
              <NavLink to="/minha-conta" onClick={() => setMenuOpen(false)} role="menuitem">
                Minha conta
              </NavLink>
              <button type="button" className="menu-logout" onClick={onLogout} role="menuitem">
                Sair
              </button>
            </nav>
          )}
        </div>
      </header>
      <Routes>
        <Route path="/palpites" element={<PredictionsPage token={token} />} />
        <Route path="/simulacao-mata-mata" element={<SimulationPage token={token} />} />
        <Route path="/ranking" element={<RankingPage token={token} />} />
        <Route path="/admin/resultados" element={<AdminResultsPage token={token} user={user} />} />
        <Route path="/minha-conta" element={<ProfilePage token={token} user={user} />} />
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
