"use client";

import * as React from "react";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/shell/admin-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Banner } from "@/components/ui/banner";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

interface OrgSettings {
  orgName: string;
  orgAddress: string;
  orgIndustry: string;
  orgContactEmail: string;
  timezone: string;
  shiftStart: string;
  shiftEnd: string;
  graceMinutes: number;
}

interface HolidayItem {
  id: string;
  date: string;
  name: string;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = React.useState<OrgSettings>({
    orgName: "OpsPort Office",
    orgAddress: "",
    orgIndustry: "",
    orgContactEmail: "",
    timezone: "Asia/Jakarta",
    shiftStart: "08:00",
    shiftEnd: "17:00",
    graceMinutes: 15,
  });
  const [holidays, setHolidays] = React.useState<HolidayItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [addingHoliday, setAddingHoliday] = React.useState(false);
  const [holidayDate, setHolidayDate] = React.useState("");
  const [holidayName, setHolidayName] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sRes, hRes] = await Promise.all([
        fetch("/api/admin/settings", { cache: "no-store" }),
        fetch("/api/admin/holidays", { cache: "no-store" }),
      ]);
      if (!sRes.ok || !hRes.ok) throw new Error("Unable to load organization settings.");
      const sData = (await sRes.json()) as { settings: OrgSettings };
      const hData = (await hRes.json()) as { holidays: HolidayItem[] };
      setSettings(sData.settings);
      setHolidays(hData.holidays);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Unable to save settings.");
      setFeedback("Office & shift settings updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddHoliday(e: React.FormEvent) {
    e.preventDefault();
    setAddingHoliday(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/holidays", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: holidayDate, name: holidayName }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Unable to add holiday.");
      setHolidayDate("");
      setHolidayName("");
      setFeedback("Public holiday added (excluded from leave day counts).");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add holiday.");
    } finally {
      setAddingHoliday(false);
    }
  }

  async function handleDeleteHoliday(id: string) {
    setError(null);
    setFeedback(null);
    await fetch(`/api/admin/holidays/${id}`, { method: "DELETE" });
    setFeedback("Public holiday removed.");
    await loadAll();
  }

  return (
    <AdminShell
      title="Office & HRIS Settings"
      subtitle={`Configure the company using OpsPort (${settings.orgName}), working hours, and public holidays`}
    >
      <div className="space-y-6">
        {feedback && <Banner variant="success">{feedback}</Banner>}
        {error && <Banner variant="error">{error}</Banner>}

        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Company / Office Profile &amp; Working Hours</CardTitle>
                  <CardDescription>
                    Identity of the office using OpsPort and default shift punctuality rules.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <Input
                    label="Company / Office Name"
                    required
                    placeholder="e.g., PT OpsPort Indonesia"
                    value={settings.orgName}
                    onChange={(e) => setSettings({ ...settings, orgName: e.target.value })}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Industry"
                      placeholder="e.g., Technology"
                      value={settings.orgIndustry}
                      onChange={(e) => setSettings({ ...settings, orgIndustry: e.target.value })}
                    />
                    <Input
                      label="HR Contact Email"
                      type="email"
                      placeholder="hr@company.com"
                      value={settings.orgContactEmail}
                      onChange={(e) =>
                        setSettings({ ...settings, orgContactEmail: e.target.value })
                      }
                    />
                  </div>
                  <Input
                    label="Office Address"
                    placeholder="Street, city, country"
                    value={settings.orgAddress}
                    onChange={(e) => setSettings({ ...settings, orgAddress: e.target.value })}
                  />
                  <Input
                    label="Organization Timezone"
                    required
                    value={settings.timezone}
                    onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                    helperText="Single org timezone (e.g., Asia/Jakarta, UTC, America/New_York)"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Shift Start"
                      type="time"
                      required
                      value={settings.shiftStart}
                      onChange={(e) => setSettings({ ...settings, shiftStart: e.target.value })}
                    />
                    <Input
                      label="Shift End"
                      type="time"
                      required
                      value={settings.shiftEnd}
                      onChange={(e) => setSettings({ ...settings, shiftEnd: e.target.value })}
                    />
                  </div>
                  <Input
                    label="Late Grace Period (minutes)"
                    type="number"
                    min={0}
                    max={120}
                    required
                    value={String(settings.graceMinutes)}
                    onChange={(e) =>
                      setSettings({ ...settings, graceMinutes: Number(e.target.value) })
                    }
                  />
                  <Button type="submit" loading={saving}>
                    Save Office Settings
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Public Holidays</CardTitle>
                  <CardDescription>
                    Excluded automatically from employee leave working-day calculations.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleAddHoliday} className="flex flex-wrap items-end gap-2">
                  <Input
                    label="Date"
                    type="date"
                    required
                    value={holidayDate}
                    onChange={(e) => setHolidayDate(e.target.value)}
                  />
                  <div className="flex-1 min-w-[160px]">
                    <Input
                      label="Holiday Name"
                      required
                      placeholder="e.g., New Year's Day"
                      value={holidayName}
                      onChange={(e) => setHolidayName(e.target.value)}
                    />
                  </div>
                  <Button type="submit" loading={addingHoliday}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add
                  </Button>
                </form>

                {holidays.length === 0 ? (
                  <EmptyState
                    icon={<CalendarOff className="h-5 w-5" />}
                    title="No public holidays configured"
                    description="Add holidays above to exclude them from leave day counts."
                  />
                ) : (
                  <ul className="divide-y divide-ops-border/70">
                    {holidays.map((h) => (
                      <li key={h.id} className="flex items-center justify-between py-2.5 text-sm">
                        <div>
                          <p className="font-medium text-ops-text">{h.name}</p>
                          <p className="text-xs text-ops-text-muted">{h.date}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Remove ${h.name}`}
                          onClick={() => void handleDeleteHoliday(h.id)}
                        >
                          <Trash2 className="h-4 w-4 text-ops-danger" aria-hidden="true" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
