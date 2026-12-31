import { Field, FieldDescription, FieldLabel } from "@zilfu/design/field";
import { Select } from "@zilfu/design/select";
import { DateTime } from "luxon";
import { useMemo } from "react";
import { useTimezones } from "@/shared/hooks/use-timezones";
import type { DateOrder } from "../domain/csv-dates";

/** Asks for what the dates of a file don't say themselves. */
export function CsvImportDates({
  zone,
  onZoneChange,
  order,
  onOrderChange,
  asksOrder,
  isOrderUnclear,
}: {
  zone: string;
  onZoneChange: (zone: string) => void;
  order: DateOrder;
  onOrderChange: (order: DateOrder) => void;
  /** Whether the dates are written as numbers only. */
  asksOrder: boolean;
  isOrderUnclear: boolean;
}) {
  const { timezones } = useTimezones();

  const options = useMemo(() => {
    const known = timezones.some((option) => {
      return option.value === zone;
    });

    return known ? timezones : [{ value: zone, label: zone }, ...timezones];
  }, [timezones, zone]);

  const local = DateTime.local();
  const differs = local.setZone(zone).offset !== local.offset;

  return (
    <div className="flex flex-col gap-4">
      <Field>
        <FieldLabel htmlFor="csv-timezone">Timezone of the file</FieldLabel>
        <Select
          id="csv-timezone"
          value={zone}
          onValueChange={onZoneChange}
          options={options}
          searchPlaceholder="Search timezones…"
          className="w-full"
        />
        <FieldDescription>
          {differs
            ? `The list shows these times. Your calendar shows them in ${local.zoneName}.`
            : "The one your old tool used."}
        </FieldDescription>
      </Field>
      {asksOrder && (
        <Field>
          <FieldLabel htmlFor="csv-date-order">Order of the dates</FieldLabel>
          <Select
            id="csv-date-order"
            value={order}
            onValueChange={(value) => {
              return onOrderChange(value as DateOrder);
            }}
            options={[
              { value: "dmy", label: "Day first, as in 31/12/2027" },
              { value: "mdy", label: "Month first, as in 12/31/2027" },
            ]}
            className="w-full"
          />
          {isOrderUnclear && (
            <FieldDescription className="text-amber-700 dark:text-amber-400">
              Your file can be read both ways, so please check this.
            </FieldDescription>
          )}
        </Field>
      )}
    </div>
  );
}
