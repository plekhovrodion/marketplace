import { Select } from "../Select";
const ages = Array.from({ length: 17 }, (_, index) => String(index + 1));

export function AgeField({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="cab-half cab-age">
      {label}
      <Select
        label={label}
        value={value || ""}
        required={required}
        placeholder="Выберите возраст"
        onChange={onChange}
        options={ages.map((age) => ({ value: age, label: age }))}
      />
    </label>
  );
}

export function validAgeRange(from: string, to: string) {
  return (
    (!from || ages.includes(from)) &&
    (!to || ages.includes(to)) &&
    (!from || !to || Number(from) <= Number(to))
  );
}
