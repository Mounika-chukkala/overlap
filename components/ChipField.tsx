import { useState } from "react";

export function ChipField({
  label,
  hint,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  hint?: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
}) {
  const [text, setText] = useState("");

  function add(raw: string) {
    const parts = raw
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...values];
    for (const part of parts) {
      if (!next.some((value) => value.toLowerCase() === part.toLowerCase())) next.push(part);
    }
    onChange(next);
    setText("");
  }

  return (
    <div className="field">
      <span>{label}</span>
      {hint ? <small>{hint}</small> : null}
      <div className="chips">
        {values.map((value) => (
          <button
            type="button"
            className="chip"
            key={value}
            onClick={() => onChange(values.filter((item) => item !== value))}
          >
            {value}
            <span aria-hidden="true">×</span>
          </button>
        ))}
        <input
          value={text}
          placeholder={placeholder}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add(text);
            }
            if (event.key === "Backspace" && !text && values.length) onChange(values.slice(0, -1));
          }}
          onBlur={() => add(text)}
        />
      </div>
    </div>
  );
}
