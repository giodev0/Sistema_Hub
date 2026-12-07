import { useState } from 'react';

export function useForm(initial, validate) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Inputs enviam eventos; seletores de trilha e outros componentes enviam o valor direto.
  const set = (field) => (eventOrValue) => {
    let value = eventOrValue;
    if (eventOrValue?.target) {
      const input = eventOrValue.target;
      value = input.type === 'checkbox' ? input.checked : input.value;
    }

    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  };

  const submit = (onSave) => async () => {
    const validation = validate ? validate(values) : {};
    const fieldErrors = Object.fromEntries(Object.entries(validation).filter(([, message]) => message));
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;
    setSaving(true);
    try {
      await onSave(values);
    } finally {
      setSaving(false);
    }
  };

  return { values, setValues, errors, setErrors, set, saving, submit };
}

export const required = (v) => (v === undefined || v === null || String(v).trim() === '' ? 'Campo obrigatório' : undefined);
