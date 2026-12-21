/**
 * The click press shared by every pressable control (Button, Toggle, Tabs): it
 * sinks 2px onto its ledge while held. Pair it with a transition that includes
 * `translate` so the press eases like the rest of the control.
 */
export const press = "active:not-disabled:translate-y-[2px] active:not-disabled:shadow-none";
