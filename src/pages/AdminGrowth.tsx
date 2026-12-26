import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Loader2, Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useIsAdmin } from "@/hooks/useUserRole";
import { GrowthNotSetUpError, useGrowthDashboard, useSetGrowthSpend } from "@/hooks/useGrowthDashboard";
import {
  ACTIVATION_TARGET, SPEND_CREATIVES, costPer, isEmptyDashboard, rate, showMoney, showPercent,
  type GrowthDashboard, type GrowthSpendRow,
} from "@/lib/growth";

const DAY_MS = 86_400_000;
const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const validDay = (value: string | null) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : null);

const panel = "bg-gradient-to-br from-burgundy-800/60 to-burgundy-900/40 backdrop-blur-lg border border-pink-400/20 rounded-xl p-4 sm:p-6";
const heading = "text-xl font-bold bg-gradient-to-r from-pink-200 via-coral-200 to-orange-200 bg-clip-text text-transparent";
const note = "text-xs text-white/60 leading-relaxed";

const Stat = ({ label, value, detail }: { label: string; value: string; detail?: string }) => (
  <div className="rounded-lg border border-pink-400/15 bg-burgundy-900/40 p-4">
    <p className="text-xs text-white/60">{label}</p>
    <p className="mt-1 text-2xl font-bold text-white tabular-nums">{value}</p>
    {detail && <p className="mt-1 text-xs text-white/60">{detail}</p>}
  </div>
);

const SpendRow = ({ row, today }: { row: GrowthSpendRow; today: string }) => {
  const [amount, setAmount] = useState(row.amount === null ? "" : String(row.amount));
  const save = useSetGrowthSpend();
  const cost = costPer(row.amount, row.activated);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = amount.trim();
    const value = trimmed === "" ? null : Number(trimmed);
    if (value !== null && (!Number.isFinite(value) || value < 0)) {
      toast.error("Enter the spend as a number, like 42.50.");
      return;
    }
    save.mutate({ creative: row.creative, amount: value, asOf: today }, {
      onSuccess: () => toast.success(value === null ? `Spend for ${row.creative} cleared.` : `Spend for ${row.creative} saved.`),
      onError: () => toast.error("That didn't save. Please try again."),
    });
  };
  return (
    <tr className="border-t border-pink-400/10">
      <td className="py-3 pr-3 font-medium text-white">{row.creative}</td>
      <td className="py-3 pr-3">
        <form onSubmit={submit} className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`spend-${row.creative}`}>Spend for {row.creative} in dollars</label>
          <Input
            id={`spend-${row.creative}`} inputMode="decimal" value={amount} placeholder="not entered"
            onChange={(event) => setAmount(event.target.value)}
            className="h-9 w-28 bg-burgundy-900/60 border-pink-400/30 text-white placeholder:text-white/40"
          />
          <Button type="submit" size="sm" disabled={save.isPending} className="bg-gradient-to-r from-pink-500 to-coral-500 hover:from-pink-600 hover:to-coral-600 text-white">
            Save
          </Button>
        </form>
        <p className="mt-1 text-xs text-white/50">{row.asOf ? `entered ${row.asOf}` : "nothing entered yet"}</p>
      </td>
      <td className="py-3 pr-3 text-white tabular-nums">{row.signups}</td>
      <td className="py-3 pr-3 text-white tabular-nums">{row.activated}</td>
      <td className="py-3 text-white tabular-nums" data-testid={`cost-${row.creative}`}>
        {cost === null ? <span className="text-white/60">{row.amount === null ? "needs spend" : "no activations yet"}</span> : showMoney(cost)}
      </td>
    </tr>
  );
};

const Totals = ({ data }: { data: GrowthDashboard }) => {
  const f = data.funnel;
  const steps: { label: string; value: number; of: number | null; hint: string }[] = [
    { label: "Instagram page visits", value: f.visits, of: null, hint: "people who opened /ig and allowed analytics" },
    { label: "Tapped a button", value: f.ctaClicks, of: f.visits, hint: "main button, preview or a starter" },
    { label: "Signed up (measured)", value: f.signups, of: null, hint: `${f.igSignups} of them came from the Instagram page` },
    { label: "Finished their profile", value: f.onboarded, of: f.signups, hint: "of measured sign-ups" },
    { label: "First exchange with Kai", value: f.firstExchange, of: f.signups, hint: "of measured sign-ups" },
    { label: "Activated", value: f.activated, of: f.signups, hint: "second complete exchange in one sitting" },
    { label: "Reached 5 exchanges", value: f.fiveExchanges, of: f.signups, hint: "of measured sign-ups" },
    { label: "Used the whole free allowance", value: f.freeLimit, of: f.signups, hint: "of measured sign-ups" },
    { label: "On a paid plan now", value: f.paid, of: f.signups, hint: "from confirmed billing records" },
  ];
  const targetShare = Math.min(100, (data.activatedAllTime / ACTIVATION_TARGET) * 100);
  const matured = data.retention.some((day) => day.eligible > 0);

  return (
    <>
      {isEmptyDashboard(data) && (
        <div className={`${panel} border-dashed`} data-testid="growth-empty">
          <p className="text-white font-medium">Nothing measured in this period yet.</p>
          <p className={`${note} mt-1`}>
            Numbers appear once someone opens /ig, allows analytics and signs up. Zeros below mean "nothing recorded", not a result.
          </p>
        </div>
      )}

      <section className={panel} aria-labelledby="growth-target">
        <h2 id="growth-target" className={heading}>Activation goal</h2>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
          <p className="text-3xl font-bold text-white tabular-nums" data-testid="activation-count">
            {data.activatedAllTime} <span className="text-base font-normal text-white/60">of {ACTIVATION_TARGET} activated members</span>
          </p>
          <p className="text-sm text-white/60">all time, not just this period</p>
        </div>
        <Progress value={targetShare} className="mt-3 h-2 bg-burgundy-900/70" aria-label={`${data.activatedAllTime} of ${ACTIVATION_TARGET} activated members`} />
        <p className={`${note} mt-3`}>
          A member is activated the first time they complete a second exchange with Kai in the same sitting (no gap longer than 30 minutes). It is counted once per member.
        </p>
      </section>

      <section className={panel} aria-labelledby="growth-funnel">
        <h2 id="growth-funnel" className={heading}>From visit to paid</h2>
        <div className="mt-4 grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((step) => (
            <Stat
              key={step.label} label={step.label} value={String(step.value)}
              detail={step.of === null ? step.hint : `${showPercent(rate(step.value, step.of))} · ${step.hint}`}
            />
          ))}
        </div>
        <p className={`${note} mt-4`}>
          {f.newAccounts} account{f.newAccounts === 1 ? " was" : "s were"} created in this period and {f.signups} allowed measurement
          {rate(f.signups, f.newAccounts) === null ? "" : ` (${showPercent(rate(f.signups, f.newAccounts))})`}. Members who said no to analytics are not in any number after "visits", so real totals are higher.
          Visits cannot be joined to a person, so there is no visit-to-sign-up rate here.
        </p>
      </section>

      <section className={panel} aria-labelledby="growth-engagement">
        <h2 id="growth-engagement" className={heading}>Engagement and revenue</h2>
        <div className="mt-4 grid gap-3 grid-cols-1 sm:grid-cols-3">
          <Stat label="Completed exchanges" value={String(f.exchanges)} detail="by members who signed up in this period" />
          <Stat
            label="Exchanges per measured member"
            value={rate(f.exchanges, f.signups) === null ? "—" : (f.exchanges / f.signups).toFixed(1)}
            detail={f.signups === 0 ? "no measured sign-ups yet" : undefined}
          />
          <Stat
            label="Monthly plan value" value={f.paid === 0 ? "—" : showMoney(f.monthlyRevenue)}
            detail={f.paid === 0 ? "no paid members in this period yet" : "active plans at list price, per month. Not cash received: refunds, discounts and failed payments are not reflected."}
          />
        </div>
      </section>

      <section className={panel} aria-labelledby="growth-returns">
        <h2 id="growth-returns" className={heading}>Came back on a later day</h2>
        {matured ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm text-left">
              <thead className="text-xs text-white/60">
                <tr><th className="pb-2 pr-3 font-medium">Day after sign-up</th><th className="pb-2 pr-3 font-medium">Members old enough</th><th className="pb-2 pr-3 font-medium">Came back</th><th className="pb-2 font-medium">Share</th></tr>
              </thead>
              <tbody>
                {data.retention.map((day) => (
                  <tr key={day.day} className="border-t border-pink-400/10">
                    <td className="py-2 pr-3 text-white">Day {day.day}</td>
                    <td className="py-2 pr-3 text-white tabular-nums">{day.eligible}</td>
                    <td className="py-2 pr-3 text-white tabular-nums">{day.eligible === 0 ? "—" : day.returned}</td>
                    <td className="py-2 text-white tabular-nums" data-testid={`return-day-${day.day}`}>
                      {day.eligible === 0 ? <span className="text-white/60">too early</span> : showPercent(rate(day.returned, day.eligible))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-white/70" data-testid="returns-empty">Too early to say. Nobody who signed up in this period has had a full day pass yet.</p>
        )}
        <p className={`${note} mt-3`}>
          "Came back" means a completed exchange with Kai on that exact day. A day only counts once it has fully ended, so recent sign-ups never pull the share down. Days follow UTC.
        </p>
      </section>

      <section className={panel} aria-labelledby="growth-breakdown">
        <h2 id="growth-breakdown" className={heading}>By campaign and creative</h2>
        {data.breakdown.length === 0 ? (
          <p className="mt-4 text-sm text-white/70">No campaign labels recorded in this period.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm text-left">
              <thead className="text-xs text-white/60">
                <tr>
                  {["Campaign", "Creative", "Visits", "Taps", "Sign-ups", "Activated", "Activation rate", "Paid", "Monthly plan value"].map((title) => (
                    <th key={title} className="pb-2 pr-3 font-medium">{title}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.breakdown.map((row) => (
                  <tr key={`${row.campaign}|${row.creative}`} className="border-t border-pink-400/10 text-white tabular-nums">
                    <td className="py-2 pr-3">{row.campaign || <span className="text-white/60">no campaign label</span>}</td>
                    <td className="py-2 pr-3">{row.creative || <span className="text-white/60">none</span>}</td>
                    <td className="py-2 pr-3">{row.visits}</td>
                    <td className="py-2 pr-3">{row.ctaClicks}</td>
                    <td className="py-2 pr-3">{row.signups}</td>
                    <td className="py-2 pr-3">{row.activated}</td>
                    <td className="py-2 pr-3">{showPercent(rate(row.activated, row.signups))}</td>
                    <td className="py-2 pr-3">{row.paid}</td>
                    <td className="py-2 pr-3">{row.paid === 0 ? "—" : showMoney(row.monthlyRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className={`${note} mt-3`}>A sign-up belongs to the campaign and creative of the /ig link opened on the same device in the 7 days before, when analytics was allowed.</p>
      </section>

      <section className={panel} aria-labelledby="growth-spend">
        <h2 id="growth-spend" className={heading}>Cost per activation</h2>
        <p className={`${note} mt-2`}>
          Spend is typed in here by hand. heartlines is not connected to Meta, so nothing updates on its own: enter the total spent on each creative so far, and update it when it changes.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm text-left">
            <thead className="text-xs text-white/60">
              <tr><th className="pb-2 pr-3 font-medium">Creative</th><th className="pb-2 pr-3 font-medium">Total spend so far ($)</th><th className="pb-2 pr-3 font-medium">Sign-ups (all time)</th><th className="pb-2 pr-3 font-medium">Activated (all time)</th><th className="pb-2 font-medium">Cost per activation</th></tr>
            </thead>
            <tbody>
              {(data.spend.length ? data.spend : SPEND_CREATIVES.map((creative) => ({ creative, amount: null, asOf: null, signups: 0, activated: 0 })))
                .map((row) => <SpendRow key={`${row.creative}-${row.amount ?? "none"}`} row={row} today={data.today || isoDay(new Date())} />)}
            </tbody>
          </table>
        </div>
        <p className={`${note} mt-3`}>Cost per activation divides the total you entered by every activated member ever attributed to that creative, whatever period is selected above.</p>
      </section>
    </>
  );
};

const AdminGrowth = () => {
  const navigate = useNavigate();
  const { isAdmin, isLoading: isLoadingAdmin } = useIsAdmin();
  const [params, setParams] = useSearchParams();
  const today = isoDay(new Date());
  const to = validDay(params.get("to")) ?? today;
  const from = validDay(params.get("from")) ?? isoDay(new Date(Date.parse(to) - 29 * DAY_MS));
  const rangeOk = from <= to;
  const { data, isLoading, error } = useGrowthDashboard(from, rangeOk ? to : from);
  const setDay = (key: "from" | "to", value: string) =>
    setParams((previous) => { const next = new URLSearchParams(previous); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });

  if (!isLoadingAdmin && !isAdmin) {
    return (
      <div className="min-h-screen bg-burgundy-800 flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <Shield className="w-16 h-16 text-pink-300 mx-auto" />
          <h1 className="text-2xl font-bold text-white">Access Denied</h1>
          <p className="text-white/60">You don't have permission to view this page.</p>
          <Button onClick={() => navigate('/profile')} className="bg-gradient-to-r from-pink-500 to-coral-500 hover:from-pink-600 hover:to-coral-600">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  if (isLoadingAdmin) {
    return (
      <div className="min-h-screen bg-burgundy-800 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-coral-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-burgundy-800 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-pink-200 via-coral-200 to-orange-200 bg-clip-text text-transparent mb-2">Launch growth</h1>
            <p className="text-white/80">Totals only, from heartlines' own measurement. No names, emails or conversations.</p>
          </div>
          <Button asChild variant="ghost" className="text-white hover:text-white hover:bg-white/10">
            <Link to="/admin"><ArrowLeft className="w-4 h-4 mr-2" />Admin dashboard</Link>
          </Button>
        </div>

        <div className={`${panel} flex flex-wrap items-end gap-4`}>
          <div>
            <label htmlFor="growth-from" className="block text-xs text-white/60 mb-1">Signed up from</label>
            <Input id="growth-from" type="date" value={from} max={to} onChange={(event) => setDay("from", event.target.value)} className="h-10 bg-burgundy-900/60 border-pink-400/30 text-white [color-scheme:dark]" />
          </div>
          <div>
            <label htmlFor="growth-to" className="block text-xs text-white/60 mb-1">to</label>
            <Input id="growth-to" type="date" value={to} max={today} onChange={(event) => setDay("to", event.target.value)} className="h-10 bg-burgundy-900/60 border-pink-400/30 text-white [color-scheme:dark]" />
          </div>
          <p className={`${note} basis-full sm:basis-auto sm:pb-2`}>Defaults to the last 30 days. Days follow UTC.</p>
        </div>

        {!rangeOk && <div className={panel}><p className="text-sm text-white/80">The start date is after the end date.</p></div>}

        {rangeOk && isLoading && (
          <div className={`${panel} flex items-center justify-center py-10`}><Loader2 className="w-6 h-6 animate-spin text-coral-400" /></div>
        )}

        {rangeOk && error instanceof GrowthNotSetUpError && (
          <div className={`${panel} border-dashed`} data-testid="growth-not-set-up">
            <p className="text-white font-medium">Launch measurement isn't switched on yet.</p>
            <p className={`${note} mt-1`}>
              The database part of this feature has been prepared for review but not applied, so nothing is being recorded and there are no numbers to show.
              Setup steps are in docs/launch-measurement/README.md.
            </p>
          </div>
        )}

        {rangeOk && error && !(error instanceof GrowthNotSetUpError) && (
          <div className="bg-red-500/10 border border-red-400/30 rounded-lg p-4" role="alert">
            <p className="text-red-200 text-sm">The growth numbers could not be loaded. Nothing is shown rather than a guess.</p>
          </div>
        )}

        {rangeOk && data && !error && <Totals data={data} />}
      </div>
    </div>
  );
};

export default AdminGrowth;
