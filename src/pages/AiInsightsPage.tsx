import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { EChartsOption } from 'echarts';
import {
  ArrowRight,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Info,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { DataStatusBadge, SeverityBadge } from '../components/common/StatusBadge';
import {
  buildDemoIsolationForestScores,
  buildDemoXgboostForecast,
  buildStructuredInvestigationBrief,
  requestAiExplanation,
  type AnomalyExplanation,
} from '../services/explanationService';
import { calculateCostInr, formatInr } from '../services/financialService';
import type { AnomalySeverity } from '../types/domain';

const SEV_RANK: Record<AnomalySeverity, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export const AiInsightsPage: React.FC = () => {
  const { anomalies, readings, buildings, tariff, emissionFactor, globalBuildingId, setGlobalBuildingId } =
    useWattWise();

  const scopedAnomalies = useMemo(
    () =>
      (globalBuildingId === 'ALL'
        ? anomalies
        : anomalies.filter((a) => a.buildingId === globalBuildingId)
      )
        .slice()
        .sort(
          (a, b) =>
            SEV_RANK[b.severity] - SEV_RANK[a.severity] ||
            b.estimatedExcessKwh - a.estimatedExcessKwh
        ),
    [anomalies, globalBuildingId]
  );

  // Top 3 highest-impact findings shown concisely upfront
  const topThreeFindings = useMemo(
    () =>
      scopedAnomalies.slice(0, 3).map((anomaly) => ({
        anomaly,
        brief: buildStructuredInvestigationBrief(anomaly, tariff, emissionFactor),
        estCostInr: calculateCostInr(anomaly.estimatedExcessKwh, tariff),
      })),
    [scopedAnomalies, tariff, emissionFactor]
  );

  const [selectedAnomalyId, setSelectedAnomalyId] = useState<string>(
    scopedAnomalies[0]?.id ?? anomalies[0]?.id ?? ''
  );
  const [explanation, setExplanation] = useState<AnomalyExplanation | null>(null);

  const selectedAnomaly =
    scopedAnomalies.find((a) => a.id === selectedAnomalyId) ??
    scopedAnomalies[0] ??
    anomalies[0] ??
    null;

  useEffect(() => {
    let active = true;
    if (!selectedAnomaly) return;
    requestAiExplanation(selectedAnomaly, tariff, emissionFactor).then((res) => {
      if (active) setExplanation(res);
    });
    return () => {
      active = false;
    };
  }, [selectedAnomaly, tariff, emissionFactor]);

  const xgbForecast = useMemo(
    () => buildDemoXgboostForecast(readings, tariff, emissionFactor, globalBuildingId),
    [readings, tariff, emissionFactor, globalBuildingId]
  );

  const isoScores = useMemo(() => buildDemoIsolationForestScores(anomalies), [anomalies]);

  const brief = useMemo(
    () =>
      selectedAnomaly
        ? buildStructuredInvestigationBrief(selectedAnomaly, tariff, emissionFactor)
        : null,
    [selectedAnomaly, tariff, emissionFactor]
  );

  const forecastChartOption: EChartsOption = useMemo(
    () => ({
      tooltip: { trigger: 'axis' },
      legend: {
        data: ['Demo Forecast (kWh)', 'Lower Band (kWh)', 'Upper Band (kWh)'],
        bottom: 0,
      },
      grid: { left: 52, right: 20, top: 20, bottom: 42 },
      xAxis: {
        type: 'category',
        data: xgbForecast.points.map((p) => p.label),
        axisLabel: { fontSize: 10 },
      },
      yAxis: { type: 'value', name: 'kWh', axisLabel: { fontSize: 10 } },
      series: [
        {
          name: 'Upper Band (kWh)',
          type: 'line',
          lineStyle: { width: 1, type: 'dotted', color: '#94a3b8' },
          symbol: 'none',
          data: xgbForecast.points.map((p) => p.upperBandKwh),
        },
        {
          name: 'Demo Forecast (kWh)',
          type: 'line',
          smooth: true,
          lineStyle: { width: 2.5, color: '#087F78' },
          data: xgbForecast.points.map((p) => p.predictedKwh),
        },
        {
          name: 'Lower Band (kWh)',
          type: 'line',
          lineStyle: { width: 1, type: 'dotted', color: '#94a3b8' },
          symbol: 'none',
          data: xgbForecast.points.map((p) => p.lowerBandKwh),
        },
      ],
    }),
    [xgbForecast]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Insights"
        breadcrumb={['WattWise Demo Campus', 'Intelligence', 'AI Insights']}
        helpText="Evidence-bounded natural language summaries bound strictly to observed telemetry fields. Experimental ML forecasts are separated below and labeled as demo estimates only."
        description="Top campus energy findings distinguishing factual evidence, system interpretation, suggested checks, and unknowns."
        status="SIMULATED"
        statusSuffix="Evidence-Bounded Briefs"
        actions={
          <select
            value={globalBuildingId}
            onChange={(e) => setGlobalBuildingId(e.target.value)}
            aria-label="Filter insights by building"
            className="rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 text-xs font-medium text-[#17263D]"
          >
            <option value="ALL">Entire Campus (5 Blocks)</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        }
      />

      {/* Top 3 Priority AI Findings */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="ww-section-heading">Three Most Important Findings</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ranked by severity and estimated energy impact; generated exclusively from observed telemetry fields.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Showing top {topThreeFindings.length} of {scopedAnomalies.length} alerts
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {topThreeFindings.map(({ anomaly, brief: fBrief, estCostInr }, idx) => (
            <article
              key={anomaly.id}
              className="ww-card p-5 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E9ED] dark:border-slate-800 pb-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#17263D] dark:bg-teal-700 font-mono text-[10px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-[#17263D] dark:text-slate-100">
                      {anomaly.buildingName} · {anomaly.circuitName}
                    </span>
                    <SeverityBadge severity={anomaly.severity} />
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    <strong>Why it matters:</strong> {anomaly.title} — est.{' '}
                    <span className="font-mono font-semibold text-amber-700 dark:text-amber-400">
                      {anomaly.estimatedExcessKwh} kWh
                    </span>{' '}
                    ({formatInr(estCostInr)} illustrative) above expected energy use.
                  </p>
                </div>

                <Link
                  to={`/anomalies?id=${anomaly.id}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E4E9ED] dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-[#087F78] dark:text-teal-400 hover:bg-[#F5F7F8] dark:hover:bg-slate-700"
                >
                  Open Investigation <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-[#17263D] dark:text-slate-100">
                    <Info className="h-3.5 w-3.5 text-[#087F78]" /> Supporting Evidence
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                    {fBrief.supportingEvidence.slice(0, 2).join(' ')}
                  </p>
                </div>

                <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-[#17263D] dark:text-slate-100">
                    <Sparkles className="h-3.5 w-3.5 text-[#087F78]" /> System Interpretation
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                    {fBrief.whyFlagged}
                  </p>
                </div>

                <div className="rounded-lg border border-teal-200/80 dark:border-teal-900 bg-teal-50/50 dark:bg-teal-950/30 p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-teal-950 dark:text-teal-200">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#087F78]" /> Suggested Next Investigation
                  </div>
                  <p className="mt-1 leading-relaxed text-teal-900 dark:text-teal-300">
                    {fBrief.operatorChecks[0] ?? 'Inspect physical load state during logged window.'}
                  </p>
                </div>

                <div className="rounded-lg border border-amber-200/80 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/30 p-3">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-950 dark:text-amber-200">
                    <HelpCircle className="h-3.5 w-3.5 text-amber-600" /> Unknown Information
                  </div>
                  <p className="mt-1 leading-relaxed text-amber-900 dark:text-amber-300">
                    {fBrief.stillUnknown[0] ?? 'Physical root cause requires on-site field inspection.'}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Expandable 1: Full Alert Explanation Logs & Guardrails */}
      <DisclosureSection
        title="Full Explanation Explorer &amp; AI Guardrail Architecture"
        subtitle="Inspect detailed local-fallback explanation JSON logs across any anomaly record and view Gemini server-proxy boundaries."
        badge={`${anomalies.length} Records`}
        toggleLabel={{ closed: 'Explore All Logs', open: 'Hide Logs' }}
        defaultOpen={false}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50/80 dark:bg-sky-950/40 px-4 py-3 text-xs text-sky-900 dark:text-sky-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
            <div>
              <strong>AI Guardrails &amp; Architecture:</strong> No Gemini API key is stored in frontend code. In production, structured anomaly JSON is passed to a backend endpoint (`/api/ai/explain`). In this prototype, explanations run via a <strong>deterministic local fallback</strong> bound strictly to observed fields.
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#17263D] dark:text-slate-100">
                Select Anomaly Log:
              </span>
              <DataStatusBadge status="SIMULATED" labelSuffix="LOCAL FALLBACK" />
            </div>
            <select
              value={selectedAnomaly?.id ?? ''}
              onChange={(e) => setSelectedAnomalyId(e.target.value)}
              aria-label="Select anomaly explanation log"
              className="rounded-md border border-[#E4E9ED] bg-white px-3 py-1.5 text-xs font-medium"
            >
              {anomalies.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} · {a.buildingName} — {a.circuitName} ({a.category})
                </option>
              ))}
            </select>
          </div>

          {explanation && selectedAnomaly && brief && (
            <div className="space-y-3">
              <div className="rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50/50 dark:bg-teal-950/30 p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                  {explanation.source}
                </div>
                <h3 className="mt-1 text-sm font-semibold text-[#17263D] dark:text-slate-100">
                  {explanation.headline}
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3.5">
                  <div className="font-semibold text-[#17263D] dark:text-slate-100">1. What happened?</div>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{brief.whatHappened}</p>
                </div>
                <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3.5">
                  <div className="font-semibold text-[#17263D] dark:text-slate-100">2. Why was it flagged?</div>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{brief.whyFlagged}</p>
                </div>
                <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3.5">
                  <div className="font-semibold text-[#17263D] dark:text-slate-100">3. Operator Checks</div>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-300">
                    {brief.operatorChecks.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/30 p-3.5">
                  <div className="font-semibold text-amber-950 dark:text-amber-200">4. Unknown Information</div>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-amber-900 dark:text-amber-300">
                    {brief.stillUnknown.map((u, i) => (
                      <li key={i}>{u}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <p className="text-[11px] text-slate-500">{explanation.disclaimer}</p>
            </div>
          )}
        </div>
      </DisclosureSection>

      {/* Expandable 2: Advanced Technical ML Experiments (Demonstration-Only Estimates) */}
      <DisclosureSection
        title="Demonstration-Only ML Estimates: XGBoost &amp; Isolation Forest"
        subtitle="Untrained conceptual placeholders showing future forecasting & anomaly-scoring architecture (not live trained models)"
        badge="PROPOSED · DEMO ESTIMATE"
        toggleLabel={{ closed: 'Show Demo ML Models', open: 'Hide Demo ML Models' }}
        defaultOpen={false}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 p-5 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-orange-600" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Conceptual: 7-Day Load &amp; Cost Forecast
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Demonstration-only heuristic estimate (no trained XGBoost model executed in-browser)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <DataStatusBadge status="PROPOSED" labelSuffix="DEMO ESTIMATE ONLY" />
              </div>
            </div>

            <div className="mb-3 grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5">
                <div className="text-slate-500">7-Day Est. Energy</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                  {xgbForecast.totalForecastKwh.toLocaleString()} kWh
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5">
                <div className="text-slate-500">Est. Cost Forecast</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                  {formatInr(xgbForecast.totalForecastCostInr)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5">
                <div className="text-slate-500">Est. CO2 Forecast</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                  {xgbForecast.totalForecastCo2Kg.toLocaleString()} kg
                </div>
              </div>
            </div>

            <EChartsWrapper option={forecastChartOption} height={240} />

            <div className="mt-3 flex items-center gap-2 rounded border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200">
              <CalendarClock className="h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>Validation Methodology:</strong> Production training will use strict <strong>chronological evaluation</strong> to avoid temporal leakage.
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 p-5 lg:col-span-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <BrainCircuit className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Conceptual: Isolation Forest Risk Index
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Demonstration-only heuristic placeholder (not an active trained model)
                </p>
              </div>
              <DataStatusBadge status="PROPOSED" labelSuffix="DEMO ONLY" />
            </div>

            <div className="space-y-2.5">
              {isoScores.map((item) => (
                <div
                  key={item.anomalyId}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.buildingName} · {item.circuitName}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        item.band === 'High Risk'
                          ? 'bg-red-100 text-red-700'
                          : item.band === 'Moderate'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {item.demoScore} ({item.band})
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                    Driver: {item.primaryFeatureDriver}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DisclosureSection>
    </div>
  );
};
