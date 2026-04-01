import { useState, useRef, useMemo, useEffect } from "react"
import Lottie from "lottie-react"
import "./index.css"
import "./App.css"

// ─── Benchmarks ───────────────────────────────────────────────────────────────
const BENCHMARKS = {
  "E-commerce mode / textile":       { min: 0.9, median: 1.8, max: 4.0 },
  "E-commerce beauté / cosmétique":  { min: 1.2, median: 2.4, max: 5.5 },
  "E-commerce maison / déco":        { min: 0.8, median: 1.5, max: 3.5 },
  "E-commerce alimentaire":          { min: 1.5, median: 3.0, max: 6.0 },
  "E-commerce sport":                { min: 0.8, median: 1.6, max: 3.8 },
  "SaaS (inscription essai)":        { min: 2.0, median: 4.5, max: 10.0 },
  "Services B2B (formulaire)":       { min: 1.5, median: 3.2, max: 7.0 },
  "Formation (inscription)":         { min: 1.0, median: 2.5, max: 6.0 },
  "Retail généraliste":              { min: 1.0, median: 2.0, max: 4.5 },
  "Autre":                           { min: 0.8, median: 2.0, max: 5.0 },
}

const SECTEURS = Object.keys(BENCHMARKS)

// Multiplicateur de benchmark selon le type de conversion
const CONV_TYPE_MULT = { achat: 1.0, formulaire: 0.85, appel: 0.6, inscription: 0.9 }

const TYPES_CONV = [
  { id: "achat",       label: "Achat",      icon: "🛒" },
  { id: "formulaire",  label: "Formulaire", icon: "📝" },
  { id: "appel",       label: "Appel",      icon: "📞" },
  { id: "inscription", label: "Inscription", icon: "✉️" },
]

// ─── Tooltip ──────────────────────────────────────────────────────────────────
function TooltipUI({ text }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="tooltip-wrapper">
      <button className="tooltip-trigger"
        onClick={() => setOpen(!open)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >?</button>
      {open && <span className="tooltip-box">{text}</span>}
    </span>
  )
}

// ─── NumInput ─────────────────────────────────────────────────────────────────
function NumInput({ label, hint, tooltip, suffix, placeholder, value, onChange, error }) {
  return (
    <div className="input-group">
      <label className="input-label">
        {label}
        {tooltip && <TooltipUI text={tooltip} />}
      </label>
      {hint && <span className="input-hint">{hint}</span>}
      <div className="input-with-suffix">
        <input type="number" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} min="0" />
        {suffix && <span className="input-suffix">{suffix}</span>}
      </div>
      {error && <span className="error-msg">{error}</span>}
    </div>
  )
}

// ─── LottieBtn ────────────────────────────────────────────────────────────────
function LottieBtn({ href, children }) {
  const lottieRef1 = useRef(null)
  const lottieRef2 = useRef(null)
  const [animData, setAnimData] = useState(null)
  useEffect(() => { fetch("/lottie-btn.json").then(r => r.json()).then(setAnimData).catch(() => {}) }, [])

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn--primary lottie-btn"
      onMouseEnter={() => { lottieRef1.current?.play(); lottieRef2.current?.play() }}
      onMouseLeave={() => { lottieRef1.current?.stop(); lottieRef2.current?.stop() }}
    >
      {animData && <Lottie lottieRef={lottieRef1} animationData={animData} autoplay={false} loop={false} style={{ width: 40, height: 40 }} />}
      <span>{children}</span>
      {animData && <Lottie lottieRef={lottieRef2} animationData={animData} autoplay={false} loop={false} style={{ width: 40, height: 40, transform: "scaleX(-1)" }} />}
    </a>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  // Étape 1
  const [secteur, setSecteur] = useState(SECTEURS[0])
  const [sessions, setSessions] = useState("")
  const [conversions, setConversions] = useState("")
  const [typeConv, setTypeConv] = useState("achat")
  // Étape 2 (débloquée après verdict)
  const [depenses, setDepenses] = useState("")
  const [panier, setPanier] = useState("")

  const benchmark = BENCHMARKS[secteur] || BENCHMARKS["Autre"]

  // Refs pour auto-scroll
  const step2Ref = useRef(null)
  const prevDiagnostic = useRef(null)

  // Validation étape 1
  const errSessions = sessions !== "" && Number(sessions) <= 0 ? "Renseigne le nombre de sessions." : null
  const errConversions = conversions !== "" && sessions !== "" && Number(conversions) > Number(sessions)
    ? "Impossible : plus de conversions que de sessions." : null
  const hasEtape1 = sessions && conversions && !errSessions && !errConversions && Number(sessions) > 0 && Number(conversions) >= 0

  // Validation étape 2
  const errDepenses = depenses !== "" && Number(depenses) <= 0 ? "Renseigne un montant de dépenses valide (> 0 €)." : null
  const errPanier = panier !== "" && Number(panier) <= 0 ? "Renseigne une valeur de conversion valide (> 0 €)." : null

  // Calculs étape 1
  const diagnostic = useMemo(() => {
    if (!hasEtape1) return null
    const s = Number(sessions)
    const c = Number(conversions)
    const adjustedMedian = benchmark.median * (CONV_TYPE_MULT[typeConv] ?? 1)
    const tauxRemontee = (c / s) * 100
    const ecart = (tauxRemontee - adjustedMedian) / adjustedMedian * 100

    let statut, cause
    if (ecart > 50) {
      statut = "sur-comptage"
      cause = ["Double balise GTM — la même conversion est déclenchée deux fois.", "Balise installée hors page de confirmation (ex: sur la page produit).", "Achat compté à chaque page vue post-achat au lieu d'une seule fois."]
    } else if (ecart < -30) {
      statut = "sous-comptage"
      cause = ["Consent Mode absent — les utilisateurs qui refusent les cookies ne sont pas trackés.", "Balise mal configurée — elle se déclenche sur une seule étape du tunnel.", "Événement mal déclenché — condition if/else incorrecte dans GTM."]
    } else {
      statut = "coherent"
      cause = []
    }

    const convEstimees = Math.round(s * adjustedMedian / 100)
    const convManquantes = convEstimees - c
    const convDoublons = c - convEstimees

    return { tauxRemontee, ecart, statut, cause, convEstimees, convManquantes, convDoublons, adjustedMedian }
  }, [sessions, conversions, benchmark, typeConv])

  // Calculs étape 2
  const impact = useMemo(() => {
    if (!diagnostic || !depenses || !panier || Number(depenses) <= 0 || Number(panier) <= 0) return null
    const d = Number(depenses)
    const p = Number(panier)
    const c = Number(conversions)
    const { convEstimees, statut } = diagnostic

    if (statut === "sur-comptage") {
      const vraiCPA = d / convEstimees
      const afficheCPA = d / c
      const vraiROAS = (convEstimees * p) / d
      return { type: "sur-comptage", vraiCPA, afficheCPA, vraiROAS, convEstimees }
    } else if (statut === "sous-comptage") {
      const nonTrackees = Math.max(0, convEstimees - c)
      const caNonMesure = nonTrackees * p
      const vraiROAS = (convEstimees * p) / d
      return { type: "sous-comptage", nonTrackees, caNonMesure, vraiROAS }
    }
    return null
  }, [diagnostic, depenses, panier, conversions])

  // Auto-scroll vers Step 2 quand le diagnostic apparaît
  useEffect(() => {
    if (diagnostic && !prevDiagnostic.current) {
      setTimeout(() => step2Ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 400)
    }
    prevDiagnostic.current = diagnostic
  }, [diagnostic])

  const formatEur = n => n?.toLocaleString("fr-FR", { maximumFractionDigits: 0 }) + " €"
  const showEtape2 = diagnostic !== null

  return (
    <div className="tool-wrapper">
      <div className="grain-overlay" />
      <div className="tool-container">

        {/* Header */}
        <header className="tool-header">
          <a href="https://lutie.webflow.io" target="_blank" rel="noopener noreferrer" className="tool-logo">
            <img src="https://cdn.prod.website-files.com/68b6be52d4cf251987cb0b82/68b7ba9e3b082f85f53e7e3e_lutie-logo.svg" alt="Lutie" height="32" />
          </a>
          <h1 className="tool-headline">Tes chiffres Google Ads — tu peux vraiment leur faire confiance&nbsp;?</h1>
          <p className="tool-subtitle">En 2 minutes, on détecte si ton tracking sous-compte ou sur-compte tes conversions — et ce que ça te coûte réellement.</p>
        </header>

        {/* Étape 1 */}
        <div className="card section-card">
          <div className="step-indicator">
            <div className="step step--active">1 Diagnostic</div>
            <div className={`step ${showEtape2 ? "step--active" : ""}`}>2 Impact financier</div>
          </div>

          <div className="section-label" style={{ marginTop: "var(--space-xl)" }}>Ton activité</div>

          <div className="grid-2">
            <div className="input-group">
              <label className="input-label">Ton secteur</label>
              <select value={secteur} onChange={e => setSecteur(e.target.value)}>
                {SECTEURS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Type de conversion principale</label>
              <div className="type-conv-grid">
                {TYPES_CONV.map(t => (
                  <button
                    key={t.id}
                    className={`type-conv-btn ${typeConv === t.id ? "type-conv-btn--active" : ""}`}
                    onClick={() => setTypeConv(t.id)}
                  >
                    <span>{t.icon}</span>
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid-2">
            <NumInput
              label="Sessions mensuelles"
              tooltip="Dans GA4 → Rapports → Vue d'ensemble → Sessions. C'est le nombre de visites ce mois."
              placeholder="Ex : 25 000"
              value={sessions}
              onChange={setSessions}
              error={errSessions}
            />
            <NumInput
              label="Conversions remontées (Google Ads)"
              tooltip="Dans Google Ads → Conversions → colonne 'Conv.' sur les 30 derniers jours."
              placeholder="Ex : 180"
              value={conversions}
              onChange={setConversions}
              error={errConversions}
            />
          </div>

          {/* Barre de comparaison */}
          {diagnostic && (
            <div className="compare-bar-wrapper">
              <div className="compare-bar-labels">
                <span>Ton taux : <strong>{diagnostic.tauxRemontee.toFixed(2)}%</strong></span>
                <span>Médiane secteur : <strong>{benchmark.median}%</strong></span>
              </div>
              <div className="compare-bar">
                <div className="compare-bar-track">
                  <div
                    className="compare-bar-fill"
                    style={{ width: `${Math.min(100, (diagnostic.tauxRemontee / (benchmark.max * 1.5)) * 100)}%` }}
                  />
                  <div
                    className="compare-bar-median"
                    style={{ left: `${Math.min(98, (benchmark.median / (benchmark.max * 1.5)) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="compare-bar-range">
                <span>Fourchette normale : {benchmark.min}% – {benchmark.max}%</span>
              </div>
            </div>
          )}

          {/* Verdict */}
          {diagnostic && (
            <div className={`verdict-block ${diagnostic.statut === "coherent" ? "verdict-block--ok" : "verdict-block--ko"}`}>
              <div className="verdict-icon">
                {diagnostic.statut === "coherent" ? "✅" : "⚠️"}
              </div>
              <div className="verdict-content">
                <div className="verdict-title">
                  {diagnostic.statut === "coherent" && "Tracking cohérent avec le benchmark secteur"}
                  {diagnostic.statut === "sur-comptage" && "Suspect : sur-comptage détecté"}
                  {diagnostic.statut === "sous-comptage" && "Suspect : sous-comptage détecté"}
                </div>
                <div className="verdict-sub">
                  {diagnostic.statut === "coherent" && `Ton taux de conversion (${diagnostic.tauxRemontee.toFixed(2)}%) est dans la fourchette normale pour ce secteur. Ça ne garantit pas l'absence d'erreur, mais aucune anomalie évidente n'est détectée.`}
                  {diagnostic.statut === "sur-comptage" && `Ton taux remontée (${diagnostic.tauxRemontee.toFixed(2)}%) dépasse de ${Math.round(diagnostic.ecart)}% la médiane du secteur (${benchmark.median}%). Tes ${Number(conversions).toLocaleString("fr-FR")} conversions semblent gonflées — tu devrais en avoir ~${diagnostic.convEstimees.toLocaleString("fr-FR")}.`}
                  {diagnostic.statut === "sous-comptage" && `Ton taux remontée (${diagnostic.tauxRemontee.toFixed(2)}%) est ${Math.round(Math.abs(diagnostic.ecart))}% sous la médiane du secteur (${benchmark.median}%). Tu devrais avoir ~${diagnostic.convEstimees.toLocaleString("fr-FR")} conversions — ${diagnostic.convManquantes.toLocaleString("fr-FR")} semblent non trackées.`}
                </div>
                {diagnostic.cause.length > 0 && (
                  <div className="cause-list">
                    <div className="cause-title">Causes probables :</div>
                    {diagnostic.cause.map((c, i) => <div key={i} className="cause-item">→ {c}</div>)}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Étape 2 */}
        {showEtape2 && (
          <div className="card section-card" ref={step2Ref}>
            <div className="section-label">Étape 2 — Impact financier</div>
            <p className="expand-intro">Chiffre l'impact réel de cette erreur de tracking en euros.</p>
            <div className="grid-2">
              <NumInput
                label="Dépenses Google Ads (€/mois)"
                placeholder="Ex : 8 000"
                value={depenses}
                onChange={setDepenses}
                suffix="€"
                error={errDepenses}
              />
              <NumInput
                label="Panier moyen / valeur d'une conversion (€)"
                tooltip="Valeur d'un achat moyen, ou d'un lead (ex : valeur estimée d'un formulaire = 500€)."
                placeholder="Ex : 95"
                value={panier}
                onChange={setPanier}
                suffix="€"
                error={errPanier}
              />
            </div>

            {impact && (
              <div className="impact-result">
                {impact.type === "sur-comptage" && (
                  <>
                    <div className="impact-headline">
                      Ton CPA affiché est de <span className="val-ok">{formatEur(impact.afficheCPA)}</span>.
                      Il est probablement de <span className="val-ko">{formatEur(impact.vraiCPA)}</span>.
                    </div>
                    <div className="impact-detail">
                      ROAS réel estimé : <strong>{impact.vraiROAS.toFixed(2)}</strong> (au lieu du ROAS affiché basé sur des conversions gonflées).
                    </div>
                  </>
                )}
                {impact.type === "sous-comptage" && (
                  <>
                    <div className="impact-headline">
                      Tu devrais avoir ~{diagnostic.convEstimees.toLocaleString("fr-FR")} conversions. Google Ads en remonte {Number(conversions).toLocaleString("fr-FR")}.{" "}
                      <span className="val-ko">{impact.nonTrackees.toLocaleString("fr-FR")} conversions ne sont pas trackées</span> — soit{" "}
                      <span className="val-ko">{formatEur(impact.caNonMesure)}</span> de CA non mesuré ce mois.
                    </div>
                    <div className="impact-detail">
                      ROAS réel estimé : <strong>{impact.vraiROAS.toFixed(2)}</strong> — probablement meilleur que ce que tu crois.
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* CTA */}
        {diagnostic && (
          <div className="cta-section">
            <p className="cta-text">
              {diagnostic.statut === "coherent"
                ? "Tracking cohérent — tu veux quand même le valider ?"
                : "Cet écart mérite un audit tracking. On le fait gratuitement."}
            </p>
            <LottieBtn href="https://lutie.webflow.io/contact">
              Audit tracking offert
            </LottieBtn>
            <p className="cta-sub">Réponse sous 24h · Sans engagement</p>
          </div>
        )}

        <footer className="tool-footer">
          <p>Outil gratuit par <a href="https://lutie.webflow.io" target="_blank" rel="noopener noreferrer">Lutie</a> — Agence Google Ads & Meta Ads</p>
        </footer>
      </div>
    </div>
  )
}
