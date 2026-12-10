import React, { useEffect, useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import {
  BrainCircuit,
  CalendarClock,
  FlaskConical,
  Info,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { DataStatusBadge } from '../components/common/StatusBadge';
import {
  buildDemoIsolationForestScores,
  buildDemoXgboostForecast,
  buildStructuredInvestigationBrief,
  requestAiExplanation,
  type AnomalyExplanation,
} from '../services/explanationService';
import { formatInr } from '../services/financialService';

export const AiInsightsPage: React.FC = () => {
  const { anomalies, readings, buildings, tariff, emissionFactor, globalBuildingId, setGlobalBuildingId } =
    useWattWise();

  const scopedAnomalies = useMemo(
    () =>
      globalBuildingId === 'ALL'
        ? anomalies
        : anomalies.filter((a) => a.buildingId === globalBuildingId),
    [anomalies, globalBuildingId]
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
    // Never pass frontend API keys; calls optional server proxy if configured, else deterministic local fallback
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
    <div>
      <PageHeader
        title="AI Insights &amp; Forecasting"
        breadcrumb={['WattWise Demo Campus', 'Intelligence', 'AI Insights']}
        description="Evidence-bounded unusual consumption explanations (local fallback / Gemini server-proxy ready) and demonstration-only ML panels."
        status="SIMULATED"
        statusSuffix="Evidence-Bounded Explanations"
      />

      {/* Gemini & Security Boundary Notice */}
      <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
        <div>
          <strong>AI Guardrails &amp; Architecture:</strong> No Gemini API key is stored or exposed
          in frontend code. In production, structured anomaly JSON is sent to a secure FastAPI
          backend endpoint. In this standalone prototype, explanations run via a{' '}
          <strong>deterministic local fallback</strong> bound strictly to observed JSON fields—never
          inventing causes, measurements, or savings.
        </div>
      </div>

      {/* Primary Decision-Oriented AI Explanation */}
      <div className="ww-card mb-6 border-[#E4E9ED] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E9ED] pb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#087F78]" />
            <h2 className="ww-section-heading">
              Plain-Language Unusual Consumption Explanation
            </h2>
            <DataStatusBadge status="SIMULATED" labelSuffix="LOCAL FALLBACK" />
          </div>
          <select
            value={selectedAnomaly?.id ?? ''}
            onChange={(e) => setSelectedAnomalyId(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
          >
            {anomalies.map((a) => (
              <option key={a.id} value={a.id}>
                {a.id} · {a.buildingName} — {a.circuitName} ({a.category})
              </option>
            ))}
          </select>
        </div>

        {explanation && selectedAnomaly && brief && (
          <div className="mt-4 space-y-4">
            <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-teal-800">
                {explanation.source}
              </div>
              <h3 className="mt-1 text-base font-semibold text-slate-900">
                {explanation.headline}
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs">
                <div className="font-semibold text-slate-900">1. What happened?</div>
                <p className="mt-1 leading-relaxed text-slate-700">{brief.whatHappened}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs">
                <div className="font-semibold text-slate-900">2. Why was it flagged?</div>
                <p className="mt-1 leading-relaxed text-slate-700">{brief.whyFlagged}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs">
                <div className="font-semibold text-slate-900">3. What should be checked?</div>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700">
                  {brief.operatorChecks.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4 text-xs">
                <div className="font-semibold text-amber-950">4. What is still unknown?</div>
                <ul className="mt-1 list-disc space-y-1 pl-4 text-amber-900">
                  {brief.stillUnknown.map((u, i) => (
                    <li key={i}>{u}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
              {explanation.disclaimer}
            </div>
          </div>
        )}
      </div>

      {/* Advanced Technical ML Experiments (Progressive Disclosure) */}
      <DisclosureSection
        title="Advanced Technical Experiments: XGBoost &amp; Isolation Forest (Demo Only)"
        subtitle="Demonstration-only forecasting and statistical anomaly risk estimates — not trained production models"
        badge="EXPERIMENTAL"
        defaultOpen={false}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* XGBoost Forecasting (Demonstration-Only Estimate) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/40 p-5 lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-orange-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Experimental: XGBoost 7-Day Load &amp; Cost Forecast
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Demonstration-only heuristic estimate (no live trained XGBoost model executed in-browser)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <DataStatusBadge status="PROPOSED" labelSuffix="DEMO ESTIMATE ONLY" />
                <select
                  value={globalBuildingId}
                  onChange={(e) => setGlobalBuildingId(e.target.value)}
                  aria-label="Forecast building filter"
                  className="rounded border border-slate-300 px-2 py-1 text-xs"
                >
                  <option value="ALL">All 5 Buildings</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-3 grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="text-slate-500">7-Day Est. Energy</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                  {xgbForecast.totalForecastKwh.toLocaleString()} kWh
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="text-slate-500">Est. Cost Forecast</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                  {formatInr(xgbForecast.totalForecastCostInr)}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="text-slate-500">Est. CO2 Forecast</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                  {xgbForecast.totalForecastCo2Kg.toLocaleString()} kg
                </div>
              </div>
            </div>

            <EChartsWrapper option={forecastChartOption} height={250} />

            <div className="mt-3 flex items-center gap-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
              <CalendarClock className="h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>Validation Methodology:</strong> Future model training &amp; backtesting will
                use strict <strong>chronological evaluation</strong> (train on earlier weeks, validate
                on forward holdout) to avoid temporal leakage.
              </span>
            </div>
          </div>

          {/* Isolation Forest Anomaly Scoring (Demonstration-Only Estimate) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/40 p-5 lg:col-span-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <BrainCircuit className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Experimental: Isolation Forest Scoring
                  </h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Demonstration-only relative anomaly risk index (untrained placeholder)
                </p>
              </div>
              <DataStatusBadge status="PROPOSED" labelSuffix="DEMO ONLY" />
            </div>

            <div className="space-y-2.5">
              {isoScores.map((item) => (
                <div
                  key={item.anomalyId}
                  className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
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
                  <div className="mt-1 text-[11px] text-slate-600">
                    Driver: {item.primaryFeatureDriver}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-start gap-2 rounded border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-600">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span>
                Shown for architecture preview only. Production scoring runs server-side on engineered
                time-of-day, occupancy, and rolling-baseline features with chronological splits.
              </span>
            </div>
          </div>
        </div>
      </DisclosureSection>
    </div>
  );
};
