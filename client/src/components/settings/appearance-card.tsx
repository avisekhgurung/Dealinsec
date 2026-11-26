/**
 * Settings → Preferences → Appearance: Dark (the default), Light, or System, for this device only
 * (client/src/lib/theme.ts). The choice applies at once; documents stay white whatever is chosen.
 */
import { useState } from "react";
import { Check, Monitor, Moon, Palette, Sun } from "lucide-react";
import { SettingsSection } from "@/components/settings/section-card";
import { getThemePref, setThemePref, type ThemePref } from "@/lib/theme";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

const CHOICES: readonly { key: ThemePref; label: string; desc: string; Icon: typeof Sun }[] = [
  { key: "light", label: "Light", desc: "Bright and clean", Icon: Sun },
  { key: "dark", label: "Dark", desc: "Easy on the eyes", Icon: Moon },
  { key: "system", label: "System", desc: "Follows your device", Icon: Monitor },
];

export function AppearanceCard() {
  const [pref, setPref] = useState<ThemePref>(() => getThemePref());
  const choose = (t: ThemePref) => { setThemePref(t); setPref(t); trackEvent("theme_chosen", { theme: t }); };
  return (
    <SettingsSection title="Appearance" icon={Palette} description="How DealInSec looks on this device.">
      <div className="grid max-w-md grid-cols-3 gap-3" role="radiogroup" aria-label="Theme">
        {CHOICES.map(({ key, label, desc, Icon }) => {
          const active = pref === key;
          return (
            <button key={key} type="button" role="radio" aria-checked={active} onClick={() => choose(key)} data-testid={`theme-${key}`}
              className={cn("relative rounded-xl border-2 p-3.5 text-left transition-all", active ? "border-primary bg-primary/[0.06] shadow-sm" : "border-border hover:border-primary/40 hover:bg-muted/40")}>
              {active && (
                <span className="absolute right-2 top-2 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
              )}
              <Icon className={cn("mb-2 h-5 w-5", active ? "text-primary" : "text-muted-foreground")} />
              <p className="text-sm font-semibold">{label}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{desc}</p>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Saved on this device only: teammates and your other devices keep their own choice. Quotations, agreements and invoices are always white, like paper.
      </p>
    </SettingsSection>
  );
}
