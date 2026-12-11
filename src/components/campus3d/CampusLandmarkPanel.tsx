import React from 'react';
import { Building2, Info, MapPin, X } from 'lucide-react';
import type { CampusLandmarkSpec } from '../../data/campusLayout';

interface CampusLandmarkPanelProps {
  landmark: CampusLandmarkSpec;
  onClose: () => void;
}

export const CampusLandmarkPanel: React.FC<CampusLandmarkPanelProps> = ({
  landmark,
  onClose,
}) => {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#E4E9ED] bg-white shadow-sm lg:w-[320px] xl:w-[356px]">
      <div className="flex items-start justify-between gap-2 bg-[#17263D] px-4 py-3 text-white">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-sky-300">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span>Map Landmark #{landmark.mapNumber}</span>
          </div>
          <h3 className="mt-0.5 truncate text-sm font-semibold text-white">{landmark.name}</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Landmark Panel"
          className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-sky-950">
          <div className="flex items-center gap-1.5 font-semibold">
            <Info className="h-3.5 w-3.5 shrink-0 text-sky-700" />
            <span>Non-Metered Official Map Landmark</span>
          </div>
          <p className="mt-1 leading-relaxed text-sky-900/90">
            Represented for spatial completeness from the official BMSIT&amp;M campus map. No
            synthetic WattWise circuit telemetry or consumption readings are fabricated for this
            structure.
          </p>
        </div>

        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Spatial Context
          </div>
          <p className="mt-1 leading-relaxed text-slate-700">{landmark.description}</p>
        </div>

        <div>
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <Building2 className="h-3.5 w-3.5 text-[#087F78]" />
            <span>Official Map Signboard Directory</span>
          </div>
          <ul className="space-y-1.5">
            {landmark.directoryItems.map((item) => (
              <li
                key={item}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-800"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
