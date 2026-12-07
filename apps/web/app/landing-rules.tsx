"use client";

import { useState } from "react";

type Rule = { label: string; title: string; description: string };

function RuleControl({ rule, options, initial, onPreview }: { rule: Rule; options: string[]; initial: string; onPreview: (description: string) => void }) {
  const [value, setValue] = useState(initial);
  const id = rule.title.toLowerCase().replaceAll(" ", "-");
  const isHand = initial === "7";
  const isToggle = options.length === 2 && options[0] === "Off";

  function update(next: string) {
    setValue(next);
    onPreview(rule.description);
  }

  return (
    <div className="arcade-rule-row">
      <div>
        <span id={id} className="arcade-label">{rule.title}</span>
        <p className="arcade-body arcade-rule-description">{rule.description}</p>
      </div>
      <div className="arcade-rule-control" role="group" aria-labelledby={id}>
        {isHand ? (
          <>
            <button type="button" aria-label="Deal one fewer card" disabled={value === "5"} onClick={() => update(String(Number(value) - 1))}>−</button>
            <output className="arcade-label" aria-live="polite">{value}</output>
            <button type="button" aria-label="Deal one more card" disabled={value === "10"} onClick={() => update(String(Number(value) + 1))}>+</button>
          </>
        ) : isToggle ? (
          <button type="button" role="switch" aria-checked={value === "On"} aria-labelledby={id} onClick={() => update(value === "On" ? "Off" : "On")}>{value}</button>
        ) : (
          options.map((option) => <button type="button" key={option} aria-pressed={value === option} onClick={() => update(option)}>{option}</button>)
        )}
        {!isHand && <span className="sr-only" aria-live="polite">{value === "Off" ? "Off" : value === "On" ? "On" : `Selected: ${value}`}</span>}
      </div>
    </div>
  );
}

const settings = [
  { initial: "7", options: ["5", "6", "7", "8", "9", "10"] },
  { initial: "30", options: ["Off", "15", "30", "45", "60"] },
  { initial: "Off", options: ["Off", "On"] },
  { initial: "4", options: ["2", "4"] },
  { initial: "Off", options: ["Off", "On"] },
  { initial: "Off", options: ["Off", "On"] },
];

export default function RulesDemo({ rules }: { rules: Rule[] }) {
  const [preview, setPreview] = useState(rules[0]?.description);

  return (
    <div className="arcade-rules-board">
      <div className="arcade-demo-top arcade-label"><span>Room rules</span><span>Preview</span></div>
      {rules.map((rule, index) => <RuleControl rule={rule} {...settings[index]!} onPreview={setPreview} key={rule.title} />)}
      <p className="arcade-body arcade-rule-preview" aria-live="polite">{preview}</p>
    </div>
  );
}
