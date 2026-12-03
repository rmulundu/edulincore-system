import React, { useCallback, useEffect, useState } from 'react';
import { MapPin, Plus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { ZAMBIA_PROVINCE_NAMES, getDistrictsForProvince } from '../lib/zambiaCurriculum.ts';
import { LocationDirectoryResponse } from '../types/edulincore.ts';

interface ProvinceDistrictSelectProps {
  province: string;
  onProvinceChange: (province: string) => void;
  district: string;
  onDistrictChange: (district: string) => void;
  mode?: 'both' | 'province-only';
  required?: boolean;
  canAddDistrict?: boolean;
  provinceLabel?: string;
  districtLabel?: string;
  onLocationsUpdated?: (payload: LocationDirectoryResponse) => void;
}

export function ProvinceDistrictSelect({
  province,
  onProvinceChange,
  district,
  onDistrictChange,
  mode = 'both',
  required = false,
  canAddDistrict = true,
  provinceLabel = 'Province',
  districtLabel = 'District',
  onLocationsUpdated,
}: ProvinceDistrictSelectProps) {
  const { idToken } = useAuth();
  const [provinces, setProvinces] = useState<string[]>(ZAMBIA_PROVINCE_NAMES);
  const [districtsByProvince, setDistrictsByProvince] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const p of ZAMBIA_PROVINCE_NAMES) {
      initial[p] = getDistrictsForProvince(p);
    }
    return initial;
  });

  const [addingDistrict, setAddingDistrict] = useState(false);
  const [newDistrictName, setNewDistrictName] = useState('');
  const [savingDistrict, setSavingDistrict] = useState(false);
  const [addErr, setAddErr] = useState('');
  const [addOk, setAddOk] = useState('');

  const fetchLocations = useCallback(async () => {
    try {
      const res = await apiRequest<LocationDirectoryResponse>('/api/public/locations');
      if (Array.isArray(res.provinces) && res.provinces.length > 0) {
        setProvinces(res.provinces);
      }
      if (res.districtsByProvince) {
        setDistrictsByProvince(res.districtsByProvince);
      }
      onLocationsUpdated?.(res);
    } catch {
      // Fallback already populated from ZAMBIA_PROVINCE_NAMES
    }
  }, [onLocationsUpdated]);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  const matchedProvinceKey =
    provinces.find((p) => p.toLowerCase() === province.trim().toLowerCase()) || province;

  const districtOptions = (() => {
    const base = matchedProvinceKey
      ? districtsByProvince[matchedProvinceKey] || getDistrictsForProvince(matchedProvinceKey)
      : [];
    if (
      district.trim() &&
      !base.some((d) => d.toLowerCase() === district.trim().toLowerCase())
    ) {
      return [...base, district.trim()].sort((a, b) => a.localeCompare(b));
    }
    return base;
  })();

  const handleProvinceSelect = (nextProv: string) => {
    setAddErr('');
    setAddOk('');
    setAddingDistrict(false);
    onProvinceChange(nextProv);
    if (mode === 'both') {
      const list = districtsByProvince[nextProv] || getDistrictsForProvince(nextProv);
      if (
        district &&
        !list.some((d) => d.toLowerCase() === district.trim().toLowerCase())
      ) {
        onDistrictChange(list[0] || '');
      } else if (!district && list.length > 0) {
        onDistrictChange(list[0]);
      }
    }
  };

  const handleSaveNewDistrict = async () => {
    const targetProv = matchedProvinceKey || province;
    const clean = newDistrictName.trim();
    if (!targetProv) {
      setAddErr('Select a province first before adding a district.');
      return;
    }
    if (clean.length < 2) {
      setAddErr('Enter a valid district name (at least 2 characters).');
      return;
    }
    setAddErr('');
    setAddOk('');
    setSavingDistrict(true);
    try {
      const res = await apiRequest<
        LocationDirectoryResponse & {
          success: boolean;
          province: string;
          districtName: string;
          alreadyExisted?: boolean;
        }
      >('/api/public/locations/districts', {
        method: 'POST',
        token: idToken,
        body: {
          province: targetProv,
          districtName: clean,
        },
      });
      if (Array.isArray(res.provinces)) setProvinces(res.provinces);
      if (res.districtsByProvince) setDistrictsByProvince(res.districtsByProvince);
      onLocationsUpdated?.(res);
      onProvinceChange(res.province || targetProv);
      onDistrictChange(res.districtName || clean);
      setNewDistrictName('');
      setAddingDistrict(false);
      setAddOk(
        res.alreadyExisted
          ? `"${res.districtName}" selected under ${res.province}.`
          : `"${res.districtName}" added to ${res.province} and saved for future use.`
      );
    } catch (e) {
      setAddErr(e instanceof Error ? e.message : 'Unable to save district.');
    } finally {
      setSavingDistrict(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className={mode === 'both' ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' : ''}>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {provinceLabel}
            {required && <span className="text-red-600 ml-0.5">*</span>}
          </label>
          <select
            required={required}
            value={matchedProvinceKey}
            onChange={(e) => handleProvinceSelect(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1e3a8a]"
          >
            <option value="">-- Select Province --</option>
            {provinces.map((p) => (
              <option key={p} value={p}>
                {p} Province
              </option>
            ))}
          </select>
        </div>

        {mode === 'both' && (
          <div>
            <div className="flex items-center justify-between mb-1 gap-2">
              <label className="block text-xs font-semibold text-slate-700">
                {districtLabel}
                {required && <span className="text-red-600 ml-0.5">*</span>}
              </label>
              {canAddDistrict && idToken && matchedProvinceKey && (
                <button
                  type="button"
                  onClick={() => {
                    setAddingDistrict((v) => !v);
                    setAddErr('');
                    setAddOk('');
                  }}
                  className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1e3a8a] hover:underline cursor-pointer"
                >
                  {addingDistrict ? (
                    <>
                      <X className="w-3 h-3" />
                      <span>Close</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3 h-3" />
                      <span>Add District</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <select
              required={required}
              disabled={!matchedProvinceKey}
              value={district}
              onChange={(e) => {
                setAddOk('');
                onDistrictChange(e.target.value);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1e3a8a]"
            >
              <option value="">
                {matchedProvinceKey ? '-- Select District --' : 'Select Province first'}
              </option>
              {districtOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {mode === 'both' && addingDistrict && (
        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
          <div className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#1e3a8a]" />
            <span>Add new district under {matchedProvinceKey} Province (persisted permanently)</span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newDistrictName}
              onChange={(e) => setNewDistrictName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveNewDistrict();
                }
              }}
              placeholder="Enter district name..."
              className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-md text-xs bg-white"
            />
            <button
              type="button"
              disabled={savingDistrict}
              onClick={handleSaveNewDistrict}
              className="px-3 py-1.5 rounded-md bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {savingDistrict ? 'Saving...' : 'Save District'}
            </button>
          </div>
        </div>
      )}

      {addErr && (
        <div className="text-[11px] font-medium text-red-700 bg-red-50 border border-red-200 rounded px-2.5 py-1">
          {addErr}
        </div>
      )}
      {addOk && (
        <div className="text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2.5 py-1">
          {addOk}
        </div>
      )}
    </div>
  );
}
