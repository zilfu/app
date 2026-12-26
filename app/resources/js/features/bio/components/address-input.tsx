import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@zilfu/design/input-group";
import { ADDRESS_MAX_LENGTH, cleanAddress } from "../domain/address";

/** The field for the part of the address that people choose. */
export function AddressInput({
  id,
  prefix,
  value,
  invalid,
  onChange,
}: {
  id: string;
  /** What comes before it, such as "app.example.com/u/". */
  prefix: string;
  value: string;
  invalid?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <InputGroupText>{prefix}</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        id={id}
        placeholder="my-brand"
        className="pl-0!"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={ADDRESS_MAX_LENGTH}
        aria-invalid={invalid || undefined}
        value={value}
        onChange={(e) => {
          return onChange(cleanAddress(e.target.value));
        }}
      />
    </InputGroup>
  );
}
